import { initialSections, initialEntries, initialCertificates } from "./initial-content.mjs";

// Earlier installations can still contain the original demonstration documents.
export function samplePdf(certificate = false) {
  const lines = certificate
    ? [
        "SAMPLE CREDENTIAL",
        "Interactive graphics studio",
        "Presented to Alex Morgan",
        "Meridian Learning Studio | June 2025",
        "Illustrative credential for a fictional portfolio.",
      ]
    : [
        "SAMPLE RESUME",
        "Alex Morgan",
        "Creative developer & engineer",
        "alex@example.com | Bengaluru, India",
        "",
        "Education",
        "Northline Institute of Technology | B.Tech in Computer Science, 2023-2027",
        "",
        "Selected work",
        "Spectra | Audio-reactive graphics using WebGL and TypeScript",
        "Terrain Atlas | Geospatial data visualization with Python and Three.js",
        "Prism System | Reusable interface components and material studies",
        "",
        "Experience",
        "Meridian Interface Lab | Creative development intern, May-Aug 2025",
        "",
        "Skills",
        "TypeScript, Python, SQL, GLSL, React and WebGL",
        "",
        "Fictional demonstration profile. Replace this document before professional use.",
      ];
  let y = 775;
  const ops = ["0.08 0.08 0.13 rg"];
  for (let i = 0; i < lines.length; i++) {
    const size = i === 1 ? 30 : i === 0 ? 10 : 12;
    ops.push(
      `BT /F1 ${size} Tf 56 ${y} Td (${lines[i].replace(/[()\\]/g, "\\$&")}) Tj ET`,
    );
    y -= i === 1 ? 43 : 23;
  }
  const stream = ops.join("\n");
  const parts = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Count 1 /Kids [3 0 R] >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n",
    offset = [0];
  for (let i = 0; i < parts.length; i++) {
    offset.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${parts[i]}\nendobj\n`;
  }
  const start = pdf.length;
  pdf +=
    "xref\n0 6\n0000000000 65535 f \n" +
    offset
      .slice(1)
      .map((n) => String(n).padStart(10, "0") + " 00000 n \n")
      .join("") +
    `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`;
  return new TextEncoder().encode(pdf);
}
export async function seed(env, readCertificate) {
  const db = env.DB;
  if (await db.prepare("SELECT value FROM app_state WHERE key='initialized'").first()) return;

  const statements = [];
  for (const [position, section] of initialSections.entries()) {
    const header = JSON.stringify({ title: section.title });
    statements.push(db.prepare(
      "INSERT OR IGNORE INTO sections(id,kind,position,draft,live) VALUES(?,?,?,?,?)"
    ).bind(section.id, section.kind, position, header, header));
  }

  for (const { id, file } of initialCertificates) {
    const bytes = await readCertificate(file);
    const key = "initial-" + id;
    await env.BUCKET.put(key, bytes);
    statements.push(db.prepare(
      "INSERT OR IGNORE INTO media(id,object_key,name,mime,size,folder) VALUES(?,?,?,?,?,?)"
    ).bind(id, key, file, "application/pdf", bytes.byteLength, "Certificates"));
  }

  for (const [position, entry] of initialEntries.entries()) {
    const json = JSON.stringify(entry.content);
    statements.push(db.prepare(
      "INSERT OR IGNORE INTO entries(id,section_id,position,draft,live) VALUES(?,?,?,?,?)"
    ).bind(entry.id, entry.section, position, json, json));
    if (entry.content.document) {
      for (const stage of ["draft", "live"]) {
        statements.push(db.prepare("INSERT OR IGNORE INTO entry_media VALUES(?,?,?)")
          .bind(entry.id, entry.content.document, stage));
      }
    }
  }

  statements.push(db.prepare("INSERT OR IGNORE INTO app_state VALUES('initialized','1')"));
  await db.batch(statements);
}
