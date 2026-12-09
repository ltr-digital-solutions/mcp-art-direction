import { describe, it, expect, afterEach } from "vitest";
import { mkdtempSync, rmSync, existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createRuntime } from "../src/runtime.js";
import { loadConfig } from "../src/config.js";

let dirs: string[] = [];
function tmp(): string {
  const d = mkdtempSync(join(tmpdir(), "mcp-ad-rt-"));
  dirs.push(d);
  return d;
}
afterEach(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
  dirs = [];
});

async function listToolNames(server: ReturnType<ReturnType<typeof createRuntime>["stdioServer"]>) {
  const [ct, st] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "t", version: "0" });
  await Promise.all([server.connect(st), client.connect(ct)]);
  const { tools } = await client.listTools();
  await Promise.all([client.close(), server.close()]);
  return tools.map((t) => t.name);
}

const cfg = (over: NodeJS.ProcessEnv) => loadConfig(["node", "x"], over);

describe("createRuntime", () => {
  it("stdio server exposes all 6 tools", async () => {
    const rt = createRuntime(cfg({ ART_DIRECTION_DATA: tmp() }));
    expect(await listToolNames(rt.stdioServer())).toContain("brand_memory");
    expect(await listToolNames(rt.stdioServer())).toHaveLength(6);
  });

  it("null tenant (no auth) gets no brand_memory — 5 tools", async () => {
    const rt = createRuntime(cfg({ ART_DIRECTION_DATA: tmp() }));
    expect(await listToolNames(rt.httpServerFactory(null))).toHaveLength(5);
  });

  it("routes tenants to isolated data dirs", async () => {
    const dir = tmp();
    const rt = createRuntime(cfg({
      ART_DIRECTION_DATA: dir,
      MCP_AUTH_TOKENS: `a=${"a".repeat(32)},b=${"b".repeat(32)}`,
    }));
    const [ct, st] = InMemoryTransport.createLinkedPair();
    const srv = rt.httpServerFactory("b");
    const client = new Client({ name: "t", version: "0" });
    await Promise.all([srv.connect(st), client.connect(ct)]);
    await client.callTool({ name: "brand_memory", arguments: { action: "save", name: "B", palette: ["#111111"] } });
    await Promise.all([client.close(), srv.close()]);
    expect(existsSync(join(dir, "tenants", "b", "store.json"))).toBe(true);
    // default store untouched
    expect(existsSync(join(dir, "store.json"))).toBe(false);
  });

  it("passes legacyFile only to the default store", async () => {
    const dir = tmp();
    const legacyDir = tmp();
    const legacyFile = join(legacyDir, "store.json");
    writeFileSync(legacyFile, JSON.stringify({
      brands: { Old: { name: "Old", palette: [], typography: {}, neverList: [], createdAt: "x", updatedAt: "x" } },
      generations: [],
    }));
    const rt = createRuntime(cfg({ ART_DIRECTION_DATA: dir }), { legacyFile });
    const [ct, st] = InMemoryTransport.createLinkedPair();
    const srv = rt.httpServerFactory("default");
    const client = new Client({ name: "t", version: "0" });
    await Promise.all([srv.connect(st), client.connect(ct)]);
    const r = await client.callTool({ name: "brand_memory", arguments: { action: "get", name: "Old" } });
    expect(JSON.parse((r.content as { text: string }[])[0]!.text).name).toBe("Old");
    await Promise.all([client.close(), srv.close()]);
  });
});
