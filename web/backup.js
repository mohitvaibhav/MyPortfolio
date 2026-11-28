import { mediaFields } from "./fields.js";
function toBase64(bytes) {
  const chunks = [];
  for (let i = 0; i < bytes.length; i += 16000)
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + 16000)));
  return btoa(chunks.join(""));
}
function save(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
async function hash(bytes) {
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))]
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("");
}
export async function exportBackup(s, report) {
  const files = [];
  for (const m of s.media) {
    report("Reading " + m.name + "…");
    const r = await fetch("/media/" + encodeURIComponent(m.id));
    if (!r.ok) throw Error("Could not read " + m.name);
    const bytes = new Uint8Array(await r.arrayBuffer());
    files.push({ ...m, sha256: await hash(bytes), bytes: toBase64(bytes) });
  }
  const backup = {
    format: "forma-portfolio-v1",
    created: new Date().toISOString(),
    sections: s.sections,
    entries: s.entries,
    messages: s.messages,
    metrics: s.metrics,
    files,
  };
  save(
    new Blob([JSON.stringify(backup)], { type: "application/json" }),
    "portfolio-backup-" + backup.created.slice(0, 10) + ".json",
  );
  report("Backup downloaded.");
}
export async function importBackup(file, s, post, report) {
  if (!file) throw Error("Choose a backup first.");
  const b = JSON.parse(await file.text());
  if (
    b.format !== "forma-portfolio-v1" ||
    !Array.isArray(b.files) ||
    !Array.isArray(b.entries)
  )
    throw Error("Invalid portfolio backup.");
  const mapping = new Map();
  for (const f of b.files) {
    const bytes = Uint8Array.from(atob(f.bytes), (c) => c.charCodeAt(0));
    if ((await hash(bytes)) !== f.sha256)
      throw Error("Backup file checksum failed for " + f.name);
    report("Restoring " + f.name + "…");
    if (s.media.some((m) => m.id === f.id)) {
      const r = await fetch("/media/" + encodeURIComponent(f.id));
      if (r.ok && (await hash(await r.arrayBuffer())) === f.sha256) {
        mapping.set(f.id, f.id);
        continue;
      }
    }
    const params = new URLSearchParams({
      name: f.name,
      folder: f.folder || "",
    });
    const r = await fetch("/api/admin/upload?" + params, {
      method: "POST",
      body: bytes,
    });
    const result = await r.json();
    if (!r.ok) throw Error(result.error);
    mapping.set(f.id, result.id);
  }
  for (const e of b.entries) {
    for (const v of [e.live, e.draft])
      if (v)
        for (const field of mediaFields) {
          if (Array.isArray(v[field]))
            v[field] = v[field].map((id) => mapping.get(id) || id);
          else if (v[field]) v[field] = mapping.get(v[field]) || v[field];
        }
  }
  await post("restore", {
    format: b.format,
    sections: b.sections,
    entries: b.entries,
    messages: b.messages,
    metrics: b.metrics,
  });
  report("Backup restored.");
}
