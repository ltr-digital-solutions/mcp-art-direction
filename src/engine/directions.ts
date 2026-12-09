import {
  MOVEMENTS, Movement, GRID_SYSTEMS, TYPE_CLASSES, AI_TELLS,
  buildPalette, hexToHsl, Harmony, ColorHex,
} from "../knowledge/index.js";
import type { Brief } from "./brief.js";

export interface ArtDirection {
  id: string;
  name: string;
  concept: string;
  believes: string;
  refuses: string;
  movementAnchor: string;
  grid: string;
  palette: ColorHex[];
  paletteRationale: string;
  typography: { display: string; text: string; rules: string[] };
  composition: string[];
  imageLanguage: string;
  neverList: string[];
}

interface DirectionSeed {
  name: string;
  movementIdx: number;
  gridIdx: number;
  harmony: Harmony;
  typePair: [string, string];
  imageLanguage: string;
  conceptTemplate: string;
}

const SEEDS: DirectionSeed[] = [
  {
    name: "Structural Honesty",
    movementIdx: 0, gridIdx: 1, harmony: "split-complementary",
    typePair: ["grotesque", "oldstyle-serif"],
    imageLanguage: "objective documentary photography, flat overcast light, real environments, no retouch aesthetic",
    conceptTemplate: "Strip the message to one verifiable fact about {brand} and give it architecture: a strict grid, functional type, and photography that documents rather than performs.",
  },
  {
    name: "Material Craft",
    movementIdx: 4, gridIdx: 0, harmony: "analogous",
    typePair: ["hand-lettering", "grotesque"],
    imageLanguage: "print-craft texture as real material (risograph/silkscreen/paper), tactile imperfections, physical process made visible",
    conceptTemplate: "Make the making visible: build the piece as if produced by a real process (print, cut, fold), so the medium itself argues for {brand}'s authenticity.",
  },
  {
    name: "Productive Tension",
    movementIdx: 3, gridIdx: 2, harmony: "complementary",
    typePair: ["condensed-display", "monospace"],
    imageLanguage: "high-contrast graphic fragments, deliberate collisions, layered flat color",
    conceptTemplate: "Stage a controlled conflict — two voices, two scales, two eras — whose collision produces the message. The tension IS the idea for {brand}.",
  },
  {
    name: "Signal & Silence",
    movementIdx: 4, gridIdx: 0, harmony: "monochromatic",
    typePair: ["didone", "grotesque"],
    imageLanguage: "extreme restraint: one photographic or drawn incident on a large silent field",
    conceptTemplate: "One small, precise incident in a large field of silence. Scarcity argues for confidence — {brand} doesn't need to fill the page.",
  },
];

function seedFromBrief(b: Brief): number {
  const s = `${b.brand}|${b.pieceType}|${b.objective}`;
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 360;
}

export function proposeDirections(b: Brief, count = 3): ArtDirection[] {
  const baseHue = b.brandPalette?.[0] ? hexToHsl(b.brandPalette[0])[0] : seedFromBrief(b);
  const seeds = SEEDS.slice(0, Math.min(count, SEEDS.length));
  return seeds.map((s, i) => {
    const mv: Movement = MOVEMENTS[s.movementIdx];
    const grid = GRID_SYSTEMS[s.gridIdx];
    const hue = (baseHue + i * 40) % 360;
    const palette = buildPalette(hue, s.harmony, { muted: i === 1 });
    const [disp, txt] = s.typePair.map((id) => TYPE_CLASSES.find((t) => t.id === id)!);
    return {
      id: `${mv.id}-${i}`,
      name: s.name,
      concept: s.conceptTemplate.replace("{brand}", b.brand),
      believes: `Form follows the specific truth of ${b.brand}; ${mv.name} lineage, not decoration.`,
      refuses: `Refuses the category cliché: ${(b.categoryCliches ?? ["generic 'premium' polish"]).join(", ")}.`,
      movementAnchor: `${mv.name} (${mv.period}): ${mv.principles[0]}`,
      grid: `${grid.name} — ${grid.description}`,
      palette,
      paletteRationale: `${s.harmony} harmony on hue ${Math.round(hue)}°, ${i === 1 ? "muted for material feel" : "confident saturation"}; accent budget ≤10%`,
      typography: {
        display: `${disp.id}: e.g. ${disp.examples.slice(0, 2).join(", ")} — voice: ${disp.voice}`,
        text: `${txt.id}: e.g. ${txt.examples.slice(0, 2).join(", ")}`,
        rules: ["Two families max", "Scale contrast ≥2.5:1 or equal — never timid", "Real type only; never model-rendered letterforms"],
      },
      composition: [grid.description, "Single focal point; ≥45% negative space or deliberately none — no middle ground", mv.compositionHints.join("; ")],
      imageLanguage: s.imageLanguage,
      neverList: AI_TELLS.filter((t) =>
        ["purple-blue-gradient", "volumetric-glow", "floating-shapes", "plastic-3d", "generic-type", "centered-hero"].includes(t.id),
      ).map((t) => t.pattern),
    };
  });
}
