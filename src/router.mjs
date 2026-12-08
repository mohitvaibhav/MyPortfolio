import { githubDetails } from "./github.mjs";
import {
  sql,
  rows,
  fail,
  freshId,
  content,
  ownerFor,
  state,
  mutate,
  reorder,
  clean,
  input,
  digest,
  throttle,
  metric,
} from "./data.mjs";
import { upload, removeMedia, deliverMedia, sizeLimit } from "./media.mjs";
import { seed } from "./seed.mjs";
import { esc, who, logo, icon, mediaUrl, getSection } from "../web/ui.js";
import { publicView } from "../web/views.js";
import { restoreContent } from "./restore.mjs";
const security = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; frame-src 'self' blob:; font-src 'self'; form-action 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self' https://chatgpt.com https://*.chatgpt.com https://*.chatgpt.site",
};
const reply = (s, status = 200, type = "application/json") =>
  new Response(type === "application/json" ? JSON.stringify(s) : s, {
    status,
    headers: {
      ...security,
      "Content-Type": type + "; charset=utf-8",
      "Cache-Control": "private, no-store",
    },
  });
export function shell({
  title,
  desc = "Personal portfolio",
  html,
  script,
  data,
  art = "/art/hero.webp",
  assetBase = "/",
  url,
  admin = false,
}) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#09090d"><meta name="description" content="${esc(desc)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website"><meta property="og:image" content="${esc(new URL(art, url).href)}"><meta name="twitter:card" content="summary_large_image"><link rel="canonical" href="${esc(new URL(new URL(url).pathname, url).href)}">${admin ? '<meta name="robots" content="noindex,nofollow">' : ""}<title>${esc(title)}</title><link rel="icon" href="${esc(assetBase)}favicon.svg"><link rel="stylesheet" href="${esc(assetBase)}style.css">${admin ? '<link rel="stylesheet" href="/studio.css">' : ""}</head><body><a class="skip button" href="#main">Skip to content</a>${html}<dialog class="dialog" id="dialog" aria-labelledby="dialog-title"></dialog>${data ? `<script type="application/json" id="portfolio-data">${JSON.stringify(data).replaceAll("<", "\\u003c")}</script>` : ""}${script ? `<script type="module" src="${script}"></script>` : ""}</body></html>`;
}
export function handler(asset, readCertificate) {
  return async function fetchPortfolio(request, env, ctx = {}) {
    try {
      const url = new URL(request.url),
        path = url.pathname,
        method = request.method;
      if (method === "GET" || method === "HEAD") {
        const staticResponse = await asset(path, method);
        if (staticResponse) return staticResponse;
      }
      if (!["GET", "HEAD", "POST"].includes(method))
        fail(405, "Method unavailable.");
      if (method === "POST" && request.headers.get("origin") !== url.origin)
        fail(403, "Use a form on this site.");
      await seed(env, readCertificate ?? env.readCertificate);
      const db = env.DB;
      const json = (v) => reply(v);
      const admin =
        path.startsWith("/api/admin/") ||
        path === "/admin" ||
        path.startsWith("/media/") ||
        url.searchParams.has("preview")
          ? await ownerFor(request, env)
          : null;
      if (path === "/admin" && method === "GET") {
        const html = admin
          ? '<header class="header"><div class="bar"><a class="brand" href="/admin">' +
            logo() +
            "<span>Owner studio</span>" +
            '</a><div class="navtools"><a class="text-link" href="/" target="_blank">View portfolio</a><a class="button small" target="_top" href="' +
            (env.LOCAL
              ? "/local/signout"
              : "/signout-with-chatgpt?return_to=%2F") +
            '">Sign out</a></div></div></header><main class="studio" id="main"><div id="studio"><p class="empty">Loading studio…</p></div></main>'
          : `<main id="main" class="login-page"><div class="login-card"><div class="module-icon">${icon("lock")}</div><div class="eyebrow">PRIVATE STUDIO</div><h1>Owner sign-in</h1><p>Sign in to edit the portfolio, publish work and manage your files.</p>${env.LOCAL ? '<form method="post" action="/local/login"><label class="field">Email<input type="email" name="email" required autocomplete="username"></label><label class="field">Password<input type="password" name="password" required autocomplete="current-password"></label><button class="button primary">Sign in</button></form>' : '<a class="button primary" target="_top" href="/signin-with-chatgpt?return_to=%2Fadmin">Sign in with ChatGPT</a>'}<a class="text-link" href="/">Return to portfolio</a></div></main>`;
        return reply(
          shell({
            url,
            title: "Owner studio",
            html,
            admin: true,
            script: admin ? "/admin.js" : null,
          }),
          200,
          "text/html",
        );
      }
      if (path.startsWith("/api/admin/")) {
        if (!admin) fail(403, "Owner sign-in required.");
        const endpoint = path.slice(11);
        if (endpoint === "state" && method === "GET")
          return json({ ...(await state(db)), maxUpload: sizeLimit(env) });
        if (method !== "POST") fail(405, "Use the dashboard form.");
        if (endpoint === "upload") return json(await upload(request, env, url));
        const body = await input(
          request,
          endpoint === "restore" ? 6000000 : 140000,
        );
        if (["section", "entry"].includes(endpoint))
          return json(await mutate(db, endpoint, body, admin));
        if (endpoint === "order") return json(await reorder(db, body));
        if (endpoint === "media/delete")
          return json(await removeMedia(env, body.id));
        if (endpoint === "media/edit") {
          await sql(
            db,
            "UPDATE media SET name=?,folder=? WHERE id=?",
            clean(body.name, 200) || "Upload",
            clean(body.folder || "", 100),
            body.id,
          ).run();
          return json({ ok: true });
        }
        if (endpoint === "message") {
          if (body.action === "delete")
            await sql(db, "DELETE FROM messages WHERE id=?", body.id).run();
          else
            await sql(
              db,
              "UPDATE messages SET reviewed=? WHERE id=?",
              body.reviewed ? 1 : 0,
              body.id,
            ).run();
          return json({ ok: true });
        }
        if (endpoint === "restore") return json(await restoreContent(db, body));
        fail(404, "Unknown studio action.");
      }
      if (path.startsWith("/media/") && ["GET", "HEAD"].includes(method))
        return await deliverMedia(request, env, path.slice(7), admin);
      if (path.startsWith("/api/github/") && method === "GET")
        return json(await githubDetails(env, path.slice(12)));
      if (path === "/api/content" && method === "GET")
        return json(await content(db));
      if (path === "/api/challenge" || path === "/api/contact") {
        if (
          !(await sql(
            db,
            "SELECT e.id FROM published_entries e JOIN published_sections s ON e.section_id=s.id WHERE s.kind='contact' LIMIT 1",
          ).first())
        )
          fail(404, "Contact is unavailable.");
        const ip = await digest(
          request.headers.get("cf-connecting-ip") || "local",
        );
        if (path.endsWith("challenge") && method === "GET") {
          await throttle(db, "form:" + ip, 30, 3600);
          const token = freshId();
          await sql(
            db,
            "DELETE FROM app_state WHERE key LIKE 'form:%' AND CAST(value AS INTEGER)<?",
            Date.now() - 3600000,
          ).run();
          await sql(
            db,
            "INSERT INTO app_state VALUES(?,?)",
            "form:" + ip + ":" + token,
            String(Date.now()),
          ).run();
          return json({ token });
        }
        if (method === "POST" && path === "/api/contact") {
          await throttle(db, "submit:" + ip, 8, 3600);
          const b = await input(request);
          if (b.website) return json({ ok: true });
          const name = clean(b.name, 100),
            email = clean(b.email, 254),
            msg = clean(b.message, 4000);
          if (!name || !/^\S+@\S+\.\S+$/.test(email) || msg.length < 8)
            fail(
              400,
              "Enter a name, valid email and a message of at least eight characters.",
            );
          const key = "form:" + ip + ":" + clean(b.token, 60);
          const consumed = await sql(
            db,
            "DELETE FROM app_state WHERE key=? AND CAST(value AS INTEGER) BETWEEN ? AND ? RETURNING key",
            key,
            Date.now() - 3600000,
            Date.now() - 1000,
          ).first();
          if (!consumed)
            fail(
              400,
              "Please wait a moment before sending, or reopen an expired form.",
            );
          await sql(
            db,
            "INSERT INTO messages(id,name,email,message) VALUES(?,?,?,?)",
            freshId(),
            name,
            email,
            msg,
          ).run();
          return json({ ok: true });
        }
        fail(405, "Method unavailable.");
      }
      if (path === "/robots.txt")
        return reply(
          "User-agent: *\nDisallow: /admin\nDisallow: /api/\nDisallow: /*?preview\nSitemap: " +
            url.origin +
            "/sitemap.xml",
          200,
          "text/plain",
        );
      if (path.startsWith("/api/")) fail(404, "Endpoint not found.");
      if (method === "POST") fail(405, "Method unavailable.");
      const preview = url.searchParams.has("preview");
      if (preview && !admin) fail(403, "Owner sign-in required.");
      const data = await content(db, preview),
        p = who(data);
      if (path === "/sitemap.xml") {
        const urls = [
          "/",
          "/projects",
          ...data
            .filter((s) => !["profile", "contact", "projects"].includes(s.kind))
            .map((s) => "/sections/" + s.id),
          ...(getSection(data, "projects")?.items || []).map(
            (i) => "/projects/" + i.id,
          ),
        ];
        return reply(
          '<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
            urls
              .map((u) => "<url><loc>" + esc(url.origin + u) + "</loc></url>")
              .join("") +
            "</urlset>",
          200,
          "application/xml",
        );
      }
      const mode =
        url.searchParams.get("mode") === "recruiter" ? "recruiter" : "explore";
      const view = publicView(data, path, mode);
      const project = getSection(data, "projects")?.items.find(
        (i) => "/projects/" + i.id === path,
      );
      if (path === "/" && !preview && method === "GET") {
        const op = metric(db, mode + " views");
        if (ctx.waitUntil) ctx.waitUntil(op);
        else await op;
      }
      if (path === "/sections/about" && env.GITHUB_READ_TOKEN && p.github)
        view.html = view.html.replace(
          "</main>",
          '<section class="section"><h2>GitHub contributions</h2><button class="button small" data-github="contributions">Load calendar</button><div class="github-info" role="status"></div></section></main>',
        );
      const banner = preview
        ? '<div class="preview-banner">Private draft preview · <a href="/admin">Return to studio</a></div>'
        : "";
      const html = shell({
        url,
        title: p.title + " — " + view.title,
        desc: project?.summary || p.summary || "Professional portfolio",
        art: mediaUrl(project?.cover) || "/art/hero.webp",
        html: banner + view.html,
        script: "/public.js",
        data,
        admin: preview,
      });
      return reply(method === "HEAD" ? "" : html, view.status, "text/html");
    } catch (e) {
      const status = e.status || 500;
      if (status === 500)
        console.error("Portfolio request failed", e.name, e.message);
      return reply(
        {
          error:
            status === 500 ? "Unable to complete this request." : e.message,
        },
        status,
      );
    }
  };
}
