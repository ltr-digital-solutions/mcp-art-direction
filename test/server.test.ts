import { describe, it, expect, afterEach } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createServer } from "../src/server.js";
import { BrandStore } from "../src/store/memory.js";

let dirs: string[] = [];
function store(): BrandStore {
  const d = mkdtempSync(join(tmpdir(), "mcp-ad-srv-"));
  dirs.push(d);
  return new BrandStore(d);
}
afterEach(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
  dirs = [];
});

async function clientFor(opts: Parameters<typeof createServer>[0]) {
  const server = createServer(opts);
  const [ct, st] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test", version: "0" });
  await Promise.all([server.connect(st), client.connect(ct)]);
  return { client, server };
}

const text = (r: Awaited<ReturnType<Client["callTool"]>>) =>
  (r.content as { type: string; text: string }[])[0]!.text;

describe("tool registration", () => {
  it("exposes 6 annotated tools with a store", async () => {
    const { client, server } = await clientFor({ store: store() });
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual([
      "analyze_brief", "brand_memory", "craft_image_prompt", "evaluate_creative",
      "knowledge_lookup", "propose_directions",
    ]);
    for (const t of tools) expect(t.annotations).toBeDefined();
    expect(tools.find((t) => t.name === "analyze_brief")!.annotations!.readOnlyHint).toBe(true);
    expect(tools.find((t) => t.name === "brand_memory")!.annotations!.readOnlyHint).toBe(false);
    await Promise.all([client.close(), server.close()]);
  });

  it("exposes only 5 tools without a store", async () => {
    const { client, server } = await clientFor({ store: null });
    const { tools } = await client.listTools();
    expect(tools).toHaveLength(5);
    expect(tools.map((t) => t.name)).not.toContain("brand_memory");
    await Promise.all([client.close(), server.close()]);
  });
});

describe("tool happy paths", () => {
  it("analyze_brief / propose_directions / craft_image_prompt / knowledge_lookup", async () => {
    const { client, server } = await clientFor({ store: store() });
    const brief = { brand: "Acme", pieceType: "poster", objective: "launch" };

    const a = await client.callTool({ name: "analyze_brief", arguments: brief });
    expect(JSON.parse(text(a)).summary).toContain("Acme");

    const d = await client.callTool({ name: "propose_directions", arguments: { ...brief, count: 2 } });
    const directions = JSON.parse(text(d));
    expect(directions).toHaveLength(2);

    const c = await client.callTool({ name: "craft_image_prompt", arguments: { direction: directions[0], subject: "a chair" } });
    expect(JSON.parse(text(c)).prompt).toContain("a chair");

    const k = await client.callTool({ name: "knowledge_lookup", arguments: { domain: "movements", query: "swiss" } });
    expect(text(k)).toContain("Swiss");
    await Promise.all([client.close(), server.close()]);
  });

  it("knowledge_lookup query filters non-movement domains", async () => {
    const { client, server } = await clientFor({ store: null });
    const r = await client.callTool({ name: "knowledge_lookup", arguments: { domain: "grids", query: "broken" } });
    const grids = JSON.parse(text(r));
    expect(grids).toHaveLength(1);
    expect(grids[0].id).toBe("broken-grid");
    await Promise.all([client.close(), server.close()]);
  });
});

describe("validation and errors", () => {
  it("rejects bad hex, non-integer count and empty brand", async () => {
    const { client, server } = await clientFor({ store: store() });
    // SDK 1.32 surfaces input-validation failures as isError results, not rejections.
    const dir = JSON.parse(text(await client.callTool({
      name: "propose_directions",
      arguments: { brand: "A", pieceType: "poster", objective: "x", count: 1 },
    })))[0];
    const badHex = await client.callTool({
      name: "craft_image_prompt",
      arguments: { direction: { ...dir, palette: [{ hex: "blue", role: "ink", note: "" }] }, subject: "a chair" },
    });
    expect(badHex.isError).toBe(true);
    expect(text(badHex)).toContain("validation");
    const badCount = await client.callTool({
      name: "propose_directions",
      arguments: { brand: "A", pieceType: "poster", objective: "x", count: 2.5 },
    });
    expect(badCount.isError).toBe(true);
    const emptyBrand = await client.callTool({
      name: "analyze_brief",
      arguments: { brand: "", pieceType: "poster", objective: "x" },
    });
    expect(emptyBrand.isError).toBe(true);
    await Promise.all([client.close(), server.close()]);
  });

  it("brand_memory get on unknown brand returns isError, and name-less actions fail", async () => {
    const { client, server } = await clientFor({ store: store() });
    const r = await client.callTool({ name: "brand_memory", arguments: { action: "get", name: "Nobody" } });
    expect(r.isError).toBe(true);
    expect(text(r)).toContain("Nobody");
    const r2 = await client.callTool({ name: "brand_memory", arguments: { action: "history" } });
    expect(r2.isError).toBe(true);
    await Promise.all([client.close(), server.close()]);
  });

  it("brand_memory round-trips a profile", async () => {
    const { client, server } = await clientFor({ store: store() });
    await client.callTool({ name: "brand_memory", arguments: { action: "save", name: "Acme", palette: ["#FF0000"], voice: "dry" } });
    const r = await client.callTool({ name: "brand_memory", arguments: { action: "get", name: "Acme" } });
    const b = JSON.parse(text(r));
    expect(b.palette).toEqual(["#FF0000"]);
    expect(b.voice).toBe("dry");
    await Promise.all([client.close(), server.close()]);
  });

  it("evaluate twice with the same description records one history entry and no self-warning", async () => {
    const { client, server } = await clientFor({ store: store() });
    const desc = "asymmetric grid poster grotesque type red accent documentary photography";
    await client.callTool({ name: "evaluate_creative", arguments: { description: desc, brand: "Acme" } });
    const again = await client.callTool({ name: "evaluate_creative", arguments: { description: desc, brand: "Acme" } });
    expect(JSON.parse(text(again)).similarityWarnings).toHaveLength(0);
    const hist = await client.callTool({ name: "brand_memory", arguments: { action: "history", name: "Acme" } });
    expect(JSON.parse(text(hist))).toHaveLength(1);
    await Promise.all([client.close(), server.close()]);
  });

  it("evaluate with brand but no store marks memory disabled", async () => {
    const { client, server } = await clientFor({ store: null });
    const r = await client.callTool({
      name: "evaluate_creative",
      arguments: { description: "asymmetric grid poster grotesque type red accent documentary photography", brand: "Acme" },
    });
    expect(JSON.parse(text(r)).memory).toBe("disabled on this server");
    await Promise.all([client.close(), server.close()]);
  });
});
