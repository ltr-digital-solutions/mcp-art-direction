import { describe, it, expect } from "vitest";
import { analyzeBrief } from "../src/engine/brief.js";
import { proposeDirections } from "../src/engine/directions.js";
import { craftPrompt } from "../src/engine/promptCraft.js";
import { evaluateCreative } from "../src/engine/evaluate.js";
import { renderSvg } from "../src/engine/svg.js";
import { buildPalette, findMovements, AI_TELLS } from "../src/knowledge/index.js";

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
});

describe("proposeDirections", () => {
  it("produces divergent documented directions", () => {
    const ds = proposeDirections(brief, 3);
    expect(ds).toHaveLength(3);
    const names = new Set(ds.map((d) => d.movementAnchor));
    expect(names.size).toBeGreaterThan(1); // actually different lineages
    for (const d of ds) {
      expect(d.palette.length).toBeGreaterThanOrEqual(4);
      expect(d.neverList.length).toBeGreaterThanOrEqual(5);
      expect(d.concept).toContain("Café Vértice");
    }
  });

  it("respects a supplied brand hue", () => {
    const ds = proposeDirections({ ...brief, brandPalette: ["#FF0000"] });
    expect(ds[0].palette[0].hex).toMatch(/^#[0-9A-F]{6}$/);
  });
});

describe("craftPrompt", () => {
  const d = proposeDirections(brief, 1)[0];
  it("embeds palette, forbids AI tells, and bans model-rendered text", () => {
    const p = craftPrompt(d, "generic", "Hand sorting green coffee cherries on a steel table");
    expect(p.prompt).toContain(d.palette[2].hex);
    expect(p.prompt.toLowerCase()).toContain("no text");
    expect(p.negativePrompt).toBeTruthy();
  });
  it("formats midjourney params", () => {
    const p = craftPrompt(d, "midjourney", "subject");
    expect(p.params?.["--no"]).toContain("text");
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
  it("ships a clean, specific description", () => {
    const r = evaluateCreative({
      description:
        "Off-center silkscreen-style composition on warm paper stock; one red rectangular incident at the 2/3 axis; condensed grotesque headline set in real type; documentary photograph of hands sorting green coffee cherries, flat overcast light, deliberate 50% empty surface",
    });
    expect(r.detectedTells).toHaveLength(0);
    expect(r.verdict).toBe("ship");
  });
});

describe("renderSvg", () => {
  const palette = buildPalette(10, "split-complementary");
  it("renders valid svg for each piece type", () => {
    for (const t of ["logo", "poster", "social", "banner", "infographic"] as const) {
      const svg = renderSvg({ pieceType: t, palette, headline: "Vértice", brandName: "Café Vértice" });
      expect(svg).toContain("<svg");
      expect(svg).toContain("</svg>");
      expect(svg).toContain(palette[0].hex);
    }
  });
  it("escapes text and renders bars", () => {
    const svg = renderSvg({ pieceType: "infographic", palette, headline: "A&B <Co>", data: [{ label: "X", value: 10 }] });
    expect(svg).toContain("A&amp;B &lt;Co&gt;");
    expect(svg).toContain("<rect");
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
