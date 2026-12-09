<div align="center">

# mcp-art-direction

**Real art direction for AI-generated creatives — so they stop looking AI-generated.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node ≥22](https://img.shields.io/badge/node-%E2%89%A522-339933?logo=node.js&logoColor=white)](package.json)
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

You need Node 22 or later. The client downloads the repository, builds it on first run and runs it on your machine. No cloning needed.

**Claude Code:**

```bash
claude mcp add art-direction -- npx -y github:ltr-digital-solutions/mcp-art-direction#v0.2.0 mcp-art-direction
```

**Codex:**

```bash
codex mcp add art-direction -- npx -y github:ltr-digital-solutions/mcp-art-direction#v0.2.0 mcp-art-direction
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
        "github:ltr-digital-solutions/mcp-art-direction#v0.2.0",
        "mcp-art-direction"
      ]
    }
  }
}
```

On Windows, if the client can't find `npx`, use `"command": "cmd"` and prepend `"/c", "npx"` to the args.

Installs are pinned to a release tag (`#v0.2.0`). To upgrade, change the tag in the install command.

### On your own server

This is the option for ChatGPT web, Claude web or any client that only accepts remote servers. Deploy it as described in [Deploying it as a server](#deploying-it-as-a-server) and point the client at your URL, `https://your-domain/mcp`:

- **ChatGPT web:** Plugins → + → Add custom MCP server, paste the URL and pick "none" as authentication. Personal accounts need Developer mode turned on first; Business and Enterprise workspaces don't.
- **ChatGPT Desktop:** Settings → MCP servers → Add server, type Streamable HTTP.
- **Claude web or Desktop:** + → Connectors → Add custom connector.

> **Important:** when `MCP_AUTH_TOKEN` is set, `/mcp` requires `Authorization: Bearer <token>`. Without a token the server still answers, but only exposes the 6 stateless tools — `brand_memory` is disabled because a shared writable brand store would leak data across users. ChatGPT and Claude web "no auth" connectors therefore get those 6 tools.

## Tools

| Tool | What it does |
|---|---|
| `analyze_brief` | Tears the brief apart: constraints, the audience's visual codes, the category cliché to break, and the questions that need answering before anything gets drawn |
| `propose_directions` | Proposes 1–4 *genuinely* divergent art directions: concept, design lineage, grid, palette, typography and never-list |
| `craft_image_prompt` | Turns a direction into a prompt tuned to your provider (generic, OpenAI, Midjourney, Flux, Ideogram) with the anti-patterns explicitly banned |
| `evaluate_creative` | Scores the result against a studio rubric, detects AI-tells, warns if it looks too much like earlier pieces for the brand, and says what to fix |
| `brand_memory` | Remembers each brand's visual identity and history, so piece #50 doesn't contradict piece #3 |
| `knowledge_lookup` | Query the knowledge base: movements, grids, Gestalt, typography, color, studio methodology |

The server never generates images and never calls an image API — `craft_image_prompt` hands you the prompt to use with the client's own image tool (ChatGPT, Midjourney, Flux, Ideogram…).

## The workflow

```
brand_memory → analyze_brief → propose_directions → craft_image_prompt
        → (client's own image tool + layout) → evaluate_creative
```

Three rules run through the whole system:

- **The image model never writes text.** It can't. Type is set afterwards in your layout tool (Figma, InDesign, code) using the direction's typography plan.
- **Directions are systems, not styles.** Not "make it minimal" but "this believes X, this refuses Y, here's the grid and why".
- **If it fails evaluation, it doesn't ship.** Under 70/100 or one detected AI-tell = revise. No exceptions.

## Deploying it as a server

Clone, build and start in HTTP mode:

```bash
git clone https://github.com/ltr-digital-solutions/mcp-art-direction.git
cd mcp-art-direction
npm install && npm run build
npm run start:http            # port 3000, or PORT=8080 node dist/index.js --http
```

Or with Docker:

```bash
docker build -t mcp-art-direction .
docker run -p 3000:3000 -v art-direction-data:/data -e MCP_AUTH_TOKEN=$(openssl rand -hex 32) mcp-art-direction

# Multi-tenant (isolated brand memory per token):
docker run -p 3000:3000 -v art-direction-data:/data \
  -e MCP_AUTH_TOKENS="team-a=$(openssl rand -hex 32),team-b=$(openssl rand -hex 32)" \
  mcp-art-direction
```

Runs on Railway, Fly.io, Render or any VPS, as long as you serve it over HTTPS: ChatGPT and Claude won't connect to plain HTTP or `localhost`.

| Endpoint | Description |
|---|---|
| `GET /health` | Checks the server is alive. |
| `POST /mcp` | MCP endpoint (Streamable HTTP, JSON responses — no SSE). This is the URL you paste into clients. `GET` and `DELETE` return 405: the server is stateless and keeps no sessions. |

Note that brand memory lives in a single JSON file (`ART_DIRECTION_DATA`, default `~/.mcp-art-direction`; inside the Docker image it is `/data`, mounted as a volume). With authentication, every user of the same server shares it, and on platforms without a persistent disk it's wiped on each deploy. If you run it in production, mount a persistent volume.

## How it's built inside

```
src/
  knowledge/    Design knowledge as typed data, not prompt folklore:
                movements, grids, Gestalt, semiotics, typography,
                color, studio methodology, the AI-tell catalogue
  engine/       brief.ts · directions.ts · promptCraft.ts · evaluate.ts
  store/        memory.ts      brand profiles + history (atomic JSON in ~/.mcp-art-direction;
                               the old .data/ location is read once for migration)
  server.ts     the 6 MCP tools
  config.ts     env parsing + transport selection
  http.ts       Express app: /health, /mcp, bearer auth, Host validation
  version.ts    version read from package.json
  index.ts      stdio by default; HTTP with --http or MCP_TRANSPORT=http
```

The knowledge base lives as typed data so decisions are auditable and testable, not folklore baked into a prompt. More detail in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Development

```bash
npm run check       # typecheck + tests + build
npm test            # engine, evaluation, store, server, HTTP transport
npm run dev         # tsx locally
```

One caveat worth knowing: `evaluate_creative` is heuristic — lexical keyword detection in English and Spanish — it also returns the rubric questions so the model can apply its own judgement.

| Variable | What for |
|---|---|
| `--http` / `MCP_TRANSPORT` | Turns on HTTP mode (`--http` flag or `MCP_TRANSPORT=http`). Default is stdio. |
| `PORT` | Only sets the port (default 3000); does not enable HTTP by itself. |
| `HOST` | Bind interface (default `127.0.0.1`; the Docker image uses `0.0.0.0`). |
| `ALLOWED_HOSTS` | Comma-separated Host header allowlist (DNS-rebinding protection). |
| `MCP_AUTH_TOKEN` | Bearer token (min 32 chars) required on `/mcp`. Without it, `brand_memory` is disabled on HTTP. |
| `MCP_AUTH_TOKENS` | Multi-tenant: comma-separated `tenant=token` pairs. Each tenant gets an isolated brand memory under `<dataDir>/tenants/<id>` (a single token maps to tenant `default`, which uses the data-dir root). Cannot be combined with `MCP_AUTH_TOKEN`. |
| `ART_DIRECTION_DATA` | Where to keep brand memory (default `~/.mcp-art-direction`) |

## License

MIT — [LICENSE](LICENSE).
