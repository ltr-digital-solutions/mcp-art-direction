#!/usr/bin/env node
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { loadConfig } from "./config.js";
import { createHttpApp } from "./http.js";
import { createRuntime } from "./runtime.js";

let config;
try {
  config = loadConfig();
} catch (err) {
  console.error(`mcp-art-direction: ${(err as Error).message}`);
  process.exit(1);
}

// Old default lived inside the package dir; read it once for migration when
// ART_DIRECTION_DATA is unset.
const legacyFile = process.env.ART_DIRECTION_DATA
  ? undefined
  : join(dirname(fileURLToPath(import.meta.url)), "../.data/store.json");

const runtime = createRuntime(config, { legacyFile });

if (config.transport === "http") {
  if (!config.tenants?.length) {
    console.error(
      "mcp-art-direction: MCP_AUTH_TOKEN(S) is not set — HTTP transport is unauthenticated, " +
        "so brand_memory is disabled (a public writable store would leak/tamper across users).",
    );
  }
  const app = createHttpApp({
    host: config.host,
    allowedHosts: config.allowedHosts,
    tenants: config.tenants,
    serverFactory: (tenant) => runtime.httpServerFactory(tenant),
  });
  const http = app.listen(config.port, config.host, () =>
    console.error(`mcp-art-direction listening on http://${config.host}:${config.port}/mcp`),
  );
  const shutdown = () => {
    const force = setTimeout(() => process.exit(0), 10_000);
    force.unref();
    http.close(() => process.exit(0));
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
} else {
  // Local mode: stdio for desktop clients (Claude Desktop, Cursor, Windsurf...).
  const server = runtime.stdioServer();
  await server.connect(new StdioServerTransport());
  console.error("mcp-art-direction running on stdio");
  const shutdown = () => {
    const force = setTimeout(() => process.exit(0), 10_000);
    force.unref();
    void server.close().then(() => process.exit(0));
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}
