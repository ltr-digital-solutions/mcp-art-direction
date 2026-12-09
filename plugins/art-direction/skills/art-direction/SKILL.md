---
name: art-direction
description: Produce professional, non-generic visual creatives (posters, logos, social posts, banners, infographics, illustrations) through a studio-grade art direction pipeline instead of direct image generation.
---

# Art Direction workflow

Use the `art-direction` MCP tools in this order — never skip to image generation:

1. `brand_memory` (action `get` or `save`) — load or establish the brand's
   visual identity: palette, typography, voice, never-list.
2. `analyze_brief` — extract constraints, audience visual codes, the category
   cliché to break, and the decision questions. Answer them with the user
   if unknown.
3. `propose_directions` — present the divergent directions to the user and
   let them pick one. Do not merge directions.
4. `craft_image_prompt` — build the generation prompt for the chosen
   direction and provider syntax. The server never generates images —
   hand the prompt to the client's own image tool.
5. `evaluate_creative` — score the result. Below 70 or any detected
   AI-tell → revise with the returned actions before shipping. The scorer
   is heuristic (lexical, English and Spanish); apply your own judgement with
   the returned `rubricQuestions`.

Guardrails: reject the category cliché explicitly, keep one focal point,
respect the negative-space budget, and honor the direction's never-list.
