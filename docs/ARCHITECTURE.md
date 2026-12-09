# Architecture — mcp-art-direction

## Goal

Produce creatives that read as studio work: concept-first, systematically
documented, free of recognizable generative-AI patterns.

## Principles

1. **Process before pixels.** The server exposes the studio pipeline
   (brief → territories → direction → craft → critique) as discrete tools so
   the LLM client cannot skip analysis and jump to "generate an image".
2. **Directions are systems.** An art direction is a serializable object:
   concept, beliefs/refusals, movement lineage, grid, palette (generated in
   HSL space with rationale), typography (real classes and pairing logic),
   image language, and a "never list" drawn from the AI-tell catalogue.
3. **Type is production work.** Image models are forbidden from rendering
   letterforms. The server produces no files: typography is delivered as a
   documented plan (type classes, pairing rules) that the client sets in
   its own layout tool (Figma, InDesign, code).
4. **The server never generates images.** It calls no image API and holds
   no provider keys. `craft_image_prompt` produces a provider-tuned prompt
   (`provider` selects prompt *syntax* — generic/openai/midjourney/flux/
   ideogram); the client generates with its own image tool.
5. **Evaluation is a gate, not a vibe.** `evaluate_creative` scores a
   weighted rubric, detects AI-tell patterns via heuristics (lexical,
   English-centric — it also returns the rubric questions so the calling
   model can apply its own judgement), and compares descriptors against the
   brand's generation history (token-based cosine) to catch structural
   repetition.
6. **Knowledge is data.** The knowledge base lives as typed data modules so
   directions and evaluations are grounded, versionable and testable —
   not prompt folklore.

## Process layout

- `index.ts` — bin entry (stdio default; HTTP via `--http` or
  `MCP_TRANSPORT=http`).
- `config.ts` — `loadConfig(argv, env)`: transport selection (`PORT` alone
  only sets the port, never selects HTTP), `HOST`/`ALLOWED_HOSTS`/
  `MCP_AUTH_TOKEN`/`MCP_AUTH_TOKENS`/`ART_DIRECTION_DATA` validation.
- `runtime.ts` — `createRuntime()`: per-tenant `BrandStore` cache (`default`
  → data dir root; other tenants → `<dataDir>/tenants/<id>`); stdio and
  HTTP server factories.
- `http.ts` — `createHttpApp()`: builds on the SDK's `createMcpExpressApp`
  (Host-header validation for DNS rebinding), bearer-token middleware on
  `/mcp` (timing-safe comparison against every tenant token, no early
  exit), stateless per-request server + `StreamableHTTPServerTransport`
  (`sessionIdGenerator: undefined`, `enableJsonResponse: true`).
- `version.ts` — server version read from `package.json` at runtime.

## Trust boundaries / security model

- **Tool inputs are untrusted.** All tool schemas bound string lengths
  (200/2000/8000), cap arrays (palette ≤12, neverList ≤30, data ≤12), and
  validate hex colors.
- **HTTP transport.** The SDK's `createMcpExpressApp` enforces Host-header
  validation (loopback hosts get automatic DNS-rebinding protection;
  `ALLOWED_HOSTS` extends it for non-loopback binds). `MCP_AUTH_TOKEN`
  gates `/mcp` with a timing-safe bearer comparison; `/health` stays open.
  Without a token, `brand_memory` (shared mutable state) is not
  registered — only the 6 stateless tools are exposed.
- **No shell/filesystem access from tools.** The only filesystem writes are
  the brand store under `ART_DIRECTION_DATA`.

## Store (`store/memory.ts`, `BrandStore`)

- Single JSON file (`store.json` inside the data dir), read once and cached;
  writes are `mkdir -p` + write-`*.tmp` + `renameSync` (atomic replace).
- Corruption is fatal, not silent: unreadable file, invalid JSON, or wrong
  shape throws and the file is left untouched — never overwritten.
- Brand names are user input; lookups use `Object.hasOwn` on a
  null-prototype map (`__proto__`/`constructor`/`toString` are safe keys).
- `upsertBrand` merges: `undefined` fields keep previous values; typography
  merges per key. Generation ids are `gen_<uuid>`; history is capped at
  200 records per brand (oldest dropped).
- **Multi-process safe via lock file.** Writes (upsertBrand,
  recordGeneration) run under `store.json.lock` (atomic `wx` create, 25 ms
  retry, 5 s timeout, stale-lock takeover after 30 s); the mutation always
  re-reads from disk inside the lock. Reads re-validate the file by
  mtime+size so other processes' writes are seen. Still a single JSON file
  per tenant — not intended for high write throughput.

## Anti-AI strategy

- Catalogue of 12 AI-tells with countermeasures (`knowledge/aiTells.ts`).
- Every direction embeds a never-list; every crafted prompt carries explicit
  negative constraints; every evaluation scans the produced description.
- Palette generation forces named roles (surface/ink/signal/neutral) and a
  documented harmony — gradients must be material, not atmospheric.

## Extension points

- New movement or tell: append to the knowledge module; engines pick it up.
- Storage: swap `store/memory.ts` for SQLite/vector DB behind the same API
  if embedding-based similarity is later required.

## Known limits

- Similarity is lexical (token cosine), not visual embeddings — honest but
  shallow. A vector store is the planned upgrade.
- `evaluate_creative` judges descriptions/specs, not pixels. A vision pass
  (client-side) can close the loop by describing the rendered image back in.
- The store is one JSON file per tenant; the lock file makes concurrent
  writers safe but this is not intended for high write throughput.
