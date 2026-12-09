# Technical audit — v0.1.0 → v0.2.0

Scope: every file in the repository. Baseline: `npm ci`, typecheck, 12 tests and
build green; `npm audit` 4 vulnerabilities (2 critical, 1 high, 1 moderate).

## Findings and fixes

| # | Sev | Finding | Fix | Regression test |
|---|-----|---------|-----|-----------------|
| 1 | P0 | Out of scope feature: `generate_image` + OpenAI provider called a paid image API. The server's purpose is only to direct the client's own image tool. | Tool, provider and env vars removed; docs state the server never generates images. | `server.test.ts` (tool list) |
| 2 | P1 | Store `load()` swallowed JSON corruption → returned empty store → next save wiped all brands. | Corruption is fatal and the file is left untouched; ENOENT only means empty. | `store.test.ts` |
| 3 | P1 | Non-atomic `writeFileSync` (truncated file on crash). | tmp file + `rename`. | `store.test.ts` |
| 4 | P1 | Brands keyed on a plain object: `__proto__`/`toString` misbehaved; `__proto__` was also lost on reload through `z.record`. | Null-prototype map, `Object.hasOwn`, per-entry validation from raw parse. | `store.test.ts` (reload test failed before fix) |
| 5 | P1 | SVG attribute injection via `displayFont`/`textFont`/palette hex (XSS when the SVG is opened in a browser). | Resolved by removal: `render_svg` and the SVG engine were removed with render_svg (owner decision: guidance-only server). | — |
| 6 | P1 | Unauthenticated HTTP exposed a shared, writable brand store to everyone. | Optional `MCP_AUTH_TOKEN` (timing-safe bearer); without it `brand_memory` is not registered on HTTP. | `http.test.ts`, `server.test.ts` |
| 7 | P1 | No DNS-rebinding protection (any `Host` accepted). | SDK `createMcpExpressApp` host validation, `ALLOWED_HOSTS`, default bind `127.0.0.1`. | `http.test.ts` |
| 8 | P1 | Vulnerable deps: vitest/tinypool/@vitest/mocker (critical), zod <4.6.6 (high). | vitest 4.1.12, zod 4.6.7 → `npm audit` 0. | CI `npm audit` |
| 9 | P2 | Any `PORT` env var switched stdio clients to HTTP (client hangs). | HTTP only with `--http` / `MCP_TRANSPORT=http`; PORT validated. | `config.test.ts` |
| 10 | P2 | `GET /mcp` opened a hanging SSE stream; 500s leaked `String(err)`. | 405 + `Allow: POST`; generic JSON-RPC 500. | `http.test.ts` |
| 11 | P2 | `save` replaced whole profile (saving `voice` wiped palette). | Merge-upsert. | `store.test.ts` |
| 12 | P2 | Generation ids collided within 1 ms; unbounded history. | UUIDs; 200 per brand cap. | `store.test.ts` |
| 13 | P2 | Default data dir inside the npx cache (lost on refresh). | `~/.mcp-art-direction`, legacy `.data/` read once. | `store.test.ts`, `config.test.ts` |
| 14 | P2 | Re-evaluating the same piece warned 100 % similarity against itself and duplicated history. | Identical descriptors excluded / not re-recorded. | `server.test.ts` |
| 15 | P2 | Evaluation: `briefObjective` ignored, `everything-new` undetectable, regex false positives (`Bloomsbury`, `off-centered`), negations flagged, Spanish tokens mangled, all penalties hit the same two criteria. | Word boundaries, 3-word negation window, Unicode tokenizer, per-category penalties, `method: "heuristic"` + rubric questions. | `engine.test.ts` |
| 16 | P2 | Directions: "Material Craft" and "Signal & Silence" shared the same movement (index bug); brand hue only kept in direction 1; invalid hex → `#NANNAN` palettes. | Id-based lookups, brand hue in all directions, strict `hexToHsl`. | `engine.test.ts` |
| 17 | P2 | `craftPrompt` crashed on palettes without index 2 / 1-item composition. | Role lookup, safe joins. | `engine.test.ts` |
| 18 | P2 | SVG text overflow (banner/logo), infographic rows past the canvas, NaN on zero data. | Resolved by removal: removed with render_svg (owner decision: guidance-only server). | — |
| 19 | P2 | No input limits (unbounded strings/arrays). | Length/array caps on every tool schema. | `server.test.ts` |
| 20 | P3 | Docker: root user, no healthcheck, PID 1 ignored SIGTERM, data dir not writable. | `USER node`, `/data` volume, HEALTHCHECK, signal handling (stop in 0.4 s). | manual docker run |
| 21 | P3 | No CI, tests not type-checked, no tool annotations/titles, Node 20 (EOL), version duplicated, `creative` piece type fell back to poster constraints. | CI workflow, stricter tsconfig over src+test, annotations, Node ≥22, version from package.json, `creative` constraints. | — |

## Verification (final)

`npm run check` (typecheck + 67 tests + build) green, `npm audit` 0 vulnerabilities,
stdio and HTTP smoke tests, Docker build/run/healthcheck/persistence/SIGTERM verified.

## Residual risks

Resolved since the last audit round:

- `render_svg` was removed entirely (owner decision: guidance-only server),
  taking findings 5 and 18 with it — the server produces no files at all.
- Spanish descriptions: `evaluate_creative` now detects AI-tells in
  Spanish as well as English (still lexical).
- Brand store concurrency: writes are serialized through `store.json.lock`
  (atomic create, 25 ms retry, 5 s timeout, 30 s stale takeover); reads
  re-validate the file by mtime+size so other processes' writes are seen.
- Single-tenant brand store: `MCP_AUTH_TOKENS` maps `tenant=token` pairs to
  isolated per-tenant stores under `<dataDir>/tenants/<id>`.
- Unpinned installs: all install snippets pin `#v0.2.0`; `release.test.ts`
  keeps package/plugin/mcp.json/READMEs consistent.

What remains:

- `evaluate_creative` stays lexical by nature — keyword detection in EN +
  ES, not visual judgement; `rubricQuestions` exist so the client model can
  apply its own judgement.
- The store is still a single JSON file per tenant — fine for this
  workload, not intended for high write throughput.
- The `#v0.2.0` tag must be pushed by the owner for pinned installs to
  resolve.
