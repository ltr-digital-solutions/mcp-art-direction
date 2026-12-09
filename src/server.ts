import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { analyzeBrief, type Brief } from "./engine/brief.js";
import { proposeDirections, type ArtDirection } from "./engine/directions.js";
import { craftPrompt, type ImageProviderId } from "./engine/promptCraft.js";
import { evaluateCreative } from "./engine/evaluate.js";
import { BrandStore } from "./store/memory.js";
import * as KB from "./knowledge/index.js";
import { VERSION } from "./version.js";

const json = (v: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(v, null, 2) }] });
const fail = (message: string) => ({ content: [{ type: "text" as const, text: message }], isError: true });

const short = () => z.string().max(200);
const medium = () => z.string().max(2000);
const hex = z.string().regex(/^#(?:[0-9a-fA-F]{3}){1,2}$/, "hex color like #1A2B3C");

const briefSchema = {
  brand: short().min(1).describe("Brand or project name"),
  brandDescription: medium().optional(),
  pieceType: z.enum(["logo", "poster", "social-post", "banner", "infographic", "cover", "illustration", "creative"]),
  objective: medium().min(1).describe("What the piece must achieve"),
  audience: z.enum(["mass-consumer", "design-literate", "youth-culture", "b2b-professional", "luxury", "institutional"]).optional(),
  categoryCliches: z.array(medium()).max(20).optional().describe("Visual clichés of the category to avoid"),
  constraints: z.array(medium()).max(20).optional(),
  brandPalette: z.array(hex).max(12).optional().describe("Existing brand colors (hex)"),
};

const paletteSchema = z.array(
  z.object({ hex, role: short().min(1), note: medium() }),
).min(1).max(12);

const RO = { readOnlyHint: true, idempotentHint: true, openWorldHint: false } as const;

function filterByQuery(value: unknown, q: string): unknown {
  if (Array.isArray(value)) {
    return value.filter((item) => JSON.stringify(item).toLowerCase().includes(q));
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (Array.isArray(v) || (v && typeof v === "object")) {
        const f = filterByQuery(v, q);
        const empty = Array.isArray(f) ? f.length === 0 : Object.keys(f as object).length === 0;
        if (!empty || k.toLowerCase().includes(q)) out[k] = f;
      } else if (k.toLowerCase().includes(q) || JSON.stringify(v).toLowerCase().includes(q)) {
        out[k] = v;
      }
    }
    return out;
  }
  return value;
}

export function createServer(opts: {
  store: BrandStore | null;
}): McpServer {
  const { store } = opts;
  const server = new McpServer({ name: "mcp-art-direction", version: VERSION });

  server.registerTool("analyze_brief", {
    title: "Analyze creative brief",
    description:
      "Analyze a creative brief before designing. Returns mandatory constraints, the audience's visual codes, the category cliché to break, decision questions and relevant AI-tells to avoid.",
    inputSchema: briefSchema,
    annotations: RO,
  }, (input) => json(analyzeBrief(input as Brief)));

  server.registerTool("propose_directions", {
    title: "Propose art directions",
    description:
      "Generate divergent art directions for a brief. Each direction is a documented system (concept, movement anchor, grid, palette, typography, image language, never-list) — not a style skin.",
    inputSchema: { ...briefSchema, count: z.number().int().min(1).max(4).default(3) },
    annotations: RO,
  }, (input) => {
    const { count, ...brief } = input;
    return json(proposeDirections(brief as Brief, count));
  });

  server.registerTool("craft_image_prompt", {
    title: "Craft image prompt",
    description:
      "Turn an art direction into a provider-tuned image-generation prompt with explicit anti-AI-tell constraints. Typography is never delegated to the image model.",
    inputSchema: {
      direction: z.object({
        id: short(), name: short().min(1), concept: medium().min(1), believes: medium(), refuses: medium(),
        movementAnchor: medium(), grid: medium(), palette: paletteSchema, paletteRationale: medium(),
        typography: z.object({ display: short().min(1), text: short().min(1), rules: z.array(medium()).max(20) }),
        composition: z.array(medium()).min(1).max(20), imageLanguage: medium(), neverList: z.array(medium()).max(30),
      }),
      subject: medium().min(1).describe("What the image depicts — concrete, specific, tied to the brand truth"),
      provider: z.enum(["generic", "openai", "midjourney", "flux", "ideogram"]).default("generic"),
    },
    annotations: RO,
  }, ({ direction, subject, provider }) => json(craftPrompt(direction as ArtDirection, provider as ImageProviderId, subject)));

  server.registerTool("evaluate_creative", {
    title: "Evaluate creative",
    description:
      "Critically evaluate a produced creative (describe it or paste its spec). Scores against a studio rubric, detects AI-tell patterns, warns about similarity to previous pieces for the same brand, and returns revision actions.",
    inputSchema: {
      description: z.string().min(1).max(8000).describe("Honest description of the produced piece (composition, palette, typography, imagery)"),
      briefObjective: medium().optional(),
      brand: short().optional().describe("If set, compares with recorded generations for this brand and records the result"),
    },
    annotations: { readOnlyHint: false, idempotentHint: true, openWorldHint: false },
  }, ({ description, briefObjective, brand }) => {
    try {
      const prev = brand && store ? store.brandGenerations(brand).map((g) => g.descriptor) : [];
      const kept = prev.filter((d) => d.trim() !== description.trim());
      const result = evaluateCreative({ description, briefObjective, previousDescriptors: kept });
      if (brand && store) {
        // Re-evaluating the same piece must not duplicate history.
        if (kept.length === prev.length) {
          store.recordGeneration({ brand, pieceType: "evaluated", descriptor: description, palette: [], score: result.totalScore });
        }
      } else if (brand && !store) {
        return json({ ...result, memory: "disabled on this server" });
      }
      return json(result);
    } catch (err) {
      return fail((err as Error).message);
    }
  });

  if (store) {
    server.registerTool("brand_memory", {
      title: "Brand memory",
      description:
        "Persist and retrieve brand visual identity: palette, type system, voice, never-list, and generation history. Keeps a brand coherent across pieces and detects visual repetition.",
      inputSchema: {
        action: z.enum(["save", "get", "list", "history"]),
        name: short().optional(),
        description: medium().optional(),
        palette: z.array(hex).max(12).optional(),
        displayFont: short().optional(),
        textFont: short().optional(),
        voice: medium().optional(),
        neverList: z.array(medium()).max(30).optional(),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    }, (input) => {
      try {
        switch (input.action) {
          case "save": {
            if (!input.name) return fail("brand_memory save requires 'name'");
            return json(store.upsertBrand({
              name: input.name, description: input.description, palette: input.palette,
              typography: { display: input.displayFont, text: input.textFont },
              voice: input.voice, neverList: input.neverList,
            }));
          }
          case "get": {
            if (!input.name) return fail("brand_memory get requires 'name'");
            const b = store.getBrand(input.name);
            return b ? json(b) : fail(`No profile for '${input.name}'`);
          }
          case "list": return json(store.listBrands());
          case "history": {
            if (!input.name) return fail("brand_memory history requires 'name'");
            return json(store.brandGenerations(input.name));
          }
        }
      } catch (err) {
        return fail((err as Error).message);
      }
    });
  }

  server.registerTool("knowledge_lookup", {
    title: "Knowledge lookup",
    description:
      "Query the design knowledge base: movements, grids, Gestalt, typography classes/pairings, color theory, studio methodology, AI-tell catalogue.",
    inputSchema: {
      domain: z.enum(["movements", "grids", "gestalt", "hierarchy", "semiotics", "typography", "color", "methodology", "ai-tells", "all"]),
      query: medium().optional(),
    },
    annotations: RO,
  }, ({ domain, query }) => {
    const data: Record<string, unknown> = {
      movements: KB.findMovements(query),
      grids: KB.GRID_SYSTEMS, gestalt: KB.GESTALT_PRINCIPLES, hierarchy: KB.HIERARCHY_RULES,
      semiotics: KB.SEMIOTICS_NOTES, typography: { classes: KB.TYPE_CLASSES, rules: KB.TYPE_RULES, pairing: KB.PAIRING_STRATEGIES },
      color: { psychology: KB.COLOR_PSYCHOLOGY, contrast: KB.CONTRAST_RULES },
      methodology: { process: KB.CREATIVE_PROCESS, audienceCodes: KB.AUDIENCE_CODES, pieceConstraints: KB.PIECE_CONSTRAINTS },
      "ai-tells": KB.AI_TELLS,
    };
    const pick = domain === "all" ? data : data[domain];
    return json(query ? filterByQuery(pick, query.toLowerCase()) : pick);
  });

  return server;
}
