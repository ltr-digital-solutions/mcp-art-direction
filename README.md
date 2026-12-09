# mcp-art-direction

**[English version → README.en.md](README.en.md)**

Servidor MCP de dirección de arte profesional, creatividad visual y diseño generado con IA que no parece generado por IA. Su propósito: creatividades concebidas como las de un estudio de diseño, no como las de un modelo al que se le dieron instrucciones genéricas.

## El problema que resuelve

Los modelos generativos convergen en la misma estética: degradados púrpura→azul, brillo volumétrico, objetos centrados flotando en el vacío, formas 3D decorativas, piel de porcelana, pseudo-texto, gradación naranja-verde azulado. Este servidor contrarresta eso con **proceso**: obliga a analizar el brief, explorar conceptos divergentes, documentar sistemas (retícula / paleta / tipografía / lenguaje de imagen), declarar anti-patrones explícitos y evaluar críticamente el resultado — como trabajan los estudios reales.

## Arquitectura

```
src/
  knowledge/    Conocimiento de diseño estructurado (movimientos, retículas,
                Gestalt, semiótica, tipografía, color, metodología de estudio,
                catálogo de AI-tells)
  engine/       brief.ts        análisis del brief (restricciones, códigos de audiencia)
                directions.ts   direcciones de arte divergentes como sistemas documentados
                promptCraft.ts  prompts ajustados por proveedor (genérico/OpenAI/MJ/Flux/Ideogram)
                evaluate.ts     rúbrica de estudio + detección de AI-tells + similitud
                svg.ts          SVG programático (logo, póster, social, banner, infografía)
  store/        memory.ts       perfiles de marca + historial (JSON, .data/)
  providers/    image.ts        dispatch de imagen agnóstico de proveedor (OpenAI si hay clave)
  server.ts     8 herramientas MCP
  index.ts      entrada stdio / HTTP según PORT
```

Decisiones de diseño:

- **La tipografía nunca se delega al modelo de imagen.** Los modelos de difusión no componen letras; el texto se compone en el pase SVG/maquetación.
- **Las direcciones son sistemas, no estilos.** Cada una documenta en qué cree, qué rechaza, su linaje de diseño y su lista de prohibiciones.
- **Agnóstico de proveedor.** Sin claves API devuelve el prompt elaborado para la herramienta de imagen del propio cliente (imágenes de ChatGPT, Midjourney, etc.). Con `OPENAI_API_KEY` puede generar vía `generate_image`.
- **Memoria de marca** que persiste identidad e historial: las piezas se mantienen coherentes y la repetición se detecta por similitud de descriptores.

## Herramientas

| Tool | Propósito |
|---|---|
| `analyze_brief` | Restricciones, códigos de audiencia, cliché de categoría, preguntas de decisión, AI-tells relevantes |
| `propose_directions` | 1–4 direcciones de arte divergentes (concepto, linaje, retícula, paleta, tipografía, lenguaje de imagen, never-list) |
| `craft_image_prompt` | Dirección → prompt optimizado por proveedor con restricciones anti-AI-tell |
| `render_svg` | SVG de producción para logo/póster/social/banner/infografía con tipografía real |
| `evaluate_creative` | Puntuación por rúbrica, detección de AI-tells, avisos de similitud, acciones de revisión |
| `brand_memory` | Guardar/consultar perfiles de marca e historial de generaciones |
| `knowledge_lookup` | Consultar la base de conocimiento (movimientos, retículas, Gestalt, tipografía, color, metodología, tells) |
| `generate_image` | Dispatch opcional a proveedor (OpenAI); sin clave devuelve el prompt |

## Flujo recomendado

1. `brand_memory` save → `analyze_brief` → `propose_directions`
2. `craft_image_prompt` por dirección (y/o `render_svg` para piezas tipográficas)
3. `evaluate_creative` sobre el resultado; revisar si puntúa <70 o detecta tells

## Instalación local

```bash
npm install && npm run build
node dist/index.js        # servidor MCP stdio
```

Config de cliente (Claude Desktop, Cursor, etc.):

```json
{ "mcpServers": { "art-direction": { "command": "node", "args": ["<ruta>/dist/index.js"] } } }
```

O directamente desde GitHub sin clonar (el script `prepare` compila al instalar):

```json
{ "mcpServers": { "art-direction": { "command": "npx", "args": ["--yes", "github:<usuario>/mcp-art-direction", "mcp-art-direction"] } } }
```

## Marketplace de plugins de ChatGPT Desktop (instalar desde GitHub)

Este repo también es un marketplace de plugins de Codex/ChatGPT: `.agents/plugins/marketplace.json` lista el plugin `art-direction` (`plugins/art-direction/`), que incluye `mcp.json` (conexiones al servidor) y un skill `skills/art-direction` con el flujo de trabajo.

**Pasos:**

1. Despliega el servidor HTTP (abajo) y pon su URL en `plugins/art-direction/mcp.json` reemplazando `REPLACE-WITH-YOUR-DEPLOYED-HOST`. Reemplaza también `REPLACE-WITH-YOUR-USER` con tu usuario de GitHub para el fallback stdio local.
2. Sube el repo a GitHub.
3. En ChatGPT Desktop: Plugins → marketplace → **añadir repo de GitHub** (`tu-usuario/mcp-art-direction`). Los usuarios instalan el plugin desde el directorio y ChatGPT conecta con tu endpoint `/mcp` — sin Node, sin terminal.
4. Equivalente por CLI: `codex plugin marketplace add tu-usuario/mcp-art-direction`.

## Modo remoto (hospedado — para usuarios no técnicos)

Define `PORT` y el servidor cambia a streamable HTTP en `POST /mcp` — el transporte que esperan los conectores de ChatGPT y clientes web. Sin cambios de código.

```bash
PORT=3000 node dist/index.js          # o: npm run start:http
docker build -t mcp-art-direction . && docker run -p 3000:3000 mcp-art-direction
```

Despliégalo en cualquier host con Node (Railway, Fly.io, Render, un VPS…) y da a los usuarios la URL `https://tu-host/mcp`. Comprueba `GET /health` para verificar que está vivo.

Avisos antes de publicar (verificados contra la documentación de OpenAI):

- **ChatGPT web**: Plugins → + → *Add custom MCP server* → tu URL `https://host/mcp`. Funciona con "No authentication". En cuentas personales los conectores no verificados requieren Developer mode; el flujo de Plugins sin él es para workspaces Business/Enterprise.
- **Claude web/Desktop**: + → Connectors → *Add custom connector* → URL. El camino más fácil para usuarios no técnicos.
- **Auth:** el endpoint `/mcp` está abierto actualmente. Para un despliegue público, ponlo detrás de un proxy con bearer token o añade OAuth antes de exponerlo.

## Tests

```bash
npm test          # 12 tests: motor, evaluación, SVG, conocimiento
npm run typecheck
```

Entorno: `OPENAI_API_KEY` (generación de imagen opcional), `ART_DIRECTION_DATA` (directorio de datos, por defecto `.data/`), `PORT` (activa modo HTTP).
