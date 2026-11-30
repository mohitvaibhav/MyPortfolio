import test, { beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { openLocal } from "../scripts/local-storage.mjs";
import { handler } from "../src/router.mjs";
import { samplePdf } from "../src/seed.mjs";
import { inspectFile } from "../src/media.mjs";
const origin = "https://portfolio.test",
  owner = {
    "oai-authenticated-user-id": "test-owner",
    "oai-authenticated-user-email": "owner@example.test",
  };
let dir, env, serve;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "forma-test-"));
  env = {
    ...openLocal(dir),
    OWNER_EMAIL: owner["oai-authenticated-user-email"],
  };
  serve = handler(() => null);
});
afterEach(() => {
  env.conn.close();
  fs.rmSync(dir, { recursive: true, force: true });
});
const call = (url, options = {}) =>
  serve(new Request(origin + url, options), env);
const post = (url, body, headers = owner) =>
  call("/api/admin/" + url, {
    method: "POST",
    headers: { ...headers, origin, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
const studio = async () =>
  (await call("/api/admin/state", { headers: owner })).json();
const asJson = async (response) => {
  const r = await response,
    v = await r.json();
  assert.equal(r.ok, true, v.error);
  return v;
};
const rawUpload = async (name, bytes, extra = "") =>
  asJson(
    call("/api/admin/upload?name=" + encodeURIComponent(name) + extra, {
      method: "POST",
      headers: { ...owner, origin },
      body: bytes,
    }),
  );
test("SSR, static-free recruiter mode, shareable routes, QR entry point and missing pages", async () => {
  const explore = await (await call("/")).text(),
    recruiter = await (await call("/?mode=recruiter")).text();
  assert.match(explore, /class="scene"/);
  assert.match(explore, /Mohit Vaibhav Ram Prattipati/);
  assert.doesNotMatch(explore, /Fictional sample portfolio/);
  assert.match(recruiter, /RECRUITER VIEW/);
  assert.doesNotMatch(recruiter, /class="scene"/);
  assert.match(explore, /data-qr/);
  for (const route of [
    "/projects",
    "/projects/spectra",
    "/sections/skills",
    "/sections/timeline",
    "/sections/resume",
    "/sitemap.xml",
  ])
    assert.equal((await call(route)).status, 200, route);
  assert.equal((await call("/projects/missing")).status, 404);
});
test("public access is restricted to the published views and owner identity is pinned", async () => {
  for (const route of ["/api/admin/state", "/?preview=1"])
    assert.equal((await call(route)).status, 403);
  assert.equal(
    (await post("section", { action: "draft", data: { title: "New" } }, {}))
      .status,
    403,
  );
  assert.equal(
    (
      await call("/api/admin/state", {
        headers: {
          ...owner,
          "oai-authenticated-user-email": "another@example.test",
        },
      })
    ).status,
    403,
  );
  await studio();
  assert.equal(
    (
      await call("/api/admin/state", {
        headers: { ...owner, "oai-authenticated-user-id": "second-subject" },
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await call("/api/admin/section", {
        method: "POST",
        headers: { ...owner, origin: "https://other.test" },
        body: "{}",
      })
    ).status,
    403,
  );
  assert.doesNotMatch(
    await (await call("/api/content")).text(),
    /owner@example.test|object_key|revision/,
  );
});
test("draft, publish, private preview, concurrent revision, hide and delete with cascade", async () => {
  const { id: s } = await asJson(
    post("section", { action: "draft", data: { title: "Reading list" } }),
  );
  const { id: e } = await asJson(
    post("entry", {
      action: "draft",
      section_id: s,
      data: { title: "Notes on geometry", body: "A private draft" },
    }),
  );
  assert.doesNotMatch(
    await (await call("/api/content")).text(),
    /Notes on geometry/,
  );
  assert.match(
    await (await call("/?preview=1", { headers: owner })).text(),
    /Notes on geometry/,
  );
  await asJson(
    post("section", {
      id: s,
      revision: 1,
      action: "publish",
      data: { title: "Reading list" },
    }),
  );
  await asJson(
    post("entry", {
      id: e,
      revision: 1,
      action: "publish",
      data: { title: "Published notes" },
    }),
  );
  assert.match(await (await call("/api/content")).text(), /Published notes/);
  await asJson(
    post("entry", {
      id: e,
      revision: 2,
      action: "draft",
      data: { title: "Revised notes" },
    }),
  );
  assert.equal(
    (await post("entry", { id: e, revision: 2, action: "delete" })).status,
    409,
  );
  assert.doesNotMatch(
    await (await call("/api/content")).text(),
    /Revised notes/,
  );
  await asJson(post("section", { id: s, revision: 2, action: "unpublish" }));
  assert.doesNotMatch(
    await (await call("/api/content")).text(),
    /Published notes/,
  );
  await asJson(post("section", { id: s, revision: 3, action: "delete" }));
  assert.ok(!(await studio()).entries.some((i) => i.id === e));
});
test("private file, draft references, live download, range, replace, revocation and cleanup", async () => {
  const doc = await rawUpload("guide.pdf", samplePdf());
  assert.equal((await call("/media/" + doc.id)).status, 404);
  assert.equal(
    (await call("/media/" + doc.id, { headers: owner })).status,
    200,
  );
  const data = { title: "Uploaded credential", document: doc.id };
  const { id } = await asJson(
    post("entry", { section_id: "certifications", action: "draft", data }),
  );
  assert.equal((await call("/media/" + doc.id)).status, 404);
  await asJson(post("entry", { id, revision: 1, action: "publish", data }));
  const r = await call("/media/" + doc.id + "?download");
  assert.match(r.headers.get("content-disposition"), /attachment/);
  assert.match(await r.text(), /^%PDF/);
  const partial = await call("/media/" + doc.id, {
    headers: { Range: "bytes=0-4" },
  });
  assert.equal(partial.status, 206);
  assert.equal(await partial.text(), "%PDF-");
  await rawUpload("replacement.pdf", samplePdf(true), "&replace=" + doc.id);
  assert.match(
    await (await call("/media/" + doc.id)).text(),
    /SAMPLE CREDENTIAL/,
  );
  assert.equal((await post("media/delete", { id: doc.id })).status, 409);
  await asJson(post("entry", { id, revision: 2, action: "unpublish" }));
  assert.equal((await call("/media/" + doc.id)).status, 404);
  await asJson(post("entry", { id, revision: 3, action: "delete" }));
  await asJson(post("media/delete", { id: doc.id }));
  assert.equal(
    (await call("/media/" + doc.id, { headers: owner })).status,
    404,
  );
});
test("published résumé selection revokes the previous document and counts downloads", async () => {
  const previous = await rawUpload("earlier.pdf", samplePdf());
  await asJson(post("entry", {
    section_id: "resume", action: "publish",
    data: { title: "Earlier résumé", document: previous.id },
  }));
  assert.equal((await call("/media/" + previous.id)).status, 200);
  const doc = await rawUpload("targeted.pdf", samplePdf(true));
  await asJson(
    post("entry", {
      section_id: "resume",
      action: "publish",
      data: { title: "Targeted résumé", document: doc.id },
    }),
  );
  assert.equal((await call("/media/" + previous.id)).status, 404);
  assert.equal((await call("/media/" + doc.id + "?download")).status, 200);
  assert.equal(
    (await studio()).metrics.find((m) => m.event === "résumé downloads").count,
    1,
  );
});
test("validates upload limits, SVG vocabulary and field types", async () => {
  const encode = (v) => new TextEncoder().encode(v);
  assert.equal(
    inspectFile(
      encode(
        '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0L1 1"/></svg>',
      ),
    )[0],
    "image/svg+xml",
  );
  assert.throws(() => inspectFile(encode("<svg><foreignObject/></svg>")));
  assert.equal(
    (
      await call("/api/admin/upload?name=wrong.pdf", {
        method: "POST",
        headers: { ...owner, origin },
        body: "ordinary text",
      })
    ).status,
    415,
  );
  env.MAX_UPLOAD_MB = 1;
  assert.equal(
    (
      await call("/api/admin/upload?name=large.pdf", {
        method: "POST",
        headers: { ...owner, origin },
        body: new Uint8Array(1048577),
      })
    ).status,
    413,
  );
  assert.equal(
    (
      await post("entry", {
        section_id: "projects",
        action: "publish",
        data: { title: "A", cover: "school-certificates" },
      })
    ).status,
    400,
  );
});
test("drag order remains stable across restarts; seed does not recreate removed items", async () => {
  const s = await studio(),
    ids = s.entries
      .filter((e) => e.section_id === "projects")
      .map((e) => e.id)
      .reverse();
  await asJson(post("order", { section_id: "projects", ids }));
  await asJson(
    post("entry", { id: "first-study", revision: 1, action: "delete" }),
  );
  env.conn.close();
  env = { ...env, ...openLocal(dir) };
  const again = await studio();
  assert.deepEqual(
    again.entries.filter((e) => e.section_id === "projects").map((e) => e.id),
    ids,
  );
  assert.ok(!again.entries.find((e) => e.id === "first-study"));
});
test("contact form, one-time challenge, inbox review and rate limit", async () => {
  const token = await asJson(call("/api/challenge"));
  env.conn
    .prepare("UPDATE app_state SET value=? WHERE key LIKE 'form:%'")
    .run(String(Date.now() - 2000));
  const data = {
    ...token,
    name: "Test visitor",
    email: "test@example.test",
    message: "A test inquiry.",
  };
  const send = () =>
    call("/api/contact", {
      method: "POST",
      headers: { origin },
      body: JSON.stringify(data),
    });
  assert.equal((await send()).status, 200);
  assert.equal((await send()).status, 400);
  const m = (await studio()).messages[0];
  assert.equal(m.name, "Test visitor");
  await asJson(post("message", { id: m.id, reviewed: true }));
  assert.equal((await studio()).messages[0].reviewed, 1);
  for (let n = 0; n < 6; n++) await send();
  assert.equal((await send()).status, 429);
  await asJson(post("message", { id: m.id, action: "delete" }));
  assert.equal((await studio()).messages.length, 0);
});
test("backup restores sections, versions, media references, messages and analytics atomically", async () => {
  await call("/");
  const s = await studio();
  const backup = { ...s, format: "forma-portfolio-v1" };
  await asJson(post("entry", { id: "spectra", revision: 1, action: "delete" }));
  assert.equal((await call("/projects/spectra")).status, 404);
  await asJson(post("restore", backup));
  assert.equal((await call("/projects/spectra")).status, 200);
  assert.equal((await call("/media/school-certificates")).status, 200);
  const bad = structuredClone(backup);
  bad.entries[0].draft.title = "";
  assert.equal((await post("restore", bad)).status, 400);
  assert.equal((await call("/projects/spectra")).status, 200);
});
test("repository integration only reads the repo linked on a published case study", async (t) => {
  assert.equal((await call("/api/github/spectra")).status, 404);
  const old = (await studio()).entries.find((e) => e.id === "spectra");
  await asJson(
    post("entry", {
      id: old.id,
      revision: old.revision,
      action: "publish",
      data: { ...old.draft, github: "https://github.com/example/portfolio" },
    }),
  );
  const stub = t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url, "https://api.github.com/repos/example/portfolio");
    return Response.json({
      stargazers_count: 3,
      forks_count: 1,
      language: "JavaScript",
      pushed_at: "2025-01-09T12:00:00Z",
    });
  });
  const info = await asJson(call("/api/github/spectra"));
  assert.equal(info.stars, 3);
  await call("/api/github/spectra");
  assert.equal(stub.mock.callCount(), 1);
});
test("Worker entry serves its own assets and the actual portfolio HTML", async () => {
  const { default: worker } = await import("../dist/server/index.js");
  for (const path of [
    "/",
    "/admin",
    "/style.css",
    "/admin.js",
    "/qr.js",
    "/art/hero.webp",
  ]) {
    const r = await worker.fetch(new Request(origin + path), env, {});
    assert.equal(r.status, 200, path);
    assert.ok((await r.arrayBuffer()).byteLength > 10);
  }
});
