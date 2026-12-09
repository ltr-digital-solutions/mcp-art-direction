import { join } from "node:path";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Config } from "./config.js";
import { createServer } from "./server.js";
import { BrandStore } from "./store/memory.js";

// Stores are per tenant: `default` (and stdio) uses the data dir root;
// every other tenant id gets its own subdirectory so brand memories stay
// isolated between users of one HTTP deployment.
export function createRuntime(config: Config, opts: { legacyFile?: string } = {}) {
  const stores = new Map<string, BrandStore>();
  const storeFor = (tenant: string): BrandStore => {
    let s = stores.get(tenant);
    if (!s) {
      const dir = tenant === "default" ? config.dataDir : join(config.dataDir, "tenants", tenant);
      s = new BrandStore(dir, tenant === "default" ? { legacyFile: opts.legacyFile } : {});
      stores.set(tenant, s);
    }
    return s;
  };
  return {
    stdioServer(): McpServer {
      return createServer({ store: storeFor("default") });
    },
    // null tenant = no auth configured → only the stateless tools.
    httpServerFactory(tenant: string | null): McpServer {
      return createServer({ store: tenant === null ? null : storeFor(tenant) });
    },
  };
}
