/**
 * Programmatic SVG renderer — for pieces where type precision and layout
 * control matter more than generative imagery (logos, posters, social
 * frames, banners, simple infographics). Output is production SVG.
 */

import type { ColorHex } from "../knowledge/index.js";

export interface SvgSpec {
  pieceType: "logo" | "poster" | "social" | "banner" | "infographic";
  width?: number;
  height?: number;
  palette: ColorHex[];
  headline?: string;
  subline?: string;
  brandName?: string;
  markStyle?: "dot" | "bar" | "monogram" | "frame";
  alignment?: "left" | "center";
  displayFont?: string;
  textFont?: string;
  data?: { label: string; value: number }[]; // infographic bars
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function col(p: ColorHex[], role: string, fb: string): string {
  return p.find((c) => c.role === role)?.hex ?? fb;
}

function mark(style: SvgSpec["markStyle"], x: number, y: number, size: number, ink: string, signal: string, name: string): string {
  switch (style) {
    case "bar":
      return `<rect x="${x}" y="${y}" width="${size * 0.18}" height="${size}" fill="${signal}"/><rect x="${x + size * 0.3}" y="${y + size * 0.35}" width="${size * 0.18}" height="${size * 0.65}" fill="${ink}"/>`;
    case "monogram":
      return `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="none" stroke="${ink}" stroke-width="${size * 0.06}"/><text x="${x + size / 2}" y="${y + size * 0.72}" font-size="${size * 0.55}" text-anchor="middle" fill="${signal}" font-weight="700">${esc(name.slice(0, 1).toUpperCase())}</text>`;
    case "frame":
      return `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="none" stroke="${ink}" stroke-width="${size * 0.08}"/><circle cx="${x + size / 2}" cy="${y + size / 2}" r="${size * 0.14}" fill="${signal}"/>`;
    case "dot":
    default:
      return `<circle cx="${x + size / 2}" cy="${y + size / 2}" r="${size / 2}" fill="${signal}"/>`;
  }
}

export function renderSvg(spec: SvgSpec): string {
  const surface = col(spec.palette, "surface", "#F5F2EC");
  const ink = col(spec.palette, "ink", "#141311");
  const signal = col(spec.palette, "signal", "#D33F2E");
  const display = spec.displayFont ?? "Helvetica, Arial, sans-serif";
  const text = spec.textFont ?? display;
  const align = spec.alignment ?? "left";
  const anchor = align === "center" ? "middle" : "start";
  const brand = spec.brandName ?? "BRAND";

  const dims: Record<string, [number, number]> = {
    logo: [512, 512],
    poster: [1240, 1754],       // A-series 1:√2
    social: [1080, 1080],
    banner: [1920, 640],
    infographic: [1080, 1350],
  };
  const [w, h] = [spec.width ?? dims[spec.pieceType][0], spec.height ?? dims[spec.pieceType][1]];
  const m = Math.round(Math.min(w, h) * 0.08); // margin
  const cx = align === "center" ? w / 2 : m;

  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`,
    `<rect width="${w}" height="${h}" fill="${surface}"/>`,
  ];

  if (spec.pieceType === "logo") {
    const size = Math.min(w, h) * 0.42;
    parts.push(mark(spec.markStyle ?? "dot", w / 2 - size / 2, h * 0.2, size, ink, signal, brand));
    parts.push(
      `<text x="${w / 2}" y="${h * 0.75}" font-family="${display}" font-size="${size * 0.28}" letter-spacing="${size * 0.05}" text-anchor="middle" fill="${ink}" font-weight="700">${esc(brand.toUpperCase())}</text>`,
    );
  } else if (spec.pieceType === "poster") {
    // Swiss asymmetric: rule line, mark top-right, headline low, ragged type block
    parts.push(`<rect x="${m}" y="${m}" width="${w - 2 * m}" height="2" fill="${ink}"/>`);
    parts.push(mark(spec.markStyle ?? "frame", w - m - 56, m + 28, 56, ink, signal, brand));
    const hs = Math.min(140, (w - 2 * m) / Math.max(4, (spec.headline ?? "Headline").length) * 1.6);
    parts.push(
      `<text x="${cx}" y="${h - m - Math.round(h * 0.18)}" font-family="${display}" font-size="${hs}" font-weight="800" fill="${ink}" text-anchor="${anchor}">${esc(spec.headline ?? "Headline")}</text>`,
      `<text x="${cx}" y="${h - m - Math.round(h * 0.18) + hs * 0.5}" font-family="${text}" font-size="${hs * 0.32}" fill="${ink}" text-anchor="${anchor}" opacity="0.75">${esc(spec.subline ?? "")}</text>`,
      `<text x="${m}" y="${h - m}" font-family="${text}" font-size="${Math.round(m * 0.32)}" fill="${ink}" letter-spacing="2" opacity="0.6">${esc(brand.toUpperCase())}</text>`,
    );
    // off-center signal incident
    parts.push(`<rect x="${Math.round(w * 0.62)}" y="${Math.round(h * 0.3)}" width="${Math.round(w * 0.08)}" height="${Math.round(w * 0.08)}" fill="${signal}"/>`);
  } else if (spec.pieceType === "social") {
    parts.push(`<rect x="${m}" y="${m}" width="${w - 2 * m}" height="${h - 2 * m}" fill="none" stroke="${ink}" stroke-width="3"/>`);
    const hs = Math.min(120, (w - 2 * m) / Math.max(4, (spec.headline ?? "Headline").length) * 1.7);
    parts.push(
      `<text x="${cx}" y="${h * 0.42}" font-family="${display}" font-size="${hs}" font-weight="800" fill="${ink}" text-anchor="${anchor}">${esc(spec.headline ?? "Headline")}</text>`,
      `<rect x="${cx === w / 2 ? w / 2 - 40 : m}" y="${h * 0.5}" width="80" height="10" fill="${signal}"/>`,
      `<text x="${cx}" y="${h * 0.58}" font-family="${text}" font-size="${hs * 0.38}" fill="${ink}" text-anchor="${anchor}" opacity="0.8">${esc(spec.subline ?? "")}</text>`,
      `<text x="${m}" y="${h - m * 0.6}" font-family="${text}" font-size="26" letter-spacing="3" fill="${ink}">${esc(brand.toUpperCase())}</text>`,
    );
  } else if (spec.pieceType === "banner") {
    const hs = h * 0.28;
    parts.push(
      mark(spec.markStyle ?? "dot", m, h / 2 - m * 0.6, m * 1.2, ink, signal, brand),
      `<text x="${m * 3.2}" y="${h / 2 - 10}" font-family="${display}" font-size="${hs}" font-weight="800" fill="${ink}">${esc(spec.headline ?? "Headline")}</text>`,
      `<text x="${m * 3.2}" y="${h / 2 + hs * 0.5}" font-family="${text}" font-size="${hs * 0.42}" fill="${ink}" opacity="0.75">${esc(spec.subline ?? "")}</text>`,
      `<rect x="${w - m - Math.round(w * 0.14)}" y="${h / 2 - h * 0.16}" width="${Math.round(w * 0.14)}" height="${h * 0.32}" fill="${signal}"/>`,
      `<text x="${w - m - Math.round(w * 0.07)}" y="${h / 2 + h * 0.045}" font-family="${text}" font-size="${hs * 0.4}" text-anchor="middle" fill="${surface}" font-weight="700">→</text>`,
    );
  } else if (spec.pieceType === "infographic") {
    const data = spec.data ?? [{ label: "A", value: 62 }, { label: "B", value: 38 }, { label: "C", value: 81 }];
    const max = Math.max(...data.map((d) => d.value));
    parts.push(`<text x="${cx}" y="${m + 40}" font-family="${display}" font-size="52" font-weight="800" fill="${ink}" text-anchor="${anchor}">${esc(spec.headline ?? "Insight")}</text>`);
    data.forEach((d, i) => {
      const y = m + 140 + i * 110;
      const bw = ((w - 2 * m - 120) * d.value) / max;
      parts.push(
        `<text x="${cx}" y="${y - 14}" font-family="${text}" font-size="26" fill="${ink}" text-anchor="${anchor}">${esc(d.label)}</text>`,
        `<rect x="${m}" y="${y}" width="${bw}" height="56" fill="${i === 0 ? signal : ink}"/>`,
        `<text x="${m + bw + 16}" y="${y + 38}" font-family="${text}" font-size="30" font-weight="700" fill="${ink}">${d.value}</text>`,
      );
    });
    parts.push(`<text x="${m}" y="${h - m * 0.5}" font-family="${text}" font-size="20" fill="${ink}" opacity="0.55">Source: ${esc(spec.subline ?? brand)}</text>`);
  }

  parts.push("</svg>");
  return parts.join("\n");
}
