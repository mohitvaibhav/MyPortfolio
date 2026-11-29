import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomBytes, scryptSync } from "node:crypto";
import { spawn } from "node:child_process";
import { once } from "node:events";
test("local HTTP owner password, origin checks, session cookie, logout and forged identity rejection", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "forma-auth-test-")),
    salt = randomBytes(16).toString("hex"),
    password = randomBytes(25).toString("hex"),
    email = "test-owner@example.test";
  fs.writeFileSync(
    path.join(dir, "owner.json"),
    JSON.stringify({
      email,
      salt,
      hash: scryptSync(password, salt, 64).toString("hex"),
    }),
    { mode: 0o600 },
  );
  const server = spawn(process.execPath, ["scripts/local.mjs"], {
    env: { ...process.env, DATA_DIR: dir, PORT: "0" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const stopped = once(server, "exit");
  try {
    const base = await Promise.race([
      once(server.stdout, "data").then(([b]) =>
        b.toString().trim().split(" ").pop(),
      ),
      stopped.then(() => {
        throw Error(
          "Local HTTP server did not start. Check loopback permissions.",
        );
      }),
    ]);
    const login = (pw) =>
      fetch(base + "/local/login", {
        method: "POST",
        headers: {
          origin: base,
          "content-type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({ email, password: pw }),
        redirect: "manual",
      });
    assert.equal((await login("wrong")).status, 401);
    const r = await login(password);
    assert.equal(r.status, 303);
    const set = r.headers.get("set-cookie");
    assert.match(set, /HttpOnly/);
    assert.match(set, /SameSite=Strict/);
    const cookie = set.split(";")[0];
    assert.equal(
      (await fetch(base + "/api/admin/state", { headers: { cookie } })).status,
      200,
    );
    assert.equal(
      (
        await fetch(base + "/api/admin/state", {
          headers: {
            "oai-authenticated-user-id": "local-owner",
            "oai-authenticated-user-email": email,
          },
        })
      ).status,
      403,
    );
    const page = await (
      await fetch(base + "/admin", { headers: { cookie } })
    ).text();
    assert.match(page, /admin\.js/);
    assert.equal(
      (
        await fetch(base + "/api/admin/section", {
          method: "POST",
          headers: { cookie, origin: "https://elsewhere.test" },
          body: "{}",
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await fetch(base + "/local/signout", {
          headers: { cookie },
          redirect: "manual",
        })
      ).status,
      303,
    );
    assert.equal(
      (await fetch(base + "/api/admin/state", { headers: { cookie } })).status,
      403,
    );
  } finally {
    server.kill("SIGTERM");
    await stopped;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
