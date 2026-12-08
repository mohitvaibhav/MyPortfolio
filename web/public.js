import { esc, icon, who, getSection, caseUrl, projectCard } from "./ui.js";
import { pagesPath, pagesLinks } from "./pages-paths.js";
const pages = JSON.parse(document.getElementById("pages-config")?.textContent || "null");
const data = JSON.parse(document.querySelector("#portfolio-data").textContent),
  preview = new URL(location.href).searchParams.has("preview");
const root = document.documentElement,
  reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
if (who(data).theme) {
  root.style.setProperty("--accent", who(data).theme);
  root.style.setProperty("--button", who(data).theme);
}
try {
  root.dataset.theme = localStorage.getItem("portfolio-theme") || "dark";
} catch {}
export function toast(msg) {
  const n = document.createElement("div");
  n.className = "toast";
  n.role = "status";
  n.textContent = msg;
  document.body.append(n);
  setTimeout(() => n.remove(), 2300);
}
let opener = null;
const dialog = document.querySelector("#dialog");
function openDialog(title, html) {
  if (!dialog.open) opener = document.activeElement;
  dialog.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${esc(title)}</h2><button class="icon-btn" data-close aria-label="Close dialog">${icon("close", 17)}</button></div>${html}`;
  if (!dialog.open) dialog.showModal();
  (
    dialog.querySelector("[autofocus]") || dialog.querySelector("button")
  ).focus();
}
dialog.addEventListener("click", (e) => {
  if (e.target === dialog || e.target.closest("[data-close]")) dialog.close();
});
dialog.addEventListener("close", () => {
  dialog.innerHTML = "";
  opener?.focus?.();
});
const searchable = data.flatMap((s) =>
  s.kind === "profile"
    ? []
    : [
        {
          title: s.title,
          desc: s.kind,
          href:
            s.kind === "projects"
              ? "/projects"
              : s.kind === "contact"
                ? "/#contact"
                : "/sections/" + s.id,
        },
        ...s.items.map((i) => ({
          title: i.title,
          desc: s.title,
          text: [i.summary, i.body, ...(i.stack || [])]
            .filter(Boolean)
            .join(" "),
          href:
            s.kind === "projects"
              ? caseUrl(i.id)
              : s.kind === "contact"
                ? "/#contact"
                : "/sections/" + s.id,
        })),
      ],
);
function search() {
  openDialog(
    "Search portfolio",
    `<div class="search-input">${icon("search")}<input type="search" autofocus aria-label="Search projects, skills and experience" placeholder="Search projects, skills, experience…"></div><ul class="search-results"></ul>`,
  );
  const inp = dialog.querySelector("input"),
    list = dialog.querySelector("ul");
  let selected = 0;
  function listResults() {
    const q = inp.value.trim().toLowerCase();
    const matches = searchable
      .filter((v) =>
        [v.title, v.desc, v.text].join(" ").toLowerCase().includes(q),
      )
      .slice(0, 30);
    selected = 0;
    list.innerHTML =
      matches
        .map(
          (m, i) =>
            `<li><a class="${i === 0 ? "chosen" : ""}" href="${esc(pagesPath(m.href, pages))}"><span>${esc(m.title)}</span><small>${esc(m.desc)}</small></a></li>`,
        )
        .join("") || '<li class="empty">No matches. Try another search.</li>';
  }
  inp.oninput = listResults;
  inp.onkeydown = (e) => {
    const links = [...list.querySelectorAll("a")];
    if (!links.length) return;
    if (e.key === "Enter") {
      e.preventDefault();
      links[selected].click();
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      selected =
        (selected + (e.key === "ArrowDown" ? 1 : links.length - 1)) %
        links.length;
      links.forEach((a, i) => a.classList.toggle("chosen", i === selected));
      links[selected].scrollIntoView({ block: "nearest" });
    }
  };
  listResults();
}
async function contactForm() {
  openDialog(
    "Send a message",
    `<form id="inquiry-form"><label class="field">Your name<input autofocus required name="name" maxlength="100" autocomplete="name"></label><label class="field">Email address<input required type="email" name="email" maxlength="254" autocomplete="email"></label><label class="field">Message<textarea required name="message" minlength="8" maxlength="4000" rows="4"></textarea></label><label class="hp" aria-hidden="true">Leave this blank<input name="website" tabindex="-1" autocomplete="off"></label><button class="button primary" type="submit" disabled>Send message</button><div class="form-status" role="status"></div></form>`,
  );
  const form = dialog.querySelector("form"),
    btn = form.querySelector("button"),
    status = form.querySelector(".form-status");
  let token;
  try {
    const r = await fetch("/api/challenge");
    const j = await r.json();
    if (!r.ok) throw Error(j.error);
    token = j.token;
    btn.disabled = false;
  } catch (e) {
    status.textContent = e.message;
    return;
  }
  form.onsubmit = async (e) => {
    e.preventDefault();
    btn.disabled = true;
    status.textContent = "Sending…";
    try {
      const r = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...Object.fromEntries(new FormData(form)),
          token,
        }),
      });
      const j = await r.json();
      if (!r.ok) throw Error(j.error);
      openDialog(
        "Message received",
        "<p>Your message has reached the portfolio owner’s inbox.</p>",
      );
    } catch (err) {
      status.textContent = err.message;
      btn.disabled = false;
    }
  };
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("a,button");
  if (!b) return;
  if (b.matches("[data-search]")) search();
  else if (b.matches("[data-theme]")) {
    root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
    try {
      localStorage.setItem("portfolio-theme", root.dataset.theme);
    } catch {}
  } else if (b.matches("[data-contact]")) contactForm();
  else if (b.matches("[data-doc]"))
    openDialog(
      b.dataset.title || "Document preview",
      `<iframe title="${esc(b.dataset.title || "Document preview")}" src="${esc(b.dataset.doc)}"></iframe><a class="text-link" href="${esc(b.dataset.doc)}${pages ? "" : "?download"}" download>${icon("download", 16)}Download PDF</a>`,
    );
  else if (b.matches("[data-share]")) {
    try {
      await navigator.clipboard.writeText(location.origin + location.pathname);
      toast("Page link copied");
    } catch {
      openDialog(
        "Share this page",
        '<input class="control" readonly value="' +
          esc(location.origin + location.pathname) +
          '">',
      );
    }
  } else if (b.matches("[data-filter]")) {
    document
      .querySelectorAll("[data-filter]")
      .forEach((n) => n.classList.toggle("on", n === b));
    const cards = getSection(data, "projects")
      .items.filter((i) => !b.dataset.filter || i.category === b.dataset.filter)
      .map(projectCard)
      .join("");
    document.querySelector("#project-results").innerHTML = pagesLinks(cards, pages);
  }
  if (b.tagName === "A") {
    const u = new URL(b.href, location.href);
    if (
      u.origin === location.origin &&
      !u.pathname.startsWith("/media/") &&
      !u.pathname.startsWith("/admin")
    ) {
      if (!pages && preview) u.searchParams.set("preview", "1");
      if (
        !pages && !u.searchParams.has("mode") &&
        new URL(location.href).searchParams.get("mode") === "recruiter"
      )
        u.searchParams.set("mode", "recruiter");
      b.href = u.href;
      if (u.pathname === location.pathname && u.hash && dialog.open)
        dialog.close();
    }
  }
});
addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (dialog.open) dialog.close();
    else search();
  }
});
const scene = document.querySelector(".scene");
if (scene) {
  const mount = () => import("./scene.js").then((m) => m.startScene(scene));
  if ("requestIdleCallback" in window)
    requestIdleCallback(mount, { timeout: 700 });
  else setTimeout(mount, 150);
}
const stars = document.querySelector("[data-stars]");
if (stars)
  import("./scene.js").then((m) =>
    m.stars(
      stars,
      getSection(data, "skills")?.items.flatMap((i) => i.stack || []) || [],
    ),
  );
if (!reduced && matchMedia("(pointer:fine)").matches) {
  document.addEventListener("pointermove", (e) => {
    const c = e.target.closest(".project-card");
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty("--ry", (4 * (e.clientX - r.x)) / r.width - 2 + "deg");
    c.style.setProperty("--rx", 2 - (4 * (e.clientY - r.y)) / r.height + "deg");
  });
}
const mark = (l) =>
  document.querySelectorAll("[data-dock]").forEach((a) => {
    a.classList.toggle("active", a.dataset.dock === l);
    if (a.classList.contains("active"))
      a.setAttribute("aria-current", "location");
    else a.removeAttribute("aria-current");
  });
mark(
  location.pathname.startsWith((pages?.base || "/") + "projects")
    ? "Projects"
    : location.pathname.includes("/skills")
      ? "Skills"
      : location.pathname.includes("/timeline")
        ? "Timeline"
        : "Overview",
);
const visible = new IntersectionObserver(
  (entries) => {
    for (const e of entries)
      if (e.isIntersecting)
        mark(
          { overview: "Overview", work: "Projects", contact: "Contact" }[
            e.target.id
          ] || "",
        );
  },
  { rootMargin: "-10% 0px -45% 0px" },
);
for (const id of ["overview", "work", "contact"]) {
  const n = document.getElementById(id);
  if (n) visible.observe(n);
}

document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-qr],[data-github]");
  if (!b) return;
  if (b.hasAttribute("data-qr")) {
    const { default: qr } = await import("./qr.js");
    const q = qr(0, "M");
    const shareUrl = location.origin + (pages?.base || "/");
    q.addData(shareUrl);
    q.make();
    const img = q.createDataURL(6, 24);
    openDialog(
      "Share portfolio",
      '<img class="qr-code" alt="QR code for the portfolio" src="' +
        img +
        '"><p>' +
        esc(shareUrl) +
        '</p><a class="button small" download="portfolio-qr.gif" href="' +
        img +
        '">Download QR code</a>',
    );
    return;
  }
  const result = b.parentElement.querySelector(".github-info");
  b.disabled = true;
  result.textContent = "Loading GitHub activity…";
  try {
    const r = await fetch(
        "/api/github/" + encodeURIComponent(b.dataset.github),
      ),
      v = await r.json();
    if (!r.ok) throw Error(v.error);
    if (v.days) {
      result.innerHTML =
        "<p>" +
        v.total +
        ' contributions over the past year</p><div class="heatmap">' +
        v.days
          .map(
            (d) =>
              '<span title="' +
              esc(d.date + " · " + d.count + " contributions") +
              '" data-level="' +
              Math.min(4, d.count) +
              '"></span>',
          )
          .join("") +
        "</div>";
    } else
      result.textContent = [
        v.language,
        v.stars + " stars",
        v.forks + " forks",
        "Updated " + v.updated,
      ]
        .filter(Boolean)
        .join(" · ");
    b.hidden = true;
  } catch (err) {
    result.textContent = err.message;
    b.disabled = false;
  }
});

if (document.querySelector("[data-module]"))
  import("./modules.js").then((m) => m.moduleStudies());
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-year-filter]");
  if (!b) return;
  document
    .querySelectorAll("[data-year]")
    .forEach(
      (el) =>
        (el.hidden =
          !!b.dataset.yearFilter && el.dataset.year !== b.dataset.yearFilter),
    );
  document
    .querySelectorAll("[data-year-filter]")
    .forEach((el) => el.classList.toggle("on", el === b));
});
