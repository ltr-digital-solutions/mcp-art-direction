# mcp-art-direction

**[Versión en español → README.md](README.md)**

An MCP server for professional art direction, visual creativity and distinctive AI-generated design. Its purpose: creatives that look conceived by a design studio, not by an AI given generic instructions.

## The problem it solves

Generative models converge on the same aesthetics: purple→blue gradients, volumetric glow, centered hero objects, floating 3D shapes, porcelain skin, pseudo-text, orange-teal grading. This server counters that with **process**: it forces brief analysis, divergent concept exploration, documented systems (grid / palette / type / image language), explicit anti-patterns, and critical evaluation — the way real studios work.

## Architecture

```
src/
  knowledge/    Curated design knowledge (movements, grids, Gestalt, semiotics,
                typography, color theory, studio methodology, AI-tell catalogue)
  engine/       brief.ts        brief analysis (constraints, audience codes, clichés)
                directions.ts   divergent art directions as documented systems
                promptCraft.ts  provider-tuned prompts (generic/OpenAI/MJ/Flux/Ideogram)
                evaluate.ts     studio rubric + AI-tell detection + similarity checks
                svg.ts          programmatic SVG (logo, poster, social, banner, infographic)
  store/        memory.ts       brand profiles + generation history (JSON, .data/)
  providers/    image.ts        provider-agnostic image dispatch (OpenAI if keyed)
  server.ts     8 MCP tools
  index.ts      stdio / HTTP entry depending on PORT
```

Design decisions:

- **Type is never delegated to image models.** Diffusion models cannot compose letterforms; typography is set in the SVG/layout pass.
- **Directions are systems, not styles.** Each one documents what it believes, what it refuses, its design lineage, and its "never list".
- **Provider-agnostic.** Without API keys it returns crafted prompts for the client's own image tool (ChatGPT images, Midjourney, etc.). With `OPENAI_API_KEY` it can generate via `generate_image`.
- **Brand memory** persists identity and history so pieces stay coherent and repetition is flagged by descriptor similarity.

## Tools

| Tool | Purpose |
|---|---|
| `analyze_brief` | Constraints, audience codes, category cliché, decision questions, relevant AI-tells |
| `propose_directions` | 1–4 divergent art directions (concept, lineage, grid, palette, type, image language, never-list) |
| `craft_image_prompt` | Direction → provider-optimized prompt with anti-tell constraints |
| `render_svg` | Production SVG for logo/poster/social/banner/infographic with real type |
| `evaluate_creative` | Rubric score, AI-tell detection, similarity warnings, revision actions |
| `brand_memory` | Save/get/list brand profiles and generation history |
| `knowledge_lookup` | Query the knowledge base (movements, grids, Gestalt, type, color, methodology, tells) |
| `generate_image` | Optional provider dispatch (OpenAI); falls back to returning the prompt |

## Recommended workflow

1. `brand_memory` save → `analyze_brief` → `propose_directions`
2. `craft_image_prompt` per direction (and/or `render_svg` for type-driven pieces)
3. `evaluate_creative` on the result; revise below 70 or when tells are detected

## Install & run

```bash
npm install && npm run build
node dist/index.js        # stdio MCP server
```

Client config (Claude Desktop, Cursor, etc.):

```json
{ "mcpServers": { "art-direction": { "command": "node", "args": ["<path>/dist/index.js"] } } }
```

Or run straight from GitHub without cloning (the `prepare` script builds on install):

```json
{ "mcpServers": { "art-direction": { "command": "npx", "args": ["--yes", "github:<user>/mcp-art-direction", "mcp-art-direction"] } } }
```

## ChatGPT Desktop plugin marketplace (install from GitHub)

This repo is also a Codex/ChatGPT plugin marketplace: `.agents/plugins/marketplace.json` lists the `art-direction` plugin (`plugins/art-direction/`), which bundles `mcp.json` (server connections) and a `skills/art-direction` workflow skill.

**Steps:**

1. Deploy the HTTP server (below) and put its URL in `plugins/art-direction/mcp.json` replacing `REPLACE-WITH-YOUR-DEPLOYED-HOST`. Also replace `REPLACE-WITH-YOUR-USER` with your GitHub user for the local stdio fallback.
2. Push to GitHub.
3. In ChatGPT Desktop: Plugins → marketplace → **add a GitHub repo** (`your-user/mcp-art-direction`). Users then install the plugin from the directory and ChatGPT connects to your hosted `/mcp` endpoint — no Node, no terminal.
4. Equivalent CLI path: `codex plugin marketplace add your-user/mcp-art-direction`.

## Remote mode (hosted — for non-technical users)

Set `PORT` and the server switches to streamable HTTP at `POST /mcp` — this is the transport ChatGPT connectors and web clients expect. No code changes needed.

```bash
PORT=3000 node dist/index.js          # or: npm run start:http
docker build -t mcp-art-direction . && docker run -p 3000:3000 mcp-art-direction
```

Deploy it on any Node-capable host (Railway, Fly.io, Render, a VPS…) and give users the URL `https://your-host/mcp`. Check `GET /health` for readiness.

Caveats to know before publishing (verified against OpenAI docs):

- **ChatGPT web**: Plugins → + → *Add custom MCP server* → your `https://host/mcp` URL. Works with "No authentication". On personal accounts unverified connectors require Developer mode; the Plugins flow without it is for Business/Enterprise workspaces.
- **Claude web/Desktop**: + → Connectors → *Add custom connector* → URL. Easiest path for non-technical users.
- **Auth:** the `/mcp` endpoint is currently open. For a public deployment, put it behind a proxy with a bearer token or add OAuth before exposing it.

## Tests

```bash
npm test          # 12 tests: engine, evaluation, SVG, knowledge
npm run typecheck
```

Environment: `OPENAI_API_KEY` (optional image generation), `ART_DIRECTION_DATA` (storage dir, default `.data/`), `PORT` (enables HTTP mode).
