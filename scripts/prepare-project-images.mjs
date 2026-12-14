import { access, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const [agrocamp, jyrocam] = process.argv.slice(2);
if (!agrocamp || !jyrocam) throw new Error('Uso: node scripts/prepare-project-images.mjs "AgroCamp.png" "JyroCam.webp"');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "public", "assets", "projects");
await access(output);

for (const [id, source] of [["agrocamp", agrocamp], ["jyrocam", jyrocam]]) {
  const original = await sharp(source).metadata();
  const result = await sharp(source).rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 88, effort: 6 }).toFile(path.join(output, `${id}.webp`));
  const provenance = {
    origin: "Captura del proyecto proporcionada por el usuario para mostrar en su portfolio",
    originalFile: path.basename(source),
    originalDimensions: { width: original.width, height: original.height },
    derivedAsset: `${id}.webp`,
    operation: "Conversión WebP, calidad 88, ancho máximo 1600 px, sin recorte ni ampliación",
    width: result.width,
    height: result.height,
  };
  await writeFile(path.join(output, `${id}.origin.json`), `${JSON.stringify(provenance, null, 2)}\n`);
  console.log(`${id}: ${result.width}x${result.height}, ${Math.round(result.size / 1024)} KB`);
}
