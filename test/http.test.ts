import { describe, it, expect, afterEach } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import type { AddressInfo } from "node:net";
import { request as httpRequest, type Server } from "node:http";
import { createHttpApp } from "../src/http.js";
import { createServer } from "../src/server.js";
import { BrandStore } from "../src/store/memory.js";
import { VERSION } from "../src/version.js";

let dirs: string[] = [];
let servers: Server[] = [];
afterEach(async () => {
  for (const s of servers) await new Promise<void>((r) => s.close(() => r()));
  servers = [];
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
  dirs = [];
});

async function listen(opts: {
  tenants?: { id: string; token: string }[];
  factory?: (tenant: string | null) => ReturnType<typeof createServer>;
  dataDir?: string;
}) {
  const dir = opts.dataDir ?? mkdtempSync(join(tmpdir(), "mcp-ad-http-"));
  dirs.push(dir);
  const store = new BrandStore(dir);
  const app = createHttpApp({
    host: "127.0.0.1",
    tenants: opts.tenants,
    serverFactory: opts.factory ?? (() => createServer({ store })),
  });
  const srv = app.listen(0, "127.0.0.1");
  servers.push(srv);
  await new Promise<void>((r) => srv.once("listening", r));
  const { port } = srv.address() as AddressInfo;
  return `http://127.0.0.1:${port}`;
}

const init = { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } } };
const mcpHeaders = { "content-type": "application/json", accept: "application/json, text/event-stream" };
const post = (base: string, body: unknown, headers: Record<string, string> = {}) =>
  fetch(`${base}/mcp`, { method: "POST", headers: { ...mcpHeaders, ...headers }, body: JSON.stringify(body) });

describe("http transport", () => {
  it("serves /health with the package version", async () => {
    const base = await listen({});
    const r = await fetch(`${base}/health`);
    expect(r.status).toBe(200);
    const body = await r.json() as any;
    expect(body.ok).toBe(true);
    expect(body.version).toBe(VERSION);
  });

  it("handles initialize and tools/list", async () => {
    const base = await listen({});
    const r = await post(base, init);
    expect(r.status).toBe(200);
    const body = await r.json() as any;
    expect(body.result.serverInfo.name).toBe("mcp-art-direction");
    const list = await post(base, { jsonrpc: "2.0", id: 2, method: "tools/list" });
    expect((await list.json() as any).result.tools.length).toBe(6);
  });

  it("rejects a disallowed Host header (DNS rebinding)", async () => {
    const base = await listen({});
    const { hostname, port } = new URL(base);
    // fetch() controls the Host header; use a raw request to spoof it.
    const status = await new Promise<number>((resolve, reject) => {
      const req = httpRequest(
        { hostname, port, path: "/mcp", method: "POST", headers: { ...mcpHeaders, host: "evil.example" } },
        (res) => res.resume().on("end", () => resolve(res.statusCode ?? 0)),
      );
      req.on("error", reject);
      req.end(JSON.stringify(init));
    });
    expect(status).toBe(403);
  });

  it("returns 405 with Allow: POST on GET and DELETE /mcp", async () => {
    const base = await listen({});
    for (const method of ["GET", "DELETE"]) {
      const r = await fetch(`${base}/mcp`, { method, headers: mcpHeaders });
      expect(r.status).toBe(405);
      expect(r.headers.get("allow")).toBe("POST");
      expect((await r.json() as any).error.code).toBe(-32000);
    }
  });

  it("enforces bearer auth when tokens are configured", async () => {
    const base = await listen({ tenants: [{ id: "default", token: "t".repeat(32) }] });
    const noAuth = await post(base, init);
    expect(noAuth.status).toBe(401);
    expect(noAuth.headers.get("www-authenticate")).toBe("Bearer");
    expect((await noAuth.json() as any).error.code).toBe(-32001);

    const wrong = await post(base, init, { authorization: "Bearer " + "x".repeat(32) });
    expect(wrong.status).toBe(401);

    const ok = await post(base, init, { authorization: "Bearer " + "t".repeat(32) });
    expect(ok.status).toBe(200);

    const health = await fetch(`${base}/health`);
    expect(health.status).toBe(200);
  });

  it("isolates brand memory per tenant", async () => {
    const dataDir = mkdtempSync(join(tmpdir(), "mcp-ad-ten-"));
    dirs.push(dataDir);
    const stores = new Map<string, BrandStore>();
    const base = await listen({
      dataDir,
      tenants: [
        { id: "default", token: "a".repeat(32) },
        { id: "b", token: "b".repeat(32) },
      ],
      factory: (tenant) => {
        if (tenant === null) return createServer({ store: null });
        const dir = tenant === "default" ? dataDir : join(dataDir, "tenants", tenant);
        let s = stores.get(tenant);
        if (!s) stores.set(tenant, (s = new BrandStore(dir)));
        return createServer({ store: s });
      },
    });
    const call = (token: string, name: string, args: unknown) =>
      fetch(`${base}/mcp`, {
        method: "POST",
        headers: { ...mcpHeaders, authorization: `Bearer ${token}` },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }),
      }).then((r) => r.json() as Promise<any>);

    const save = await call("a".repeat(32), "brand_memory", { action: "save", name: "Acme", palette: ["#112233"] });
    expect(save.result).toBeDefined();
    const getA = await call("a".repeat(32), "brand_memory", { action: "get", name: "Acme" });
    expect(getA.result.content[0].text).toContain("Acme");
    const getB = await call("b".repeat(32), "brand_memory", { action: "get", name: "Acme" });
    expect(getB.result.isError).toBe(true);
    expect(getB.result.content[0].text).toContain("No profile");
    // tenant B store lives under dataDir/tenants/b, default at the root
    const bFile = join(dataDir, "tenants", "b", "store.json");
    await call("b".repeat(32), "brand_memory", { action: "save", name: "OnlyB" });
    expect((await import("node:fs")).existsSync(bFile)).toBe(true);
    expect((await import("node:fs")).existsSync(join(dataDir, "store.json"))).toBe(true);
  });

  it("returns 500 without leaking internals when the factory throws", async () => {
    const base = await listen({
      factory: () => {
        throw new Error("secret internals");
      },
    });
    const r = await post(base, init);
    expect(r.status).toBe(500);
    const body = await r.json() as any;
    expect(body.error.code).toBe(-32603);
    expect(JSON.stringify(body)).not.toContain("secret internals");
  });
});
