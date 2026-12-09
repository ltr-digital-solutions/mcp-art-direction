# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.0] - 2026-12-09

### Added

- Bearer authentication on HTTP: `MCP_AUTH_TOKEN` (single tenant) or
  `MCP_AUTH_TOKENS` (`tenant=token` pairs, per-tenant isolated brand stores
  under `<dataDir>/tenants/<id>`), timing-safe comparison.
- DNS-rebinding protection via SDK `createMcpExpressApp` + `ALLOWED_HOSTS`;
  default bind `127.0.0.1` (Docker: `0.0.0.0`).
- Tool titles and annotations (`readOnlyHint`, `idempotentHint`, …).
- Input limits on every tool schema (string lengths, array caps, hex
  validation).
- `creative` piece-type constraints; Spanish AI-tell detection (evaluate is
  now EN + ES); 3-word negation window.
- Brand store hardening: merge-upserts, atomic tmp+rename writes, UUID ids,
  200-generation cap, corruption is fatal (never silently wiped), `__proto__`
  -safe keys, lock file for multi-process safety, legacy `.data/` migration.
- `/health` with version; `npm run check`; stricter tsconfig (src+test);
  CI workflow (Node 22/24 matrix, audit, docker smoke); release-tag-pinned
  installs (`#v0.2.0`); this changelog.

### Changed

- Transport selection: HTTP only via `--http` or `MCP_TRANSPORT=http`
  (`PORT` alone no longer switches — fixes stdio clients hanging when a
  shell has `PORT` set); `/mcp` returns JSON; `GET`/`DELETE` → 405.
- Default data dir moved to `~/.mcp-art-direction` (old `.data/` inside the
  package is read once for migration; Docker volume `/data`).
- Engine fixes: directions reference movements/grids by id (Material Craft
  duplicate-anchor bug), brand hue kept in all directions, `hexToHsl`
  validates, per-category rubric penalties, `method: "heuristic"` +
  `rubricQuestions`.
- Version bumped to 0.2.0; `engines.node` `>=22`; version read from
  `package.json` at runtime.

### Removed

- `generate_image` tool and the OpenAI image provider: the server never
  generates images — `craft_image_prompt` output is for the client's own
  image tool (owner decision: guidance-only server).
- `render_svg` tool and the SVG engine: the server never produces files —
  typography/layout guidance is delivered as data (owner decision).

### Security

- Dependencies updated to fix all audit findings (vitest 4.1.12, zod 4.6.7):
  `npm audit` reports 0 vulnerabilities.
- Unauthenticated HTTP deployments expose only the 5 stateless tools
  (brand store disabled — shared writable memory would leak/tamper across
  users).
