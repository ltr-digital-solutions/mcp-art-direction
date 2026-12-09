/**
 * AI-tell catalogue: recurring visual patterns of generative models that make
 * work look "AI-generated". Every direction must explicitly reject relevant
 * tells, and evaluation scores against this list.
 */

export interface AiTell {
  id: string;
  category: "color" | "light" | "composition" | "texture" | "typography" | "content";
  pattern: string;
  whyItHappens: string;
  countermeasure: string;
}

export const AI_TELLS: AiTell[] = [
  {
    id: "purple-blue-gradient",
    category: "color",
    pattern: "Purple→blue or teal→purple gradients as the default 'tech' palette",
    whyItHappens: "Overrepresented in training data tagged 'futuristic/digital'",
    countermeasure:
      "Commit to a specific, opinionated palette (e.g. Pantone-like named colors) with a documented rationale; if a gradient is used, make it material (duotone print, split-fountain) not atmospheric",
  },
  {
    id: "volumetric-glow",
    category: "light",
    pattern: "Volumetric light, god rays, neon rim glow, lens bloom on everything",
    whyItHappens: "Models associate 'high quality' with cinematic lighting tags",
    countermeasure:
      "Specify flat/graphic lighting or a single named lighting reference (e.g. 'overcast daylight', 'scanner flatness'); forbid bloom and atmosphere effects",
  },
  {
    id: "centered-hero",
    category: "composition",
    pattern: "Perfectly centered subject, symmetric framing, hero-object-floating-in-void",
    whyItHappens: "Portrait/product bias in training corpora",
    countermeasure:
      "Force an off-center grid position, asymmetric margin ratios (e.g. 1:2.4), or cropped framing where the subject exits the frame",
  },
  {
    id: "floating-shapes",
    category: "content",
    pattern: "Decorative floating spheres/cubes/blobs, isometric shapes, abstract 'data' particles",
    whyItHappens: "Stock 3D render aesthetics dominate 'abstract background' data",
    countermeasure:
      "Every element must earn its place: it represents something, structures space, or is removed. Replace decorative 3D with flat shape systems or real material textures",
  },
  {
    id: "plastic-3d",
    category: "texture",
    pattern: "Glossy clay-render 3D objects, inflatable balloon letters, smooth CGI mascot look",
    whyItHappens: "Corporate Memphis and render-farm stock imagery in training",
    countermeasure:
      "Choose a craft reference: risograph grain, silkscreen ink, letterpress deboss, paper collage — a real production method with its imperfections",
  },
  {
    id: "skin-porcelain",
    category: "texture",
    pattern: "Airbrushed porcelain skin, uncanny smooth faces, same-model features",
    whyItHappens: "Beauty-retouched photography bias",
    countermeasure:
      "Specify documentary/editorial photographic language: natural skin texture, specific film stock (e.g. Portra 400), real casting descriptors, environment detail",
  },
  {
    id: "generic-type",
    category: "typography",
    pattern: "Deformed pseudo-letterforms, generic geometric sans, text rendered as decoration",
    whyItHappens: "Diffusion models cannot compose letterforms reliably",
    countermeasure:
      "Never rely on the image model for typography. Generate the image type-free and set real type in SVG/compositing, or use a type-capable model (Ideogram-class) with exact quoted text and a named typeface direction",
  },
  {
    id: "everything-new",
    category: "content",
    pattern: "Pristine objects, showroom lighting, no wear, no context",
    whyItHappens: "Product-render bias",
    countermeasure:
      "Add believable wear and context: fingerprints, weathering, real environments, imperfect props — specificity defeats genericness",
  },
  {
    id: "maximal-detail",
    category: "composition",
    pattern: "Every zone filled with detail, no visual rest, 'more is more'",
    whyItHappens: "Models optimize for density of features",
    countermeasure:
      "Enforce a negative-space budget (e.g. 'at least 45% of the surface is empty/flat') and a single focal point",
  },
  {
    id: "stock-concept",
    category: "content",
    pattern: "Handshake/lightbulb/rocket/globe metaphors; literal 'concept = object' illustration",
    whyItHappens: "Stock-photo semantic shortcuts",
    countermeasure:
      "Ban first-idea metaphors. Derive imagery from the brand's specific truth (process, material, place, people) or use typographic/structural concepts instead",
  },
  {
    id: "warm-orange-teal",
    category: "color",
    pattern: "Orange-teal cinematic grading, golden-hour warmth on all imagery",
    whyItHappens: "Cinematic LUT prevalence in training",
    countermeasure:
      "Grade deliberately: pick one documented photographic reference or a print-like flat color treatment; avoid universal 'golden hour'",
  },
  {
    id: "meaningless-texture",
    category: "texture",
    pattern: "Grain, glassmorphism, noise overlays applied as style rather than material",
    whyItHappens: "Surface detail reads as 'quality' to the model",
    countermeasure:
      "Texture must correspond to a real substrate (specific paper, ink, fabric) stated in the direction; otherwise remove it",
  },
];

export const EVALUATION_RUBRIC = [
  { id: "concept", weight: 25, question: "Is there a single, defensible idea — not a style, an idea?" },
  { id: "originality", weight: 20, question: "Would a design studio recognize this as theirs, or as generic AI output?" },
  { id: "hierarchy", weight: 15, question: "Does the eye land where intended first? Is there one focal point?" },
  { id: "craft", weight: 15, question: "Are spacing, typography, color and finish resolved to production quality?" },
  { id: "appropriateness", weight: 15, question: "Does it serve the audience, channel and objective of the brief?" },
  { id: "coherence", weight: 10, question: "Is it consistent with the brand's visual system and previous pieces?" },
] as const;
