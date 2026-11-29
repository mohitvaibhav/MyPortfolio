import { sql, clean, fail, freshId, limitedBytes, metric } from "./data.mjs";
import { samplePdf } from "./seed.mjs";
const starts = (a, head) => head.every((v, i) => a[i] === v);
function safeSvg(bytes) {
  // Accept an intentionally small SVG vocabulary. Reject active, external and ambiguous syntax.
  const source = new TextDecoder("utf-8", { fatal: true })
    .decode(bytes)
    .trim()
    .replace(/^<\?xml[^?]*\?>\s*/, "");
  const parts = source.match(/<[^>]*>|[^<]+/g) || [];
  const stack = [];
  let root = false;
  const tags = new Set(
    "svg g path rect circle ellipse line polyline polygon title desc".split(
      " ",
    ),
  );
  const props = new Set(
    "xmlns viewBox width height x y x1 y1 x2 y2 cx cy r rx ry d points fill stroke stroke-width opacity fill-opacity stroke-opacity transform fill-rule stroke-linecap stroke-linejoin preserveAspectRatio".split(
      " ",
    ),
  );
  for (const part of parts) {
    if (!part.startsWith("<")) {
      if (
        /[&<>]/.test(part) ||
        (!["title", "desc"].includes(stack.at(-1)) && part.trim())
      )
        fail(415, "Unsupported SVG text.");
      continue;
    }
    const m = part.match(/^<(\/?)([A-Za-z]+)([\s\S]*?)(\/?)>$/);
    if (!m || !tags.has(m[2])) fail(415, "SVG contains unsupported elements.");
    if (m[1]) {
      if (m[3].trim() || m[4] || stack.pop() !== m[2])
        fail(415, "Invalid SVG nesting.");
      continue;
    }
    if (!stack.length) {
      if (root || m[2] !== "svg") fail(415, "Invalid SVG root.");
      root = true;
    }
    let attrs = m[3];
    const names = new Set();
    while (attrs.trim()) {
      const a = attrs.match(/^\s+([\w-]+)\s*=\s*(["'])([^"'<>]*)\2/);
      if (!a || !props.has(a[1]) || names.has(a[1]))
        fail(415, "Unsupported SVG attribute.");
      names.add(a[1]);
      const val = a[3];
      if (
        a[1] === "xmlns"
          ? val !== "http://www.w3.org/2000/svg"
          : !/^[-a-zA-Z0-9#.,+%()\s]*$/.test(val) ||
            /url|javascript|expression|var\(/i.test(val)
      )
        fail(415, "External or active SVG content is unsupported.");
      attrs = attrs.slice(a[0].length);
    }
    if (!m[4]) stack.push(m[2]);
  }
  if (!root || stack.length || parts.join("") !== source)
    fail(415, "Incomplete SVG.");
  return new TextEncoder().encode(source);
}
export function inspectFile(bytes) {
  const txt = String.fromCharCode(...bytes.slice(0, 150));
  if (starts(bytes, [0xff, 0xd8, 0xff])) return ["image/jpeg", bytes];
  if (starts(bytes, [137, 80, 78, 71, 13, 10, 26, 10]))
    return ["image/png", bytes];
  if (txt.startsWith("RIFF") && txt.slice(8, 12) === "WEBP")
    return ["image/webp", bytes];
  if (txt.startsWith("%PDF-")) return ["application/pdf", bytes];
  if (txt.slice(4, 8) === "ftyp") return ["video/mp4", bytes];
  if (starts(bytes, [0x1a, 0x45, 0xdf, 0xa3])) return ["video/webm", bytes];
  if (/^\s*(?:<\?xml|<svg[\s>])/.test(txt))
    return ["image/svg+xml", safeSvg(bytes)];
  fail(415, "Choose a JPG, PNG, WebP, safe SVG, PDF, MP4 or WebM file.");
}
export const sizeLimit = (env) =>
  Math.min(32, Math.max(1, Number(env.MAX_UPLOAD_MB) || 16)) * 1024 * 1024;
export async function upload(request, env, url) {
  const db = env.DB,
    name = clean(url.searchParams.get("name") || "Upload", 200),
    folder = clean(url.searchParams.get("folder") || "", 100);
  const replace = url.searchParams.get("replace");
  const old =
    replace &&
    (await sql(db, "SELECT * FROM media WHERE id=?", replace).first());
  if (replace && !old) fail(404, "File not found.");
  const [mime, bytes] = inspectFile(
    await limitedBytes(request, sizeLimit(env)),
  );
  if (old && old.mime !== mime)
    fail(400, "Replacement must have the same file type.");
  const id = old?.id || freshId(),
    key = freshId();
  await env.BUCKET.put(key, bytes);
  try {
    if (old) {
      const update = await sql(
        db,
        "UPDATE media SET object_key=?,name=?,size=?,folder=? WHERE id=? AND object_key=?",
        key,
        name,
        bytes.length,
        folder,
        id,
        old.object_key,
      ).run();
      if (!update.meta.changes)
        fail(409, "File changed. Retry from the media library.");
    } else
      await sql(
        db,
        "INSERT INTO media(id,object_key,name,mime,size,folder) VALUES(?,?,?,?,?,?)",
        id,
        key,
        name,
        mime,
        bytes.length,
        folder,
      ).run();
  } catch (e) {
    await env.BUCKET.delete(key);
    throw e;
  }
  if (old && !old.object_key.startsWith("sample-"))
    await env.BUCKET.delete(old.object_key);
  return { id, name, mime };
}
export async function removeMedia(env, id) {
  const old = await sql(env.DB, "SELECT * FROM media WHERE id=?", id).first();
  if (!old) fail(404, "File not found.");
  const ref = await sql(
    env.DB,
    "SELECT 1 AS used FROM entry_media WHERE media_id=? LIMIT 1",
    id,
  ).first();
  if (ref)
    fail(
      409,
      "Remove this file from saved drafts and published entries first.",
    );
  await sql(env.DB, "DELETE FROM media WHERE id=?", id).run();
  if (!old.object_key.startsWith("sample-"))
    await env.BUCKET.delete(old.object_key);
  return { ok: true };
}
export async function deliverMedia(request, env, id, admin) {
  const m = await sql(
    env.DB,
    "SELECT * FROM " + (admin ? "media" : "public_media") + " WHERE id=?",
    id,
  ).first();
  if (!m) fail(404, "File unavailable.");
  const download = new URL(request.url).searchParams.has("download");
  const headers = {
    "Content-Type": m.mime,
    "Content-Disposition":
      (download ? "attachment" : "inline") +
      "; filename*=UTF-8''" +
      encodeURIComponent(m.name).replace(/'/g, "%27"),
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Accept-Ranges": "bytes",
    "Content-Security-Policy":
      "sandbox; default-src 'none'; frame-ancestors 'self'",
  };
  if (
    download &&
    !admin &&
    request.method === "GET" &&
    (await sql(
      env.DB,
      "SELECT 1 AS ok FROM published_entries e JOIN published_sections s ON s.id=e.section_id WHERE s.kind='resume' AND json_extract(e.content,'$.document')=?",
      id,
    ).first())
  )
    await metric(env.DB, "résumé downloads");
  let start = 0,
    end = m.size - 1,
    status = 200;
  const range = request.headers.get("range");
  if (range) {
    const r = range.match(/^bytes=(\d*)-(\d*)$/);
    if (!r || (!r[1] && !r[2])) fail(416, "Invalid byte range.");
    start = r[1] ? Number(r[1]) : Math.max(0, m.size - Number(r[2]));
    end = r[1] && r[2] ? Math.min(m.size - 1, Number(r[2])) : m.size - 1;
    if (start > end || start < 0 || start >= m.size)
      return new Response(null, {
        status: 416,
        headers: { "Content-Range": "bytes */" + m.size },
      });
    status = 206;
    headers["Content-Range"] = `bytes ${start}-${end}/${m.size}`;
  }
  headers["Content-Length"] = String(end - start + 1);
  if (request.method === "HEAD") return new Response(null, { status, headers });
  let body;
  if (m.object_key === "sample-resume" || m.object_key === "sample-certificate")
    body = samplePdf(m.object_key === "sample-certificate").slice(
      start,
      end + 1,
    );
  else {
    const obj = await env.BUCKET.get(
      m.object_key,
      status === 206
        ? { range: { offset: start, length: end - start + 1 } }
        : undefined,
    );
    if (!obj) fail(404, "File unavailable.");
    body = obj.body;
  }
  return new Response(body, { status, headers });
}
