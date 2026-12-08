import test from "node:test";
import assert from "node:assert/strict";
import {tmpdir} from "node:os";
import fs from "node:fs/promises";
import path from "node:path";
import {buildPages} from "../scripts/build-pages.mjs";
import {initialEntries} from "../src/initial-content.mjs";

test("Pages deep links, media, and credential links work under a repository path", async (t) => {
  const output = await fs.mkdtemp(path.join(tmpdir(), "portfolio-pages-"));
  t.after(() => fs.rm(output, {recursive: true, force: true}));
  const base = new URL("https://example.org/portfolio-check/");
  await buildPages(output, base);
  const files = await fs.readdir(output, {recursive: true});
  for (const file of files.filter(name => name.endsWith(".html"))) {
    const html = await fs.readFile(path.join(output, file), "utf8");
    for (const [, link] of html.matchAll(/\b(?:href|src|data-doc)="([^"]+)"/g)) {
      const url = new URL(link, new URL(file, base));
      if (url.origin !== base.origin) continue;
      assert.ok(url.pathname.startsWith(base.pathname), file + " links outside site: " + link);
      const relative = decodeURIComponent(url.pathname.slice(base.pathname.length));
      const target = relative + (url.pathname.endsWith("/") ? "index.html" : "");
      assert.ok(files.includes(target), file + " has a missing target: " + link);
    }
  }
  const certifications = await fs.readFile(path.join(output, "sections/certifications/index.html"), "utf8");
  for (const {content} of initialEntries.filter(item => item.section === "certifications" && item.content.url)) {
    assert.ok(certifications.includes(`href="${content.url}"`), "Missing credential link: " + content.title);
  }
});
