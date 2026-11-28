import { sql, rows, fail, validated, mediaRefs, clean } from "./data.mjs";
import { fieldGroups } from "../web/fields.js";
export async function restoreContent(db, b) {
  if (
    b.format !== "forma-portfolio-v1" ||
    !Array.isArray(b.sections) ||
    !Array.isArray(b.entries) ||
    b.sections.length > 150 ||
    b.entries.length > 2000
  )
    fail(400, "Choose a valid portfolio backup.");
  const idOK = (id) => typeof id === "string" && /^[\w-]{1,90}$/.test(id);
  const ids = new Set(),
    kinds = new Map(),
    types = new Set();
  const nextRevision = (
    await sql(
      db,
      "SELECT MAX(v)+1 AS n FROM (SELECT COALESCE(MAX(revision),0) AS v FROM entries UNION ALL SELECT COALESCE(MAX(revision),0) AS v FROM sections)",
    ).first()
  ).n;
  const ops = [
    sql(db, "DELETE FROM entry_media"),
    sql(db, "DELETE FROM entries"),
    sql(db, "DELETE FROM sections"),
  ];
  for (const s of b.sections) {
    if (
      !idOK(s.id) ||
      ids.has(s.id) ||
      !Object.hasOwn(fieldGroups, s.kind) ||
      (s.kind !== "custom" && types.has(s.kind))
    )
      fail(400, "Invalid section in backup.");
    ids.add(s.id);
    types.add(s.kind);
    kinds.set(s.id, s.kind);
    const header = (v) => {
      const title = clean(v?.title, 100);
      if (!title) fail(400, "Missing section title.");
      return JSON.stringify({ title });
    };
    ops.push(
      sql(
        db,
        "INSERT INTO sections(id,kind,position,draft,live,revision) VALUES(?,?,?,?,?,?)",
        s.id,
        s.kind,
        ops.length,
        header(s.draft),
        s.live ? header(s.live) : null,
        nextRevision,
      ),
    );
  }
  const catalog = new Map(
    (await rows(db, "SELECT id,mime FROM media")).map((m) => [m.id, m.mime]),
  );
  ids.clear();
  for (const e of b.entries) {
    if (!idOK(e.id) || ids.has(e.id) || !kinds.has(e.section_id))
      fail(400, "Invalid entry in backup.");
    ids.add(e.id);
    const kind = kinds.get(e.section_id),
      draft = validated(kind, e.draft),
      live = e.live ? validated(kind, e.live) : null;
    ops.push(
      sql(
        db,
        "INSERT INTO entries(id,section_id,position,draft,live,revision) VALUES(?,?,?,?,?,?)",
        e.id,
        e.section_id,
        ops.length,
        JSON.stringify(draft),
        live ? JSON.stringify(live) : null,
        nextRevision,
      ),
    );
    for (const [stage, data] of [
      ["draft", draft],
      ["live", live],
    ])
      if (data) {
        for (const ref of await mediaRefs(db, data, catalog))
          ops.push(
            sql(db, "INSERT INTO entry_media VALUES(?,?,?)", e.id, ref, stage),
          );
      }
  }
  if (!Array.isArray(b.messages) || !Array.isArray(b.metrics))
    fail(400, "Missing inbox or analytics in backup.");
  ops.push(sql(db, "DELETE FROM messages"), sql(db, "DELETE FROM metrics"));
  for (const m of b.messages) {
    if (!idOK(m.id)) fail(400, "Invalid message ID.");
    const email = clean(m.email, 254);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      fail(400, "Invalid message email.");
    ops.push(
      sql(
        db,
        "INSERT INTO messages VALUES(?,?,?,?,?,?)",
        m.id,
        clean(m.name, 100),
        email,
        clean(m.message, 4000),
        m.reviewed ? 1 : 0,
        clean(m.created, 50),
      ),
    );
  }
  for (const m of b.metrics) {
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(m.day) ||
      !["explore views", "recruiter views", "résumé downloads"].includes(
        m.event,
      ) ||
      !Number.isSafeInteger(m.count) ||
      m.count < 0
    )
      fail(400, "Invalid analytics record.");
    ops.push(
      sql(db, "INSERT INTO metrics VALUES(?,?,?)", m.day, m.event, m.count),
    );
  }
  await db.batch(ops);
  return { ok: true };
}
