/**
 * Composition systems: grids, Gestalt principles, hierarchy, semiotics.
 * Used by the directions engine to specify structure, not vibes.
 */

export const GRID_SYSTEMS = [
  {
    id: "van-de-graaf",
    name: "Van de Graaf canon",
    description: "Medieval book proportions; margins in 2:3:4:6 ratio for a 2:3 page",
    bestFor: ["editorial", "posters with classical intent"],
  },
  {
    id: "muller-brockmann",
    name: "Müller-Brockmann modular grid",
    description: "12–20 column grid; every element aligns to a module; baseline grid locks type",
    bestFor: ["posters", "infographics", "corporate systems"],
  },
  {
    id: "broken-grid",
    name: "Deliberately broken grid",
    description: "Grid established then violated at exactly 1–2 points; the violation carries the emphasis",
    bestFor: ["editorial features", "youth/culture campaigns"],
  },
  {
    id: "radial",
    name: "Radial / polar composition",
    description: "Elements orbit a center of gravity; strong for symbols and badges",
    bestFor: ["logos", "event posters", "covers"],
  },
  {
    id: "free-collage",
    name: "Structured collage",
    description: "Free placement constrained by alignment axes and a strict element budget",
    bestFor: ["social content", "editorial illustration", "fanzine aesthetics"],
  },
] as const;

export const GESTALT_PRINCIPLES = [
  { id: "figure-ground", name: "Figure/Ground", rule: "The viewer must resolve instantly what is figure and what is ground; ambiguity is a tool, not an accident" },
  { id: "proximity", name: "Proximity", rule: "Elements near each other are read as a group; spacing IS the information architecture" },
  { id: "similarity", name: "Similarity", rule: "Shared color/shape/size signals belonging; use it to encode categories without labels" },
  { id: "continuation", name: "Continuation", rule: "The eye follows lines and curves; align elements to create invisible rails that guide reading" },
  { id: "closure", name: "Closure", rule: "Implied shapes engage the viewer — a mark completed by the mind is remembered better" },
  { id: "common-fate", name: "Common fate", rule: "Elements moving/pointing the same way are one group; direction encodes relationship" },
  { id: "pragnanz", name: "Prägnanz (good form)", rule: "Perception prefers the simplest stable organization; every reduction improves recall" },
] as const;

export const HIERARCHY_RULES = [
  "One primary focal point per piece. If two things compete, neither wins.",
  "Scale ratio between primary and secondary type should be ≥ 2.5:1 or deliberately equal — never a timid 1.3:1.",
  "The entry point is usually top-left (Latin scripts) or where contrast is maximum — design for the first 400ms.",
  "Reading pattern by format: Z for loose layouts, F for dense text, single axis for posters.",
  "White space is the hierarchy tool that costs nothing: isolate the most important element.",
] as const;

export const SEMIOTICS_NOTES = [
  "Denotation vs connotation: a red circle denotes a shape; it connotes Japan, a record button, or a warning depending on context — map your audience's codes first.",
  "Anchorage (Barthes): text fixes the floating meaning of an image; in advertising the headline chooses which of the image's possible meanings survives.",
  "Cultural codes: color, gesture and symbol meanings are locale-specific (white = purity in the West, mourning in parts of Asia). Verify for target markets.",
  "Index > icon > symbol for authenticity: real traces (a wrinkled ticket, a stained recipe card) carry more truth than idealized icons.",
] as const;
