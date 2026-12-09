import { describe, it, expect } from "vitest";
import { homedir } from "node:os";
import { join } from "node:path";
import { loadConfig } from "../src/config.js";

const argv = ["node", "index.js"];

describe("loadConfig", () => {
  it("runs stdio by default — PORT alone does NOT select http", () => {
    const c = loadConfig(argv, { PORT: "3917" });
    expect(c.transport).toBe("stdio");
    expect(c.port).toBe(3917);
  });

  it("selects http via --http flag or MCP_TRANSPORT=http", () => {
    expect(loadConfig([...argv, "--http"], {}).transport).toBe("http");
    expect(loadConfig(argv, { MCP_TRANSPORT: "http" }).transport).toBe("http");
    expect(loadConfig(argv, { MCP_TRANSPORT: "stdio" }).transport).toBe("stdio");
  });

  it("rejects unknown MCP_TRANSPORT values", () => {
    expect(() => loadConfig(argv, { MCP_TRANSPORT: "sse" })).toThrow(/MCP_TRANSPORT/);
  });

  it("validates PORT", () => {
    expect(() => loadConfig(argv, { PORT: "abc" })).toThrow(/PORT/);
    expect(() => loadConfig(argv, { PORT: "0" })).toThrow(/PORT/);
    expect(() => loadConfig(argv, { PORT: "70000" })).toThrow(/PORT/);
    expect(() => loadConfig(argv, { PORT: "80.5" })).toThrow(/PORT/);
    expect(loadConfig(argv, { PORT: "8080" }).port).toBe(8080);
  });

  it("defaults host to 127.0.0.1 and honours HOST", () => {
    expect(loadConfig(argv, {}).host).toBe("127.0.0.1");
    expect(loadConfig(argv, { HOST: "0.0.0.0" }).host).toBe("0.0.0.0");
  });

  it("parses ALLOWED_HOSTS", () => {
    expect(loadConfig(argv, { ALLOWED_HOSTS: "a.example, b.example ,, " }).allowedHosts).toEqual(["a.example", "b.example"]);
    expect(loadConfig(argv, { ALLOWED_HOSTS: " , " }).allowedHosts).toBeUndefined();
    expect(loadConfig(argv, {}).allowedHosts).toBeUndefined();
  });

  it("requires MCP_AUTH_TOKEN >= 32 chars, mapped to tenant 'default'", () => {
    expect(() => loadConfig(argv, { MCP_AUTH_TOKEN: "short" })).toThrow(/32/);
    expect(loadConfig(argv, { MCP_AUTH_TOKEN: "x".repeat(32) }).tenants).toEqual([{ id: "default", token: "x".repeat(32) }]);
    expect(loadConfig(argv, {}).tenants).toBeUndefined();
  });

  it("parses MCP_AUTH_TOKENS tenant=token pairs", () => {
    const c = loadConfig(argv, { MCP_AUTH_TOKENS: `a=${"a".repeat(32)}, b-1=${"b".repeat(40)}` });
    expect(c.tenants).toEqual([
      { id: "a", token: "a".repeat(32) },
      { id: "b-1", token: "b".repeat(40) },
    ]);
  });

  it("rejects bad MCP_AUTH_TOKENS entries", () => {
    const tok = "x".repeat(32);
    expect(() => loadConfig(argv, { MCP_AUTH_TOKENS: "Bad Id=" + tok })).toThrow(/tenant=token/);
    expect(() => loadConfig(argv, { MCP_AUTH_TOKENS: "a=short" })).toThrow(/32/);
    expect(() => loadConfig(argv, { MCP_AUTH_TOKENS: "notoken" })).toThrow();
    expect(() => loadConfig(argv, { MCP_AUTH_TOKENS: `a=${tok},a=${"y".repeat(32)}` })).toThrow(/duplicate tenant/);
    expect(() => loadConfig(argv, { MCP_AUTH_TOKENS: `a=${tok},b=${tok}` })).toThrow(/duplicate token/);
    expect(() => loadConfig(argv, { MCP_AUTH_TOKEN: tok, MCP_AUTH_TOKENS: `a=${tok}` })).toThrow(/not both/);
  });

  it("defaults dataDir under the home directory", () => {
    expect(loadConfig(argv, {}).dataDir).toBe(join(homedir(), ".mcp-art-direction"));
    expect(loadConfig(argv, { ART_DIRECTION_DATA: "/tmp/x" }).dataDir).toBe("/tmp/x");
  });
});
