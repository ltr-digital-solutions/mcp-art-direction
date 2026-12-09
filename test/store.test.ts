import { describe, it, expect, afterEach } from "vitest";
import { mkdtempSync, rmSync, writeFileSync, readFileSync, readdirSync, mkdirSync, utimesSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { BrandStore } from "../src/store/memory.js";

let dirs: string[] = [];
function tmp(): string {
  const d = mkdtempSync(join(tmpdir(), "mcp-ad-store-"));
  dirs.push(d);
  return d;
}
afterEach(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
  dirs = [];
});

describe("BrandStore", () => {
  it("round-trips a brand profile", () => {
    const s = new BrandStore(tmp());
    s.upsertBrand({ name: "Acme", palette: ["#111111"], neverList: ["no gradients"], typography: { display: "grotesque" } });
    const b = s.getBrand("Acme")!;
    expect(b.palette).toEqual(["#111111"]);
    expect(b.neverList).toEqual(["no gradients"]);
    expect(b.typography.display).toBe("grotesque");
    expect(b.createdAt).toBe(b.updatedAt);
  });

  it("merges fields: saving only voice keeps palette and fonts", () => {
    const s = new BrandStore(tmp());
    s.upsertBrand({ name: "Acme", palette: ["#111111"], typography: { display: "grotesque" } });
    s.upsertBrand({ name: "Acme", voice: "dry wit" });
    const b = s.getBrand("Acme")!;
    expect(b.palette).toEqual(["#111111"]);
    expect(b.typography.display).toBe("grotesque");
    expect(b.voice).toBe("dry wit");
  });

  it("merges typography per key", () => {
    const s = new BrandStore(tmp());
    s.upsertBrand({ name: "Acme", typography: { display: "didone", text: "grotesque" } });
    s.upsertBrand({ name: "Acme", typography: { text: "monospace" } });
    expect(s.getBrand("Acme")!.typography).toEqual({ display: "didone", text: "monospace" });
  });

  it("trims names and rejects empty ones", () => {
    const s = new BrandStore(tmp());
    expect(() => s.upsertBrand({ name: "   " })).toThrow();
    s.upsertBrand({ name: "  Acme  " });
    expect(s.getBrand("Acme")).toBeDefined();
  });

  it("normalizes brand names in recordGeneration/brandGenerations", () => {
    const s = new BrandStore(tmp());
    s.recordGeneration({ brand: "  Acme  ", pieceType: "p", descriptor: "d", palette: [] });
    expect(s.brandGenerations("Acme")).toHaveLength(1);
    expect(s.brandGenerations(" Acme ")).toHaveLength(1);
    expect(() => s.recordGeneration({ brand: "  ", pieceType: "p", descriptor: "d", palette: [] })).toThrow();
    expect(() => s.brandGenerations("   ")).toThrow();
  });

  it("save failure propagates and later reads reflect disk", () => {
    // Point the store at a path whose parent is a FILE: mkdirSync must fail.
    const blocker = join(tmp(), "blocker");
    writeFileSync(blocker, "not a dir");
    const s = new BrandStore(join(blocker, "sub"));
    expect(() => s.upsertBrand({ name: "Acme" })).toThrow();
    expect(s.getBrand("Acme")).toBeUndefined();
    expect(() => s.upsertBrand({ name: "Acme" })).toThrow();
  });

  it("treats __proto__, constructor and toString as ordinary names", () => {
    const s = new BrandStore(tmp());
    for (const name of ["__proto__", "constructor", "toString"]) {
      expect(s.getBrand(name)).toBeUndefined();
      s.upsertBrand({ name, palette: ["#000000"] });
      expect(s.getBrand(name)!.name).toBe(name);
    }
    expect(s.listBrands()).toHaveLength(3);
  });

  it("reloads __proto__/constructor/toString keys after a restart", () => {
    const dir = tmp();
    const s1 = new BrandStore(dir);
    for (const name of ["__proto__", "constructor", "toString", "Acme"]) {
      s1.upsertBrand({ name, palette: ["#000000"] });
    }
    const s2 = new BrandStore(dir);
    for (const name of ["__proto__", "constructor", "toString", "Acme"]) {
      expect(s2.getBrand(name)?.name).toBe(name);
    }
    expect(s2.listBrands()).toHaveLength(4);
    s2.upsertBrand({ name: "Extra" });
    const onDisk = JSON.parse(readFileSync(join(dir, "store.json"), "utf8"));
    for (const name of ["__proto__", "constructor", "toString", "Acme", "Extra"]) {
      expect(Object.hasOwn(onDisk.brands, name)).toBe(true);
    }
  });

  it("persists across instances", () => {
    const dir = tmp();
    new BrandStore(dir).upsertBrand({ name: "Acme", voice: "loud" });
    expect(new BrandStore(dir).getBrand("Acme")!.voice).toBe("loud");
  });

  it("throws on corrupted JSON and leaves the file untouched", () => {
    const dir = tmp();
    const file = join(dir, "store.json");
    writeFileSync(file, "{ not json");
    const s = new BrandStore(dir);
    expect(() => s.getBrand("x")).toThrow(/unreadable or corrupted/);
    expect(() => s.upsertBrand({ name: "x" })).toThrow(/unreadable or corrupted/);
    expect(readFileSync(file, "utf8")).toBe("{ not json");
  });

  it("throws on a wrong-shape store", () => {
    const dir = tmp();
    writeFileSync(join(dir, "store.json"), JSON.stringify({ brands: [], generations: {} }));
    expect(() => new BrandStore(dir).listBrands()).toThrow(/unreadable or corrupted/);
  });

  it("starts empty when the file is missing", () => {
    const s = new BrandStore(join(tmp(), "nope"));
    expect(s.listBrands()).toEqual([]);
    expect(s.brandGenerations("nobody")).toEqual([]);
  });

  it("generates unique ids for rapid records", () => {
    const s = new BrandStore(tmp());
    const ids = new Set(Array.from({ length: 1000 }, () => s.recordGeneration({ brand: "b", pieceType: "p", descriptor: "d", palette: [] }).id));
    expect(ids.size).toBe(1000);
  });

  it("caps generations at 200 per brand", () => {
    const s = new BrandStore(tmp());
    for (let i = 0; i < 210; i++) s.recordGeneration({ brand: "b", pieceType: "p", descriptor: `d${i}`, palette: [] });
    expect(s.brandGenerations("b")).toHaveLength(200);
    expect(s.brandGenerations("b")[0]!.descriptor).toBe("d10");
  });

  it("writes atomically and leaves no .tmp files", () => {
    const dir = tmp();
    const s = new BrandStore(dir);
    s.upsertBrand({ name: "Acme" });
    s.recordGeneration({ brand: "Acme", pieceType: "p", descriptor: "d", palette: [] });
    expect(readdirSync(dir)).toEqual(["store.json"]);
  });

  it("migrates a legacy store file without deleting it", () => {
    const legacyDir = tmp();
    const legacyFile = join(legacyDir, "store.json");
    writeFileSync(legacyFile, JSON.stringify({
      brands: { Legacy: { name: "Legacy", palette: ["#123456"], typography: {}, neverList: [], createdAt: "2020-01-01", updatedAt: "2020-01-01" } },
      generations: [],
    }));
    const dir = tmp();
    const s = new BrandStore(dir, { legacyFile });
    expect(s.getBrand("Legacy")!.palette).toEqual(["#123456"]);
    s.upsertBrand({ name: "New" });
    expect(JSON.parse(readFileSync(join(dir, "store.json"), "utf8")).brands.Legacy).toBeDefined();
    expect(JSON.parse(readFileSync(legacyFile, "utf8")).brands.Legacy).toBeDefined();
  });

  it("merges writes from two instances without losing updates", () => {
    const dir = tmp();
    const a = new BrandStore(dir);
    const b = new BrandStore(dir);
    a.upsertBrand({ name: "A" });
    b.upsertBrand({ name: "B" });
    a.upsertBrand({ name: "A2" });
    b.upsertBrand({ name: "B2" });
    for (const s of [a, b]) {
      expect(s.listBrands().map((x) => x.name).sort()).toEqual(["A", "A2", "B", "B2"]);
    }
  });

  it("survives 4 concurrent writer processes", async () => {
    const dir = tmp();
    const fixture = fileURLToPath(new URL("./fixtures/store-writer.ts", import.meta.url));
    const runs = ["w1", "w2", "w3", "w4"].map(
      (p) =>
        new Promise<number>((resolve, reject) => {
          const child = spawn(process.execPath, ["--import", "tsx", fixture, dir, p]);
          child.on("error", reject);
          child.on("exit", (code) => (code === 0 ? resolve(0) : reject(new Error(`writer ${p} exited ${code}`))));
        }),
    );
    await Promise.all(runs);
    const s = new BrandStore(dir);
    expect(s.listBrands().map((b) => b.name).sort()).toEqual(["w1", "w2", "w3", "w4"]);
    const gens = ["w1", "w2", "w3", "w4"].flatMap((p) => s.brandGenerations(p));
    expect(gens).toHaveLength(160);
    expect(new Set(gens.map((g) => g.id)).size).toBe(160);
    expect(readdirSync(dir)).toEqual(["store.json"]);
  }, 30_000);

  it("takes over a stale lock (>30s old)", () => {
    const dir = tmp();
    const s = new BrandStore(dir);
    s.upsertBrand({ name: "first" });
    const lock = join(dir, "store.json.lock");
    writeFileSync(lock, "999999 stale");
    const past = new Date(Date.now() - 60_000);
    utimesSync(lock, past, past);
    s.upsertBrand({ name: "second" });
    expect(s.getBrand("second")).toBeDefined();
    expect(readdirSync(dir)).not.toContain("store.json.lock");
  });

  it("times out on a fresh lock held by another process", () => {
    const dir = tmp();
    const s = new BrandStore(dir, { lockTimeoutMs: 200 });
    s.upsertBrand({ name: "first" });
    writeFileSync(join(dir, "store.json.lock"), `${process.pid} now`, { flag: "wx" });
    const t0 = Date.now();
    expect(() => s.upsertBrand({ name: "x" })).toThrow(/locked by another process/);
    expect(Date.now() - t0).toBeLessThan(5000);
    rmSync(join(dir, "store.json.lock"));
  });

  it("does not read the legacy file when store.json exists", () => {
    const legacyDir = tmp();
    const legacyFile = join(legacyDir, "store.json");
    writeFileSync(legacyFile, JSON.stringify({ brands: { Ghost: { name: "Ghost", palette: [], typography: {}, neverList: [], createdAt: "x", updatedAt: "x" } }, generations: [] }));
    const dir = tmp();
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "store.json"), JSON.stringify({ brands: {}, generations: [] }));
    expect(new BrandStore(dir, { legacyFile }).getBrand("Ghost")).toBeUndefined();
  });
});
