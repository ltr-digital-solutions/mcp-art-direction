/**
 * Color theory + palette generation. Palettes are generated programmatically
 * (HSL math) and documented with rationale — never "a nice gradient".
 */

export interface ColorHex { hex: string; role: string; note: string }

function hsl(h: number, s: number, l: number): string {
  s /= 100; l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const to = (x: number) => Math.round(x * 255).toString(16).padStart(2, "0");
  return `#${to(f(0))}${to(f(8))}${to(f(4))}`.toUpperCase();
}

export function hexToHsl(hex: string): [number, number, number] {
  const m = /^#?(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(hex.trim())
    ? hex.trim().replace("#", "")
    : (() => { throw new Error(`Invalid hex color: ${hex}`); })();
  const full = m.length === 3 ? [...m].map((c) => c + c).join("") : m;
  const r = parseInt(full.slice(0, 2), 16) / 255, g = parseInt(full.slice(2, 4), 16) / 255, b = parseInt(full.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l * 100];
  const d = max - min;
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (max === r) h = ((g - b) / d) % 6; else if (max === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s * 100, l * 100];
}

export type Harmony = "complementary" | "analogous" | "triadic" | "split-complementary" | "monochromatic" | "duotone";

/**
 * Build a working palette from a seed hue. Structure follows studio practice:
 * dominant surface / ink / one signal accent / support neutrals.
 */
export function buildPalette(seedHue: number, harmony: Harmony, opts: { muted?: boolean; dark?: boolean } = {}): ColorHex[] {
  const sat = opts.muted ? 35 : 70;
  const bgL = opts.dark ? 10 : 96, inkL = opts.dark ? 92 : 12;
  const hues: number[] = (() => {
    switch (harmony) {
      case "complementary": return [seedHue, (seedHue + 180) % 360];
      case "analogous": return [seedHue, (seedHue + 30) % 360, (seedHue + 330) % 360];
      case "triadic": return [seedHue, (seedHue + 120) % 360, (seedHue + 240) % 360];
      case "split-complementary": return [seedHue, (seedHue + 150) % 360, (seedHue + 210) % 360];
      case "monochromatic": return [seedHue];
      case "duotone": return [seedHue, (seedHue + 180) % 360];
    }
  })();
  const out: ColorHex[] = [
    { hex: hsl(seedHue, opts.muted ? 8 : 5, bgL), role: "surface", note: "dominant background — restraint is the brand" },
    { hex: hsl(seedHue, 12, inkL), role: "ink", note: "text and structure" },
    { hex: hsl(hues[1] ?? seedHue, sat, 50), role: "signal", note: "one accent, used ≤10% of surface — it must mean something" },
  ];
  if (hues[2] !== undefined) out.push({ hex: hsl(hues[2], Math.max(15, sat - 25), 60), role: "support", note: "secondary accent for coding categories" });
  out.push({ hex: hsl(seedHue, 10, opts.dark ? 30 : 70), role: "neutral", note: "dividers, secondary text, quiet zones" });
  return out;
}

export const COLOR_PSYCHOLOGY = [
  "Red: appetite, urgency, danger. Saturates fast — use as incident, not field, unless the brand IS red (Coca-Cola).",
  "Blue: trust/institutional default — precisely why it's the most generic choice. If using blue, specify WHICH blue and why.",
  "Yellow: visibility and optimism; fatigues at scale. Strongest as small signal on dark ground.",
  "Green: now split between 'eco' (muted sage) and 'terminal' (electric) — the two greens contradict each other; pick a side.",
  "Black/white with one color reads 'designed'; full-color reads 'decorated'.",
  "Perceived value rises as palette shrinks: luxury = 2–3 colors; mass market tolerates more.",
] as const;

export const CONTRAST_RULES = [
  "WCAG: body text ≥4.5:1, large display text ≥3:1 against its ground.",
  "Contrast hierarchy beats color hierarchy: a dull high-contrast element wins over a saturated low-contrast one.",
  "Simultaneous contrast: a color is only itself next to another — always specify the pairing, never the swatch alone.",
] as const;
