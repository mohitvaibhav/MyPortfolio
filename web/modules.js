// Each directory tile projects a small geometric study. Only visible tiles draw.
function curves(kind) {
  const lines = [],
    circle = (fn, n = 55) =>
      Array.from({ length: n + 1 }, (_, i) => fn((i / n) * Math.PI * 2));
  switch (kind) {
    case "skills":
    case "research":
    case "about":
    case "leadership": {
      const count = { skills: 5, research: 3, about: 8, leadership: 4 }[kind];
      for (let k = 0; k < count; k++) {
        const a = (k * Math.PI) / count;
        lines.push(
          circle((t) => [
            Math.cos(t),
            Math.sin(t) * Math.cos(a),
            Math.sin(t) * Math.sin(a),
          ]),
        );
      }
      break;
    }
    case "timeline":
    case "experience":
    case "education": {
      const steps = { timeline: 6, experience: 4, education: 3 }[kind];
      for (let k = 0; k < steps; k++) {
        const y = k * 0.37 - 0.65,
          sz = kind === "education" ? 1 - k * 0.12 : 0.75;
        lines.push([
          [-sz, y, -sz],
          [sz, y, -sz],
          [sz, y, sz],
          [-sz, y, sz],
          [-sz, y, -sz],
        ]);
      }
      break;
    }
    case "resume":
    case "certifications": {
      const count = kind === "resume" ? 5 : 3;
      for (let k = 0; k < count; k++) {
        const z = k * 0.22 - 0.55;
        lines.push([
          [-0.6, -0.84, z],
          [0.6, -0.84, z],
          [0.6, 0.84, z],
          [-0.6, 0.84, z],
          [-0.6, -0.84, z],
        ]);
      }
      break;
    }
    default: {
      for (let i = 0; i < 7; i++) {
        const y = i * 0.25 - 0.75,
          sz = 1 - Math.abs(y) * 0.73;
        lines.push(circle((t) => [Math.cos(t) * sz, y, Math.sin(t) * sz], 5));
      }
    }
  }
  return lines;
}
export function moduleStudies() {
  for (const el of document.querySelectorAll("[data-module]")) {
    const c = el.querySelector("canvas"),
      ctx = c?.getContext("2d");
    if (!ctx) continue;
    const shape = curves(el.dataset.module);
    function draw(a = 0.55, b = -0.38) {
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.lineWidth = 1;
      for (const [i, line] of shape.entries()) {
        ctx.strokeStyle =
          "rgba(167,145,231," + (0.38 + (0.45 * i) / shape.length) + ")";
        ctx.beginPath();
        line.forEach(([x, y, z], j) => {
          const nx = x * Math.cos(a) + z * Math.sin(a),
            nz = z * Math.cos(a) - x * Math.sin(a),
            ny = y * Math.cos(b) - nz * Math.sin(b),
            p = 23 / (1 - 0.12 * nz);
          const u = 47 + nx * p,
            v = 36 + ny * p;
          if (j) ctx.lineTo(u, v);
          else ctx.moveTo(u, v);
        });
        ctx.stroke();
      }
    }
    const observe = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        draw();
        observe.disconnect();
      }
    });
    observe.observe(el);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.onpointermove = (e) => {
        const r = el.getBoundingClientRect();
        draw(
          0.2 + (1.2 * (e.clientX - r.left)) / r.width,
          -0.6 + (0.6 * (e.clientY - r.top)) / r.height,
        );
      };
      el.onpointerleave = () => draw();
      el.onfocus = () => draw(1.2, -0.25);
      el.onblur = () => draw();
    }
  }
}
