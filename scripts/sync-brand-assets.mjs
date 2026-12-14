import { access, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "public", "brands");
await access(output);
const inventory = JSON.parse(await readFile(path.join(root, "src", "lib", "technologies.json"), "utf8"));
const escape = (value) => value.replace(/[<>&"']/g, (character) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[character]);
const catalog = { web: [], native: [] };
const sources = [];

function textAsset(name) {
  const size = name.length > 20 ? 16 : name.length > 15 ? 20 : 27;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 56" width="240" height="56"><title>${escape(name)}</title><text x="120" y="36" text-anchor="middle" fill="#dedbdb" font-family="Arial,sans-serif" font-size="${size}" font-weight="500" letter-spacing="-.6">${escape(name)}</text></svg>\n`;
}

for (const [category, entries] of Object.entries(inventory)) {
  // Bounded parallel downloads; these files are served locally, never by the CDN at runtime.
  for (let offset = 0; offset < entries.length; offset += 6) {
    const batch = await Promise.all(entries.slice(offset, offset + 6).map(async ([id, name, source]) => {
      let content;
      let url = null;
      if (source.startsWith("dev:")) url = `https://raw.githubusercontent.com/devicons/devicon/master/icons/${source.slice(4)}`;
      if (source.startsWith("si:")) url = `https://raw.githubusercontent.com/simple-icons/simple-icons/develop/icons/${source.slice(3)}.svg`;
      if (url) {
        try {
          const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          content = await response.text();
          if (!content.includes("<svg") || /<(script|foreignObject|image)\b|\bon[a-z]+\s*=/i.test(content)) throw new Error("Unsupported SVG content");
          if (source.startsWith("si:")) content = content.replace(/<svg\b/, '<svg fill="#d9d6d7"');
        } catch (error) {
          console.warn(`${name}: ${error.message}; using a typographic name, not an invented logo.`);
        }
      }
      const wordmark = !content;
      content ||= textAsset(name);
      await writeFile(path.join(output, `${id}.svg`), content);
      return {
        logo: { id, name, src: `/brands/${id}.svg`, width: wordmark ? 240 : 40, height: wordmark ? 56 : 40, wordmark },
        provenance: { id, name, type: wordmark ? "typographic-name" : "sourced-icon", source: wordmark ? null : url, sha256: createHash("sha256").update(content).digest("hex") },
      };
    }));
    for (const result of batch) { catalog[category].push(result.logo); sources.push(result.provenance); }
  }
}

await writeFile(path.join(output, "catalog.json"), `${JSON.stringify(catalog, null, 2)}\n`);
await writeFile(path.join(output, "SOURCES.json"), `${JSON.stringify(sources, null, 2)}\n`);
console.log(`Prepared ${sources.length} local technology assets (${sources.filter((item) => item.type === "sourced-icon").length} sourced icons, the rest typographic names).`);
