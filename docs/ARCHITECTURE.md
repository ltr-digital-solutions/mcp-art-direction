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
   letterforms. `render_svg` provides deterministic, grid-based SVG for
   type-critical pieces (logo, poster, social, banner, infographic) and for
   compositing type over generated imagery.
4. **Provider-agnostic.** Image generation is an optional adapter
   (`providers/image.ts`, `ImageProvider` interface). Without keys, the
   crafted prompt is returned for the client's own image tool.
5. **Evaluation is a gate, not a vibe.** `evaluate_creative` scores a
   weighted rubric, detects AI-tell patterns via heuristics, and compares
   descriptors against the brand's generation history (token-based cosine)
   to catch structural repetition.
6. **Knowledge is data.** The knowledge base lives as typed data modules so
   directions and evaluations are grounded, versionable and testable —
   not prompt folklore.

## Anti-AI strategy

- Catalogue of 12 AI-tells with countermeasures (`knowledge/aiTells.ts`).
- Every direction embeds a never-list; every crafted prompt carries explicit
  negative constraints; every evaluation scans the produced description.
- Palette generation forces named roles (surface/ink/signal/neutral) and a
  documented harmony — gradients must be material, not atmospheric.

## Extension points

- New image provider: implement `ImageProvider`, add to `PROVIDERS`.
- New SVG piece type: add a branch in `engine/svg.ts` + the enum in the tool schema.
- New movement or tell: append to the knowledge module; engines pick it up.
- Storage: swap `store/memory.ts` for SQLite/vector DB behind the same API
  if embedding-based similarity is later required.

## Known limits

- Similarity is lexical (token cosine), not visual embeddings — honest but
  shallow. A vector store is the planned upgrade.
- `evaluate_creative` judges descriptions/specs, not pixels. A vision pass
  (client-side) can close the loop by describing the rendered image back in.
