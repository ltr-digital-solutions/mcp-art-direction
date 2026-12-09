import { homedir } from "node:os";
import { join } from "node:path";

export interface Tenant {
  id: string;
  token: string;
}

export interface Config {
  transport: "stdio" | "http";
  host: string;
  port: number;
  allowedHosts?: string[];
  tenants?: Tenant[];
  dataDir: string;
}

const TENANT_ID = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const TOKEN_RULE = "tokens must be at least 32 characters (use e.g. `openssl rand -hex 32`)";

function parseTenants(env: NodeJS.ProcessEnv): Tenant[] | undefined {
  const single = env.MCP_AUTH_TOKEN;
  const multi = env.MCP_AUTH_TOKENS;
  if (single && multi) throw new Error("Set MCP_AUTH_TOKEN or MCP_AUTH_TOKENS, not both");
  if (single !== undefined) {
    if (single.length < 32) throw new Error(`MCP_AUTH_TOKEN: ${TOKEN_RULE}`);
    return [{ id: "default", token: single }];
  }
  if (multi === undefined || multi.trim() === "") return undefined;
  const tenants: Tenant[] = [];
  for (const pair of multi.split(",")) {
    const eq = pair.indexOf("=");
    const id = pair.slice(0, eq).trim();
    const token = eq === -1 ? "" : pair.slice(eq + 1).trim();
    if (eq === -1 || !TENANT_ID.test(id)) {
      throw new Error(`Invalid MCP_AUTH_TOKENS entry "${pair.trim()}": expected tenant=token with tenant matching ${TENANT_ID}`);
    }
    if (token.length < 32) throw new Error(`MCP_AUTH_TOKENS tenant "${id}": ${TOKEN_RULE}`);
    tenants.push({ id, token });
  }
  if (new Set(tenants.map((t) => t.id)).size !== tenants.length) {
    throw new Error("MCP_AUTH_TOKENS: duplicate tenant ids");
  }
  if (new Set(tenants.map((t) => t.token)).size !== tenants.length) {
    throw new Error("MCP_AUTH_TOKENS: duplicate tokens");
  }
  return tenants;
}

export function loadConfig(argv = process.argv, env = process.env): Config {
  const mt = env.MCP_TRANSPORT;
  if (mt !== undefined && mt !== "" && mt !== "stdio" && mt !== "http") {
    throw new Error(`Invalid MCP_TRANSPORT "${mt}": expected "stdio" or "http"`);
  }
  const transport: Config["transport"] = argv.includes("--http") || mt === "http" ? "http" : "stdio";

  let port = 3000;
  if (env.PORT !== undefined && env.PORT !== "") {
    const n = Number(env.PORT);
    if (!Number.isInteger(n) || n < 1 || n > 65535) {
      throw new Error(`Invalid PORT "${env.PORT}": expected an integer between 1 and 65535`);
    }
    port = n;
  }

  const allowedHosts = env.ALLOWED_HOSTS?.split(",").map((h) => h.trim()).filter((h) => h.length > 0);

  return {
    transport,
    host: env.HOST ?? "127.0.0.1",
    port,
    allowedHosts: allowedHosts?.length ? allowedHosts : undefined,
    tenants: parseTenants(env),
    dataDir: env.ART_DIRECTION_DATA ?? join(homedir(), ".mcp-art-direction"),
  };
}
