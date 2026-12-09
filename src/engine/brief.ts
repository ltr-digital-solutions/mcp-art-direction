import { AUDIENCE_CODES, PIECE_CONSTRAINTS, CREATIVE_PROCESS, AI_TELLS } from "../knowledge/index.js";

export interface Brief {
  brand: string;
  brandDescription?: string;
  pieceType: string;
  objective: string;
  audience?: string;
  categoryCliches?: string[];
  constraints?: string[];
  brandPalette?: string[];
}

export interface BriefAnalysis {
  summary: string;
  mandatoryConstraints: string[];
  audienceCode: string;
  categoryClicheToBreak: string;
  decisionQuestions: string[];
  relevantAiTells: string[];
  processReminder: string[];
}

export function analyzeBrief(b: Brief): BriefAnalysis {
  const audience = (b.audience ?? "mass-consumer") as keyof typeof AUDIENCE_CODES;
  const constraints = PIECE_CONSTRAINTS[b.pieceType] ?? PIECE_CONSTRAINTS["poster"] ?? [];
  const cliches =
    b.categoryCliches?.length
      ? b.categoryCliches
      : ["the category default look — identify it from 3 competitor references before proposing anything"];

  const tellsForPiece =
    b.pieceType === "logo" || b.pieceType === "banner" || b.pieceType === "infographic"
      ? ["generic-type", "floating-shapes", "plastic-3d", "stock-concept", "purple-blue-gradient", "centered-hero"]
      : AI_TELLS.map((t) => t.id);

  return {
    summary: `${b.pieceType} for ${b.brand}: ${b.objective}`,
    mandatoryConstraints: [...constraints, ...(b.constraints ?? [])],
    audienceCode: AUDIENCE_CODES[audience] ?? AUDIENCE_CODES["mass-consumer"],
    categoryClicheToBreak: cliches.join("; "),
    decisionQuestions: [
      `What is literally, verifiably different about ${b.brand}? (If nothing: the piece is a commodity; say so.)`,
      "What should the viewer think/feel/do in the first 3 seconds?",
      "Which single idea survives if 80% of the design is removed?",
      "What does this piece refuse to look like?",
    ],
    relevantAiTells: tellsForPiece,
    processReminder: CREATIVE_PROCESS.map((s) => s.stage),
  };
}
