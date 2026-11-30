import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
process.chdir(root);
const types = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};
export const assetMap = {};
async function collect(dir) {
  for (const ent of await fs.readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      await collect(file);
      continue;
    }
    const rel = "/" + path.relative("web", file).split(path.sep).join("/");
    assetMap[rel] = [
      types[path.extname(file)] || "application/octet-stream",
      (await fs.readFile(file)).toString("base64"),
    ];
  }
}
await collect("web");
const certificates = {};
for (const { file } of (await import("../src/initial-content.mjs")).initialCertificates) {
  certificates[file] = (await fs.readFile(path.join(root, "certificates", file))).toString("base64");
}
const modules = [
  "web/fields.js",
  "web/ui.js",
  "web/views.js",
  "src/initial-content.mjs",
  "src/seed.mjs",
  "src/data.mjs",
  "src/media.mjs",
  "src/restore.mjs",
  "src/github.mjs",
  "src/router.mjs",
];
const parts = await Promise.all(
  modules.map(async (f) =>
    (await fs.readFile(f, "utf8"))
      .replace(/^import\s*\{[^}]*\}\s*from\s*['\"][^'\"]+['\"];?\s*$/gm, "")
      .replace(/^export /gm, ""),
  ),
);
const end = `const builtAssets=${JSON.stringify(assetMap)};
function asset(path,method){const a=builtAssets[path];if(!Array.isArray(a))return null;return new Response(method==='HEAD'?null:(Uint8Array.fromBase64?Uint8Array.fromBase64(a[1]):Uint8Array.from(atob(a[1]),c=>c.charCodeAt(0))),{headers:{'content-type':a[0],'cache-control':'public, max-age=0, must-revalidate','x-content-type-options':'nosniff'}})}
const certificateBytes = ${JSON.stringify(certificates)};
function readInitialCertificate(file) {
  const b64 = certificateBytes[file];
  return Uint8Array.fromBase64 ? Uint8Array.fromBase64(b64) : Uint8Array.from(atob(b64), c => c.charCodeAt(0));
}
export default {fetch:handler(asset,readInitialCertificate)};`;
await fs.mkdir("dist/server", { recursive: true });
await fs.writeFile("dist/server/index.js", parts.join("\n") + "\n" + end);
await fs.cp("web", "dist/client", { recursive: true });
console.log(
  "Built Worker and",
  Object.keys(assetMap).length,
  "browser assets.",
);
