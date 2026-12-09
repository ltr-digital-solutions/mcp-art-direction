import { AI_TELLS, EVALUATION_RUBRIC } from "../knowledge/index.js";

export interface EvaluationInput {
  description: string;           // description of the produced creative (or its prompt/spec)
  briefObjective?: string;
  previousDescriptors?: string[]; // descriptors of earlier pieces for the same brand
}

export interface EvaluationResult {
  totalScore: number;
  verdict: "ship" | "revise" | "restart";
  method: "heuristic";
  rubric: { id: string; weight: number; score: number; notes: string }[];
  rubricQuestions: Record<string, string>;
  detectedTells: { id: string; pattern: string; fix: string }[];
  similarityWarnings: string[];
  revisionActions: string[];
}

const TELL_KEYWORDS: Record<string, RegExp[]> = {
  "purple-blue-gradient": [/purple.*(blue|gradient)/i, /teal.*gradient/i, /neon\s*gradient/i,
    /(morad[oa]|violeta|p[uú]rpura).*(azul|degradado)/i, /degradado (morado|violeta|ne[oó]n)/i, /turquesa.*degradado/i],
  "volumetric-glow": [/volumetric/i, /god.?ray/i, /\brim\s*light\b|\bglow\b|\bbloom\b/i, /lens flare/i,
    /volum[eé]tric[oa]/i, /rayos de (luz|dios)/i, /resplandor|luz de contorno|brillo ne[oó]n/i, /destello de lente/i],
  "centered-hero": [/(?<![-\w])centered\b|symmetric(al)?\s+composition|floating in (the )?(center|void)/i,
    /(?<![-\p{L}])centrad[oa]s?(?![\p{L}])|composici[oó]n sim[eé]trica|flotando en (el )?(centro|vac[ií]o)/iu],
  "floating-shapes": [/floating (shapes|spheres|cubes|objects)/i, /isometric shapes/i, /abstract particles/i,
    /(formas|esferas|cubos|objetos) flotantes/i, /formas isom[eé]tricas/i, /part[ií]culas abstractas/i],
  "plastic-3d": [/clay\s*render|glossy 3d|inflatable|balloon letters|3d render of/i,
    /render (de )?(arcilla|3d)|3d brillante|letras (hinchables|globo)|hinchable/i],
  "skin-porcelain": [/flawless skin|airbrushed|porcelain/i,
    /piel (perfecta|de porcelana)|aer[oó]grafo/i],
  "generic-type": [/lorem|pseudo.?text|garbled text/i,
    /pseudo.?texto|texto (ilegible|deformado|garabateado)/i],
  "stock-concept": [/handshake|lightbulb (idea)?|rocket ship|globe with/i,
    /apret[oó]n de manos|bombilla|cohete|globo terr[aá]queo/i],
  "everything-new": [/\b(pristine|showroom|spotless|brand[- ]new)\b/i,
    /impolut[oa]|de escaparate|reci[eé]n estrenad[oa]/i],
  "warm-orange-teal": [/orange and teal|golden hour|cinematic grade/i,
    /naranja y (turquesa|verde azulado)|hora dorada|etalonaje cinematogr[aá]fico/i],
  "maximal-detail": [/highly detailed|intricate details everywhere|hyperdetailed/i,
    /(muy|altamente|hiper) ?detallad[oa]|detalles intrincados/i],
  "meaningless-texture": [/glassmorphism|noise overlay|film grain overlay/i,
    /superposici[oó]n de ruido|grano de pel[ií]cula superpuesto/i],
};

const NEGATION = /\b(no|not|without|avoid(?:s|ing)?|never|zero|free|sin|evita(?:r)?|nunca)\b/i;

// A tell counts only if it is asserted, not negated: split into clauses and
// check the last 3 words immediately before the match for a negation cue.
function tellMatches(description: string, re: RegExp): boolean {
  for (const clause of description.split(/[.;,\n]/)) {
    const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
    let m: RegExpExecArray | null;
    while ((m = g.exec(clause)) !== null) {
      const before = clause.slice(0, m.index);
      const trailing = before.match(/(?:\p{L}+\s+){0,2}\p{L}*\s*$/u)?.[0] ?? before;
      // "sin A ni B" / "no A nor B": a coordination extends the cue's scope.
      const negated = NEGATION.test(trailing) || (/\b(ni|nor)\b/i.test(trailing) && NEGATION.test(before));
      if (!negated) return true;
      if (m[0].length === 0) g.lastIndex++;
    }
  }
  return false;
}

const TELL_TO_RUBRIC: Record<string, string> = {
  color: "craft", light: "craft", texture: "craft",
  composition: "hierarchy",
  content: "originality", typography: "originality",
};

function tokenize(s: string): Set<string> {
  return new Set(
    s.toLowerCase().normalize("NFC").split(/[^\p{L}\p{N}#]+/u).filter((w) => w.length > 3),
  );
}

function cosine(a: Set<string>, b: Set<string>): number {
  const inter = [...a].filter((x) => b.has(x)).length;
  return inter / Math.sqrt(a.size * b.size || 1);
}

export function evaluateCreative(input: EvaluationInput): EvaluationResult {
  const detectedTells = Object.entries(TELL_KEYWORDS)
    .filter(([, res]) => res.some((r) => tellMatches(input.description, r)))
    .map(([id]) => {
      const tell = AI_TELLS.find((t) => t.id === id);
      if (!tell) throw new Error(`Tell keyword without catalogue entry: ${id}`);
      return { id, pattern: tell.pattern, fix: tell.countermeasure, category: tell.category };
    });

  const similarityWarnings: string[] = [];
  if (input.previousDescriptors?.length) {
    const cur = tokenize(input.description);
    input.previousDescriptors.forEach((prev, i) => {
      const sim = cosine(cur, tokenize(prev));
      if (sim > 0.55) similarityWarnings.push(`Piece ${i + 1} similarity ${(sim * 100).toFixed(0)}% — risk of repeating structure/motifs`);
    });
  }

  const briefOverlap = input.briefObjective
    ? [...tokenize(input.briefObjective)].some((t) => tokenize(input.description).has(t))
    : true;

  const rubric = EVALUATION_RUBRIC.map((r) => {
    let score = 80;
    const notes: string[] = [];
    const tellsFor = detectedTells.filter((t) => TELL_TO_RUBRIC[t.category] === r.id);
    if (tellsFor.length) {
      score -= 15 * Math.min(tellsFor.length, 2);
      notes.push("AI-tell patterns detected in the description");
    }
    if (r.id === "concept" && input.description.trim().length < 40) {
      score -= 30;
      notes.push("Description too thin to demonstrate an idea");
    }
    if (r.id === "appropriateness" && input.briefObjective && !briefOverlap) {
      score -= 15;
      notes.push("Description does not reference the brief objective");
    }
    if (r.id === "coherence" && similarityWarnings.length) {
      score -= 20;
      notes.push("Similar to previously recorded pieces for this brand");
    }
    return { id: r.id, weight: r.weight, score: Math.max(0, score), notes: notes.join("; ") || "ok" };
  });

  const total = Math.round(rubric.reduce((s, r) => s + (r.score * r.weight) / 100, 0));

  const revisionActions = detectedTells.map((t) => `Fix ${t.id}: ${t.fix}`);
  if (similarityWarnings.length) revisionActions.push("Change the compositional structure, not just the palette — repetition lives in layout.");

  return {
    totalScore: total,
    verdict: total >= 70 && detectedTells.length === 0 ? "ship" : total >= 45 ? "revise" : "restart",
    method: "heuristic",
    rubric: rubric.map(({ id, weight, score, notes }) => ({ id, weight, score, notes })),
    rubricQuestions: Object.fromEntries(EVALUATION_RUBRIC.map((r) => [r.id, r.question])),
    detectedTells: detectedTells.map(({ id, pattern, fix }) => ({ id, pattern, fix })),
    similarityWarnings,
    revisionActions,
  };
}
