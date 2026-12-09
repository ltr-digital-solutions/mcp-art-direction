<div align="center">

# mcp-art-direction

**Dirección de arte para crear imágenes con IA que no parezcan hechas con IA.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node ≥22](https://img.shields.io/badge/node-%E2%89%A522-339933?logo=node.js&logoColor=white)](package.json)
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

Hay dos formas de usarlo: instalarlo directamente desde la URL del repositorio en tu cliente, o desplegarlo en tu propio servidor.

### Desde la URL del repositorio

Necesitas Node 22 o superior. El cliente descarga el repositorio, lo compila la primera vez y lo ejecuta en tu ordenador. No hace falta clonar nada.

**Claude Code:**

```bash
claude mcp add art-direction -- npx -y github:ltr-digital-solutions/mcp-art-direction#v0.2.0 mcp-art-direction
```

**Codex:**

```bash
codex mcp add art-direction -- npx -y github:ltr-digital-solutions/mcp-art-direction#v0.2.0 mcp-art-direction
```

En Codex y en ChatGPT Desktop también puedes instalarlo como plugin, que además incluye un skill con el flujo de trabajo recomendado. Desde la línea de comandos, `codex plugin marketplace add ltr-digital-solutions/mcp-art-direction`; desde la app, Plugins → Marketplace y añade el mismo repositorio.

**Claude Desktop, Cursor, Windsurf u otro cliente MCP:** añade esto a su configuración.

```json
{
  "mcpServers": {
    "art-direction": {
      "command": "npx",
      "args": [
        "--yes",
        "github:ltr-digital-solutions/mcp-art-direction#v0.2.0",
        "mcp-art-direction"
      ]
    }
  }
}
```

En Windows, si el cliente no encuentra `npx`, usa `"command": "cmd"` y antepón `"/c", "npx"` a los argumentos.

Las instalaciones van fijadas a una etiqueta de versión (`#v0.2.0`). Para actualizar a una versión nueva, cambia la etiqueta en el comando de instalación.

### En tu propio servidor

Es la opción para usarlo desde ChatGPT web, Claude web o cualquier cliente que solo acepte servidores remotos. Despliégalo como se explica en [Desplegarlo como servidor](#desplegarlo-como-servidor) y conecta el cliente a tu URL, `https://tu-dominio/mcp`:

- **ChatGPT web:** Plugins → + → Add custom MCP server, pega la URL y elige «none» como autenticación. En cuentas personales hay que activar antes el Developer mode; en espacios Business o Enterprise no hace falta.
- **ChatGPT Desktop:** Settings → MCP servers → Add server, tipo Streamable HTTP.
- **Claude web o Desktop:** + → Connectors → Add custom connector.

> **Importante:** si configuras `MCP_AUTH_TOKEN`, `/mcp` exige `Authorization: Bearer <token>`. Sin token el servidor sigue respondiendo, pero solo expone las 6 herramientas sin estado: `brand_memory` queda desactivada, porque una memoria de marcas compartida y escribible filtraría datos entre usuarios. Los conectores «sin autenticación» de ChatGPT y Claude web reciben por tanto esas 6 herramientas.

## Herramientas

| Herramienta | Descripción |
|---|---|
| `analyze_brief` | Analiza el encargo, sus restricciones, los códigos visuales del público objetivo y los clichés habituales del sector. Identifica también las preguntas que conviene resolver antes de empezar a diseñar. |
| `propose_directions` | Propone entre una y cuatro direcciones de arte diferenciadas. Cada una incluye su concepto, referencias a corrientes de diseño, retícula, paleta, tipografía y recursos visuales que deben evitarse. |
| `craft_image_prompt` | Convierte una dirección de arte en un prompt adaptado al proveedor de imágenes: genérico, OpenAI, Midjourney, Flux o Ideogram. Incluye los patrones visuales que deben excluirse. |
| `evaluate_creative` | Evalúa la pieza mediante una rúbrica, detecta rasgos visuales asociados a imágenes generadas con IA, comprueba si se parece demasiado a trabajos anteriores de la marca y propone correcciones. |
| `brand_memory` | Almacena la identidad visual de cada marca y su historial de trabajos para mantener la coherencia entre las distintas piezas. |
| `knowledge_lookup` | Consulta la base de conocimiento sobre movimientos artísticos, retículas, principios de Gestalt, tipografía, teoría del color y metodología de diseño. |

El servidor nunca genera imágenes ni llama a ninguna API de imágenes: `craft_image_prompt` entrega el prompt para que lo use la herramienta de imágenes del propio cliente (ChatGPT, Midjourney, Flux, Ideogram…).

## El flujo de trabajo

```
brand_memory → analyze_brief → propose_directions → craft_image_prompt
        → (herramienta de imágenes y maquetación del cliente) → evaluate_creative
```

El funcionamiento del servidor se apoya en tres criterios:

- **Composición tipográfica independiente.** El modelo de generación de imágenes no se encarga de escribir los textos de la pieza. Estos se componen después en la herramienta de maquetación (Figma, InDesign, código) siguiendo el plan tipográfico de la dirección.
- **Decisiones de diseño justificadas.** Cada dirección de arte define qué quiere transmitir, qué recursos visuales utiliza y por qué. Una indicación como «hazlo minimalista» no es suficiente para definir una propuesta.
- **Evaluación antes de la entrega.** Si una pieza obtiene menos de 70 puntos sobre 100 o presenta algún rasgo identificado como propio de una imagen generada con IA (*AI-tell*), debe revisarse antes de darla por terminada.

## Desplegarlo como servidor

Clona el repositorio, compila y arranca en modo HTTP:

```bash
git clone https://github.com/ltr-digital-solutions/mcp-art-direction.git
cd mcp-art-direction
npm install && npm run build
npm run start:http            # puerto 3000, o PORT=8080 node dist/index.js --http
```

O con Docker:

```bash
docker build -t mcp-art-direction .
docker run -p 3000:3000 -v art-direction-data:/data -e MCP_AUTH_TOKEN=$(openssl rand -hex 32) mcp-art-direction

# Multiinquilino (memorias de marca aisladas por token):
docker run -p 3000:3000 -v art-direction-data:/data \
  -e MCP_AUTH_TOKENS="equipo-a=$(openssl rand -hex 32),equipo-b=$(openssl rand -hex 32)" \
  mcp-art-direction
```

Funciona en Railway, Fly.io, Render o cualquier VPS, siempre que lo sirvas por HTTPS: ChatGPT y Claude no se conectan a URLs sin cifrar ni a `localhost`.

| Endpoint | Descripción |
|---|---|
| `GET /health` | Comprueba que el servidor está vivo. |
| `POST /mcp` | Endpoint MCP (Streamable HTTP, respuestas JSON — no SSE). Es la URL que se pega en los clientes. `GET` y `DELETE` devuelven 405: el servidor es sin estado, no mantiene sesiones. |

Ten en cuenta que la memoria de marcas se guarda en un único fichero JSON (`ART_DIRECTION_DATA`, por defecto `~/.mcp-art-direction`; en la imagen Docker es `/data` y va montada como volumen). Con autenticación todos los usuarios de un mismo servidor la comparten, y si la plataforma no tiene disco persistente se pierde en cada despliegue. Si vas a mantenerlo en producción, monta un volumen persistente.

## Cómo está hecho por dentro

```
src/
  knowledge/    Base de conocimiento sobre diseño:
                movimientos, retículas, Gestalt, semiótica,
                tipografía, color, metodología de estudio
                y catálogo de AI-tells

  engine/       brief.ts · directions.ts · promptCraft.ts
                evaluate.ts

  store/        memory.ts
                Perfiles de marca e historial (JSON atómico en ~/.mcp-art-direction;
                la antigua ubicación .data/ se lee una vez para migrar)

  server.ts     Las 6 herramientas MCP

  config.ts     Variables de entorno y selección de transporte
  http.ts       App Express: /health, /mcp, auth bearer, validación de Host
  version.ts    Versión leída de package.json
  index.ts      stdio por defecto; HTTP con --http o MCP_TRANSPORT=http
```

El conocimiento sobre diseño se almacena como datos tipados, de manera que pueda consultarse, auditarse y someterse a pruebas sin depender exclusivamente de las instrucciones de un prompt.

La documentación técnica está disponible en [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Desarrollo

```bash
npm run check      # typecheck + tests + build
npm test           # motor, evaluación, store, servidor y transporte HTTP
npm run dev        # tsx en local
```

Un detalle a tener en cuenta: `evaluate_creative` es heurístico — detección léxica de patrones en inglés y español; devuelve también las preguntas de la rúbrica para que el modelo aplique su propio juicio.

### Variables de entorno

| Variable | Descripción |
|---|---|
| `--http` / `MCP_TRANSPORT` | Activa el modo HTTP (`--http` o `MCP_TRANSPORT=http`). Por defecto es stdio. |
| `PORT` | Solo fija el puerto (defecto 3000); no activa HTTP por sí solo. |
| `HOST` | Interfaz de escucha (defecto `127.0.0.1`; la imagen Docker usa `0.0.0.0`). |
| `ALLOWED_HOSTS` | Lista separada por comas de hosts aceptados en la cabecera `Host` (protección DNS-rebinding). |
| `MCP_AUTH_TOKEN` | Bearer token (mín. 32 caracteres) exigido en `/mcp`. Sin él, `brand_memory` se desactiva en HTTP. |
| `MCP_AUTH_TOKENS` | Multiinquilino: pares `inquilino=token` separados por comas. Cada inquilino tiene su propia memoria de marcas aislada en `<dataDir>/tenants/<id>` (el token único equivale al inquilino `default`, que usa la raíz del directorio). No se puede combinar con `MCP_AUTH_TOKEN`. |
| `ART_DIRECTION_DATA` | Directorio donde se almacena la memoria de las marcas. Por defecto, `~/.mcp-art-direction`. |

## Licencia

El proyecto se distribuye bajo licencia MIT. Consulta el archivo [LICENSE](LICENSE).
