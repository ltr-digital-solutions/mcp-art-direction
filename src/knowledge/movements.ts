/**
 * Design movements and visual languages — curated references used to ground
 * art directions in real design lineage rather than generic AI aesthetics.
 */

export interface Movement {
  id: string;
  name: string;
  period: string;
  principles: string[];
  paletteHints: string[];
  typeHints: string[];
  compositionHints: string[];
  bestFor: string[];
  avoidFor: string[];
}

export const MOVEMENTS: Movement[] = [
  {
    id: "swiss-international",
    name: "Swiss International Style",
    period: "1950s–1970s",
    principles: [
      "Mathematical grid as the skeleton of every decision",
      "Asymmetric layouts with strong negative space",
      "Objective photography over illustration",
      "Flush-left, ragged-right text; no decoration without function",
      "Content determines form, never the reverse",
    ],
    paletteHints: ["#E2001A", "#111111", "#FFFFFF", "#0033A0", "#F5F5F0"],
    typeHints: ["grotesque sans (Helvetica/Akzidenz lineage)", "single family, weight contrast only"],
    compositionHints: ["12-column grid", "large whitespace zones", "diagonal tension via image cropping"],
    bestFor: ["corporate identity", "editorial", "infographics", "institutional posters"],
    avoidFor: ["playful children's brands", "ornate luxury"],
  },
  {
    id: "bauhaus",
    name: "Bauhaus",
    period: "1919–1933",
    principles: [
      "Geometry as universal language: circle, triangle, square",
      "Primary colors tied to primary shapes",
      "Unity of art, craft and technology",
      "Typography as image — letterforms as compositional mass",
    ],
    paletteHints: ["#D33F2E", "#F2B705", "#1D4E9E", "#111111", "#F4F1EA"],
    typeHints: ["geometric sans", "lowercase-only settings", "experimental letterform construction"],
    compositionHints: ["diagonals and circles cutting the frame", "shape-countershape play", "flat planes"],
    bestFor: ["cultural posters", "brand marks", "exhibition graphics"],
    avoidFor: ["soft wellness branding", "photoreal campaigns"],
  },
  {
    id: "brutalist-editorial",
    name: "Neo-Brutalism (editorial)",
    period: "2010s–present",
    principles: [
      "Expose the structure: visible grids, raw rules, default-looking elements used deliberately",
      "High contrast black/white with one aggressive accent",
      "Anti-polish as a stance: honesty over decoration",
      "Type as architecture — oversized, cropped, stacked",
    ],
    paletteHints: ["#000000", "#FFFFFF", "#FF3D00", "#C0FF33"],
    typeHints: ["monospace + condensed grotesque contrast", "extreme scale jumps (3–10x)"],
    compositionHints: ["hairline rules", "index-like annotations", "deliberate crowding vs. voids"],
    bestFor: ["fashion", "music", "independent publishing", "tech-adjacent brands"],
    avoidFor: ["conservative finance", "healthcare"],
  },
  {
    id: "swiss-punk-new-wave",
    name: "New Wave / Swiss Punk",
    period: "1970s–1980s",
    principles: [
      "Break the grid visibly — rotate, collide, layer",
      "Multiply type sizes and angles within one composition",
      "Texture from overprinting, photocopy, moiré",
    ],
    paletteHints: ["#FF0092", "#00B3A4", "#FFE800", "#111111"],
    typeHints: ["mixed sans weights at angles", "layered and overprinted type"],
    compositionHints: ["layered transparencies", "off-axis elements", "controlled chaos"],
    bestFor: ["music posters", "youth culture", "event graphics"],
    avoidFor: ["legal, medical, institutional"],
  },
  {
    id: "japanese-minimal",
    name: "Japanese Minimalism (Ma)",
    period: "continuous tradition",
    principles: [
      "Ma — emptiness as active compositional material",
      "Asymmetry balanced by counterweight, not mirroring",
      "One focal idea per surface; remove until it breaks",
      "Tactile paper/ink sensibility even in digital",
    ],
    paletteHints: ["#F7F4ED", "#1A1A1A", "#B3352C", "#8A9A5B"],
    typeHints: ["generous tracking", "vertical text accents", "small type as texture"],
    compositionHints: ["60–80% negative space", "off-center focal point", "single small color incident"],
    bestFor: ["premium brands", "packaging", "cultural institutions"],
    avoidFor: ["discount retail", "dense infographics"],
  },
  {
    id: "psychedelic-vernacular",
    name: "Psychedelic & Vernacular Lettering",
    period: "1960s / continuous folk tradition",
    principles: [
      "Hand-drawn letterforms that fill their container",
      "Color vibration through near-complements",
      "Density and ornament as identity, not decoration",
    ],
    paletteHints: ["#FF6B35", "#7B2CBF", "#FFB800", "#0FA3B1"],
    typeHints: ["custom hand lettering only — no font shortcuts", "warped baselines"],
    compositionHints: ["edge-to-edge filling", "nested figures", "symmetry broken by detail"],
    bestFor: ["music", "food/beverage", "local culture brands"],
    avoidFor: ["corporate, tech, finance"],
  },
  {
    id: "mid-century-modern",
    name: "Mid-Century Modern / Atomic",
    period: "1945–1965",
    principles: [
      "Optimistic geometry: boomerangs, starbursts, organic blobs",
      "Reduced illustration — figures built from 3–5 shapes",
      "Warm paper-tone backgrounds",
    ],
    paletteHints: ["#E4572E", "#17A398", "#F2A104", "#FFF8E7", "#3B2E2A"],
    typeHints: ["geometric sans + casual script accents"],
    compositionHints: ["flat shapes with grain", "modular repeating elements"],
    bestFor: ["food, hospitality, lifestyle brands", "packaging"],
    avoidFor: ["hard-tech, medical"],
  },
  {
    id: "contemporary-kinetic",
    name: "Contemporary Kinetic / Variable Type",
    period: "2020s",
    principles: [
      "Type treated as a living system — weight/width axes as expressive range",
      "Frames imply motion between states",
      "3D and 2D mixed without rendering clichés",
    ],
    paletteHints: ["restrained duotone + one signal color"],
    typeHints: ["variable fonts, extreme width contrast (compressed vs extended)"],
    compositionHints: ["implied sequence", "cropped motion blur used sparingly"],
    bestFor: ["tech, sport, culture-forward brands"],
    avoidFor: ["heritage brands"],
  },
  {
    id: "classical-editorial",
    name: "Classical Editorial / Book Typography",
    period: "Renaissance → present",
    principles: [
      "Van de Graaf / Villard proportions for page construction",
      "Serif text faces with true italics and small caps",
      "Restraint: 2 typefaces, 3 sizes, perfect spacing",
    ],
    paletteHints: ["#F6F1E7", "#1C1B1A", "#8C1F28"],
    typeHints: ["old-style serif (Garamond lineage)", "letterspaced caps for titles"],
    compositionHints: ["canon margins", "folio and running heads as furniture", "rule lines"],
    bestFor: ["luxury, wine, cultural publishing", "annual reports"],
    avoidFor: ["social-first fast content"],
  },
];

export function findMovements(query?: string): Movement[] {
  if (!query) return MOVEMENTS;
  const q = query.toLowerCase();
  return MOVEMENTS.filter(
    (m) =>
      m.name.toLowerCase().includes(q) ||
      m.bestFor.some((b) => b.toLowerCase().includes(q)) ||
      m.principles.some((p) => p.toLowerCase().includes(q)),
  );
}
