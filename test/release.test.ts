import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const req = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

describe("version consistency", () => {
  const pkg = req("../package.json") as { version: string };
  const tag = `#v${pkg.version}`;

  it("plugin.json version matches package.json", () => {
    expect((req("../plugins/art-direction/plugin.json") as { version: string }).version).toBe(pkg.version);
  });

  it("mcp.json install ref is pinned to the package version", () => {
    const mcp = JSON.parse(read("plugins/art-direction/mcp.json"));
    const args: string[] = mcp.mcpServers["art-direction"].args;
    expect(args.join(" ")).toContain(tag);
  });

  it("every #v ref in the READMEs matches the package version", () => {
    for (const file of ["README.md", "README.en.md"]) {
      const refs = [...read(file).matchAll(/#v[\d.]+/g)].map((m) => m[0]);
      expect(refs.length).toBeGreaterThan(0);
      for (const r of refs) expect(r).toBe(tag);
    }
  });
});
