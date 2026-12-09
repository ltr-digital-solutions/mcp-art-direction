import { describe, it, expect } from "vitest";
import { analyzeBrief } from "../src/engine/brief.js";
import { proposeDirections, type ArtDirection } from "../src/engine/directions.js";
import { craftPrompt } from "../src/engine/promptCraft.js";
import { evaluateCreative } from "../src/engine/evaluate.js";
import { findMovements, hexToHsl, AI_TELLS } from "../src/knowledge/index.js";

const brief = {
  brand: "Café Vértice",
  pieceType: "poster",
  objective: "Launch a single-origin espresso line",
  audience: "design-literate" as const,
  categoryCliches: ["brown rustic coffee sacks", "steam swirl photos"],
};

describe("analyzeBrief", () => {
  it("returns constraints, audience codes and AI-tells", () => {
    const a = analyzeBrief(brief);
    expect(a.mandatoryConstraints.length).toBeGreaterThan(0);
    expect(a.audienceCode).toContain("restraint");
    expect(a.relevantAiTells.length).toBeGreaterThan(5);
    expect(a.decisionQuestions).toHaveLength(4);
  });
  it("covers the generic 'creative' piece type", () => {
    const a = analyzeBrief({ ...brief, pieceType: "creative" });
    expect(a.mandatoryConstraints.some((c) => c.includes("viewing distance"))).toBe(true);
  });
});

describe("proposeDirections", () => {
  it("produces 4 directions with 4 distinct movement anchors", () => {
    const ds = proposeDirections(brief, 4);
    expect(ds).toHaveLength(4);
    expect(new Set(ds.map((d) => d.movementAnchor)).size).toBe(4);
    for (const d of ds) {
      expect(d.palette.length).toBeGreaterThanOrEqual(4);
      expect(d.neverList.length).toBeGreaterThanOrEqual(5);
      expect(d.concept).toContain("Café Vértice");
    }
  });

  it("keeps the brand hue in every direction when a brand palette is supplied", () => {
    const ds = proposeDirections({ ...brief, brandPalette: ["#FF0000"] }, 4);
    for (const d of ds) {
      expect(d.paletteRationale).toContain("brand hue");
      const surface = d.palette.find((c) => c.role === "surface");
      expect(surface).toBeDefined();
      const hue = hexToHsl(surface!.hex)[0];
      // near-neutral surface: allow wraparound around hue 0 (#FF0000)
      expect(hue <= 5 || hue >= 355).toBe(true);
    }
  });
});

describe("hexToHsl", () => {
  it("accepts #RGB and #RRGGBB, with or without #", () => {
    expect(hexToHsl("#F00")).toEqual(hexToHsl("#FF0000"));
    expect(hexToHsl("00ff00")).toEqual(hexToHsl("#00FF00"));
  });
  it("throws on invalid input", () => {
    expect(() => hexToHsl("red")).toThrow("Invalid hex color");
    expect(() => hexToHsl("#12345")).toThrow("Invalid hex color");
  });
});

describe("craftPrompt", () => {
  const d = proposeDirections(brief, 1)[0]!;
  it("embeds palette, forbids AI tells, and bans model-rendered text", () => {
    const p = craftPrompt(d, "generic", "Hand sorting green coffee cherries on a steel table");
    expect(p.prompt).toContain(d.palette.find((c) => c.role === "signal")!.hex);
    expect(p.prompt.toLowerCase()).toContain("no text");
    expect(p.negativePrompt).toBeTruthy();
  });
  it("formats midjourney params", () => {
    const p = craftPrompt(d, "midjourney", "subject");
    expect(p.params?.["--no"]).toContain("text");
  });
  it("handles a 1-item composition and a palette without a signal role", () => {
    const minimal = {
      ...d,
      palette: [{ hex: "#111111", role: "ink", note: "" }],
      composition: ["single focal point"],
    } as ArtDirection;
    const p = craftPrompt(minimal, "midjourney", "a chair");
    expect(p.prompt).not.toContain("undefined");
  });
});

describe("evaluateCreative", () => {
  it("flags AI tells and scores below ship threshold", () => {
    const r = evaluateCreative({
      description: "A centered hero object with a purple blue gradient, volumetric glow and floating spheres, cinematic golden hour",
    });
    expect(r.detectedTells.length).toBeGreaterThanOrEqual(3);
    expect(r.verdict).not.toBe("ship");
    expect(r.revisionActions.length).toBeGreaterThan(0);
  });
  it("warns on similarity to previous pieces", () => {
    const desc = "asymmetric grid poster grotesque type red accent documentary photography";
    const r = evaluateCreative({ description: desc, previousDescriptors: [desc + " with minor change"] });
    expect(r.similarityWarnings.length).toBe(1);
  });
  it("warns on near-identical Spanish descriptions", () => {
    const a = "diseño editorial con tipografía grotesca y composición asimétrica en papel cálido";
    const b = "diseño editorial con tipografía grotesca y composición asimétrica en papel cálido con textura";
    const r = evaluateCreative({ description: b, previousDescriptors: [a] });
    expect(r.similarityWarnings.length).toBe(1);
  });
  it("ignores negated tells", () => {
    const r = evaluateCreative({
      description: "A poster with no purple-blue gradient, without any volumetric glow, free of lens flare; strict grid layout with one red incident and documentary photography",
    });
    expect(r.detectedTells).toHaveLength(0);
  });
  it("detects Spanish AI-tells", () => {
    const r = evaluateCreative({
      description:
        "Cartel con degradado morado a azul, resplandor volumétrico, esferas flotantes en el centro y piel de porcelana aerógrafo, muy detallado en todas las zonas",
    });
    expect(r.detectedTells.length).toBeGreaterThanOrEqual(4);
    expect(r.detectedTells.map((t) => t.id)).toEqual(
      expect.arrayContaining(["purple-blue-gradient", "volumetric-glow", "floating-shapes", "skin-porcelain"]),
    );
    expect(r.verdict).not.toBe("ship");
  });
  it("does not flag 'descentrado' and suppresses 'sin ... ni ...'", () => {
    expect(evaluateCreative({
      description: "Una composición descentralizada con tipografía grotesca y una sola incidencia roja",
    }).detectedTells.map((t) => t.id)).not.toContain("centered-hero");
    expect(evaluateCreative({
      description: "Un cartel con retícula estricta, sin degradado morado ni resplandor, con una fotografía documental",
    }).detectedTells).toHaveLength(0);
  });
  it("ships a clean Spanish description", () => {
    const r = evaluateCreative({
      description:
        "Composición descentrada en retícula rota sobre papel cálido; una incidencia rectangular roja en el eje de dos tercios; titular en grotesca condensada compuesto en tipografía real; fotografía documental de manos seleccionando cerezas de café, luz difusa, mitad de la superficie vacía",
    });
    expect(r.detectedTells).toHaveLength(0);
    expect(r.verdict).toBe("ship");
  });
  it("does not let an early negation cancel a later asserted tell", () => {
    const r = evaluateCreative({
      description: "A poster with no clear hierarchy and a purple-blue gradient",
    });
    expect(r.detectedTells.map((t) => t.id)).toContain("purple-blue-gradient");
  });
  it("does not flag 'off-centered' or 'Bloomsbury'", () => {
    const r = evaluateCreative({
      description: "An off-centered editorial layout referencing Bloomsbury printing traditions, one red incident, real grotesque type",
    });
    expect(r.detectedTells.map((t) => t.id)).not.toContain("centered-hero");
    expect(r.detectedTells.map((t) => t.id)).not.toContain("volumetric-glow");
  });
  it("flags 'pristine showroom' as everything-new", () => {
    const r = evaluateCreative({ description: "A pristine showroom product shot with spotless surfaces" });
    expect(r.detectedTells.map((t) => t.id)).toContain("everything-new");
  });
  it("lowers appropriateness when the description shares no tokens with the objective", () => {
    const r = evaluateCreative({
      description: "Muted editorial grid with oldstyle serif type and sepia documentary photography",
      briefObjective: "sell quantum widgets to teenagers",
    });
    const ap = r.rubric.find((x) => x.id === "appropriateness")!;
    expect(ap.score).toBeLessThan(80);
    expect(ap.notes).toContain("brief objective");
  });
  it("ships a clean, specific description and exposes heuristic metadata", () => {
    const r = evaluateCreative({
      description:
        "Off-center silkscreen-style composition on warm paper stock; one red rectangular incident at the 2/3 axis; condensed grotesque headline set in real type; documentary photograph of hands sorting green coffee cherries, flat overcast light, deliberate 50% empty surface",
    });
    expect(r.detectedTells).toHaveLength(0);
    expect(r.verdict).toBe("ship");
    expect(r.method).toBe("heuristic");
    expect(Object.keys(r.rubricQuestions)).toContain("concept");
  });
});

describe("knowledge", () => {
  it("has a substantial AI-tell catalogue", () => {
    expect(AI_TELLS.length).toBeGreaterThanOrEqual(10);
  });
  it("finds movements by query", () => {
    expect(findMovements("poster").length).toBeGreaterThan(0);
    expect(findMovements()).toHaveLength(9);
  });
});
