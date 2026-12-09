<div align="center">

# mcp-art-direction

**Professional art direction for AI-generated creatives — that don't look AI-generated.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node ≥20](https://img.shields.io/badge/node-%E2%89%A520-339933?logo=node.js&logoColor=white)](package.json)
[![MCP](https://img.shields.io/badge/MCP-stdio%20%2B%20streamable%20HTTP-8A2BE2)](https://modelcontextprotocol.io)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](tsconfig.json)

**[Versión en español → README.md](README.md)**

</div>

---

An MCP server that enforces a real design-studio process — brief analysis, divergent territories, documented systems, critical evaluation — so AI-generated creatives carry concept, identity and craft instead of generic model aesthetics.

## Contents

- [The problem](#the-problem)
- [Quickstart](#quickstart)
- [Install in ChatGPT without a terminal](#install-in-chatgpt-without-a-terminal)
- [Tools](#tools)
- [Workflow](#workflow)
- [Remote mode (hosted server)](#remote-mode-hosted-server)
- [Architecture](#architecture)
- [Development](#development)
- [License](#license)

## The problem

Generative models converge on the same aesthetics: purple→blue gradients, volumetric glow, centered hero objects floating in voids, decorative 3D shapes, porcelain skin, pseudo-text, orange-teal grading.

This server counters that with **process, not more prompts**: it forces brief analysis, divergent concept exploration, documented systems (grid / palette / type / image language), explicit anti-patterns, and critical evaluation — the way real studios work.

## Quickstart

**Clients with Node** (Claude Desktop, Cursor, Windsurf…):

```json
{ "mcpServers": { "art-direction": { "command": "npx", "args": ["--yes", "github:<user>/mcp-art-direction", "mcp-art-direction"] } } }
```

No cloning, no manual build: `npx github:` installs and compiles from the repo.

**From scratch:**

```bash
npm install && npm run build
node dist/index.js        # stdio MCP  |  PORT=3000 node dist/index.js → HTTP /mcp
```

## Install in ChatGPT without a terminal

This repo **is** a Codex/ChatGPT plugin marketplace. For your users:

1. Deploy the server once ([remote mode](#remote-mode-hosted-server)) and replace in `plugins/art-direction/mcp.json`:
   - `REPLACE-WITH-YOUR-DEPLOYED-HOST` → your domain
   - `REPLACE-WITH-YOUR-USER` → your GitHub user
2. Push to GitHub.
3. The user opens **ChatGPT Desktop → Plugins → marketplace → adds `your-user/mcp-art-direction`** → installs the plugin. ChatGPT connects to your hosted `/mcp`. No Node, no terminal.
4. CLI equivalent: `codex plugin marketplace add your-user/mcp-art-direction`.

On **ChatGPT web**: Plugins → + → *Add custom MCP server* → `https://your-domain/mcp` ("No authentication" works; personal accounts need Developer mode, Business/Enterprise workspaces go straight through).

On **Claude web/Desktop**: + → Connectors → *Add custom connector* → the URL. The easiest path for non-technical users.

> ⚠️ The `/mcp` endpoint is open. Before going public, put it behind a proxy with a bearer token or add OAuth.

## Tools

| Tool | Purpose |
|---|---|
| `analyze_brief` | Constraints, audience codes, category cliché, decision questions, relevant AI-tells |
| `propose_directions` | 1–4 divergent directions (concept, lineage, grid, palette, typography, never-list) |
| `craft_image_prompt` | Direction → provider-optimized prompt (generic / OpenAI / Midjourney / Flux / Ideogram) |
| `render_svg` | Production SVG: logo, poster, social, banner, infographic — with real type |
| `evaluate_creative` | Weighted rubric, AI-tell detection, similarity warnings, revision actions |
| `brand_memory` | Brand profiles + generation history (coherence + anti-repetition) |
| `knowledge_lookup` | Knowledge base: movements, grids, Gestalt, typography, color, methodology |
| `generate_image` | Optional OpenAI dispatch (`OPENAI_API_KEY`); falls back to returning the prompt |

## Workflow

```
brand_memory → analyze_brief → propose_directions → craft_image_prompt
                                                       ↓
evaluate_creative ← render_svg ← (image generated with the client's own tool)
```

- **Type is never delegated to the image model** — it's set in the SVG/layout pass.
- **Directions are systems, not styles** — each documents what it believes, what it refuses, its lineage and its never-list.
- **Evaluation is a gate** — below 70/100 or with detected AI-tells, the piece gets revised before shipping.

## Remote mode (hosted server)

```bash
PORT=3000 node dist/index.js          # or: npm run start:http
docker build -t mcp-art-direction . && docker run -p 3000:3000 mcp-art-direction
```

Works on Railway, Fly.io, Render or any Node-capable VPS. `GET /health` for readiness. Transport: streamable HTTP + SSE at `POST /mcp`.

## Architecture

```
src/
  knowledge/    Design knowledge as typed data (movements, grids, Gestalt,
                semiotics, typography, color, methodology, AI-tells)
  engine/       brief.ts · directions.ts · promptCraft.ts · evaluate.ts · svg.ts
  store/        memory.ts      brand profiles + history (JSON, .data/)
  providers/    image.ts       ImageProvider interface (OpenAI implemented)
  server.ts     8 MCP tools
  index.ts      stdio ⇄ streamable HTTP depending on PORT
```

Details and extension points in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Development

```bash
npm test            # 12 tests: engine, evaluation, SVG, knowledge
npm run typecheck   # tsc --noEmit
npm run dev         # tsx, local reload
```

| Variable | Use |
|---|---|
| `PORT` | Enables remote HTTP mode |
| `OPENAI_API_KEY` | Enables `generate_image` via OpenAI (optional) |
| `ART_DIRECTION_DATA` | JSON store directory (default `.data/`) |

## License

MIT — see [package.json](package.json).
