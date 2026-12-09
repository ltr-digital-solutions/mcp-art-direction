<div align="center">

# mcp-art-direction

**Dirección de arte profesional para creatividades con IA — que no parezcan hechas por IA.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node ≥20](https://img.shields.io/badge/node-%E2%89%A520-339933?logo=node.js&logoColor=white)](package.json)
[![MCP](https://img.shields.io/badge/MCP-stdio%20%2B%20streamable%20HTTP-8A2BE2)](https://modelcontextprotocol.io)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](tsconfig.json)

**[English version → README.en.md](README.en.md)**

</div>

---

Servidor MCP que impone el proceso de un estudio de diseño real —análisis del brief, territorios divergentes, sistemas documentados, evaluación crítica— para que las creatividades generadas con IA tengan concepto, identidad y craft, en lugar de la estética genérica de los modelos.

## Contenido

- [El problema](#el-problema)
- [Inicio rápido](#inicio-rápido)
- [Instalar en ChatGPT sin tocar una terminal](#instalar-en-chatgpt-sin-tocar-una-terminal)
- [Herramientas](#herramientas)
- [Flujo de trabajo](#flujo-de-trabajo)
- [Modo remoto (servidor hospedado)](#modo-remoto-servidor-hospedado)
- [Arquitectura](#arquitectura)
- [Desarrollo](#desarrollo)
- [Licencia](#licencia)

## El problema

Los modelos generativos convergen en la misma estética: degradados púrpura→azul, brillo volumétrico, objetos centrados flotando en el vacío, formas 3D decorativas, piel de porcelana, pseudo-texto, gradación naranja-verde azulado.

Este servidor lo contrarresta con **proceso, no con más prompts**: obliga a analizar el brief, explorar conceptos divergentes, documentar sistemas (retícula / paleta / tipografía / lenguaje de imagen), declarar anti-patrones explícitos y evaluar críticamente el resultado — como trabajan los estudios reales.

## Inicio rápido

**Clientes con Node** (Claude Desktop, Cursor, Windsurf…):

```json
{ "mcpServers": { "art-direction": { "command": "npx", "args": ["--yes", "github:<usuario>/mcp-art-direction", "mcp-art-direction"] } } }
```

Sin clonar, sin build manual: `npx github:` instala y compila desde el repo.

**Desde cero:**

```bash
npm install && npm run build
node dist/index.js        # MCP stdio  |  PORT=3000 node dist/index.js → HTTP /mcp
```

## Instalar en ChatGPT sin tocar una terminal

Este repo **es** un marketplace de plugins de Codex/ChatGPT. Para tus usuarios:

1. Despliega el servidor una vez ([modo remoto](#modo-remoto-servidor-hospedado)) y sustituye en `plugins/art-direction/mcp.json`:
   - `REPLACE-WITH-YOUR-DEPLOYED-HOST` → tu dominio
   - `REPLACE-WITH-YOUR-USER` → tu usuario de GitHub
2. Sube el repo a GitHub.
3. El usuario abre **ChatGPT Desktop → Plugins → marketplace → añade `tu-usuario/mcp-art-direction`** → instala el plugin. ChatGPT conecta con tu `/mcp` hospedado. Sin Node, sin terminal.
4. Equivalente CLI: `codex plugin marketplace add tu-usuario/mcp-art-direction`.

En **ChatGPT web**: Plugins → + → *Add custom MCP server* → `https://tu-dominio/mcp` (auth "none"; en cuentas personales requiere Developer mode, en Business/Enterprise va directo).

En **Claude web/Desktop**: + → Connectors → *Add custom connector* → la URL. El camino más fácil para no-técnicos.

> ⚠️ El endpoint `/mcp` está abierto. Antes de publicarlo, ponlo detrás de un proxy con bearer token o añade OAuth.

## Herramientas

| Tool | Propósito |
|---|---|
| `analyze_brief` | Restricciones, códigos de audiencia, cliché de categoría, preguntas de decisión, AI-tells relevantes |
| `propose_directions` | 1–4 direcciones divergentes (concepto, linaje, retícula, paleta, tipografía, never-list) |
| `craft_image_prompt` | Dirección → prompt optimizado por proveedor (genérico / OpenAI / Midjourney / Flux / Ideogram) |
| `render_svg` | SVG de producción: logo, póster, social, banner, infografía — con tipografía real |
| `evaluate_creative` | Rúbrica ponderada, detección de AI-tells, avisos de similitud, acciones de revisión |
| `brand_memory` | Perfiles de marca e historial de generaciones (coherencia + anti-repetición) |
| `knowledge_lookup` | Base de conocimiento: movimientos, retículas, Gestalt, tipografía, color, metodología |
| `generate_image` | Dispatch opcional a OpenAI (`OPENAI_API_KEY`); sin clave devuelve el prompt |

## Flujo de trabajo

```
brand_memory → analyze_brief → propose_directions → craft_image_prompt
                                                       ↓
evaluate_creative ← render_svg ← (imagen generada con la herramienta del cliente)
```

- **La tipografía nunca se delega al modelo de imagen** — se compone en el pase SVG/maquetación.
- **Las direcciones son sistemas, no estilos** — cada una documenta en qué cree, qué rechaza, su linaje y su lista de prohibiciones.
- **Evaluación como puerta** — por debajo de 70/100 o con AI-tells detectados, se revisa antes de entregar.

## Modo remoto (servidor hospedado)

```bash
PORT=3000 node dist/index.js          # o: npm run start:http
docker build -t mcp-art-direction . && docker run -p 3000:3000 mcp-art-direction
```

Compatible con Railway, Fly.io, Render o cualquier VPS con Node. `GET /health` para readiness. Transporte: streamable HTTP + SSE en `POST /mcp`.

## Arquitectura

```
src/
  knowledge/    Conocimiento de diseño como datos tipados (movimientos, retículas,
                Gestalt, semiótica, tipografía, color, metodología, AI-tells)
  engine/       brief.ts · directions.ts · promptCraft.ts · evaluate.ts · svg.ts
  store/        memory.ts      perfiles de marca + historial (JSON, .data/)
  providers/    image.ts       interfaz ImageProvider (OpenAI implementado)
  server.ts     8 herramientas MCP
  index.ts      stdio ⇄ streamable HTTP según PORT
```

Detalles y puntos de extensión en [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Desarrollo

```bash
npm test            # 12 tests: motor, evaluación, SVG, conocimiento
npm run typecheck   # tsc --noEmit
npm run dev         # tsx, recarga en local
```

| Variable | Uso |
|---|---|
| `PORT` | Activa el modo HTTP remoto |
| `OPENAI_API_KEY` | Habilita `generate_image` vía OpenAI (opcional) |
| `ART_DIRECTION_DATA` | Directorio del store JSON (defecto `.data/`) |

## Licencia

MIT — ver [package.json](package.json).
