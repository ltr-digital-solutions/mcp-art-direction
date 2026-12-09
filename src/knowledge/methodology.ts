/**
 * Studio methodology — distilled working principles from professional
 * practice (Pentagram, Wolff Olins, Sagmeister & Walsh, Studio Dumbar,
 * editorial direction traditions). Applied as process gates, not slogans.
 */

export const CREATIVE_PROCESS = [
  {
    stage: "1. Immersion",
    actions: [
      "Extract the brand's specific truth: what is literally, verifiably different about it?",
      "Map the audience's visual literacy: what codes do they already read fluently?",
      "Audit the category: collect competitor visuals and identify the category cliché to break",
    ],
  },
  {
    stage: "2. Territory",
    actions: [
      "Define 3 divergent conceptual territories — different answers, not different styles of the same answer",
      "Each territory names what it believes, who it's for, and what it refuses to be",
      "Kill any territory whose idea can be expressed only with stock imagery",
    ],
  },
  {
    stage: "3. Direction",
    actions: [
      "Commit each direction to a documented system: grid, palette logic, type voice, image language, motion/static behaviour",
      "Write the 'never' list: explicit anti-patterns for this direction",
      "Anchor to design lineage (a movement, a craft method) so choices are defensible",
    ],
  },
  {
    stage: "4. Craft",
    actions: [
      "Set real typography — never delegate letterforms to image models",
      "Apply the negative-space and element budgets from the direction",
      "Check at three scales: thumbnail (feed), full view, and billboard distance",
    ],
  },
  {
    stage: "5. Critique",
    actions: [
      "Score against the rubric; a piece under 70/100 gets revised, not shipped",
      "Run the AI-tell checklist against the actual output, not the intention",
      "Compare against previous pieces for the same brand — repetition of structure is failure even when colors change",
    ],
  },
] as const;

export const AUDIENCE_CODES = {
  "mass-consumer": "Fast legibility, familiar codes broken slightly, warmth over coolness",
  "design-literate": "Rewards restraint and references; penalizes effort visible as effort",
  "youth-culture": "Detects borrowed authenticity instantly; vernacular and imperfection signal real",
  "b2b-professional": "Clarity and evidence; design quality signals competence, decoration signals waste",
  "luxury": "Scarcity of elements = scarcity of product; nothing shouts",
  "institutional": "Legibility as ethics; systems over statements",
} as const;

export const PIECE_CONSTRAINTS: Record<string, string[]> = {
  logo: [
    "Must survive: 16px favicon, single-color, reversed, embroidery",
    "A logo is identified, not read — favor one memorable gesture over description",
    "Test in the competitor row: it must be recognizable from the shoulder",
  ],
  poster: [
    "3-second rule: concept lands at 3m distance in 3 seconds",
    "Headline ≤ 7 words; the image does the rest or the headline does it alone",
    "One idea per poster — a campaign is a series, not a collage",
  ],
  "social-post": [
    "Designed at 30mm on a phone held at arm's length — test the thumbnail first",
    "First carousel slide is a promise; last slide is the payoff",
    "Text in image ≤ 20% of pixels; platform crop safe zones respected",
  ],
  banner: [
    "Read in under 2 seconds; logo, one message, one action",
    "Safe margins ≥10% for platform overlays",
  ],
  infographic: [
    "The insight is the design — decoration obscures data",
    "Reading order must work without arrows",
    "Every unit is honest: no truncated axes, no proportional lies",
  ],
  cover: [
    "Works as a 60px thumbnail AND as a full page",
    "Series logic: what stays constant vs. what varies issue to issue",
  ],
  illustration: [
    "The idea survives the style: describe the piece in one sentence; if it's only 'it looks nice', restart",
    "Limit the shape library; a consistent set of 5 shapes reads as a language",
  ],
  creative: [
    "Fix the channel, format and viewing distance before designing — constraints come from where the piece lives",
    "One idea per piece; if it needs a paragraph to explain, it is two pieces",
    "Decide what is real typography and what is image before any generation",
  ],
};
