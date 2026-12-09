/**
 * Typography knowledge: classification, pairing logic, spacing rules,
 * and concrete family suggestions (open-license friendly where possible).
 */

export const TYPE_CLASSES = [
  {
    id: "grotesque",
    examples: ["Helvetica Neue", "Akzidenz-Grotesk", "Inter", "Neue Haas"],
    voice: "Neutral, confident, infrastructural",
    pairsWith: ["oldstyle-serif", "monospace"],
  },
  {
    id: "geometric-sans",
    examples: ["Futura", "Avant Garde", "Circular", "Jost", "Montserrat"],
    voice: "Rational, optimistic, brandable",
    pairsWith: ["transitional-serif", "humanist-sans"],
  },
  {
    id: "humanist-sans",
    examples: ["Gill Sans", "Frutiger", "Source Sans"],
    voice: "Warm, readable, human",
    pairsWith: ["slab-serif", "oldstyle-serif"],
  },
  {
    id: "oldstyle-serif",
    examples: ["Garamond", "Caslon", "Minion"],
    voice: "Literary, established, quiet authority",
    pairsWith: ["grotesque", "geometric-sans"],
  },
  {
    id: "transitional-serif",
    examples: ["Baskerville", "Times (avoid)", "Charter"],
    voice: "Editorial, precise",
    pairsWith: ["geometric-sans", "monospace"],
  },
  {
    id: "didone",
    examples: ["Didot", "Bodoni", "Playfair Display"],
    voice: "Fashion, luxury, high contrast drama",
    pairsWith: ["grotesque"],
  },
  {
    id: "slab-serif",
    examples: ["Rockwell", "Clarendon", "Zilla Slab", "Archer"],
    voice: "Industrial, friendly, editorial punch",
    pairsWith: ["humanist-sans", "grotesque"],
  },
  {
    id: "monospace",
    examples: ["IBM Plex Mono", "JetBrains Mono", "Courier Prime"],
    voice: "Technical, documentary, honest",
    pairsWith: ["grotesque", "transitional-serif"],
  },
  {
    id: "condensed-display",
    examples: ["Helvetica Condensed", "Oswald", "Knockout", "Anton"],
    voice: "Urgent, editorial, poster-scale",
    pairsWith: ["oldstyle-serif", "monospace"],
  },
  {
    id: "hand-lettering",
    examples: ["(custom — no font)", "vernacular sign painting"],
    voice: "Irreplaceable, human, place-specific",
    pairsWith: ["grotesque as small companion text"],
  },
] as const;

export const TYPE_RULES = [
  "Maximum two typefaces per piece; three only with a stated system role for each.",
  "Contrast by weight/scale/spacing before adding a second family.",
  "Body text: 45–75 characters per line; line-height 120–145% (serif) / 130–150% (sans).",
  "Never letterspace lowercase; always letterspace ALL-CAPS (+5–15%).",
  "Use real small caps and oldstyle figures when the face supports them — fake small caps are instantly visible.",
  "Hang punctuation in pull quotes and display settings; optical alignment beats mathematical.",
  "A typeface has a voice: pick it for what it says when the reader isn't reading.",
] as const;

export const PAIRING_STRATEGIES = [
  { id: "same-family", rule: "One superfamily, contrast via weight/width — safest, most systematic" },
  { id: "historical-contrast", rule: "Pair faces from different centuries (e.g. Caslon + Futura) for productive tension" },
  { id: "role-split", rule: "Display face for headlines only; invisible workhorse for text — the display face carries the brand" },
  { id: "single-axis", rule: "Match one structural trait (x-height, aperture) while contrasting everything else" },
] as const;
