import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { initialSections, initialEntries, initialCertificates } from "../src/initial-content.mjs";
import { shell } from "../src/router.mjs";
import { caseUrl, getSection, mediaUrl, who } from "../web/ui.js";
import { publicView } from "../web/views.js";
import { pagesPath, pagesLinks } from "../web/pages-paths.js";

const root = fileURLToPath(new URL("../", import.meta.url));
export async function buildPages(out, url) {
  const base = url.pathname.replace(/\/?$/, "/");
  const repository = "https://github.com/" + (process.env.GITHUB_REPOSITORY || "mohitvaibhav/MyPortfolio");
  const documents = Object.fromEntries(initialCertificates.map(({id, file}) => [id, file]));
  const data = initialSections.map(section => ({
    ...section,
    items: initialEntries.filter(entry => entry.section === section.id)
      .map(({id, content}) => ({id, ...content})),
  })).filter(section => section.items.length || section.kind === "timeline");
  const projects = getSection(data, "projects")?.items || [];
  const profile = who(data);

  await fs.rm(out, { recursive: true, force: true });
  await fs.mkdir(path.join(out, "certificates"), { recursive: true });
  const assets = ["art", "favicon.svg", "style.css", "public.js", "ui.js",
    "pages-paths.js", "scene.js", "modules.js", "qr.js"];
  for (const asset of assets) {
    await fs.cp(path.join(root, "web", asset), path.join(out, asset), {recursive: true});
  }
  for (const {file} of initialCertificates) {
    await fs.copyFile(path.join(root, "certificates", file), path.join(out, "certificates", file));
  }

  const routes = [
    {route: "/"},
    {route: "/", mode: "recruiter"},
    ...(projects.length ? [{route: "/projects"}] : []),
    ...projects.map(project => ({route: caseUrl(project.id), project})),
    ...data.filter(section => !["profile", "projects", "contact"].includes(section.kind))
      .map(section => ({route: "/sections/" + encodeURIComponent(section.id)})),
    {route: "/404"},
  ];
  for (const {route, mode = "explore", project} of routes) {
    const pages = {base, documents, mode};
    const view = publicView(data, route, mode, {staticSite: true, repository});
    const publicPath = route === "/404" ? base + "404.html"
      : pagesPath(mode === "recruiter" ? "/?mode=recruiter" : route, pages);
    const filename = path.join(out, publicPath.slice(base.length), route === "/404" ? "" : "index.html");
    const config = JSON.stringify(pages).replaceAll("<", "\\u003c");
    const html = shell({
      url: new URL(publicPath, url),
      title: profile.title + " — " + view.title,
      desc: project?.summary || profile.summary,
      art: pagesPath(mediaUrl(project?.cover) || "/art/hero.webp", pages),
      html: pagesLinks(view.html, pages) + `<script type="application/json" id="pages-config">${config}</script>`,
      assetBase: base,
      script: base + "public.js",
      data,
    });
    await fs.mkdir(path.dirname(filename), {recursive: true});
    await fs.writeFile(filename, html);
  }
  console.log(`Built ${routes.length} portfolio pages for ${url.origin}${base}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const url = new URL(process.env.PAGES_URL || "https://mohitvaibhav.github.io/MyPortfolio/");
  await buildPages(path.join(root, "dist/pages"), url);
}
