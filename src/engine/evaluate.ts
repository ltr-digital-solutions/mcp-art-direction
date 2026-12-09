import { AI_TELLS, EVALUATION_RUBRIC } from "../knowledge/index.js";

export interface EvaluationInput {
  description: string;           // description of the produced creative (or its prompt/spec)
  briefObjective?: string;
  previousDescriptors?: string[]; // descriptors of earlier pieces for the same brand
}

export interface EvaluationResult {
  totalScore: number;
  verdict: "ship" | "revise" | "restart";
  rubric: { id: string; weight: number; score: number; notes: string }[];
  detectedTells: { id: string; pattern: string; fix: string }[];
  similarityWarnings: string[];
  revisionActions: string[];
}

const TELL_KEYWORDS: Record<string, RegExp[]> = {
  "purple-blue-gradient": [/purple.*(blue|gradient)/i, /teal.*gradient/i, /neon\s*gradient/i],
  "volumetric-glow": [/volumetric/i, /god.?ray/i, /rim\s*light|glow|bloom/i, /lens flare/i],
  "centered-hero": [/centered|symmetric(al)?\s+composition|floating in (the )?(center|void)/i],
  "floating-shapes": [/floating (shapes|spheres|cubes|objects)/i, /isometric shapes/i, /abstract particles/i],
  "plastic-3d": [/clay\s*render|glossy 3d|inflatable|balloon letters|3d render of/i],
  "skin-porcelain": [/flawless skin|airbrushed|porcelain/i],
  "generic-type": [/lorem|pseudo.?text|garbled text/i],
  "stock-concept": [/handshake|lightbulb (idea)?|rocket ship|globe with/i],
  "warm-orange-teal": [/orange and teal|golden hour|cinematic grade/i],
  "maximal-detail": [/highly detailed|intricate details everywhere|hyperdetailed/i],
  "meaningless-texture": [/glassmorphism|noise overlay|film grain overlay/i],
};

function tokenize(s: string): Set<string> {
  return new Set(s.toLowerCase().replace(/[^a-z0-9# ]/g, " ").split(/\s+/).filter((w) => w.length > 3));
}

function cosine(a: Set<string>, b: Set<string>): number {
  const inter = [...a].filter((x) => b.has(x)).length;
  return inter / Math.sqrt(a.size * b.size || 1);
}

export function evaluateCreative(input: EvaluationInput): EvaluationResult {
  const detectedTells = Object.entries(TELL_KEYWORDS)
    .filter(([, res]) => res.some((r) => r.test(input.description)))
    .map(([id]) => {
      const tell = AI_TELLS.find((t) => t.id === id)!;
      return { id, pattern: tell.pattern, fix: tell.countermeasure };
    });

  const rubric = EVALUATION_RUBRIC.map((r) => {
    let score = 80;
    const notes: string[] = [];
    if (detectedTells.length && (r.id === "originality" || r.id === "craft")) {
      score -= 15 * Math.min(detectedTells.length, 2);
      notes.push("AI-tell patterns detected in the description");
    }
    if (r.id === "concept" && input.description.trim().length < 40) {
      score -= 30;
      notes.push("Description too thin to demonstrate an idea");
    }
    return { id: r.id, weight: r.weight, score: Math.max(0, score), notes: notes.join("; ") || "ok" };
  });

  const total = Math.round(rubric.reduce((s, r) => s + (r.score * r.weight) / 100, 0));

  const similarityWarnings: string[] = [];
  if (input.previousDescriptors?.length) {
    const cur = tokenize(input.description);
    input.previousDescriptors.forEach((prev, i) => {
      const sim = cosine(cur, tokenize(prev));
      if (sim > 0.55) similarityWarnings.push(`Piece ${i + 1} similarity ${(sim * 100).toFixed(0)}% — risk of repeating structure/motifs`);
    });
  }

  const revisionActions = detectedTells.map((t) => `Fix ${t.id}: ${t.fix}`);
  if (similarityWarnings.length) revisionActions.push("Change the compositional structure, not just the palette — repetition lives in layout.");

  return {
    totalScore: total,
    verdict: total >= 70 && detectedTells.length === 0 ? "ship" : total >= 45 ? "revise" : "restart",
    rubric,
    detectedTells,
    similarityWarnings,
    revisionActions,
  };
}
