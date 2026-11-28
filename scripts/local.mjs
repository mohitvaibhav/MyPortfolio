import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  randomBytes,
  scryptSync,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { handler } from "../src/router.mjs";
import { limitedBytes, throttle } from "../src/data.mjs";
import { openLocal } from "./local-storage.mjs";
const root = fileURLToPath(new URL("../", import.meta.url)),
  dataDir = path.resolve(process.env.DATA_DIR || path.join(root, ".local"));
const store = openLocal(dataDir),
  port = Number(process.env.PORT || 4317),
  origin = "http://127.0.0.1:" + port;
const mime = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};
const serve = handler((url, method) => {
  if (!/^\/(?:[\w-]+\.(?:js|css|svg)|art\/[\w-]+\.webp)$/.test(url))
    return null;
  const file = path.join(root, "web", url);
  if (!fs.existsSync(file)) return null;
  return new Response(method === "HEAD" ? null : fs.readFileSync(file), {
    headers: {
      "Content-Type": mime[path.extname(file)],
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
    },
  });
});
const digestRaw = (v) => createHash("sha256").update(v).digest("hex");
const cookie = "forma_session";
const server = http.createServer(async (req, res) => {
  try {
    const boundPort = server.address().port;
    const accepted = ["127.0.0.1:" + boundPort, "localhost:" + boundPort];
    if (!accepted.includes(req.headers.host)) {
      res.writeHead(400).end();
      return;
    }
    const base = "http://" + req.headers.host,
      url = new URL(req.url, base),
      headers = new Headers();
    for (const [key, value] of Object.entries(req.headers))
      if (value != null && !key.startsWith("oai-") && !key.startsWith("cf-"))
        headers.set(key, value);
    headers.set("cf-connecting-ip", req.socket.remoteAddress || "local");
    const token =
      (headers.get("cookie") || "")
        .split(";")
        .map((p) => p.trim())
        .find((p) => p.startsWith(cookie + "="))
        ?.slice(cookie.length + 1) || "";
    const ownerFile = path.join(dataDir, "owner.json"),
      owner = fs.existsSync(ownerFile)
        ? JSON.parse(fs.readFileSync(ownerFile, "utf8"))
        : null;
    if (
      owner &&
      token &&
      store.conn
        .prepare("SELECT 1 FROM local_sessions WHERE hash=? AND expires>?")
        .get(digestRaw(token), Date.now())
    ) {
      headers.set("oai-authenticated-user-id", "local-owner");
      headers.set("oai-authenticated-user-email", owner.email);
    }
    const request = new Request(url, {
      method: req.method,
      headers,
      ...(!["GET", "HEAD"].includes(req.method)
        ? { body: req, duplex: "half" }
        : {}),
    });
    let response;
    if (url.pathname === "/local/login" && req.method === "POST") {
      if (headers.get("origin") !== base)
        throw Object.assign(Error("Invalid origin"), { status: 403 });
      await throttle(store.DB, "local-login", 20, 900);
      const f = new URLSearchParams(
          new TextDecoder().decode(await limitedBytes(request, 2500)),
        ),
        password = f.get("password") || "";
      const match =
        owner &&
        timingSafeEqual(
          scryptSync(password, owner.salt, 64),
          Buffer.from(owner.hash, "hex"),
        ) &&
        owner.email === (f.get("email") || "").toLowerCase().trim();
      if (!match) {
        response = new Response(
          "Owner sign-in failed. Return to /admin and try again. Use npm run owner:setup in the local checkout to configure or recover the account.",
          {
            status: 401,
            headers: { "content-type": "text/plain;charset=utf-8" },
          },
        );
      } else {
        const key = randomBytes(32).toString("hex");
        store.conn
          .prepare("DELETE FROM local_sessions WHERE expires<=?")
          .run(Date.now());
        store.conn
          .prepare("INSERT INTO local_sessions VALUES(?,?)")
          .run(digestRaw(key), Date.now() + 8 * 3600000);
        response = new Response(null, {
          status: 303,
          headers: {
            Location: "/admin",
            "Set-Cookie":
              cookie +
              "=" +
              key +
              "; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800",
          },
        });
      }
    } else if (url.pathname === "/local/signout") {
      if (token)
        store.conn
          .prepare("DELETE FROM local_sessions WHERE hash=?")
          .run(digestRaw(token));
      response = new Response(null, {
        status: 303,
        headers: {
          Location: "/",
          "Set-Cookie":
            cookie + "=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0",
        },
      });
    } else
      response = await serve(request, {
        ...store,
        OWNER_EMAIL: owner?.email,
        LOCAL: true,
        GITHUB_READ_TOKEN: process.env.GITHUB_READ_TOKEN,
        MAX_UPLOAD_MB: process.env.MAX_UPLOAD_MB,
      });
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (e) {
    res.writeHead(e.status || 500, { "content-type": "text/plain" });
    res.end(e.status ? e.message : "Request failed.");
    if (!e.status) console.error(e.message);
  }
});
server.listen(port, "127.0.0.1", () =>
  console.log("Local portfolio: http://127.0.0.1:" + server.address().port),
);
for (const signal of ["SIGTERM", "SIGINT"])
  process.on(signal, () =>
    server.close(() => {
      store.conn.close();
      process.exit(0);
    }),
  );
