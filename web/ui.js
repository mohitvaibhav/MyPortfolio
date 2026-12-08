export const esc = (x) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const paths = {
  home: "M3 10 12 3l9 7v10h-6v-6H9v6H3z",
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  cube: "M12 2 21 7v10l-9 5-9-5V7z M3 7l9 5 9-5 M12 12v10 M7.5 4.5l9 5",
  person: "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21a8 8 0 0 1 16 0",
  work: "M3 7h18v13H3z M8 7V4h8v3 M3 12q9 5 18 0 M10 13h4",
  layers: "m12 3 10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5",
  search: "M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0 M15 15l6 6",
  mail: "M3 5h18v14H3z M3 6l9 7 9-7",
  download: "M12 3v12 M7 10l5 5 5-5 M4 16v5h16v-5",
  file: "M5 2h9l5 5v15H5z M14 2v6h5 M8 13h8 M8 17h6",
  sun: "M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M12 1v3 M12 20v3 M1 12h3 M20 12h3 M4 4l2 2 M18 18l2 2 M20 4l-2 2 M6 18l-2 2",
  moon: "M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12z",
  pin: "M19 9c0 5-7 12-7 12S5 14 5 9a7 7 0 0 1 14 0z M14 9a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  school: "m2 9 10-5 10 5-10 5z M6 12v5q6 5 12 0v-5 M21 10v7",
  orbit:
    "M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0 M3 17c2 4 19-5 18-10-2-4-20 5-18 10z",
  spark: "m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 6v6l4 2",
  timeline: "M5 3v18 M5 7h7l3-3h6 M5 16h11l2 3h3",
  close: "m5 5 14 14 M19 5 5 19",
  menu: "M3 6h18 M3 12h18 M3 18h18",
  globe:
    "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M3 12h18 M12 3c-5 5-5 13 0 18 5-5 5-13 0-18z",
  sliders: "M4 6h10m4 0h2 M4 12h2m4 0h10 M4 18h8m4 0h4 M14 3v6 M8 9v6 M14 15v6",
  link: "M9 15l6-6 M8 17l-1 1a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0 M16 7l1-1a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0",
  expand: "M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5",
  rotate: "M3 8a9 9 0 1 1 0 9 M3 3v5h5",
  book: "M12 5v16 M2 4q6-2 10 1 4-3 10-1v15q-6-2-10 1-4-3-10-1z",
  award: "M17 8a5 5 0 1 1-10 0 5 5 0 0 1 10 0 M8 13l-2 9 6-3 6 3-2-9",
  code: "m8 6-6 6 6 6 M16 6l6 6-6 6 M14 3l-4 18",
  github:
    "M9 21v-3c-4 1-5-2-6-3 M15 21v-4c3-1 5-2 5-6a6 6 0 0 0-1-4c0-1 0-2-1-3l-3 1a12 12 0 0 0-6 0L6 4c-1 1-1 2-1 3a6 6 0 0 0-1 4c0 4 2 5 5 6",
  in: "M3 8h4v13H3z M3 3h4v2H3z M11 8h4v2c3-4 7-1 7 3v8h-4v-8c0-3-3-3-3 0v8h-4z",
  chevron: "m9 5 7 7-7 7",
  plus: "M12 4v16 M4 12h16",
  check: "m4 12 5 5L20 6",
  grip: "M8 5h1 M15 5h1 M8 12h1 M15 12h1 M8 19h1 M15 19h1",
  image: "M3 3h18v18H3z M3 17l6-6 4 4 3-4 5 6 M16 7h1",
  lock: "M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3",
  volume: "M4 9h4l5-5v16l-5-5H4z M16 8q5 4 0 8",
  hand: "M7 13V7a1.5 1.5 0 0 1 3 0v5-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v6q0 6-6 6H11q-2 0-4-3l-4-5q0-3 3-1z",
};
export const icon = (name, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name] || paths.layers}"/></svg>`;
export const logo = () =>
  '<svg class="brand-symbol" width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><path fill="#beadff" d="M16 1 29 8.5l-13 7.6L3 8.5z"/><path fill="#8469ef" d="m3 12 11.4 6.5V31L3 24z"/><path fill="#ab90ff" d="M29 12v12l-11.4 7V18.5z"/></svg>';
export const getSection = (data, kind) => data.find((s) => s.kind === kind);
export const who = (data) =>
  getSection(data, "profile")?.items[0] || { title: "Portfolio" };
export const mediaUrl = (id) =>
  id
    ? id.startsWith("/art/")
      ? esc(id)
      : "/media/" + encodeURIComponent(id)
    : "";
export const kindIcon = {
  about: "person",
  education: "school",
  projects: "layers",
  skills: "orbit",
  experience: "work",
  leadership: "globe",
  achievements: "award",
  certifications: "file",
  research: "book",
  timeline: "timeline",
  resume: "file",
  contact: "mail",
  custom: "grid",
};
export function shortDate(s) {
  if (!s) return "";
  if (/^\d{4}$/.test(s)) return s;
  const d = new Date(s.slice(0, 7) + "-01T12:00:00Z");
  return Number.isNaN(+d)
    ? s
    : d.toLocaleDateString("en", {
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      });
}
export const tags = (list) =>
  (list || []).map((t) => `<span class="tag">${esc(t)}</span>`).join("");
export function links(p) {
  return [
    [p.github, "github", "GitHub"],
    [p.linkedin, "in", "LinkedIn"],
    ...(p.links || []).map((url) => [url, "link", new URL(url).hostname]),
  ]
    .filter((v) => v[0])
    .map(
      ([url, ic, name]) =>
        `<a class="text-link" href="${esc(url)}" target="_blank" rel="noreferrer">${icon(ic, 16)} ${esc(name)}</a>`,
    )
    .join("");
}
export const caseUrl = (id) => "/projects/" + encodeURIComponent(id);
export const brand = (p) =>
  `<a class="brand" href="/" aria-label="Portfolio overview">${logo()}<span>${esc(p.title)}</span><i>/</i><small>${p.sample ? "Sample portfolio" : "Portfolio"}</small></a>`;
export function header(data, mode) {
  const p = who(data);
  return `<header class="header"><div class="bar">${brand(p)}<nav class="topnav" aria-label="Main navigation"><a class="current" href="/#overview">Overview</a>${getSection(data, "projects") ? '<a href="/#work">Projects</a>' : ""}${getSection(data, "about") ? '<a href="/#about">About</a>' : ""}${getSection(data, "contact") ? '<a href="/#contact">Contact</a>' : ""}</nav><div class="navtools"><div class="modes" aria-label="Viewing mode"><a class="${mode === "explore" ? "on" : ""}" href="/?mode=explore">${icon("cube", 15)}Explore</a><a class="${mode === "recruiter" ? "on" : ""}" href="/?mode=recruiter">${icon("work", 15)}Recruiter</a></div><button class="search-key" data-search aria-label="Search portfolio">${icon("search", 16)}<kbd>⌘ K</kbd></button></div></div></header>`;
}
export function hero(data) {
  const p = who(data),
    cv = getSection(data, "resume")?.items[0];
  return `<section class="hero" id="overview"><div class="hero-copy">${p.availability ? `<span class="availability"><i></i>${esc(p.availability)}</span>` : ""}<h1>${esc(p.title)}<em>.</em></h1><p class="role">${esc(p.role || "")}</p><p class="intro">${esc(p.summary || "")}</p><div class="hero-actions">${getSection(data, "projects") ? `<a class="button primary" href="#work">${icon("layers", 17)}Explore projects</a>` : ""}${cv?.document ? `<a class="button" href="${mediaUrl(cv.document)}?download" download>${icon("download", 16)}Résumé</a>` : ""}${getSection(data, "contact") ? `<a class="mail-short" href="#contact" aria-label="Contact ${esc(p.title)}">${icon("mail", 18)}</a>` : ""}</div><div class="affiliation">${p.photo ? `<img src="${mediaUrl(p.photo)}" alt="${esc(p.title)}" width="38" height="38">` : ""}<div>${p.institution ? `<span>${esc(p.institution)}</span>` : ""}${p.location ? `<small>${icon("pin", 12)}${esc(p.location)}</small>` : ""}</div></div>${p.github || p.linkedin ? '<div class="socials">' + links(p) + "</div>" : ""}${p.interests?.length ? '<div class="hero-interests">' + esc(p.interests.join(" · ")) + "</div>" : ""}</div><div class="scene" tabindex="0" role="group" aria-label="Interactive orbital sculpture. Drag or use arrow keys to rotate."><div class="scene-grid"></div><div class="scene-dust" aria-hidden="true"></div><b class="plot-tick tl">+</b><b class="plot-tick tr">+</b><b class="plot-tick bl">+</b><b class="plot-tick br">+</b><div class="scene-tag"><i></i>LIVE OBJECT</div><img class="hero-art" src="/art/hero.webp" alt="Interlocking cobalt and violet optical-glass sculpture" width="1280" height="854" fetchpriority="high"><canvas class="scene-canvas" aria-hidden="true"></canvas><div class="scene-caption"><span>${icon("orbit", 15)}Orbital study</span><span>${icon("hand", 13)}Drag to rotate</span></div></div></section>`;
}
export function projectCard(it, i = 0) {
  const thumb = it.thumb || it.cover;
  return `<a class="project-card" href="${caseUrl(it.id)}"><div class="project-art art-${i % 3}">${thumb ? `<img loading="lazy" src="${mediaUrl(thumb)}" alt="" width="1024" height="512">` : icon("cube", 64)}${it.category ? `<span class="art-label"><i></i>${esc(it.category)}</span>` : ""}</div><div class="card-copy"><div class="card-title"><h3>${esc(it.title)}</h3>${icon("expand", 15)}</div><p>${esc(it.summary || "")}</p><div class="tags">${tags(it.stack?.slice(0, 3))}</div></div></a>`;
}
export function featured(sec) {
  const items = sec.items.filter((i) => i.featured);
  return `<section class="work-section section" id="work"><div class="section-head"><div class="eyebrow"><span class="dash"></span>SELECTED WORK</div><div class="heading-row"><h2>${esc(sec.title)}<small class="count">/ ${String(items.length).padStart(2, "0")}</small></h2><a class="quiet-action" href="/projects">View all projects ${icon("grid", 14)}</a></div></div><div class="project-grid">${items.map(projectCard).join("") || "<p>Explore all published projects in the archive.</p>"}</div></section>`;
}
export function timeline(data) {
  return data
    .filter((s) =>
      [
        "projects",
        "experience",
        "education",
        "leadership",
        "research",
        "timeline",
        "certifications",
        "achievements",
      ].includes(s.kind),
    )
    .flatMap((s) =>
      s.items
        .filter((i) => i.start || i.date)
        .map((i) => ({
          ...i,
          when: i.start || i.date,
          source:
            s.kind === "projects"
              ? "Project"
              : s.kind === "timeline"
                ? "Milestone"
                : s.title,
          link: s.kind === "projects" ? caseUrl(i.id) : null,
        })),
    )
    .sort((a, b) => b.when.localeCompare(a.when));
}
export function timelineItems(data) {
  return timeline(data)
    .map(
      (i) =>
        `<article class="timeline-item" data-year="${esc(i.when.slice(0, 4))}"><time>${esc(shortDate(i.when))}</time><div><small>${esc(i.source)}</small><h3>${i.link ? `<a href="${i.link}">${esc(i.title)}</a>` : esc(i.title)}</h3><p>${esc(i.summary || i.role || "")}</p></div></article>`,
    )
    .join("");
}
export function itemDetail(i, kind) {
  return `<article class="detail-item">${i.photo ? `<img class="detail-thumb" src="${mediaUrl(i.photo)}" alt="" loading="lazy">` : ""}<div class="metadata">${esc([i.category || i.organization, shortDate(i.date || i.start) + (i.start ? " – " + (shortDate(i.end) || "Present") : "")].filter(Boolean).join(" · "))}</div><h3>${esc(i.title)}</h3>${i.role ? "<strong>" + esc(i.role) + "</strong>" : ""}${[
    "summary",
    "body",
    "aspirations",
    "achievements",
    "grade",
  ]
    .filter((k) => i[k])
    .map((k) => "<p>" + esc(i[k]) + "</p>")
    .join(
      "",
    )}<div class="tags">${tags(i.stack || i.interests)}</div>${(i.documents || []).map((id, n) => `<button class="button small" data-doc="${mediaUrl(id)}" data-title="${esc(i.title)}">Supporting PDF ${n + 1}</button>`).join("")}${i.document ? `<button class="button small" data-doc="${mediaUrl(i.document)}" data-title="${esc(i.title)}">${icon("file", 15)}Preview document</button> <a class="text-link" href="${mediaUrl(i.document)}?download" download>Download</a>` : ""}${i.url ? `<a class="text-link" href="${esc(i.url)}" target="_blank" rel="noreferrer">${icon("link", 15)}${kind === "certifications" ? "View credential" : "View resource"}</a>` : ""}</article>`;
}
export function sectionDetail(s, data) {
  if (s.kind === "timeline") {
    const years = [...new Set(timeline(data).map((i) => i.when.slice(0, 4)))];
    return (
      '<div class="filters"><button data-year-filter="" class="on">All years</button>' +
      years
        .map(
          (y) =>
            '<button data-year-filter="' + esc(y) + '">' + esc(y) + "</button>",
        )
        .join("") +
      "</div>" +
      timelineItems(data)
    );
  }
  if (s.kind === "skills")
    return `<div class="constellation" data-stars aria-label="Interactive skill constellation"></div><div class="detail-grid">${s.items.map((item) => itemDetail(item, s.kind)).join("")}</div>`;
  return (
    '<div class="detail-grid">' + s.items.map((item) => itemDetail(item, s.kind)).join("") + "</div>"
  );
}
export function modules(data) {
  const list = data.filter(
    (s) =>
      !["profile", "projects", "contact"].includes(s.kind) &&
      (s.items.length || s.kind === "timeline"),
  );
  return `<section class="section directory" id="about"><div class="eyebrow"><span class="dash"></span>BACKGROUND</div><h2>Portfolio index</h2><div class="module-grid">${list.map((s) => `<a class="module" data-module="${esc(s.kind)}" href="/sections/${encodeURIComponent(s.id)}"><span class="module-icon">${icon(kindIcon[s.kind] || "grid", 21)}</span><span>${esc(s.title)}</span><canvas class="module-object" aria-hidden="true" width="94" height="72"></canvas>${icon("chevron", 15)}</a>`).join("")}</div></section>`;
}
export function contact(data, options = {}) {
  const s = getSection(data, "contact");
  if (!s?.items.length) return "";
  const p = who(data),
    i = s.items[0];
  const messageButton = options.staticSite
    ? (p.email ? `<a class="button primary" href="mailto:${esc(p.email)}">${icon("mail", 17)}Email me</a>` : "")
    : `<button class="button primary" data-contact>${icon("mail", 17)}Send a message</button>`;
  return `<section class="section contact-box" id="contact"><div><div class="eyebrow"><span class="dash"></span>${esc(s.title.toUpperCase())}</div><h2>${esc(i.title)}</h2><p>${esc(i.summary || "")}</p>${p.email ? `<a class="text-link" href="mailto:${esc(p.email)}">${esc(p.email)}</a>` : ""}<div class="socials">${links(p)}</div></div>${messageButton}</section>`;
}
export function footer(data, options = {}) {
  const destination = options.repository
    ? `<a href="${esc(options.repository)}">GitHub repository</a>`
    : '<a href="/admin">Owner studio</a>';
  return `<footer><span>${esc(who(data).title)} · Portfolio</span>${who(data).sample ? "<span>Fictional sample portfolio</span>" : ""}<button class="footer-share" data-qr>Share QR code</button>${destination}</footer>`;
}
export function dock(data) {
  const defs = [
    ["home", "Overview", "/#overview"],
    ...(getSection(data, "projects") ? [["layers", "Projects", "/#work"]] : []),
    ...(getSection(data, "skills")
      ? [["orbit", "Skills", "/sections/" + getSection(data, "skills").id]]
      : []),
    ...(getSection(data, "timeline")
      ? [
          [
            "timeline",
            "Timeline",
            "/sections/" + getSection(data, "timeline").id,
          ],
        ]
      : []),
    ...(getSection(data, "contact") ? [["mail", "Contact", "/#contact"]] : []),
  ];
  return `<nav class="dock" aria-label="Quick navigation">${defs.map(([i, l, url]) => `<a href="${url}" aria-label="${l}" title="${l}" data-dock="${l}">${icon(i, 17)}</a>`).join("")}<i></i><button data-theme title="Change colour mode" aria-label="Change colour mode">${icon("sun", 17)}</button></nav>`;
}
