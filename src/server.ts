import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { analyzeBrief, type Brief } from "./engine/brief.js";
import { proposeDirections, type ArtDirection } from "./engine/directions.js";
import { craftPrompt, type ImageProviderId } from "./engine/promptCraft.js";
import { evaluateCreative } from "./engine/evaluate.js";
import { renderSvg } from "./engine/svg.js";
import { upsertBrand, getBrand, listBrands, recordGeneration, brandGenerations } from "./store/memory.js";
import { getProvider, PROVIDERS } from "./providers/image.js";
import * as KB from "./knowledge/index.js";

const json = (v: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(v, null, 2) }] });

const briefSchema = {
  brand: z.string().describe("Brand or project name"),
  brandDescription: z.string().optional(),
  pieceType: z.enum(["logo", "poster", "social-post", "banner", "infographic", "cover", "illustration", "creative"]),
  objective: z.string().describe("What the piece must achieve"),
  audience: z.enum(["mass-consumer", "design-literate", "youth-culture", "b2b-professional", "luxury", "institutional"]).optional(),
  categoryCliches: z.array(z.string()).optional().describe("Visual clichés of the category to avoid"),
  constraints: z.array(z.string()).optional(),
  brandPalette: z.array(z.string()).optional().describe("Existing brand colors (hex)"),
};

const paletteSchema = z.array(z.object({ hex: z.string(), role: z.string(), note: z.string() }));

export function createServer(): McpServer {
  const server = new McpServer({ name: "mcp-art-direction", version: "0.1.0" });

  server.registerTool("analyze_brief", {
    description:
      "Analyze a creative brief before designing. Returns mandatory constraints, the audience's visual codes, the category cliché to break, decision questions and relevant AI-tells to avoid.",
    inputSchema: briefSchema,
  }, (input) => json(analyzeBrief(input as Brief)));

  server.registerTool("propose_directions", {
    description:
      "Generate divergent art directions for a brief. Each direction is a documented system (concept, movement anchor, grid, palette, typography, image language, never-list) — not a style skin.",
    inputSchema: { ...briefSchema, count: z.number().min(1).max(4).default(3) },
  }, async (input) => {
    const { count, ...brief } = input;
    return json(proposeDirections(brief as Brief, count));
  });

  server.registerTool("craft_image_prompt", {
    description:
      "Turn an art direction into a provider-tuned image-generation prompt with explicit anti-AI-tell constraints. Typography is never delegated to the image model.",
    inputSchema: {
      direction: z.object({
        id: z.string(), name: z.string(), concept: z.string(), believes: z.string(), refuses: z.string(),
        movementAnchor: z.string(), grid: z.string(), palette: paletteSchema, paletteRationale: z.string(),
        typography: z.object({ display: z.string(), text: z.string(), rules: z.array(z.string()) }),
        composition: z.array(z.string()), imageLanguage: z.string(), neverList: z.array(z.string()),
      }),
      subject: z.string().describe("What the image depicts — concrete, specific, tied to the brand truth"),
      provider: z.enum(["generic", "openai", "midjourney", "flux", "ideogram"]).default("generic"),
    },
  }, ({ direction, subject, provider }) => json(craftPrompt(direction as ArtDirection, provider as ImageProviderId, subject)));

  server.registerTool("render_svg", {
    description:
      "Render a production SVG programmatically (logo, poster, social post, banner, infographic) using the direction's palette and real typography. Use this when type precision matters or to compose over generated imagery.",
    inputSchema: {
      pieceType: z.enum(["logo", "poster", "social", "banner", "infographic"]),
      palette: paletteSchema,
      headline: z.string().optional(),
      subline: z.string().optional(),
      brandName: z.string().optional(),
      markStyle: z.enum(["dot", "bar", "monogram", "frame"]).optional(),
      alignment: z.enum(["left", "center"]).optional(),
      displayFont: z.string().optional(),
      textFont: z.string().optional(),
      data: z.array(z.object({ label: z.string(), value: z.number() })).optional(),
    },
  }, (spec) => ({ content: [{ type: "text", text: renderSvg(spec as never) }] }));

  server.registerTool("evaluate_creative", {
    description:
      "Critically evaluate a produced creative (describe it or paste its spec). Scores against a studio rubric, detects AI-tell patterns, warns about similarity to previous pieces for the same brand, and returns revision actions.",
    inputSchema: {
      description: z.string().describe("Honest description of the produced piece (composition, palette, typography, imagery)"),
      briefObjective: z.string().optional(),
      brand: z.string().optional().describe("If set, compares with recorded generations for this brand and records the result"),
    },
  }, ({ description, briefObjective, brand }) => {
    const prev = brand ? brandGenerations(brand).map((g) => g.descriptor) : [];
    const result = evaluateCreative({ description, briefObjective, previousDescriptors: prev });
    if (brand) recordGeneration({ brand, pieceType: "evaluated", descriptor: description, palette: [], score: result.totalScore });
    return json(result);
  });

  server.registerTool("brand_memory", {
    description:
      "Persist and retrieve brand visual identity: palette, type system, voice, never-list, and generation history. Keeps a brand coherent across pieces and detects visual repetition.",
    inputSchema: {
      action: z.enum(["save", "get", "list", "history"]),
      name: z.string(),
      description: z.string().optional(),
      palette: z.array(z.string()).optional(),
      displayFont: z.string().optional(),
      textFont: z.string().optional(),
      voice: z.string().optional(),
      neverList: z.array(z.string()).optional(),
    },
  }, (input) => {
    switch (input.action) {
      case "save":
        return json(upsertBrand({
          name: input.name, description: input.description, palette: input.palette ?? [],
          typography: { display: input.displayFont, text: input.textFont },
          voice: input.voice, neverList: input.neverList ?? [],
        }));
      case "get": {
        const b = getBrand(input.name);
        return json(b ?? { error: `No profile for '${input.name}'` });
      }
      case "list": return json(listBrands());
      case "history": return json(brandGenerations(input.name));
    }
  });

  server.registerTool("knowledge_lookup", {
    description:
      "Query the design knowledge base: movements, grids, Gestalt, typography classes/pairings, color theory, studio methodology, AI-tell catalogue.",
    inputSchema: {
      domain: z.enum(["movements", "grids", "gestalt", "hierarchy", "semiotics", "typography", "color", "methodology", "ai-tells", "all"]),
      query: z.string().optional(),
    },
  }, ({ domain, query }) => {
    const data: Record<string, unknown> = {
      movements: KB.findMovements(query),
      grids: KB.GRID_SYSTEMS, gestalt: KB.GESTALT_PRINCIPLES, hierarchy: KB.HIERARCHY_RULES,
      semiotics: KB.SEMIOTICS_NOTES, typography: { classes: KB.TYPE_CLASSES, rules: KB.TYPE_RULES, pairing: KB.PAIRING_STRATEGIES },
      color: { psychology: KB.COLOR_PSYCHOLOGY, contrast: KB.CONTRAST_RULES },
      methodology: { process: KB.CREATIVE_PROCESS, audienceCodes: KB.AUDIENCE_CODES, pieceConstraints: KB.PIECE_CONSTRAINTS },
      "ai-tells": KB.AI_TELLS,
    };
    return json(domain === "all" ? data : data[domain]);
  });

  server.registerTool("generate_image", {
    description:
      "Dispatch image generation to a configured provider. Works only if a provider key is set (OPENAI_API_KEY). Otherwise returns the crafted prompt so the client can generate with its own image tool.",
    inputSchema: {
      prompt: z.string(),
      provider: z.enum(["openai"]).optional(),
      size: z.enum(["1024x1024", "1536x1024", "1024x1536"]).optional(),
    },
  }, async ({ prompt, provider, size }) => {
    const p = getProvider(provider);
    if (!p) {
      return json({
        error: "No image provider configured",
        availableProviders: PROVIDERS.map((x) => ({ id: x.id, configured: x.available() })),
        fallback: "Use craft_image_prompt output with the client's own image tool (ChatGPT image, Midjourney, Flux, ...)",
        prompt,
      });
    }
    const out = await p.generate(prompt, { size });
    return json({ provider: p.id, ...out });
  });

  return server;
}
