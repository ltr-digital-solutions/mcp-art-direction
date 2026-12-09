import { readFileSync, writeFileSync, mkdirSync, renameSync, unlinkSync, existsSync, statSync, openSync, closeSync, writeSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { z } from "zod";

export interface BrandProfile {
  name: string;
  description?: string;
  palette: string[];
  typography: { display?: string; text?: string };
  voice?: string;
  neverList: string[];
  createdAt: string;
  updatedAt: string;
}

export interface BrandInput {
  name: string;
  description?: string;
  palette?: string[];
  typography?: { display?: string; text?: string };
  voice?: string;
  neverList?: string[];
}

export interface GenerationRecord {
  id: string;
  brand: string;
  pieceType: string;
  directionId?: string;
  descriptor: string;       // searchable text: concept + palette + composition + motifs
  palette: string[];
  score?: number;
  createdAt: string;
}

const MAX_GENERATIONS_PER_BRAND = 200;
const LOCK_STALE_MS = 30_000;

const profileSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  palette: z.array(z.string()),
  typography: z.object({ display: z.string().optional(), text: z.string().optional() }),
  voice: z.string().optional(),
  neverList: z.array(z.string()),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const generationSchema = z.object({
  id: z.string(),
  brand: z.string(),
  pieceType: z.string(),
  directionId: z.string().optional(),
  descriptor: z.string(),
  palette: z.array(z.string()),
  score: z.number().optional(),
  createdAt: z.string(),
});

interface StoreData {
  brands: Record<string, BrandProfile>;
  generations: GenerationRecord[];
}

const emptyStore = (): StoreData => ({ brands: Object.create(null), generations: [] });

export class BrandStore {
  private readonly file: string;
  private readonly lockFile: string;
  private readonly legacyFile?: string;
  private readonly lockTimeoutMs: number;
  private data: StoreData | null = null;
  private dataMtime = 0;
  private dataSize = -1;

  constructor(private readonly dir: string, opts: { legacyFile?: string; lockTimeoutMs?: number } = {}) {
    this.file = join(dir, "store.json");
    this.lockFile = join(dir, "store.json.lock");
    this.legacyFile = opts.legacyFile;
    this.lockTimeoutMs = opts.lockTimeoutMs ?? 5_000;
  }

  private static cleanName(name: string): string {
    const n = name.trim();
    if (!n) throw new Error("Brand name must not be empty");
    return n;
  }

  private parseFile(file: string): StoreData {
    const bad = (why: string) => new Error(
      `Brand store ${file} is unreadable or corrupted: ${why}. It was left untouched; fix or move it.`,
    );
    let parsed: unknown;
    try {
      parsed = JSON.parse(readFileSync(file, "utf8"));
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return emptyStore();
      throw bad((err as Error).message);
    }
    const raw = parsed as { brands?: unknown; generations?: unknown };
    if (!raw || typeof raw !== "object" || !raw.brands || typeof raw.brands !== "object" || Array.isArray(raw.brands)) {
      throw bad("brands is not a plain object");
    }
    if (!Array.isArray(raw.generations)) throw bad("generations is not an array");
    const brands: Record<string, BrandProfile> = Object.create(null);
    for (const [k, v] of Object.entries(raw.brands)) {
      const p = profileSchema.safeParse(v);
      if (!p.success) throw bad(`brand "${k}": ${p.error.issues[0]?.message ?? "invalid profile"}`);
      brands[k] = p.data;
    }
    const generations: GenerationRecord[] = raw.generations.map((g, i) => {
      const r = generationSchema.safeParse(g);
      if (!r.success) throw bad(`generation #${i}: ${r.error.issues[0]?.message ?? "invalid record"}`);
      return r.data;
    });
    return { brands, generations };
  }

  // Uncached read straight from disk (inside the lock, or for stat checks).
  private readDisk(): StoreData {
    let file = this.file;
    if (!existsSync(file)) {
      if (this.legacyFile && existsSync(this.legacyFile)) file = this.legacyFile;
      else return emptyStore();
    }
    return this.parseFile(file);
  }

  // Reuse the cached parse only when the file is unchanged (mtime+size).
  private load(): StoreData {
    let st;
    try {
      st = statSync(this.file);
    } catch {
      st = null;
    }
    if (this.data) {
      const unchanged = st ? st.mtimeMs === this.dataMtime && st.size === this.dataSize : this.dataSize === -1;
      if (unchanged) return this.data;
    }
    const fresh = this.readDisk();
    this.data = fresh;
    this.dataMtime = st?.mtimeMs ?? 0;
    this.dataSize = st?.size ?? -1;
    return fresh;
  }

  private writeAtomic(s: StoreData) {
    const tmp = `${this.file}.${process.pid}.${randomUUID()}.tmp`;
    try {
      writeFileSync(tmp, JSON.stringify(s, null, 2));
      renameSync(tmp, this.file);
    } catch (err) {
      try { unlinkSync(tmp); } catch { /* best effort */ }
      this.data = null;
      this.dataSize = -1;
      throw err;
    }
    this.data = s;
    const st = statSync(this.file);
    this.dataMtime = st.mtimeMs;
    this.dataSize = st.size;
  }

  private static sleep(ms: number) {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  }

  private acquireLock() {
    const deadline = Date.now() + this.lockTimeoutMs;
    for (;;) {
      try {
        const fd = openSync(this.lockFile, "wx");
        writeSync(fd, `${process.pid} ${Date.now()}`);
        closeSync(fd);
        return;
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code !== "EEXIST") throw err;
        // Stale lock (>30 s old): a crashed holder; take it over.
        try {
          if (Date.now() - statSync(this.lockFile).mtimeMs > LOCK_STALE_MS) {
            unlinkSync(this.lockFile);
            continue;
          }
        } catch { /* lock vanished or unreadable — retry */ }
        if (Date.now() >= deadline) {
          throw new Error(`Brand store is locked by another process (${this.lockFile}); retry later`);
        }
        BrandStore.sleep(25);
      }
    }
  }

  private withLock<T>(fn: (s: StoreData) => T): T {
    mkdirSync(this.dir, { recursive: true });
    this.acquireLock();
    try {
      return fn(this.readDisk());
    } finally {
      try { unlinkSync(this.lockFile); } catch { /* already gone */ }
    }
  }

  upsertBrand(input: BrandInput): BrandProfile {
    const name = BrandStore.cleanName(input.name);
    let result!: BrandProfile;
    this.withLock((s) => {
      const now = new Date().toISOString();
      const prev: BrandProfile | undefined = Object.hasOwn(s.brands, name) ? s.brands[name] : undefined;
      const profile: BrandProfile = {
        name,
        description: input.description ?? prev?.description,
        palette: input.palette ?? prev?.palette ?? [],
        typography: { ...prev?.typography, ...Object.fromEntries(Object.entries(input.typography ?? {}).filter(([, v]) => v !== undefined)) },
        voice: input.voice ?? prev?.voice,
        neverList: input.neverList ?? prev?.neverList ?? [],
        createdAt: prev?.createdAt ?? now,
        updatedAt: now,
      };
      s.brands[name] = profile;
      this.writeAtomic(s);
      result = profile;
    });
    return result;
  }

  getBrand(name: string): BrandProfile | undefined {
    const s = this.load();
    const key = name.trim();
    return Object.hasOwn(s.brands, key) ? s.brands[key] : undefined;
  }

  listBrands(): BrandProfile[] {
    return Object.values(this.load().brands);
  }

  recordGeneration(g: Omit<GenerationRecord, "id" | "createdAt">): GenerationRecord {
    const brand = BrandStore.cleanName(g.brand);
    let rec!: GenerationRecord;
    this.withLock((s) => {
      rec = { ...g, brand, id: `gen_${randomUUID()}`, createdAt: new Date().toISOString() };
      s.generations.push(rec);
      const mine = s.generations.filter((x) => x.brand === brand);
      if (mine.length > MAX_GENERATIONS_PER_BRAND) {
        const drop = new Set(mine.slice(0, mine.length - MAX_GENERATIONS_PER_BRAND).map((x) => x.id));
        s.generations = s.generations.filter((x) => x.brand !== brand || !drop.has(x.id));
      }
      this.writeAtomic(s);
    });
    return rec;
  }

  brandGenerations(brand: string, limit?: number): GenerationRecord[] {
    const key = BrandStore.cleanName(brand);
    const all = this.load().generations.filter((g) => g.brand === key);
    return limit === undefined ? all : all.slice(-limit);
  }
}
