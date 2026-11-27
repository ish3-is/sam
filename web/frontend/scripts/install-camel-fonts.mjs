import { access, copyFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";

const source = process.argv[2];
if (!source) throw new Error("Pass the directory containing the original Camel OTF files.");
const destination = new URL("../public/research/fonts/", import.meta.url);
const weights = { Thin: 100, ExtraLight: 200, Light: 300, Regular: 400, Medium: 500, Bold: 800, ExtraBold: 900 };
await mkdir(destination, { recursive: true });
let installed = 0;
for (const [name, weight] of Object.entries(weights)) {
  const original = resolve(source, `TheYearofTheCamel-${name}.otf`);
  const supplied = resolve(source, `ArbFONTS-TheYearofTheCamel-${name}.otf`);
  const file = await access(original).then(() => original, () => access(supplied).then(() => supplied, () => null));
  if (file) {
    await copyFile(file, new URL(`camel-${weight}.otf`, destination));
    installed += 1;
  }
}
if (!installed) throw new Error("No matching Camel OTF files were found.");
console.log(`Installed ${installed} Camel weights for local builds.`);
