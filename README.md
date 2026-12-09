<div align="center">

# mcp-art-direction

**Dirección de arte para crear imágenes con IA que no parezcan hechas con IA.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node ≥20](https://img.shields.io/badge/node-%E2%89%A520-339933?logo=node.js&logoColor=white)](package.json)
[![MCP](https://img.shields.io/badge/MCP-stdio%20%2B%20streamable%20HTTP-8A2BE2)](https://modelcontextprotocol.io)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](tsconfig.json)

**[English version](README.en.md)**

</div>

---

Cada vez cuesta menos reconocer una imagen generada con IA. Degradados morados y azules, iluminaciones exageradas, objetos flotando sobre fondos vacíos, formas 3D que no aportan nada a la composición, pieles de porcelana y textos que apenas se pueden leer.

Buena parte del problema está en cómo utilizamos estas herramientas. Cuando le pedimos a un modelo que diseñe un cartel sin darle más contexto, lo habitual es que recurra a soluciones visuales muy similares a las que ya hemos visto cientos de veces.

En un estudio de diseño, antes de empezar a trabajar se estudia el encargo, se plantean diferentes propuestas y se decide qué dirección tiene más sentido. A partir de ahí se desarrolla la pieza y se revisa el resultado.

`mcp-art-direction` nace para incorporar ese proceso a clientes MCP como ChatGPT, Claude o Cursor.

El servidor ayuda a definir el concepto de cada pieza, su composición, retícula, paleta cromática y tipografía. También establece qué recursos visuales deben evitarse y evalúa el resultado antes de darlo por terminado.

## Contenido

- [Instalación](#instalación)
- [Herramientas](#herramientas)
- [El flujo de trabajo](#el-flujo-de-trabajo)
- [Desplegarlo como servidor](#desplegarlo-como-servidor)
- [Cómo está hecho por dentro](#cómo-está-hecho-por-dentro)
- [Desarrollo](#desarrollo)
- [Licencia](#licencia)

## Instalación

Hay tres formas de usarlo. Elige la que encaje contigo.

### Opción 1. Con el servidor público, sin instalar nada

Es la opción pensada para quien no quiere saber nada de Node ni de servidores. Se conecta al servidor que mantiene LTR Digital Solutions en `https://<servidor-público>/mcp` (pendiente de publicar).

- **ChatGPT Desktop:** entra en Plugins → Marketplace, añade el repositorio `ltr-digital-solutions/mcp-art-direction` e instala el plugin *Art Direction*. El plugin ya sabe a qué servidor conectarse.
- **ChatGPT web:** Plugins → + → Add custom MCP server, pega la URL del servidor y elige «none» como autenticación. En cuentas personales hay que activar antes el Developer mode; en espacios Business o Enterprise no hace falta.
- **Claude web o Desktop:** + → Connectors → Add custom connector y pega la URL.

### Opción 2. En tu ordenador, con Node

Si tienes Node 20 o superior y usas Claude Desktop, Cursor, Windsurf o cualquier cliente MCP local, añade esto a su configuración:

```json
{
  "mcpServers": {
    "art-direction": {
      "command": "npx",
      "args": [
        "--yes",
        "github:ltr-digital-solutions/mcp-art-direction",
        "mcp-art-direction"
      ]
    }
  }
}
```

El cliente descarga y compila el proyecto desde GitHub la primera vez. No hace falta clonar nada.

### Opción 3. En tu propio servidor

Si prefieres no depender del servidor público, despliégalo tú (ver [Desplegarlo como servidor](#desplegarlo-como-servidor)) y conecta tu cliente a tu URL, `https://tu-dominio/mcp`:

- **ChatGPT web y Claude:** igual que en la opción 1, pero con tu URL.
- **ChatGPT Desktop:** Settings → MCP servers → Add server, tipo Streamable HTTP, con tu URL.

En este caso no necesitas el marketplace de este repositorio. Si quieres ofrecer el plugin a tu equipo apuntando a tu servidor, haz un fork, cambia la URL en `plugins/art-direction/mcp.json` y comparte tu fork.

> **Importante:** el endpoint `/mcp` no pide autenticación. Si lo expones en internet, ponle delante un bearer token o un proxy que controle el acceso.

## Herramientas

| Herramienta | Descripción |
|---|---|
| `analyze_brief` | Analiza el encargo, sus restricciones, los códigos visuales del público objetivo y los clichés habituales del sector. Identifica también las preguntas que conviene resolver antes de empezar a diseñar. |
| `propose_directions` | Propone entre una y cuatro direcciones de arte diferenciadas. Cada una incluye su concepto, referencias a corrientes de diseño, retícula, paleta, tipografía y recursos visuales que deben evitarse. |
| `craft_image_prompt` | Convierte una dirección de arte en un prompt adaptado al proveedor de imágenes: genérico, OpenAI, Midjourney, Flux o Ideogram. Incluye los patrones visuales que deben excluirse. |
| `render_svg` | Genera archivos SVG listos para producción, con fuentes tipográficas reales. Permite crear logotipos, carteles, publicaciones para redes sociales, banners e infografías. |
| `evaluate_creative` | Evalúa la pieza mediante una rúbrica, detecta rasgos visuales asociados a imágenes generadas con IA, comprueba si se parece demasiado a trabajos anteriores de la marca y propone correcciones. |
| `brand_memory` | Almacena la identidad visual de cada marca y su historial de trabajos para mantener la coherencia entre las distintas piezas. |
| `knowledge_lookup` | Consulta la base de conocimiento sobre movimientos artísticos, retículas, principios de Gestalt, tipografía, teoría del color y metodología de diseño. |
| `generate_image` | Genera la imagen si se ha configurado `OPENAI_API_KEY`. En caso contrario, devuelve el prompt para utilizarlo con cualquier otra herramienta de generación de imágenes. |

## El flujo de trabajo

```
brand_memory → analyze_brief → propose_directions → craft_image_prompt
                                                       ↓
evaluate_creative ← render_svg ← (imagen generada con la herramienta del cliente)
```

El funcionamiento del servidor se apoya en tres criterios:

- **Composición tipográfica independiente.** El modelo de generación de imágenes no se encarga de escribir los textos de la pieza. Estos se componen posteriormente mediante SVG y fuentes tipográficas reales.
- **Decisiones de diseño justificadas.** Cada dirección de arte define qué quiere transmitir, qué recursos visuales utiliza y por qué. Una indicación como «hazlo minimalista» no es suficiente para definir una propuesta.
- **Evaluación antes de la entrega.** Si una pieza obtiene menos de 70 puntos sobre 100 o presenta algún rasgo identificado como propio de una imagen generada con IA (*AI-tell*), debe revisarse antes de darla por terminada.

## Desplegarlo como servidor

Clona el repositorio, compila y arranca en modo HTTP:

```bash
git clone https://github.com/ltr-digital-solutions/mcp-art-direction.git
cd mcp-art-direction
npm install && npm run build
npm run start:http            # puerto 3000, o PORT=8080 node dist/index.js
```

O con Docker:

```bash
docker build -t mcp-art-direction .
docker run -p 3000:3000 mcp-art-direction
```

Funciona en Railway, Fly.io, Render o cualquier VPS, siempre que lo sirvas por HTTPS: ChatGPT y Claude no se conectan a URLs sin cifrar ni a `localhost`.

| Endpoint | Descripción |
|---|---|
| `GET /health` | Comprueba que el servidor está vivo. |
| `POST /mcp` | Endpoint MCP (Streamable HTTP con SSE). Es la URL que se pega en los clientes. |

Ten en cuenta que la memoria de marcas se guarda en un único fichero JSON (`ART_DIRECTION_DATA`). Todos los usuarios de un mismo servidor la comparten, y si la plataforma no tiene disco persistente se pierde en cada despliegue. Para uso público, monta un volumen persistente.

### Publicar el servidor público del marketplace

Esto solo lo hace quien mantiene este repositorio. Para que el plugin de la opción 1 funcione, despliega el servidor, sustituye `REPLACE-WITH-YOUR-DEPLOYED-HOST` por el dominio real en `plugins/art-direction/mcp.json`, actualiza la URL de la opción 1 en este README y sube los cambios.

## Cómo está hecho por dentro

```
src/
  knowledge/    Base de conocimiento sobre diseño:
                movimientos, retículas, Gestalt, semiótica,
                tipografía, color, metodología de estudio
                y catálogo de AI-tells

  engine/       brief.ts · directions.ts · promptCraft.ts
                evaluate.ts · svg.ts

  store/        memory.ts
                Perfiles de marca e historial (JSON en .data/)

  providers/    image.ts
                Interfaz ImageProvider (OpenAI implementado)

  server.ts     Las 8 herramientas MCP

  index.ts      stdio o HTTP, según la variable PORT
```

El conocimiento sobre diseño se almacena como datos tipados, de manera que pueda consultarse, auditarse y someterse a pruebas sin depender exclusivamente de las instrucciones de un prompt.

La documentación técnica está disponible en [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Desarrollo

```bash
npm test           # 12 tests: motor, evaluación, SVG y conocimiento
npm run typecheck
npm run dev        # tsx en local
```

### Variables de entorno

| Variable | Descripción |
|---|---|
| `PORT` | Activa el modo HTTP. |
| `OPENAI_API_KEY` | Habilita la generación de imágenes mediante `generate_image`. Es opcional. |
| `ART_DIRECTION_DATA` | Directorio donde se almacena la memoria de las marcas. Por defecto, `.data/`. |

## Licencia

El proyecto se distribuye bajo licencia MIT. Consulta el archivo [LICENSE](LICENSE).
