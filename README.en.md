<div align="center">

# mcp-art-direction

**Real art direction for AI-generated creatives — so they stop looking AI-generated.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node ≥20](https://img.shields.io/badge/node-%E2%89%A520-339933?logo=node.js&logoColor=white)](package.json)
[![MCP](https://img.shields.io/badge/MCP-stdio%20%2B%20streamable%20HTTP-8A2BE2)](https://modelcontextprotocol.io)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](tsconfig.json)

**[Versión en español → README.md](README.md)**

</div>

---

You've seen the look. The purple-to-blue gradient, the cinematic glow that lights nothing, the object floating dead-center in a void, the 3D shapes that are there "because it looks nice", the porcelain skin, the text that says nothing up close.

It's not the models' fault — it's asking them for images without a process behind it. Tell an AI "make me a poster" and it averages every poster it's ever seen. A design studio doesn't work like that: it asks questions first, explores different directions, picks one, documents it, executes it with craft. Then it critiques the result.

This MCP server gives that process to any MCP client (ChatGPT, Claude, Cursor…). It doesn't generate "styles" — it builds concrete art directions with a concept, a grid, a palette, a type system, and a list of things it would never do.

## Contents

- [Installation](#installation)
- [Tools](#tools)
- [The workflow](#the-workflow)
- [Deploying it as a server](#deploying-it-as-a-server)
- [How it's built inside](#how-its-built-inside)
- [Development](#development)
- [License](#license)

## Installation

There are two ways to use it: install it straight from the repository URL in your client, or deploy it on your own server.

### From the repository URL

You need Node 20 or later. The client downloads the repository, builds it on first run and runs it on your machine. No cloning needed.

**Claude Code:**

```bash
claude mcp add art-direction -- npx -y github:ltr-digital-solutions/mcp-art-direction mcp-art-direction
```

**Codex:**

```bash
codex mcp add art-direction -- npx -y github:ltr-digital-solutions/mcp-art-direction mcp-art-direction
```

In Codex and ChatGPT Desktop you can also install it as a plugin, which additionally bundles a skill with the recommended workflow. From the command line, `codex plugin marketplace add ltr-digital-solutions/mcp-art-direction`; from the app, Plugins → Marketplace and add the same repository.

**Claude Desktop, Cursor, Windsurf or any other MCP client:** add this to its config.

```json
{
  "mcpServers": {
    "art-direction": {
      "command": "npx",
      "args": [
        "--yes",
        "github:ltr-digital-solutions/mcp-art-direction",
        "mcp-art-direction"
      ]
    }
  }
}
```

On Windows, if the client can't find `npx`, use `"command": "cmd"` and prepend `"/c", "npx"` to the args.

### On your own server

This is the option for ChatGPT web, Claude web or any client that only accepts remote servers. Deploy it as described in [Deploying it as a server](#deploying-it-as-a-server) and point the client at your URL, `https://your-domain/mcp`:

- **ChatGPT web:** Plugins → + → Add custom MCP server, paste the URL and pick "none" as authentication. Personal accounts need Developer mode turned on first; Business and Enterprise workspaces don't.
- **ChatGPT Desktop:** Settings → MCP servers → Add server, type Streamable HTTP.
- **Claude web or Desktop:** + → Connectors → Add custom connector.

> **Important:** the `/mcp` endpoint has no authentication. If you expose it to the internet, put a bearer token or an access-controlling proxy in front of it.

## Tools

| Tool | What it does |
|---|---|
| `analyze_brief` | Tears the brief apart: constraints, the audience's visual codes, the category cliché to break, and the questions that need answering before anything gets drawn |
| `propose_directions` | Proposes 1–4 *genuinely* divergent art directions: concept, design lineage, grid, palette, typography and never-list |
| `craft_image_prompt` | Turns a direction into a prompt tuned to your provider (generic, OpenAI, Midjourney, Flux, Ideogram) with the anti-patterns explicitly banned |
| `render_svg` | Outputs production SVG (logo, poster, social, banner, infographic) with real typography — for the things AI can't do |
| `evaluate_creative` | Scores the result against a studio rubric, detects AI-tells, warns if it looks too much like earlier pieces for the brand, and says what to fix |
| `brand_memory` | Remembers each brand's visual identity and history, so piece #50 doesn't contradict piece #3 |
| `knowledge_lookup` | Query the knowledge base: movements, grids, Gestalt, typography, color, studio methodology |
| `generate_image` | With `OPENAI_API_KEY` it generates the image; without it, hands you the prompt for whatever image tool you prefer |

## The workflow

```
brand_memory → analyze_brief → propose_directions → craft_image_prompt
                                                       ↓
evaluate_creative ← render_svg ← (image made with the client's own tool)
```

Three rules run through the whole system:

- **The image model never writes text.** It can't. Type is set separately, in SVG, with real fonts.
- **Directions are systems, not styles.** Not "make it minimal" but "this believes X, this refuses Y, here's the grid and why".
- **If it fails evaluation, it doesn't ship.** Under 70/100 or one detected AI-tell = revise. No exceptions.

## Deploying it as a server

Clone, build and start in HTTP mode:

```bash
git clone https://github.com/ltr-digital-solutions/mcp-art-direction.git
cd mcp-art-direction
npm install && npm run build
npm run start:http            # port 3000, or PORT=8080 node dist/index.js
```

Or with Docker:

```bash
docker build -t mcp-art-direction .
docker run -p 3000:3000 mcp-art-direction
```

Runs on Railway, Fly.io, Render or any VPS, as long as you serve it over HTTPS: ChatGPT and Claude won't connect to plain HTTP or `localhost`.

| Endpoint | Description |
|---|---|
| `GET /health` | Checks the server is alive. |
| `POST /mcp` | MCP endpoint (Streamable HTTP + SSE). This is the URL you paste into clients. |

Note that brand memory lives in a single JSON file (`ART_DIRECTION_DATA`). Every user of the same server shares it, and on platforms without a persistent disk it's wiped on each deploy. If you run it in production, mount a persistent volume.

## How it's built inside

```
src/
  knowledge/    Design knowledge as typed data, not prompt folklore:
                movements, grids, Gestalt, semiotics, typography,
                color, studio methodology, the AI-tell catalogue
  engine/       brief.ts · directions.ts · promptCraft.ts · evaluate.ts · svg.ts
  store/        memory.ts      brand profiles + history (JSON in .data/)
  providers/    image.ts       ImageProvider interface (OpenAI implemented)
  server.ts     the 8 MCP tools
  index.ts      stdio ⇄ HTTP depending on PORT
```

The knowledge base lives as typed data so decisions are auditable and testable, not folklore baked into a prompt. More detail in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Development

```bash
npm test            # 12 tests: engine, evaluation, SVG, knowledge
npm run typecheck
npm run dev         # tsx locally
```

| Variable | What for |
|---|---|
| `PORT` | Turns on HTTP mode |
| `OPENAI_API_KEY` | Enables `generate_image` (optional) |
| `ART_DIRECTION_DATA` | Where to keep brand memory (default `.data/`) |

## License

MIT — [LICENSE](LICENSE).
