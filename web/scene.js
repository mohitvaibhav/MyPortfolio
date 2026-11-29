// The optical study is a single indexed torus-knot mesh. Its still image is the low-power first frame.
const TAU = Math.PI * 2;
function knot(t) {
  const r = 1 + 0.4 * Math.cos(3 * t);
  return [r * Math.cos(2 * t), r * Math.sin(2 * t), 0.61 * Math.sin(3 * t)];
}
const unit = (v) => {
  const n = Math.hypot(...v);
  return v.map((x) => x / n);
};
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
function mesh() {
  const verts = [],
    indices = [],
    segments = 264,
    sides = 20;
  for (let i = 0; i <= segments; i++) {
    const t = (i / segments) * TAU,
      c = knot(t),
      next = knot(t + 0.001),
      tan = unit(next.map((v, j) => v - c[j])),
      n = unit(cross(tan, [0, 0, 1])),
      b = cross(tan, n);
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * TAU,
        normal = n.map((v, k) => v * Math.cos(a) + b[k] * Math.sin(a));
      verts.push(
        ...c.map((v, k) => v + 0.24 * normal[k]),
        ...normal,
        i / segments,
        j / sides,
      );
      if (i < segments && j < sides) {
        const k = i * (sides + 1) + j;
        indices.push(
          k,
          k + 1,
          k + sides + 1,
          k + 1,
          k + sides + 2,
          k + sides + 1,
        );
      }
    }
  }
  return { verts: new Float32Array(verts), indices: new Uint16Array(indices) };
}
function renderer(canvas) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  if (!gl) return null;
  const vs = `attribute vec3 pos;attribute vec3 norm;attribute vec2 tex;uniform vec2 rot;uniform float aspect;varying vec3 n;varying vec2 uv;varying vec3 point;vec3 turn(vec3 p){p.xz=mat2(cos(rot.x),-sin(rot.x),sin(rot.x),cos(rot.x))*p.xz;p.yz=mat2(cos(rot.y),-sin(rot.y),sin(rot.y),cos(rot.y))*p.yz;return p;}void main(){point=turn(pos);n=turn(norm);uv=tex;float z=4.5-point.z;gl_Position=vec4(point.x*2.4/aspect,point.y*2.4,-point.z*.3,z);}`,
    fs = `precision mediump float;varying vec3 n;varying vec2 uv;varying vec3 point;void main(){vec3 N=normalize(n);float edge=pow(1.-abs(N.z),1.7);float rim=pow(max(0.,dot(N,normalize(vec3(-.6,.7,.8)))),5.);float band=pow(.5+.5*cos(uv.x*6.28318*88.),10.);vec3 blue=mix(vec3(.06,.15,.65),vec3(.55,.24,.96),.5+.5*sin(uv.x*21.+point.z));vec3 c=blue*(.18+edge*.8+.45*rim)+band*(.20+edge*.8+rim*.6)*vec3(.57,.74,1.)+pow(rim,4.)*vec3(.9,.85,1.);gl_FragColor=vec4(c,1.);}`;
  function compile(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return null;
    return sh;
  }
  const v = compile(gl.VERTEX_SHADER, vs),
    f = compile(gl.FRAGMENT_SHADER, fs);
  if (!v || !f) return null;
  const prog = gl.createProgram();
  gl.attachShader(prog, v);
  gl.attachShader(prog, f);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  const m = mesh(),
    vb = gl.createBuffer(),
    ib = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vb);
  gl.bufferData(gl.ARRAY_BUFFER, m.verts, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.indices, gl.STATIC_DRAW);
  for (const [name, len, off] of [
    ["pos", 3, 0],
    ["norm", 3, 12],
    ["tex", 2, 24],
  ]) {
    const loc = gl.getAttribLocation(prog, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, len, gl.FLOAT, false, 32, off);
  }
  const rot = gl.getUniformLocation(prog, "rot"),
    aspect = gl.getUniformLocation(prog, "aspect");
  gl.enable(gl.DEPTH_TEST);
  return (x, y) => {
    const d = Math.min(devicePixelRatio || 1, 1.6),
      w = Math.round(canvas.clientWidth * d),
      h = Math.round(canvas.clientHeight * d);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(rot, x, y);
    gl.uniform1f(aspect, w / h);
    gl.drawElements(gl.TRIANGLES, m.indices.length, gl.UNSIGNED_SHORT, 0);
  };
}
export function startScene(el) {
  const canvas = el.querySelector("canvas"),
    art = el.querySelector("img"),
    reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let x = -0.4,
    y = 0.28,
    last,
    draw,
    attempted = false,
    active = false;
  const dust = el.querySelector(".scene-dust");
  if (dust && !reduced) {
    for (let n = 0; n < 23; n++) {
      const particle = document.createElement("i");
      particle.style.left = ((n * 37 + 11) % 99) + "%";
      particle.style.top = ((n * 61 + 7) % 96) + "%";
      particle.style.opacity = String(0.2 + (n % 5) * 0.12);
      dust.append(particle);
    }
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      dust.style.transform =
        "translate(" +
        ((e.clientX - r.left) / r.width - 0.5) * 8 +
        "px," +
        ((e.clientY - r.top) / r.height - 0.5) * 8 +
        "px)";
    });
  }
  function render() {
    if (!attempted) {
      attempted = true;
      try {
        draw = renderer(canvas);
      } catch {
        draw = null;
      }
    }
    if (draw) {
      draw(x, y);
      art.style.opacity = "0";
      active = true;
    } else {
      art.style.transform = `perspective(650px) rotateY(${Math.sin(x) * 29}deg) rotateX(${Math.sin(y) * 19}deg) rotate(${x * 7}deg)`;
    }
  }
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    draw = null;
    active = false;
    art.style.opacity = "1";
  });
  el.addEventListener("pointerdown", (e) => {
    last = [e.clientX, e.clientY];
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener("pointermove", (e) => {
    if (!last) return;
    const dx = e.clientX - last[0],
      dy = e.clientY - last[1];
    if (!dx && !dy) return;
    x += dx * 0.012;
    y += dy * 0.012;
    last = [e.clientX, e.clientY];
    render();
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    el.addEventListener(type, () => {
      last = null;
    });
  el.addEventListener("keydown", (e) => {
    if (
      !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home"].includes(
        e.key,
      )
    )
      return;
    e.preventDefault();
    if (e.key === "Home") {
      x = -0.4;
      y = 0.28;
      active = false;
      art.style.opacity = "1";
      canvas.style.opacity = "0";
      art.style.transform = "";
      return;
    }
    canvas.style.opacity = "1";
    x += e.key === "ArrowRight" ? 0.18 : e.key === "ArrowLeft" ? -0.18 : 0;
    y += e.key === "ArrowUp" ? -0.18 : e.key === "ArrowDown" ? 0.18 : 0;
    render();
  });
  el.addEventListener("pointerdown", () => (canvas.style.opacity = "1"));
  let queued = false;
  if (!reduced)
    addEventListener(
      "scroll",
      () => {
        if (queued || active || last) return;
        queued = true;
        requestAnimationFrame(() => {
          queued = false;
          if (scrollY < innerHeight)
            art.style.transform = `translateY(${Math.min(12, scrollY * 0.035)}px) rotate(${Math.min(2, scrollY * 0.004)}deg)`;
        });
      },
      { passive: true },
    );
  new ResizeObserver(() => {
    if (active && draw) draw(x, y);
  }).observe(el);
}
export function stars(el, labels) {
  if (!labels.length) return;
  const c = document.createElement("canvas");
  el.append(c);
  c.setAttribute("aria-label", labels.join(", "));
  const ctx = c.getContext("2d");
  if (!ctx) return;
  let angle = 0.2,
    tilt = 0.1;
  function paint() {
    const w = c.clientWidth,
      h = c.clientHeight,
      d = Math.min(devicePixelRatio || 1, 2);
    c.width = w * d;
    c.height = h * d;
    ctx.scale(d, d);
    ctx.clearRect(0, 0, w, h);
    const nodes = labels.slice(0, 25).map((label, i, list) => {
      const z = 1 - (2 * (i + 0.5)) / list.length,
        a = i * 2.39996 + angle,
        r = Math.sqrt(1 - z * z);
      return {
        label,
        x: w / 2 + Math.cos(a) * r * w * 0.38,
        y: h / 2 + (Math.sin(a) * r * 0.55 + z * 0.7 + tilt * 0.12) * h * 0.43,
        depth: Math.sin(a) * r,
      };
    });
    ctx.strokeStyle = "#9481cf40";
    for (let i = 0; i < nodes.length; i++)
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i],
          b = nodes[j];
        if (Math.hypot((a.x - b.x) / w, (a.y - b.y) / h) < 0.34) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    for (const p of nodes.sort((a, b) => a.depth - b.depth)) {
      ctx.beginPath();
      ctx.fillStyle = "#ad96ff";
      ctx.arc(p.x, p.y, 2.5 + p.depth, 0, TAU);
      ctx.fill();
      ctx.font = "12px monospace";
      ctx.fillStyle = getComputedStyle(el).getPropertyValue("--text");
      ctx.fillText(p.label, p.x + 6, p.y - 4);
    }
  }
  el.addEventListener("pointermove", (e) => {
    const b = el.getBoundingClientRect();
    angle = ((e.clientX - b.left) / b.width) * 1.7;
    tilt = (e.clientY - b.top) / b.height;
    paint();
  });
  new ResizeObserver(paint).observe(c);
  paint();
}
