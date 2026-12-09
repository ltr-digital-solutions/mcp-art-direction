import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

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

interface Store {
  brands: Record<string, BrandProfile>;
  generations: GenerationRecord[];
}

const DATA_DIR = process.env.ART_DIRECTION_DATA ?? join(dirname(fileURLToPath(import.meta.url)), "../../.data");
const FILE = join(DATA_DIR, "store.json");

function load(): Store {
  try {
    return JSON.parse(readFileSync(FILE, "utf8"));
  } catch {
    return { brands: {}, generations: [] };
  }
}

function save(s: Store) {
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(FILE, JSON.stringify(s, null, 2));
}

export function upsertBrand(b: Omit<BrandProfile, "createdAt" | "updatedAt">): BrandProfile {
  const s = load();
  const now = new Date().toISOString();
  const prev = s.brands[b.name];
  const profile: BrandProfile = { ...b, createdAt: prev?.createdAt ?? now, updatedAt: now };
  s.brands[b.name] = profile;
  save(s);
  return profile;
}

export function getBrand(name: string): BrandProfile | undefined {
  return load().brands[name];
}

export function listBrands(): BrandProfile[] {
  return Object.values(load().brands);
}

export function recordGeneration(g: Omit<GenerationRecord, "id" | "createdAt">): GenerationRecord {
  const s = load();
  const rec: GenerationRecord = { ...g, id: `gen_${Date.now().toString(36)}`, createdAt: new Date().toISOString() };
  s.generations.push(rec);
  save(s);
  return rec;
}

export function brandGenerations(brand: string): GenerationRecord[] {
  return load().generations.filter((g) => g.brand === brand);
}
