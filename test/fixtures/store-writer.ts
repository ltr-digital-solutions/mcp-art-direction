import { BrandStore } from "../../src/store/memory.js";

const [dir, prefix] = process.argv.slice(2);
const s = new BrandStore(dir!);
s.upsertBrand({ name: prefix! });
for (let i = 0; i < 40; i++) {
  s.recordGeneration({ brand: prefix!, pieceType: "p", descriptor: `d${i}`, palette: [] });
}
console.log(`${prefix} done`);
