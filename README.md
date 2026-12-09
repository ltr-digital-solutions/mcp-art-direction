<div align="center">

# mcp-art-direction

**Dirección de arte de verdad para creatividades hechas con IA, para que dejen de parecerlo.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node ≥20](https://img.shields.io/badge/node-%E2%89%A520-339933?logo=node.js&logoColor=white)](package.json)
[![MCP](https://img.shields.io/badge/MCP-stdio%20%2B%20streamable%20HTTP-8A2BE2)](https://modelcontextprotocol.io)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](tsconfig.json)

**[English version → README.en.md](README.en.md)**

</div>

---

Todos hemos visto esa estética. El degradado morado a azul, el brillo cinematográfico que no ilumina nada, el objeto flotando en el centro del vacío, las formas 3D que están ahí porque quedan bien, la piel de porcelana, el texto que de cerca no dice nada.

No es culpa de los modelos. Es culpa de pedirles imágenes sin un proceso detrás: si le dices a una IA «hazme un póster», te devuelve la media de todos los pósters que ha visto. Un estudio de diseño no trabaja así. Primero pregunta, luego explora caminos distintos, elige uno, lo documenta y lo ejecuta con oficio. Y después critica el resultado.

Este servidor MCP traslada ese proceso a cualquier cliente MCP (ChatGPT, Claude, Cursor…). No genera «estilos»: construye direcciones de arte concretas, con su concepto, su retícula, su paleta, su tipografía y la lista de cosas que nunca haría.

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

Si tienes Node y usas Claude Desktop, Cursor, Windsurf u otro cliente parecido, basta con añadir esto a su configuración. Se instala y compila solo desde GitHub, sin clonar nada:

```json
{ "mcpServers": { "art-direction": { "command": "npx", "args": ["--yes", "github:ltr-digital-solutions/mcp-art-direction", "mcp-art-direction"] } } }
```

Si prefieres clonar el repo:

```bash
npm install && npm run build
node dist/index.js            # MCP por stdio
PORT=3000 node dist/index.js  # o en HTTP, en POST /mcp
```

## Instalarlo en ChatGPT sin saber de servidores

El repo funciona también como marketplace de plugins de ChatGPT Desktop. Tú lo despliegas una vez y tus usuarios solo tienen que pegar el nombre del repositorio:

1. Despliega el servidor (más abajo) y en `plugins/art-direction/mcp.json` cambia `REPLACE-WITH-YOUR-DEPLOYED-HOST` por tu dominio.
2. Sube el repo a GitHub.
3. El usuario abre **ChatGPT Desktop → Plugins → marketplace**, añade `ltr-digital-solutions/mcp-art-direction` e instala el plugin. Ya está: sin Node, sin terminal, sin nada más.
4. Si prefieres la línea de comandos: `codex plugin marketplace add ltr-digital-solutions/mcp-art-direction`.

En ChatGPT web el camino es Plugins → + → *Add custom MCP server* → `https://tu-dominio/mcp` con autenticación «none». Ojo con un detalle: en cuentas personales hay que activar el Developer mode; en workspaces Business o Enterprise entra directo.

En Claude web y Desktop es todavía más sencillo: + → Connectors → *Add custom connector* → la URL.

> ⚠️ De momento `/mcp` no pide autenticación. Antes de abrirlo a desconocidos, ponle un bearer token o un proxy delante.

## Herramientas

| Tool | Qué hace |
|---|---|
| `analyze_brief` | Destripa el brief: restricciones, códigos visuales de la audiencia, el cliché del sector que hay que romper y las preguntas que conviene responder antes de dibujar nada |
| `propose_directions` | Propone de 1 a 4 direcciones de arte realmente divergentes: concepto, linaje de diseño, retícula, paleta, tipografía y lista de prohibiciones |
| `craft_image_prompt` | Convierte una dirección en un prompt ajustado al proveedor que uses (genérico, OpenAI, Midjourney, Flux, Ideogram), con los anti-patrones prohibidos por escrito |
| `render_svg` | Genera SVG de producción (logo, póster, post para redes, banner, infografía) con tipografía de verdad, para lo que la IA no sabe hacer |
| `evaluate_creative` | Puntúa el resultado con una rúbrica de estudio, detecta AI-tells, avisa si se parece demasiado a piezas anteriores de la marca y dice qué corregir |
| `brand_memory` | Recuerda la identidad visual de cada marca y su historial, para que la pieza número 50 no contradiga a la tercera |
| `knowledge_lookup` | Consulta la base de conocimiento: movimientos, retículas, Gestalt, tipografía, color y metodología de estudio |
| `generate_image` | Si hay `OPENAI_API_KEY`, genera la imagen; si no, devuelve el prompt para que uses la herramienta de imagen que prefieras |

## El flujo de trabajo

```
brand_memory → analyze_brief → propose_directions → craft_image_prompt
                                                       ↓
evaluate_creative ← render_svg ← (imagen generada con la herramienta del cliente)
```

Hay tres reglas que cruzan todo el sistema. La primera: el modelo de imagen nunca escribe texto, porque no sabe; la tipografía se compone aparte, en SVG, con fuentes reales. La segunda: las direcciones son sistemas y no estilos; no vale «hazlo minimalista», vale «esto cree X, rechaza Y y usa esta retícula por este motivo». Y la tercera: lo que no supera la evaluación no se entrega; por debajo de 70 sobre 100, o con un solo AI-tell detectado, toca revisar.

## Desplegarlo como servidor

```bash
PORT=3000 node dist/index.js          # o npm run start:http
docker build -t mcp-art-direction . && docker run -p 3000:3000 mcp-art-direction
```

Funciona en Railway, Fly.io, Render o cualquier VPS. `GET /health` te dice si está vivo, y en `POST /mcp` habla streamable HTTP con SSE, que es lo que esperan ChatGPT y los clientes web.

## Cómo está hecho por dentro

```
src/
  knowledge/    El conocimiento de diseño como datos, no como prompt:
                movimientos, retículas, Gestalt, semiótica, tipografía,
                color, metodología de estudio y el catálogo de AI-tells
  engine/       brief.ts · directions.ts · promptCraft.ts · evaluate.ts · svg.ts
  store/        memory.ts      perfiles de marca e historial (JSON en .data/)
  providers/    image.ts       interfaz ImageProvider (OpenAI implementado)
  server.ts     las 8 herramientas MCP
  index.ts      stdio ⇄ HTTP según PORT
```

La base de conocimiento está escrita como datos tipados para que las decisiones se puedan auditar y testear, en vez de quedarse en folklore escondido dentro de un prompt. Tienes más detalle en [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Desarrollo

```bash
npm test            # 12 tests: motor, evaluación, SVG y conocimiento
npm run typecheck
npm run dev         # tsx en local
```

| Variable | Para qué |
|---|---|
| `PORT` | Activa el modo HTTP |
| `OPENAI_API_KEY` | Habilita `generate_image` (opcional) |
| `ART_DIRECTION_DATA` | Dónde guardar la memoria de marcas (por defecto `.data/`) |

## Licencia

MIT: [LICENSE](LICENSE).
