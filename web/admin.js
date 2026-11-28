import { esc, icon, mediaUrl, kindIcon } from "./ui.js";
import {
  fieldGroups,
  fieldsFor,
  mediaFields,
  multiFields,
  longFields,
  urlFields,
  sampleArt,
} from "./fields.js";
import { exportBackup, importBackup } from "./backup.js";
const mount = document.getElementById("studio"),
  dialog = document.getElementById("dialog");
let db,
  tab = "Content",
  section = "profile",
  dragID,
  returnFocus;
const tabs = ["Content", "Sections", "Media", "Inbox", "Analytics", "Backups"];
const notice = (message) => {
  const n = document.querySelector("#studio-status");
  if (n) n.textContent = message;
};
const bytes = (n) =>
  n < 1024 * 1024
    ? Math.ceil(n / 1024) + " KB"
    : (n / (1024 * 1024)).toFixed(1) + " MB";
async function api(route, body) {
  const r = await fetch(
    "/api/admin/" + route,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  const v = await r.json();
  if (!r.ok) throw Error(v.error || "Request failed.");
  return v;
}
async function refresh(msg = "") {
  db = await api("state");
  if (!db.sections.some((v) => v.id === section)) section = db.sections[0]?.id;
  render();
  notice(msg);
}
const selected = () => db.sections.find((s) => s.id === section);
const stateText = (r) =>
  !r.live
    ? "Unpublished"
    : JSON.stringify(r.live) === JSON.stringify(r.draft)
      ? "Published"
      : "Published · draft changes";
function row(r, resource) {
  return `<div class="row" draggable="true" data-row="${esc(r.id)}"><span class="handle" aria-hidden="true">${icon("grip", 16)}</span><div class="row-main"><strong>${esc(r.draft.title)}</strong><small class="status">${stateText(r)}</small></div><div class="row-controls"><button data-move="-1" title="Move earlier">Earlier</button><button data-move="1" title="Move later">Later</button><button data-edit="${resource}" data-id="${esc(r.id)}">Edit</button></div></div>`;
}
function contentPanel() {
  const s = selected(),
    items = db.entries.filter((i) => i.section_id === section);
  return `<div class="studio-layout"><nav class="studio-nav" aria-label="Content sections">${db.sections.map((s) => `<button class="${s.id === section ? "on" : ""}" data-section="${esc(s.id)}">${icon(kindIcon[s.kind] || "person", 16)}${esc(s.draft.title)}</button>`).join("")}</nav><section>${s ? `<div class="studio-toolbar"><h2>${esc(s.draft.title)}</h2>${["profile", "contact"].includes(s.kind) && items.length ? "" : newButton("entry", "Add item")}</div>${s.kind === "resume" ? '<p class="help">Publish a version to select it as the public résumé.</p>' : ""}${items.map((i) => row(i, "entry")).join("") || '<p class="empty">No items yet.</p>'}` : '<p class="empty">Create a section to start.</p>'}</section></div>`;
}
const newButton = (kind, label) =>
  `<button class="button primary small" data-edit="${kind}">${icon("plus", 15)}${label}</button>`;
function mediaPanel() {
  return `<div class="studio-toolbar"><h2>Media library</h2><span class="status">${db.media.length} files</span></div><div class="dropzone" id="dropzone"><p>Drop images, videos or PDFs here</p><div class="upload-toolbar"><input type="file" id="upload-files" multiple accept=".jpg,.jpeg,.webp,.png,.svg,.pdf,.mp4,.webm" aria-label="Upload files"><input class="control" id="upload-folder" placeholder="Folder (optional)" aria-label="Upload folder"></div><span class="upload-hint">Maximum ${bytes(db.maxUpload)} per file. Large raster images are optimized before upload.</span><progress id="upload-progress" max="100" value="0" hidden></progress><div role="status" id="upload-state"></div></div><label class="field">Filter folder<select id="folder-filter"><option value="">All folders</option>${[...new Set(db.media.map((m) => m.folder).filter(Boolean))].map((v) => "<option>" + esc(v) + "</option>").join("")}</select></label><div class="media-list">${db.media.map((m) => `<article class="media-card" data-folder="${esc(m.folder)}">${m.mime.startsWith("image/") ? `<img src="${mediaUrl(m.id)}" alt="" loading="lazy">` : icon(m.mime === "application/pdf" ? "file" : "layers", 36)}<strong>${esc(m.name)}</strong><small>${esc(m.folder || "Library")} · ${bytes(m.size)}</small><div class="row-controls"><button data-file="${esc(m.id)}">Manage file</button></div></article>`).join("")}</div>`;
}
function inbox() {
  return (
    "<h2>Contact inbox</h2>" +
    (db.messages
      .map(
        (m) =>
          `<article class="inbox-card"><time>${esc(m.created)} UTC · ${m.reviewed ? "Reviewed" : "Unread"}</time><strong>${esc(m.name)}</strong><a class="text-link" href="mailto:${esc(m.email)}">${esc(m.email)}</a><p>${esc(m.message)}</p><div class="row-controls"><button data-read="${esc(m.id)}">Mark ${m.reviewed ? "unread" : "reviewed"}</button><button data-remove-msg="${esc(m.id)}">Delete</button></div></article>`,
      )
      .join("") || '<p class="empty">New messages will appear here.</p>')
  );
}
function analytics() {
  const totals = {};
  for (const v of db.metrics)
    totals[v.event] = (totals[v.event] || 0) + v.count;
  return `<h2>Portfolio analytics</h2><p class="help">Page requests and public résumé downloads, grouped by UTC day.</p><div class="metrics">${["explore views", "recruiter views", "résumé downloads"].map((k) => `<div class="metric"><b>${totals[k] || 0}</b><small>${k}</small></div>`).join("")}</div>${db.metrics.map((m) => `<div class="row"><strong>${esc(m.day)}</strong><span>${esc(m.event)}</span><span class="status">${m.count}</span></div>`).join("")}`;
}
function backups() {
  return `<h2>Backups</h2><div class="backup-panel"><h3>Export portfolio</h3><p class="help">Download content, drafts, uploads, inbox messages and analytics in one file. Store it somewhere private.</p><button class="button" data-backup>${icon("download", 15)}Download backup</button></div><div class="backup-panel"><h3>Restore a backup</h3><p class="help">Restoring replaces portfolio sections, entries, inbox messages and analytics. Existing media stays in the library.</p><input type="file" id="restore-file" accept=".json,application/json" aria-label="Portfolio backup"><button class="button" data-restore>Restore backup</button></div>`;
}
function render() {
  let panel;
  if (tab === "Content") panel = contentPanel();
  if (tab === "Sections")
    panel = `<div class="studio-toolbar"><h2>Portfolio sections</h2>${newButton("section", "Custom section")}</div><p class="help">Drag sections or use Earlier and Later to change their order.</p>${db.sections.map((s) => row(s, "section")).join("")}`;
  if (tab === "Media") panel = mediaPanel();
  if (tab === "Inbox") panel = inbox();
  if (tab === "Analytics") panel = analytics();
  if (tab === "Backups") panel = backups();
  mount.innerHTML = `<div class="studio-top"><div><div class="eyebrow"><span class="dash"></span>OWNER STUDIO</div><h1>Portfolio studio</h1></div><a class="button" href="/?preview=1" target="_blank">${icon("expand", 16)}Preview drafts</a></div><nav class="studio-tabs" aria-label="Studio areas">${tabs.map((t) => `<button class="${t === tab ? "on" : ""}" data-tab="${t}">${t}</button>`).join("")}</nav><p id="studio-status" class="form-status" role="status"></p>${panel}`;
}
function modal(title, body) {
  if (!dialog.open) returnFocus = document.activeElement;
  dialog.classList.add("studio-dialog");
  dialog.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${esc(title)}</h2><button class="icon-btn" data-close aria-label="Close">${icon("close", 16)}</button></div>${body}<div class="form-status" id="edit-status" role="status"></div>`;
  if (!dialog.open) dialog.showModal();
}
dialog.addEventListener("close", () => returnFocus?.focus?.());
const editStatus = (msg) => {
  const n = document.querySelector("#edit-status");
  if (n) n.textContent = msg;
};
function field(k, label, data) {
  const val = data[k] ?? "",
    wide = longFields.includes(k) || multiFields.includes(k);
  let input;
  if (["featured", "sample"].includes(k))
    return `<label class="check-field"><input type="checkbox" name="${k}" ${val ? "checked" : ""}>${esc(label)}</label>`;
  if (mediaFields.includes(k)) {
    const type = ["document", "documents"].includes(k)
        ? "application/pdf"
        : k === "video"
          ? "video/"
          : "image/",
      multi = ["documents", "gallery"].includes(k),
      sel = [].concat(val || []);
    const options = db.media
      .filter((m) => m.mime.startsWith(type))
      .map((m) => [m.id, (m.folder ? m.folder + " / " : "") + m.name]);
    if (type === "image/")
      options.push(
        ...sampleArt.map((v) => [v, "Sample / " + v.split("/").pop()]),
      );
    input = `<select name="${k}" ${multi ? 'multiple size="4"' : ""}>${multi ? "" : '<option value="">Choose a file…</option>'}${options.map(([id, n]) => `<option value="${esc(id)}" ${sel.includes(id) ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>`;
  } else if (wide)
    input = `<textarea name="${k}" rows="${longFields.includes(k) ? 3 : 2}" maxlength="12000">${esc(Array.isArray(val) ? val.join("\n") : val)}</textarea>`;
  else
    input = `<input name="${k}" value="${esc(val)}" type="${k === "theme" ? "color" : urlFields.includes(k) ? "url" : k === "email" ? "email" : "text"}" ${k === "title" ? 'required maxlength="180"' : 'maxlength="12000"'} ${["start", "end", "date"].includes(k) ? 'placeholder="YYYY-MM-DD or YYYY-MM"' : ""}>`;
  return `<label class="field ${wide ? "wide" : ""}">${esc(label)}${multiFields.includes(k) && !["gallery", "documents"].includes(k) ? " (one per line)" : ""}${input}</label>`;
}
function editor(resource, id) {
  const sec = resource === "section",
    record = (sec ? db.sections : db.entries).find((v) => v.id === id),
    kind = sec ? "custom" : selected()?.kind,
    fields = sec ? [["title", "Section name"]] : fieldsFor(kind),
    values = record?.draft || {};
  modal(
    (record ? "Edit " : "Add ") +
      (sec ? "section" : selected()?.draft.title || "item"),
    `<form id="editor">${sec && !record ? `<label class="field">Section type<select name="sectionKind">${["custom", ...Object.keys(fieldGroups).filter((k) => k !== "custom" && !db.sections.some((s) => s.kind === k))].map((k) => "<option>" + esc(k) + "</option>").join("")}</select></label>` : ""}<div class="edit-grid">${fields.map(([k, l]) => field(k, l, values)).join("")}</div><div class="edit-actions"><button class="button primary small" type="submit" value="publish">Publish</button><button class="button small" type="submit" value="draft">Save draft</button>${record?.live ? '<button class="mini" type="button" data-action="unpublish">Unpublish</button>' : ""}${record ? '<button class="mini danger" type="button" data-action="delete">Delete</button>' : ""}</div></form>`,
  );
  const form = dialog.querySelector("#editor");
  async function save(action) {
    const info = {};
    for (const [k] of fields) {
      const el = form.elements.namedItem(k);
      info[k] =
        el.type === "checkbox"
          ? el.checked
          : el.multiple
            ? [...el.selectedOptions].map((o) => o.value)
            : multiFields.includes(k)
              ? el.value
                  .split("\n")
                  .map((v) => v.trim())
                  .filter(Boolean)
              : el.value;
    }
    if (
      action === "delete" &&
      !confirm(
        "Delete this " + resource + (sec ? " and all its items" : "") + "?",
      )
    )
      return;
    try {
      for (const b of form.querySelectorAll("button")) b.disabled = true;
      await api(resource, {
        id,
        section_id: section,
        kind: form.elements.namedItem("sectionKind")?.value,
        revision: record?.revision,
        data: info,
        action,
      });
      dialog.close();
      await refresh(
        {
          publish: "Published.",
          draft: "Draft saved.",
          unpublish: "Unpublished.",
          delete: "Deleted.",
        }[action],
      );
    } catch (e) {
      editStatus(e.message);
    } finally {
      for (const b of form.querySelectorAll("button")) b.disabled = false;
    }
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    save(e.submitter?.value || "draft");
  };
  form.onclick = (e) => {
    const b = e.target.closest("[data-action]");
    if (b) save(b.dataset.action);
  };
}
async function optimized(file) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size < 400000
  )
    return file;
  try {
    const bmp = await createImageBitmap(file),
      ratio = Math.min(1, 2200 / Math.max(bmp.width, bmp.height)),
      c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(bmp.width * ratio));
    c.height = Math.max(1, Math.round(bmp.height * ratio));
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close();
    const blob = await new Promise((resolve) =>
      c.toBlob(resolve, "image/webp", 0.87),
    );
    if (blob && blob.size < file.size)
      return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".webp", {
        type: "image/webp",
      });
  } catch {}
  return file;
}
function uploadFile(file, folder, replace, progress) {
  return new Promise((resolve, reject) => {
    const q = new URLSearchParams({ name: file.name, folder });
    if (replace) q.set("replace", replace);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/upload?" + q);
    xhr.responseType = "json";
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) progress(Math.round((100 * e.loaded) / e.total));
    };
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve(xhr.response)
        : reject(Error(xhr.response?.error || "Upload failed."));
    xhr.onerror = () => reject(Error("Upload interrupted."));
    xhr.send(file);
  });
}
async function uploadMany(files) {
  const progress = document.querySelector("#upload-progress"),
    report = document.querySelector("#upload-state"),
    folder = document.querySelector("#upload-folder").value;
  progress.hidden = false;
  try {
    for (const original of files) {
      const f = await optimized(original);
      if (f.size > db.maxUpload)
        throw Error(f.name + " exceeds " + bytes(db.maxUpload));
      report.textContent = "Uploading " + f.name;
      await uploadFile(f, folder, null, (n) => (progress.value = n));
    }
    await refresh("Upload complete.");
  } catch (e) {
    await refresh(e.message);
  }
}
function filePanel(id) {
  const m = db.media.find((f) => f.id === id),
    u = mediaUrl(id);
  modal(
    m.name,
    `${m.mime.startsWith("image/") ? `<img src="${u}" alt="File preview">` : m.mime.startsWith("video/") ? `<video controls src="${u}"></video>` : `<iframe title="PDF preview" src="${u}"></iframe>`}<a class="text-link" href="${u}?download">Download original</a><form id="file-form"><label class="field">Filename<input name="name" value="${esc(m.name)}" required maxlength="200"></label><label class="field">Folder<input name="folder" value="${esc(m.folder)}" maxlength="100"></label><button class="button small">Save details</button></form><label class="field">Replace file in all uses<input id="replace-file" type="file" accept="${esc(m.mime)}"></label><button class="mini danger" id="delete-file">Delete file</button>`,
  );
  dialog.querySelector("#file-form").onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api("media/edit", {
        id,
        ...Object.fromEntries(new FormData(e.target)),
      });
      dialog.close();
      await refresh("File updated.");
    } catch (e) {
      editStatus(e.message);
    }
  };
  dialog.querySelector("#replace-file").onchange = async (e) => {
    const f = e.target.files[0];
    if (
      !f ||
      !confirm(
        "Replace this file everywhere it is used, including published pages?",
      )
    )
      return;
    try {
      await uploadFile(f, m.folder, id, (n) =>
        editStatus("Uploading " + n + "%"),
      );
      dialog.close();
      await refresh("File replaced.");
    } catch (e) {
      editStatus(e.message);
    }
  };
  dialog.querySelector("#delete-file").onclick = async () => {
    if (!confirm("Delete this file from the media library?")) return;
    try {
      await api("media/delete", { id });
      dialog.close();
      await refresh("File deleted.");
    } catch (e) {
      editStatus(e.message);
    }
  };
}
async function move(id, target) {
  const list =
      tab === "Sections"
        ? db.sections
        : db.entries.filter((e) => e.section_id === section),
    ids = list.map((i) => i.id),
    from = ids.indexOf(id);
  if (from < 0 || target < 0 || target >= ids.length || from === target) return;
  ids.splice(target, 0, ids.splice(from, 1)[0]);
  await api("order", { ids, section_id: tab === "Sections" ? null : section });
  await refresh("Order saved.");
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  try {
    if (b.hasAttribute("data-close")) dialog.close();
    else if (b.dataset.tab) {
      tab = b.dataset.tab;
      render();
    } else if (b.dataset.section) {
      section = b.dataset.section;
      render();
    } else if (b.dataset.edit) editor(b.dataset.edit, b.dataset.id);
    else if (b.dataset.file) filePanel(b.dataset.file);
    else if (b.dataset.move) {
      const row = b.closest("[data-row]"),
        n = [...mount.querySelectorAll("[data-row]")].indexOf(row);
      await move(row.dataset.row, n + Number(b.dataset.move));
    } else if (b.dataset.read) {
      const m = db.messages.find((m) => m.id === b.dataset.read);
      await api("message", { id: m.id, reviewed: !m.reviewed });
      await refresh();
    } else if (b.dataset.removeMsg && confirm("Delete this message?")) {
      await api("message", { id: b.dataset.removeMsg, action: "delete" });
      await refresh("Message deleted.");
    } else if (b.hasAttribute("data-backup")) {
      b.disabled = true;
      await exportBackup(await api("state"), notice);
      b.disabled = false;
    } else if (b.hasAttribute("data-restore")) {
      const f = document.querySelector("#restore-file").files[0];
      if (!f) throw Error("Choose a backup file first.");
      if (
        !confirm(
          "Replace the current portfolio, inbox and analytics with this backup?",
        )
      )
        return;
      b.disabled = true;
      await importBackup(f, db, api, notice);
      await refresh("Backup restored.");
    }
  } catch (err) {
    notice(err.message);
    b.disabled = false;
  }
});
mount.addEventListener("change", (e) => {
  if (e.target.id === "upload-files") uploadMany(e.target.files);
  if (e.target.id === "folder-filter")
    mount
      .querySelectorAll("[data-folder]")
      .forEach(
        (n) =>
          (n.hidden = !!e.target.value && n.dataset.folder !== e.target.value),
      );
});
mount.addEventListener("dragstart", (e) => {
  dragID = e.target.closest("[data-row]")?.dataset.row;
  if (dragID) e.dataTransfer.setData("text/plain", dragID);
});
mount.addEventListener("dragover", (e) => {
  const z = e.target.closest("#dropzone,[data-row]");
  if (z) {
    e.preventDefault();
    z.classList.add("over");
  }
});
mount.addEventListener("dragleave", (e) =>
  e.target.closest("#dropzone,[data-row]")?.classList.remove("over"),
);
mount.addEventListener("drop", async (e) => {
  const z = e.target.closest("#dropzone,[data-row]");
  if (!z) return;
  e.preventDefault();
  z.classList.remove("over");
  if (z.id === "dropzone") await uploadMany(e.dataTransfer.files);
  else if (dragID)
    try {
      await move(dragID, [...mount.querySelectorAll("[data-row]")].indexOf(z));
    } catch (err) {
      notice(err.message);
    }
  dragID = null;
});
refresh().catch((e) => {
  mount.textContent = e.message;
});
