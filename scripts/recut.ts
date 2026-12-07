// Re-run the cutout from the white originals in art-raw/ (after improving cutout.ts).
//   npx tsx scripts/recut.ts dev-standup cover-nurse-handoff ...
import sharp from "sharp";
import { copyFileSync, unlinkSync } from "node:fs";
import { cutout } from "./cutout.js";
const RAW = new URL("../art-raw/", import.meta.url).pathname;
const OUT = new URL("../public/img/", import.meta.url).pathname;
for (const name of process.argv.slice(2)) {
  const png = `${OUT}${name}.png`;
  copyFileSync(`${RAW}${name}.png`, png);
  await cutout(png);
  await sharp(png).resize({ width: 640, withoutEnlargement: true }).webp({ quality: 84, alphaQuality: 90 }).toFile(`${OUT}${name}.webp`);
  unlinkSync(png);
  console.log(`recut ${name}`);
}
