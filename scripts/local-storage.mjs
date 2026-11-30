import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import { resolve, join } from "node:path";
export function openLocal(dir) {
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const conn = new DatabaseSync(join(dir, "portfolio.sqlite"));
  conn.exec(
    "PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=4000;",
  );
  conn.exec(
    "CREATE TABLE IF NOT EXISTS local_migrations (name TEXT PRIMARY KEY)",
  );
  const migrations = new URL("../drizzle/", import.meta.url);
  for (const name of fs
    .readdirSync(migrations)
    .filter((s) => s.endsWith(".sql"))
    .sort()) {
    if (conn.prepare("SELECT 1 FROM local_migrations WHERE name=?").get(name))
      continue;
    conn.exec("BEGIN");
    try {
      conn.exec(fs.readFileSync(new URL(name, migrations), "utf8"));
      conn.prepare("INSERT INTO local_migrations VALUES(?)").run(name);
      conn.exec("COMMIT");
    } catch (e) {
      conn.exec("ROLLBACK");
      throw e;
    }
  }
  conn.exec(
    "CREATE TABLE IF NOT EXISTS local_sessions (hash TEXT PRIMARY KEY, expires INTEGER NOT NULL)",
  );
  function prepare(text, args = []) {
    const st = conn.prepare(text);
    return {
      bind: (...v) => prepare(text, v),
      first: () => st.get(...args) || null,
      all: () => ({ results: st.all(...args) }),
      run: () => ({ meta: st.run(...args) }),
    };
  }
  const DB = {
    prepare,
    batch(list) {
      conn.exec("BEGIN IMMEDIATE");
      try {
        const out = list.map((x) => x.run());
        conn.exec("COMMIT");
        return out;
      } catch (e) {
        conn.exec("ROLLBACK");
        throw e;
      }
    },
  };
  const media = join(dir, "objects");
  fs.mkdirSync(media, { recursive: true });
  const file = (k) => {
    if (!/^[a-z0-9-]+$/i.test(k)) throw Error("Invalid object key");
    return join(media, k);
  };
  const BUCKET = {
    put: (k, v) => fs.writeFileSync(file(k), v, { mode: 0o600 }),
    delete: (k) => fs.rmSync(file(k), { force: true }),
    get(k, options) {
      if (!fs.existsSync(file(k))) return null;
      const b = fs.readFileSync(file(k)),
        r = options?.range;
      return { body: r ? b.subarray(r.offset, r.offset + r.length) : b };
    },
  };
  const readCertificate = (file) => fs.readFileSync(new URL("../certificates/" + file, import.meta.url));
  return { DB, BUCKET, conn, readCertificate };
}
