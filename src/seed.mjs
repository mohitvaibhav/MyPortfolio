export const demoSections = [
  ["profile", "Portfolio profile"],
  ["projects", "Featured projects"],
  ["about", "About me"],
  ["skills", "Technical skills"],
  ["experience", "Experience"],
  ["education", "Education"],
  ["timeline", "Career timeline"],
  ["leadership", "Leadership"],
  ["achievements", "Achievements"],
  ["certifications", "Certifications"],
  ["research", "Research"],
  ["resume", "Résumé"],
  ["contact", "Contact"],
];
export const demoEntries = [
  [
    "identity",
    "profile",
    {
      title: "Alex Morgan",
      role: "Creative developer & engineer.",
      summary:
        "I build thoughtful digital experiences at the intersection of software engineering, interaction design, and creative technology.",
      institution: "Northline Institute of Technology",
      location: "Bengaluru, India",
      interests: ["Creative coding", "Human–computer interaction"],
      availability: "Open to internships",
      photo: "/art/profile.webp",
      email: "alex@example.com",
      theme: "#a592ff",
      sample: true,
    },
  ],
  [
    "spectra",
    "projects",
    {
      title: "Spectra",
      category: "Creative coding",
      summary:
        "An audio-reactive playground that turns sound into sculptural motion.",
      body: "Spectra explores how an interface can make frequency and rhythm visible. This sample case study follows a browser-based sound visualization from early sketches to a responsive prototype.",
      problem:
        "Most frequency displays make a sound easy to measure and difficult to feel.",
      solution:
        "Map spectral bands to independent ribbons that reveal rhythm, texture and transients.",
      stack: ["WebGL", "TypeScript", "Web Audio"],
      features: [
        "Frequency-band smoothing",
        "Keyboard-friendly controls",
        "Motion-aware rendering",
      ],
      architecture:
        "An analyser samples the audio graph. A rendering loop maps the smoothed bins to GPU geometry.",
      contributions:
        "Interaction design, shader development and the rendering pipeline.",
      team: "Independent concept",
      date: "2025-11-18",
      status: "Prototype",
      thumb: "/art/signal.webp",
      cover: "/art/signal.webp",
      featured: true,
    },
  ],
  [
    "terrain",
    "projects",
    {
      title: "Terrain Atlas",
      category: "Data visualization",
      summary:
        "An interactive terrain explorer for reading landscapes through data.",
      body: "An illustrative geospatial study that converts elevation samples into an explorable ridgeline field.",
      problem:
        "Flat contour plots make it difficult to understand changes in local relief.",
      solution:
        "Layer fine contours with an interactive camera to reveal the shape of a landscape.",
      stack: ["Python", "Three.js", "GIS"],
      features: [
        "Elevation contours",
        "Orbit navigation",
        "Level-of-detail meshes",
      ],
      architecture:
        "A data preparation step normalizes elevation tiles before a tiled mesh renderer displays them.",
      contributions:
        "Data preparation, visual encoding and interface development.",
      team: "Two-person concept team",
      date: "2025-08-05",
      status: "Completed",
      thumb: "/art/atlas.webp",
      cover: "/art/atlas.webp",
      featured: true,
    },
  ],
  [
    "prism",
    "projects",
    {
      title: "Prism System",
      category: "Design engineering",
      summary:
        "A modular material and interface system for expressive digital products.",
      body: "An example design-system project built around proportion, translucent materials and accessible controls.",
      problem:
        "Visual experiments across product surfaces often drift away from shared interaction patterns.",
      solution:
        "Use a token library and reusable components to connect material studies with product UI.",
      stack: ["React", "Figma", "Storybook"],
      features: [
        "Shared design tokens",
        "Accessible patterns",
        "Material studies",
      ],
      architecture:
        "A token layer drives component styles and an interactive pattern catalogue.",
      contributions:
        "Material direction, component APIs and accessibility guidelines.",
      team: "Independent concept",
      date: "2025-04-10",
      status: "Completed",
      thumb: "/art/prism.webp",
      cover: "/art/prism.webp",
      featured: true,
    },
  ],
  [
    "story",
    "about",
    {
      title: "Building for people and pixels.",
      summary:
        "I’m a computer science student interested in the space between a sound technical idea and a delightful interface.",
      body: "I like turning open-ended questions into small, working prototypes. My practice moves between graphics programming, interface systems and research into how people use software.",
      interests: ["Generative art", "Field recording", "Typography"],
      aspirations:
        "Develop accessible tools that give people room to experiment.",
      photo: "/art/profile.webp",
    },
  ],
  [
    "languages",
    "skills",
    { title: "Languages", stack: ["TypeScript", "Python", "SQL", "GLSL"] },
  ],
  [
    "frameworks",
    "skills",
    { title: "Frameworks", stack: ["React", "Next.js", "Three.js"] },
  ],
  [
    "tooling",
    "skills",
    {
      title: "Tools & platforms",
      stack: ["Git", "Figma", "WebGL", "Cloudflare"],
    },
  ],
  [
    "data",
    "skills",
    { title: "Data & systems", stack: ["PostgreSQL", "SQLite", "REST APIs"] },
  ],
  [
    "lab",
    "experience",
    {
      title: "Meridian Interface Lab",
      role: "Creative development intern",
      category: "Internship",
      start: "2025-05",
      end: "2025-08",
      summary:
        "Prototyped interactive graphics for a small design research team.",
      body: "Developed WebGL experiments, worked with designers on input controls and documented rendering decisions.",
      achievements:
        "Delivered an accessible prototype library for internal reviews.",
    },
  ],
  [
    "degree",
    "education",
    {
      title: "Northline Institute of Technology",
      role: "B.Tech in Computer Science",
      category: "Interactive systems",
      start: "2023-08",
      end: "2027-06",
      body: "Computer graphics, algorithms, databases and human–computer interaction.",
    },
  ],
  [
    "first-study",
    "timeline",
    {
      title: "First generative study",
      date: "2024-02",
      summary:
        "Built a small collection of interactive sketches for the browser.",
    },
  ],
  [
    "collective",
    "leadership",
    {
      title: "Creative Coding Collective",
      role: "Workshop coordinator",
      start: "2024-09",
      summary:
        "Organized peer-led sessions on graphics programming and interface prototyping.",
    },
  ],
  [
    "exhibition",
    "achievements",
    {
      title: "Student design showcase",
      organization: "Northline Design Week",
      date: "2025-04",
      summary:
        "A fictional juried showcase entry for an interactive material study.",
    },
  ],
  [
    "graphics",
    "certifications",
    {
      title: "Interactive graphics studio",
      organization: "Meridian Learning Studio",
      date: "2025-06",
      summary: "Sample certificate for a practical graphics workshop.",
      document: "sample-certificate",
    },
  ],
  [
    "latency",
    "research",
    {
      title: "Perceived latency in creative tools",
      category: "Research interest",
      date: "2025-09",
      summary:
        "Exploring how input feedback and animation affect a person’s sense of responsiveness.",
    },
  ],
  [
    "cv",
    "resume",
    {
      title: "General résumé",
      date: "2025-11",
      summary: "Education, selected projects and professional experience.",
      document: "sample-resume",
    },
  ],
  [
    "inquiry",
    "contact",
    {
      title: "Let’s work together.",
      summary:
        "Have a project, an internship, or a research opportunity in mind? I’d love to hear about it.",
    },
  ],
];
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
export async function seed(env) {
  const db = env.DB;
  if (
    await db
      .prepare("SELECT value FROM app_state WHERE key='initialized'")
      .first()
  )
    return;
  const stm = [];
  for (const [i, [kind, title]] of demoSections.entries()) {
    const j = JSON.stringify({ title });
    stm.push(
      db
        .prepare(
          "INSERT OR IGNORE INTO sections(id,kind,position,draft,live) VALUES(?,?,?,?,?)",
        )
        .bind(kind, kind, i, j, j),
    );
  }
  for (const cert of [false, true]) {
    const id = cert ? "sample-certificate" : "sample-resume";
    const bytes = samplePdf(cert);
    stm.push(
      db
        .prepare(
          "INSERT OR IGNORE INTO media(id,object_key,name,mime,size) VALUES(?,?,?,?,?)",
        )
        .bind(id, id, id + ".pdf", "application/pdf", bytes.length),
    );
  }
  for (const [position, [id, section, values]] of demoEntries.entries()) {
    const j = JSON.stringify(values);
    stm.push(
      db
        .prepare(
          "INSERT OR IGNORE INTO entries(id,section_id,position,draft,live) VALUES(?,?,?,?,?)",
        )
        .bind(id, section, position, j, j),
    );
    if (values.document)
      for (const stage of ["draft", "live"])
        stm.push(
          db
            .prepare("INSERT OR IGNORE INTO entry_media VALUES(?,?,?)")
            .bind(id, values.document, stage),
        );
  }
  stm.push(
    db.prepare("INSERT OR IGNORE INTO app_state VALUES('initialized','1')"),
  );
  await db.batch(stm);
}
