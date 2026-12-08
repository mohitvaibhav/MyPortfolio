// The server and the static edition share views. Only Pages needs a project
// prefix, directory indexes, and direct links to the bundled certificate PDFs.
export function pagesPath(path, pages) {
  if (!pages || !path.startsWith("/") || path.startsWith("//")) return path;
  const url = new URL(path, "https://portfolio.invalid");
  const base = pages.base;
  if (url.pathname === "/") {
    const recruiter = url.searchParams.get("mode") === "recruiter" ||
      (url.hash && pages.mode === "recruiter");
    return base + (recruiter ? "recruiter/" : "") + url.hash;
  }
  if (url.pathname.startsWith("/media/")) {
    const id = decodeURIComponent(url.pathname.slice("/media/".length));
    const file = pages.documents[id];
    if (!file) throw new Error("Missing public media file for " + id);
    return base + "certificates/" + encodeURIComponent(file);
  }
  const directory = /^\/(projects|sections)(\/|$)/.test(url.pathname);
  return base + url.pathname.slice(1) + (directory ? "/" : "") + url.search + url.hash;
}

export function pagesLinks(html, pages) {
  if (!pages) return html;
  return html.replace(/\b(href|src|data-doc)="(\/(?!\/)[^"]*)"/g,
    (_, attr, path) => `${attr}="${pagesPath(path, pages)}"`);
}
