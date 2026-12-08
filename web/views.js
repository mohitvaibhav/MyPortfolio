import {
  esc,
  icon,
  who,
  hero,
  featured,
  modules,
  contact,
  getSection,
  footer,
  dock,
  header,
  mediaUrl,
  tags,
  projectCard,
  shortDate,
  caseUrl,
  kindIcon,
  sectionDetail,
  itemDetail,
  links,
} from "./ui.js";
export function recruiter(data, options = {}) {
  const p = who(data),
    cv = getSection(data, "resume")?.items[0],
    sections = data.filter(
      (s) =>
        !["profile", "contact", "timeline"].includes(s.kind) && s.items.length,
    );
  return `<section class="recruit-head" id="overview"><div class="eyebrow"><span class="dash"></span>RECRUITER VIEW</div><div class="heading-row"><div><h1>${esc(p.title)}<em>.</em></h1><p class="role">${esc(p.role)}</p></div>${p.photo ? `<img src="${mediaUrl(p.photo)}" class="recruit-photo" alt="${esc(p.title)}">` : ""}</div><p class="intro">${esc(p.summary)}</p><p class="metadata">${esc([p.institution, p.location, p.availability].filter(Boolean).join(" · "))}</p><div class="hero-actions">${cv?.document ? `<a href="${mediaUrl(cv.document)}?download" class="button primary">${icon("download", 16)}Download résumé</a>` : ""}${getSection(data, "contact") ? '<a href="#contact" class="button">Contact</a>' : ""}${links(p)}</div></section><div class="recruit-layout"><aside><strong>On this page</strong>${sections.map((s) => `<a href="#${s.kind === "projects" ? "work" : s.id}">${esc(s.title)}</a>`).join("")}</aside><div>${sections.map((s) => `<section class="recruit-section" id="${s.kind === "projects" ? "work" : s.id}"><h2>${esc(s.title)}</h2>${s.kind === "projects" ? s.items.map((i) => `<article class="detail-item"><h3><a href="${caseUrl(i.id)}">${esc(i.title)}</a></h3><p>${esc(i.summary)}</p><div class="tags">${tags(i.stack)}</div></article>`).join("") : s.items.map((item) => itemDetail(item, s.kind)).join("")}</section>`).join("")}</div></div>${contact(data, options)}`;
}
export function allProjects(s) {
  const categories = [
    ...new Set(s.items.map((i) => i.category).filter(Boolean)),
  ];
  return `<section class="page section"><a href="/#work" class="back">Overview / Projects</a><div class="eyebrow"><span class="dash"></span>MY WORK</div><h1>Projects<em>.</em></h1><p class="intro">These are projects I’ve worked on in school and at college.</p><div class="filters" aria-label="Project category"><button class="on" data-filter="">All projects</button>${categories.map((c) => `<button data-filter="${esc(c)}">${esc(c)}</button>`).join("")}</div><div class="project-grid" id="project-results">${s.items.map(projectCard).join("")}</div></section>`;
}
export function projectPage(i, options = {}) {
  return `<article class="page case"><a class="back" href="/projects">Projects / Case study</a><div class="eyebrow"><span class="dash"></span>${esc(i.category || "PROJECT")}</div><h1>${esc(i.title)}<em>.</em></h1><p class="case-intro">${esc(i.summary)}</p><div class="tags">${tags(i.stack)}</div>${i.cover || i.thumb ? `<img class="case-cover" src="${mediaUrl(i.cover || i.thumb)}" alt="${esc(i.title)} project artwork">` : ""}<div class="case-layout"><aside>${[
    ["Status", i.status],
    ["Completed", shortDate(i.date)],
    ["Team", i.team],
  ]
    .filter((v) => v[1])
    .map(([l, v]) => `<p><small>${l}</small>${esc(v)}</p>`)
    .join(
      "",
    )}${i.github ? `<a class="text-link" href="${esc(i.github)}" rel="noreferrer" target="_blank">${icon("github")}Repository</a>${options.staticSite ? "" : `<button class="mini" data-github="${esc(i.id)}">Repository activity</button><div class="github-info" role="status"></div>`}` : ""}${i.url ? `<a class="text-link" href="${esc(i.url)}" rel="noreferrer" target="_blank">${icon("globe")}Live project</a>` : ""}<button class="text-link" data-share>${icon("link", 15)}Copy page link</button></aside><div>${[
    ["Overview", i.body],
    ["The problem", i.problem],
    ["Approach", i.solution],
    ["System architecture", i.architecture],
    ["My contribution", i.contributions],
  ]
    .filter((x) => x[1])
    .map(([l, v]) => `<section><h2>${l}</h2><p>${esc(v)}</p></section>`)
    .join(
      "",
    )}${i.features?.length ? `<section><h2>Features</h2><ul>${i.features.map((f) => "<li>" + esc(f) + "</li>").join("")}</ul></section>` : ""}${i.gallery?.map((a) => `<img class="gallery-image" loading="lazy" src="${mediaUrl(a)}" alt="${esc(i.title)} screenshot">`).join("") || ""}${i.video ? `<video controls preload="metadata" src="${mediaUrl(i.video)}"></video>` : ""}${i.videoUrl ? `<a class="button" href="${esc(i.videoUrl)}" target="_blank" rel="noreferrer">Watch demonstration</a>` : ""}${i.document ? `<button class="button" data-doc="${mediaUrl(i.document)}" data-title="Project documentation">${icon("file")}Read documentation</button>` : ""}</div></div></article>`;
}
export function sectionPage(s, data) {
  return `<section class="page section"><a class="back" href="/#about">Portfolio / ${esc(s.title)}</a><div class="eyebrow"><span class="dash"></span>MY BACKGROUND</div><h1>${esc(s.title)}<em>.</em></h1>${sectionDetail(s, data)}</section>`;
}
export function publicView(data, path, mode, options = {}) {
  let body,
    title,
    status = 200;
  const pr = getSection(data, "projects");
  if (path === "/") {
    title = mode === "recruiter" ? "Recruiter view" : "Portfolio";
    const index = modules(data),
      proj = pr ? featured(pr) : "",
      co = contact(data, options);
    let placed = false;
    body =
      mode === "recruiter"
        ? recruiter(data, options)
        : hero(data) +
          data
            .filter((s) => s.kind !== "profile")
            .map((s) => {
              if (s.kind === "projects") return proj;
              if (s.kind === "contact") return co;
              if (!placed) {
                placed = true;
                return index;
              }
              return "";
            })
            .join("");
  } else if (path === "/projects" && pr) {
    title = "Projects";
    body = allProjects(pr);
  } else if (
    path.startsWith("/projects/") &&
    pr?.items.find((i) => caseUrl(i.id) === path)
  ) {
    const i = pr.items.find((i) => caseUrl(i.id) === path);
    title = i.title;
    body = projectPage(i, options);
  } else if (
    path.startsWith("/sections/") &&
    data.find((s) => "/sections/" + s.id === path)
  ) {
    const s = data.find((s) => "/sections/" + s.id === path);
    title = s.title;
    body = sectionPage(s, data);
  } else {
    status = 404;
    title = "Page not found";
    body =
      '<section class="page"><div class="eyebrow">404</div><h1>Page not found<em>.</em></h1><p class="intro">This page may have moved or is currently unpublished.</p><a class="button primary" href="/">Return to portfolio</a></section>';
  }
  return {
    status,
    title,
    html:
      header(data, mode) +
      '<main id="main">' +
      body +
      "</main>" +
      footer(data, options) +
      dock(data),
  };
}
