import { createRequire } from "node:module";

// Works from both src/ (tsx) and dist/ (built): package.json is one level up.
export const VERSION = (createRequire(import.meta.url)("../package.json") as { version: string }).version;
