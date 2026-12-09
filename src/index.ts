#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createServer } from "./server.js";

const port = process.env.PORT ? Number(process.env.PORT) : process.argv.includes("--http") ? 3000 : undefined;

if (port) {
  // Remote mode: streamable HTTP for hosted clients (ChatGPT connectors, web apps).
  // Stateless: a fresh transport+server per request — safe behind any proxy/PaaS.
  const express = (await import("express")).default;
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.all("/mcp", async (req, res) => {
    const server = createServer();
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });
    res.on("close", () => void transport.close().then(() => server.close()).catch(() => {}));
    try {
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (err) {
      if (!res.headersSent) res.status(500).json({ error: String(err) });
    }
  });

  app.get("/health", (_req, res) => res.json({ ok: true, server: "mcp-art-direction" }));

  app.listen(port, () => console.error(`mcp-art-direction listening on :${port} (POST /mcp)`));
} else {
  // Local mode: stdio for desktop clients (Claude Desktop, Cursor, Windsurf...).
  const server = createServer();
  await server.connect(new StdioServerTransport());
  console.error("mcp-art-direction running on stdio");
}
