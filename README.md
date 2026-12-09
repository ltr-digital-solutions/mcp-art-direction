<div align="center">

# mcp-art-direction

**Dirección de arte de verdad para creatividades hechas con IA — para que dejen de parecer hechas por IA.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node ≥20](https://img.shields.io/badge/node-%E2%89%A520-339933?logo=node.js&logoColor=white)](package.json)
[![MCP](https://img.shields.io/badge/MCP-stdio%20%2B%20streamable%20HTTP-8A2BE2)](https://modelcontextprotocol.io)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](tsconfig.json)

**[English version → README.en.md](README.en.md)**

</div>

---

Todos hemos visto esa estética. El degradado morado-azul, el brillo cinematográfico que no ilumina nada, el objeto flotando en el centro del vacío, las formas 3D que están ahí "porque quedan bien", la piel de porcelana, el texto que de cerca no dice nada.

No es culpa de los modelos: es culpa de pedirles imágenes sin un proceso detrás. Cuando le dices a una IA "hazme un póster", hace la media de todos los pósters que ha visto. Un estudio de diseño no funciona así: primero pregunta, luego explora caminos distintos, elige uno, lo documenta y lo ejecuta con oficio. Después lo critica.

Este servidor MCP le da ese proceso a cualquier cliente MCP (ChatGPT, Claude, Cursor…). No genera "estilos": construye direcciones de arte concretas, con su concepto, su retícula, su paleta, su tipografía y su lista de cosas que jamás haría.

## Contenido

- [Cómo se usa](#cómo-se-usa)
- [Instalarlo en ChatGPT sin saber de servidores](#instalarlo-en-chatgpt-sin-saber-de-servidores)
- [Herramientas](#herramientas)
- [El flujo de trabajo](#el-flujo-de-trabajo)
- [Desplegarlo como servidor](#desplegarlo-como-servidor)
- [Cómo está hecho por dentro](#cómo-está-hecho-por-dentro)
- [Desarrollo](#desarrollo)
- [Licencia](#licencia)

## Cómo se usa

**Si tienes Node** (Claude Desktop, Cursor, Windsurf…), añade esto a la config del cliente y listo — se instala y compila solo desde GitHub:

```json
{ "mcpServers": { "art-direction": { "command": "npx", "args": ["--yes", "github:ltr-digital-solutions/mcp-art-direction", "mcp-art-direction"] } } }
```

**Si prefieres clonar:**

```bash
npm install && npm run build
node dist/index.js        # MCP por stdio
PORT=3000 node dist/index.js   # ...o HTTP en POST /mcp
```

## Instalarlo en ChatGPT sin saber de servidores

El propio repo funciona como marketplace de plugins de ChatGPT Desktop. Tú lo despliegas una vez; tus usuarios solo pegan el nombre del repo:

1. Despliega el servidor (ver [abajo](#desplegarlo-como-servidor)) y en `plugins/art-direction/mcp.json` cambia `REPLACE-WITH-YOUR-DEPLOYED-HOST` por tu dominio.
2. Sube el repo a GitHub.
3. El usuario abre **ChatGPT Desktop → Plugins → marketplace → añade `ltr-digital-solutions/mcp-art-direction`** → instala el plugin. Listo: ni Node, ni terminal, ni nada.
4. Si lo prefieres por CLI: `codex plugin marketplace add ltr-digital-solutions/mcp-art-direction`.

En **ChatGPT web**: Plugins → + → *Add custom MCP server* → `https://tu-dominio/mcp` y auth "none". Ojo: en cuentas personales hay que activar Developer mode; en workspaces Business/Enterprise va directo.

En **Claude web/Desktop**: + → Connectors → *Add custom connector* → la URL. Es el camino más sencillo de todos.

> ⚠️ Tal como está, `/mcp` no pide autenticación. Antes de abrirlo a desconocidos, pon un bearer token o un proxy delante.

## Herramientas

| Tool | Qué hace |
|---|---|
| `analyze_brief` | Destripa el brief: restricciones, códigos visuales de la audiencia, el cliché del sector que hay que romper, y las preguntas que hay que responder antes de dibujar nada |
| `propose_directions` | Propone 1–4 direcciones de arte *divergentes* de verdad: concepto, linaje de diseño, retícula, paleta, tipografía y lista de prohibiciones |
| `craft_image_prompt` | Convierte una dirección en un prompt ajustado al proveedor que uses (genérico, OpenAI, Midjourney, Flux, Ideogram), con los anti-patrones prohibidos explícitos |
| `render_svg` | Genera SVG de producción (logo, póster, social, banner, infografía) con tipografía de verdad — para lo que la IA no sabe hacer |
| `evaluate_creative` | Puntúa el resultado contra una rúbrica de estudio, detecta AI-tells, avisa si se parece demasiado a piezas anteriores de la marca y dice qué corregir |
| `brand_memory` | Recuerda la identidad visual de cada marca y su historial, para que la pieza 50 no contradiga a la 3 |
| `knowledge_lookup` | Consulta la base de conocimiento: movimientos, retículas, Gestalt, tipografía, color, metodología de estudio |
| `generate_image` | Si tienes `OPENAI_API_KEY`, genera la imagen; si no, te devuelve el prompt para usar la herramienta de imagen que quieras |

## El flujo de trabajo

```
brand_memory → analyze_brief → propose_directions → craft_image_prompt
                                                       ↓
evaluate_creative ← render_svg ← (imagen generada con la herramienta del cliente)
```

Tres reglas que atraviesan todo el sistema:

- **El modelo de imagen nunca escribe texto.** No sabe. La tipografía se compone aparte, en SVG, con fuentes reales.
- **Las direcciones son sistemas, no estilos.** No "hazlo minimalista": "esto cree X, esto rechaza Y, esta es su retícula y por qué".
- **Si no pasa la evaluación, no se entrega.** Menos de 70/100 o un AI-tell detectado = se revisa. Sin excepciones.

## Desplegarlo como servidor

```bash
PORT=3000 node dist/index.js          # o npm run start:http
docker build -t mcp-art-direction . && docker run -p 3000:3000 mcp-art-direction
```

Funciona en Railway, Fly.io, Render o cualquier VPS. `GET /health` te dice si está vivo. En `POST /mcp` habla streamable HTTP + SSE, que es lo que esperan ChatGPT y los clientes web.

## Cómo está hecho por dentro

```
src/
  knowledge/    El conocimiento de diseño como datos, no como prompt:
                movimientos, retículas, Gestalt, semiótica, tipografía,
                color, metodología de estudio, catálogo de AI-tells
  engine/       brief.ts · directions.ts · promptCraft.ts · evaluate.ts · svg.ts
  store/        memory.ts      perfiles de marca e historial (JSON en .data/)
  providers/    image.ts       interfaz ImageProvider (OpenAI implementado)
  server.ts     las 8 herramientas MCP
  index.ts      stdio ⇄ HTTP según PORT
```

La base de conocimiento está en datos tipados para que las decisiones sean auditables y testables, no folklore metido en un prompt. Más detalle en [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Desarrollo

```bash
npm test            # 12 tests: motor, evaluación, SVG, conocimiento
npm run typecheck
npm run dev         # tsx en local
```

| Variable | Para qué |
|---|---|
| `PORT` | Activa el modo HTTP |
| `OPENAI_API_KEY` | Habilita `generate_image` (opcional) |
| `ART_DIRECTION_DATA` | Dónde guardar la memoria de marcas (defecto `.data/`) |

## Licencia

MIT — [LICENSE](LICENSE).
