import {
  fieldGroups,
  fieldsFor,
  mediaFields,
  multiFields,
  urlFields,
  sampleArt,
} from "../web/fields.js";
export function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}
export const freshId = () => crypto.randomUUID();
export const sql = (db, statement, ...args) =>
  args.length ? db.prepare(statement).bind(...args) : db.prepare(statement);
export const rows = async (db, statement, ...args) =>
  (await sql(db, statement, ...args).all()).results;
export const nowDay = () => new Date().toISOString().slice(0, 10);
export async function metric(db, event) {
  await sql(
    db,
    "INSERT INTO metrics VALUES(?,?,1) ON CONFLICT(day,event) DO UPDATE SET count=count+1",
    nowDay(),
    event,
  ).run();
}
export async function limitedBytes(request, max) {
  if (Number(request.headers.get("content-length")) > max)
    fail(413, "File or request exceeds the size limit.");
  const reader = request.body?.getReader();
  if (!reader) return new Uint8Array();
  let total = 0;
  const chunks = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > max) {
      await reader.cancel();
      fail(413, "File or request exceeds the size limit.");
    }
    chunks.push(value);
  }
  const result = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) {
    result.set(c, at);
    at += c.length;
  }
  return result;
}
export async function input(request, limit = 140000) {
  let value;
  try {
    value = JSON.parse(
      new TextDecoder().decode(await limitedBytes(request, limit)),
    );
  } catch (e) {
    if (e.status) throw e;
    fail(400, "Invalid JSON request.");
  }
  if (!value || Array.isArray(value) || typeof value !== "object")
    fail(400, "Expected a form object.");
  return value;
}
export function clean(value, max = 12000) {
  if (typeof value !== "string") fail(400, "A text field is invalid.");
  if (value.length > max) fail(400, "A field exceeds its length limit.");
  return value.trim();
}
export function validated(kind, raw) {
  if (!raw || typeof raw !== "object") fail(400, "Missing content.");
  const out = {};
  for (const [k] of fieldsFor(kind)) {
    let v = raw[k];
    if (v == null || v === "") continue;
    if (k === "featured" || k === "sample") {
      out[k] = v === true;
      continue;
    }
    if (multiFields.includes(k)) {
      if (!Array.isArray(v) || v.length > 60) fail(400, "Invalid list.");
      out[k] = v.map((x) => clean(x, 500)).filter(Boolean);
      if (
        k === "links" &&
        out[k].some((x) => !URL.canParse(x) || !/^https?:\/\/[^\s]+$/i.test(x))
      )
        fail(400, "Additional links must use http or https.");
      continue;
    }
    v = clean(v);
    if (urlFields.includes(k)) {
      let u;
      try {
        u = new URL(v);
      } catch {
        fail(400, "Enter a full web address.");
      }
      if (!["https:", "http:"].includes(u.protocol) || u.username || u.password)
        fail(400, "Enter a public http or https link.");
    }
    if (k === "theme" && !/^#[0-9a-f]{6}$/i.test(v))
      fail(400, "Choose a six-digit hex colour.");
    if (k === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))
      fail(400, "Enter a valid email.");
    if (
      ["start", "end", "date"].includes(k) &&
      !/^\d{4}(?:-(?:0[1-9]|1[0-2])(?:-(?:0[1-9]|[12]\d|3[01]))?)?$/.test(v)
    )
      fail(400, "Use YYYY, YYYY-MM or YYYY-MM-DD for dates.");
    out[k] = v;
  }
  if (out.start && out.end && out.end < out.start)
    fail(400, "End date must follow the start date.");
  if (!out.title || out.title.length > 180)
    fail(400, "Enter a title of 1–180 characters.");
  return out;
}
export async function mediaRefs(db, data, catalog) {
  const needs = [];
  for (const field of mediaFields) {
    const type =
      field === "document" || field === "documents"
        ? "application/pdf"
        : field === "video"
          ? "video/"
          : "image/";
    for (const id of [].concat(data[field] || [])) {
      if (type === "image/" && sampleArt.includes(id)) continue;
      needs.push({ id, type });
    }
  }
  if (!needs.length) return [];
  const files =
    catalog ||
    new Map(
      (
        await rows(
          db,
          "SELECT id,mime FROM media WHERE id IN (SELECT value FROM json_each(?))",
          JSON.stringify(needs.map((n) => n.id)),
        )
      ).map((m) => [m.id, m.mime]),
    );
  for (const { id, type } of needs)
    if (!files.get(id)?.startsWith(type))
      fail(400, "Choose a matching file from the media library.");
  return [...new Set(needs.map((n) => n.id))];
}
export async function ownerFor(request, env) {
  const subject = request.headers.get("oai-authenticated-user-id"),
    email = request.headers.get("oai-authenticated-user-email");
  if (
    !subject ||
    !email ||
    !env.OWNER_EMAIL ||
    email.toLowerCase() !== env.OWNER_EMAIL.toLowerCase()
  )
    return null;
  await sql(
    env.DB,
    "INSERT OR IGNORE INTO owner_identity(id,subject) VALUES(1,?)",
    subject,
  ).run();
  const grant = await sql(
    env.DB,
    "SELECT id FROM owner_identity WHERE id=1 AND subject=?",
    subject,
  ).first();
  return grant ? subject : null;
}
export async function content(db, draft = false) {
  const [ss, es] = await Promise.all(
    draft
      ? [
          rows(
            db,
            "SELECT id,kind,position,draft AS content FROM sections ORDER BY position,id",
          ),
          rows(
            db,
            "SELECT id,section_id,position,draft AS content FROM entries ORDER BY position,id",
          ),
        ]
      : [
          rows(db, "SELECT * FROM published_sections ORDER BY position,id"),
          rows(db, "SELECT * FROM published_entries ORDER BY position,id"),
        ],
  );
  return ss.map((s) => ({
    id: s.id,
    kind: s.kind,
    title: JSON.parse(s.content).title,
    items: es
      .filter((e) => e.section_id === s.id)
      .map((e) => ({ ...JSON.parse(e.content), id: e.id })),
  }));
}
export async function state(db) {
  const [sections, entries, media, messages, metrics] = await Promise.all([
    rows(db, "SELECT * FROM sections ORDER BY position,id"),
    rows(db, "SELECT * FROM entries ORDER BY position,id"),
    rows(
      db,
      "SELECT id,name,mime,size,folder,created FROM media ORDER BY created DESC,id",
    ),
    rows(db, "SELECT * FROM messages ORDER BY created DESC,id"),
    rows(db, "SELECT * FROM metrics ORDER BY day DESC,event"),
  ]);
  const parse = (r) => ({
    ...r,
    draft: JSON.parse(r.draft),
    live: r.live ? JSON.parse(r.live) : null,
  });
  return {
    sections: sections.map(parse),
    entries: entries.map(parse),
    media,
    messages,
    metrics,
  };
}
export async function mutate(db, resource, body, subject) {
  const isSection = resource === "section",
    table = isSection ? "sections" : "entries",
    id = body.id ? clean(body.id, 90) : freshId(),
    action = body.action;
  if (!["draft", "publish", "unpublish", "delete"].includes(action))
    fail(400, "Unknown action.");
  const old = await sql(
    db,
    "SELECT * FROM " + table + " WHERE id=?",
    id,
  ).first();
  if (body.id && !old) fail(404, "Content no longer exists.");
  if (old && old.revision !== body.revision)
    fail(409, "This content changed in another tab. Reload and try again.");
  const grant = "EXISTS(SELECT 1 FROM owner_identity WHERE id=1 AND subject=?)";
  const operations = [];
  // Compare-and-swap writes and associated links share a transaction. A failing guard aborts it.
  operations.push(
    sql(
      db,
      "INSERT INTO app_state(key,value) SELECT NULL,NULL WHERE NOT (" +
        grant +
        ")" +
        (old
          ? " OR NOT EXISTS(SELECT 1 FROM " +
            table +
            " WHERE id=? AND revision=?)"
          : ""),
      subject,
      ...(old ? [id, body.revision] : []),
    ),
  );
  if (action === "delete") {
    if (!old) fail(404, "Content not found.");
    operations.push(sql(db, "DELETE FROM " + table + " WHERE id=?", id));
  } else if (action === "unpublish") {
    if (!old) fail(404, "Content not found.");
    operations.push(
      sql(
        db,
        "UPDATE " + table + " SET live=NULL,revision=revision+1 WHERE id=?",
        id,
      ),
    );
    if (!isSection)
      operations.push(
        sql(
          db,
          "DELETE FROM entry_media WHERE entry_id=? AND stage='live'",
          id,
        ),
      );
  } else {
    let values,
      refs = [],
      parent;
    if (isSection) {
      const name = clean(body.data?.title, 100);
      if (!name) fail(400, "A section needs a name.");
      values = { title: name };
    } else {
      parent = await sql(
        db,
        "SELECT * FROM sections WHERE id=?",
        old?.section_id || body.section_id || "",
      ).first();
      if (!parent) fail(400, "Choose a section.");
      if (
        ["profile", "contact"].includes(parent.kind) &&
        !old &&
        (await sql(
          db,
          "SELECT id FROM entries WHERE section_id=?",
          parent.id,
        ).first())
      )
        fail(409, "Edit the existing profile or contact form.");
      values = validated(parent.kind, body.data);
      refs = await mediaRefs(db, values);
      if (parent.kind === "resume" && action === "publish" && !values.document)
        fail(400, "Choose a résumé PDF first.");
    }
    const newKind = body.kind || "custom";
    if (
      isSection &&
      !old &&
      (!Object.hasOwn(fieldGroups, newKind) ||
        (newKind !== "custom" &&
          (await sql(
            db,
            "SELECT 1 FROM sections WHERE kind=?",
            newKind,
          ).first())))
    )
      fail(409, "Choose an available section type.");
    const j = JSON.stringify(values),
      published = action === "publish" ? j : old?.live || null;
    if (old)
      operations.push(
        sql(
          db,
          "UPDATE " +
            table +
            " SET draft=?,live=?,revision=revision+1 WHERE id=?",
          j,
          published,
          id,
        ),
      );
    else {
      const pos = (
        await sql(
          db,
          "SELECT COALESCE(MAX(position),-1)+1 AS n FROM " + table,
        ).first()
      ).n;
      operations.push(
        isSection
          ? sql(
              db,
              "INSERT INTO sections(id,kind,position,draft,live) VALUES(?,?,?,?,?)",
              id,
              newKind,
              pos,
              j,
              published,
            )
          : sql(
              db,
              "INSERT INTO entries(id,section_id,position,draft,live) VALUES(?,?,?,?,?)",
              id,
              parent.id,
              pos,
              j,
              published,
            ),
      );
    }
    if (!isSection) {
      for (const stage of action === "publish"
        ? ["draft", "live"]
        : ["draft"]) {
        operations.push(
          sql(
            db,
            "DELETE FROM entry_media WHERE entry_id=? AND stage=?",
            id,
            stage,
          ),
        );
        for (const ref of refs)
          operations.push(
            sql(db, "INSERT INTO entry_media VALUES(?,?,?)", id, ref, stage),
          );
      }
    }
    if (!isSection && parent.kind === "resume" && action === "publish")
      operations.push(
        sql(
          db,
          "UPDATE entries SET live=NULL,revision=revision+1 WHERE section_id=? AND id<>? AND live IS NOT NULL",
          parent.id,
          id,
        ),
      );
  }
  try {
    await db.batch(operations);
  } catch (e) {
    if (String(e).includes("constraint") || String(e).includes("CONSTRAINT"))
      fail(
        409,
        "The content changed or is still in use. Reload before retrying.",
      );
    throw e;
  }
  return { id };
}
export async function reorder(db, body) {
  const section = body.section_id || null,
    ids = body.ids;
  if (
    !Array.isArray(ids) ||
    ids.length > 1000 ||
    new Set(ids).size !== ids.length
  )
    fail(400, "Invalid order.");
  const table = section ? "entries" : "sections",
    set = await rows(
      db,
      "SELECT id FROM " + table + (section ? " WHERE section_id=?" : ""),
      ...(section ? [section] : []),
    );
  if (set.length !== ids.length || !set.every((x) => ids.includes(x.id)))
    fail(409, "The list has changed. Reload before reordering.");
  if (ids.length)
    await db.batch(
      ids.map((id, n) =>
        sql(db, "UPDATE " + table + " SET position=? WHERE id=?", n, id),
      ),
    );
  return { ok: true };
}
export async function digest(value) {
  return [
    ...new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
    ),
  ]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
export async function throttle(db, key, max, seconds) {
  const bucket = Math.floor(Date.now() / 1000 / seconds);
  const row = await sql(
    db,
    "INSERT INTO rate_limits VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN bucket=excluded.bucket THEN hits+1 ELSE 1 END,bucket=excluded.bucket RETURNING hits",
    key,
    bucket,
  ).first();
  if (row.hits > max) fail(429, "Too many requests. Please try again later.");
}
