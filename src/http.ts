import { createHash, timingSafeEqual } from "node:crypto";
import type { Express, NextFunction, Request, Response } from "express";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import type { Tenant } from "./config.js";
import { VERSION } from "./version.js";

const rpcError = (code: number, message: string) => ({ jsonrpc: "2.0", error: { code, message }, id: null });

const sha256 = (s: string) => createHash("sha256").update(s).digest();

export function createHttpApp(opts: {
  host: string;
  allowedHosts?: string[];
  tenants?: Tenant[];
  serverFactory: (tenant: string | null) => McpServer;
}): Express {
  const app = createMcpExpressApp({ host: opts.host, allowedHosts: opts.allowedHosts });
  app.disable("x-powered-by");

  app.get("/health", (_req, res) => res.json({ ok: true, server: "mcp-art-direction", version: VERSION }));

  if (opts.tenants?.length) {
    const digests = opts.tenants.map((t) => ({ id: t.id, digest: sha256(t.token) }));
    app.use("/mcp", (req: Request, res: Response, next: NextFunction) => {
      const header = req.headers.authorization ?? "";
      const presented = header.startsWith("Bearer ") ? header.slice(7) : "";
      const presentedDigest = sha256(presented);
      // Constant-work comparison: no early exit on match.
      let tenant: string | null = null;
      for (const t of digests) {
        if (timingSafeEqual(presentedDigest, t.digest)) tenant = t.id;
      }
      if (tenant === null) {
        res.set("WWW-Authenticate", "Bearer").status(401).json(rpcError(-32001, "Unauthorized"));
        return;
      }
      res.locals.tenant = tenant;
      next();
    });
  }

  // Stateless: a fresh server+transport per request — safe behind any proxy/PaaS.
  app.post("/mcp", async (req, res) => {
    let server: McpServer | undefined;
    try {
      server = opts.serverFactory(res.locals.tenant ?? null);
      const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
        enableJsonResponse: true,
      });
      res.on("close", () => void transport.close().then(() => server?.close()).catch(() => {}));
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (err) {
      console.error("mcp-art-direction: /mcp request failed:", err);
      if (!res.headersSent) res.status(500).json(rpcError(-32603, "Internal server error"));
    }
  });

  const methodNotAllowed = (_req: Request, res: Response) => {
    res.set("Allow", "POST").status(405).json(rpcError(-32000, "Method not allowed."));
  };
  app.get("/mcp", methodNotAllowed);
  app.delete("/mcp", methodNotAllowed);

  return app;
}
