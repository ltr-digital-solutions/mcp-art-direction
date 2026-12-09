import type { ArtDirection } from "./directions.js";
import { AI_TELLS } from "../knowledge/index.js";

export type ImageProviderId = "generic" | "openai" | "midjourney" | "flux" | "ideogram";

export interface CraftedPrompt {
  provider: ImageProviderId;
  prompt: string;
  negativePrompt?: string;
  params?: Record<string, string>;
  typographyPlan: string;
  usageNotes: string[];
}

const TELLS_BLOCK = AI_TELLS.filter((t) =>
  ["purple-blue-gradient", "volumetric-glow", "floating-shapes", "plastic-3d", "centered-hero", "skin-porcelain", "stock-concept", "warm-orange-teal", "maximal-detail", "meaningless-texture", "generic-type"].includes(t.id),
).map((t) => t.pattern.toLowerCase().replace(/[,;.]$/, ""));

function coreSpec(d: ArtDirection): string {
  const composition = d.composition.filter((c) => c.trim().length > 0).slice(0, 2).join(". ");
  return [
    `Concept: ${d.concept}`,
    `Composition: ${composition}`,
    `Palette (exact): ${d.palette.map((c) => `${c.hex} (${c.role})`).join(", ")}`,
    `Image language: ${d.imageLanguage}`,
    `Lineage: ${d.movementAnchor}`,
  ].join("\n");
}

const FORBIDDEN = "Strictly avoid: " + TELLS_BLOCK.join("; ") + ". No text or letterforms in the image — typography is set separately in production.";

export function craftPrompt(d: ArtDirection, provider: ImageProviderId, subject: string): CraftedPrompt {
  const signalHex = (d.palette.find((c) => c.role === "signal") ?? d.palette[0])?.hex ?? "the signal color";
  const spec = `${subject}\n\n${coreSpec(d)}\n\n${FORBIDDEN}`;
  const notes = [
    "The image model supplies image, not type. Set real typography afterwards in your layout tool (Figma, InDesign, code) using the direction's typography plan.",
    "If the output drifts toward generic AI aesthetics, strengthen the material/production reference rather than adding adjectives.",
  ];
  switch (provider) {
    case "midjourney":
      return {
        provider,
        prompt: `${subject} — ${d.imageLanguage}; palette anchored at ${signalHex}; ${d.composition.filter((c) => c.trim().length > 0)[0] ?? ""}`,
        params: { "--no": "gradient glow, floating shapes, 3d render, text, watermark, lens flare", "--style": "raw", "--chaos": "15" },
        typographyPlan: d.typography.display,
        usageNotes: [...notes, "Use --style raw and --no text; MJ cannot be trusted with letterforms."],
      };
    case "flux":
      return {
        provider,
        prompt: spec,
        negativePrompt: TELLS_BLOCK.join(", "),
        typographyPlan: d.typography.display,
        usageNotes: [...notes, "Flux follows long structured prompts well; keep the palette hexes verbatim."],
      };
    case "ideogram":
      return {
        provider,
        prompt: `${subject}. ${coreSpec(d)}`,
        typographyPlan: `${d.typography.display}. If text is required, quote it exactly and name the type direction; prefer still setting type yourself.`,
        usageNotes: [...notes, "Ideogram is the most type-capable model, but verify every glyph."],
      };
    case "openai":
      return {
        provider,
        prompt: spec,
        typographyPlan: d.typography.display,
        usageNotes: [...notes, "gpt-image handles instruction-dense prompts; keep 'no text' explicit."],
      };
    default:
      return { provider, prompt: spec, negativePrompt: TELLS_BLOCK.join(", "), typographyPlan: d.typography.display, usageNotes: notes };
  }
}
