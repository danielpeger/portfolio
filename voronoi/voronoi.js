// Hyperbolic Voronoi of the unit disk. Four sites orbit inside the circle;
// one swings between the inner and outer rings. Pairs closer than SEPARATION
// are pushed apart so the borders don't whip around when two sites pass.

const SCALE = 80;
const STROKE_CSS_PX = 1.25;
const CANVAS_SIZE = 2 * SCALE + STROKE_CSS_PX;
const HALF = SCALE + STROKE_CSS_PX / 2;

const SEPARATION = 0.18;
const TEMPO = 3;

// MATLAB rng(0) rand sequence, used for the initial angles.
const RAND = [
  0.814723686393179, 0.905791937075619, 0.126986816293506, 0.913375856139019,
  0.63235924622541, 0.09754040499941, 0.278498218867048, 0.546881519204984,
];

const ORBITS = [
  { phase: RAND[0] * Math.PI * 2, radius: 0.22, speed: 0.12, radial: 0.015, f: [0.31, 0.83, 0.19, 0.41] },
  { phase: RAND[2] * Math.PI * 2, radius: 0.5, speed: -0.2, radial: 0.015, f: [0.53, 1.11, 0.23, 0.37] },
  { phase: RAND[4] * Math.PI * 2, radius: 0.55, speed: 0.09, radial: 0.2, f: [0.47, 0.91, 0.08, 0.05] },
  { phase: RAND[6] * Math.PI * 2, radius: 0.36, speed: -0.11, radial: 0.015, f: [0.29, 0.67, 0.17, 0.33] },
];

function orbitPosition(orbit, t) {
  t *= TEMPO;
  const [f0, f1, f2, f3] = orbit.f;
  // The two sine terms add at most 0.3, so the angular speed keeps its sign.
  const a = 0.18;
  const b = 0.12;
  const angle =
    orbit.phase +
    orbit.speed *
      (t +
        (a * (Math.cos(orbit.phase) - Math.cos(f0 * t + orbit.phase))) / f0 +
        (b * (1 - Math.cos(f1 * t))) / f1);
  const radius =
    orbit.radius +
    orbit.radial * Math.sin(f2 * t + 1.3) +
    orbit.radial * 0.55 * Math.sin(f3 * t + orbit.phase * 0.5);
  return [Math.cos(angle) * radius, Math.sin(angle) * radius];
}

function sitePositions(t) {
  const pol = ORBITS.map((orbit) => {
    const [x, y] = orbitPosition(orbit, t);
    return { r: Math.hypot(x, y), a: Math.atan2(y, x) };
  });

  for (let pass = 0; pass < 12; pass++) {
    for (let i = 0; i < pol.length; i++) {
      for (let j = i + 1; j < pol.length; j++) separate(pol[i], pol[j]);
    }
  }

  return pol.map((p) => {
    const r = Math.min(0.94, Math.max(0.08, p.r));
    return [Math.cos(p.a) * r, Math.sin(p.a) * r];
  });
}

function separate(p, q) {
  const px = Math.cos(p.a) * p.r;
  const py = Math.sin(p.a) * p.r;
  const qx = Math.cos(q.a) * q.r;
  const qy = Math.sin(q.a) * q.r;
  const dx = qx - px;
  const dy = qy - py;
  const dist = Math.hypot(dx, dy);
  if (dist >= SEPARATION || dist < 1e-8) return;
  const push = (SEPARATION - dist) * 0.5;
  const ux = dx / dist;
  const uy = dy / dist;
  p.r = Math.hypot(px - ux * push, py - uy * push);
  p.a = Math.atan2(py - uy * push, px - ux * push);
  q.r = Math.hypot(qx + ux * push, qy + uy * push);
  q.a = Math.atan2(qy + uy * push, qx + ux * push);
}

const VERT = `#version 300 es
precision highp float;

uniform float u_half;

out vec2 v_world;

void main() {
  vec2 clip = vec2(-1.0, -1.0);
  if (gl_VertexID == 1) {
    clip = vec2(3.0, -1.0);
  } else if (gl_VertexID == 2) {
    clip = vec2(-1.0, 3.0);
  }
  gl_Position = vec4(clip, 0.0, 1.0);
  v_world = clip * u_half;
}
`;

const FRAG = `#version 300 es
precision highp float;

uniform float u_scale;
uniform float u_stroke_px;
uniform vec2 u_sites[4];

in vec2 v_world;
out vec4 frag_color;

vec2 cconj(vec2 a) {
  return vec2(a.x, -a.y);
}

vec2 cmul(vec2 a, vec2 b) {
  return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x);
}

float pseudo_hyperbolic(vec2 z, vec2 a) {
  vec2 num = z - a;
  vec2 den = vec2(1.0, 0.0) - cmul(z, cconj(a));
  return length(num) / max(length(den), 1e-5);
}

float line_coverage(float dist_px, float stroke_px) {
  float half_w = stroke_px * 0.5;
  float aa = 0.75;
  return 1.0 - smoothstep(max(half_w - aa, 0.0), half_w + aa, dist_px);
}

// Euclidean distance to the hyperbolic bisector of a and b. In the Poincaré
// disk that bisector is a circle orthogonal to the unit circle (or a diameter
// when |a| = |b|). |F2-F1|/|∇F| only linearizes one pair, so it kinks where
// three edges meet; distance to the real circles miters cleanly.
float bisector_dist(vec2 z, vec2 a, vec2 b) {
  float a2 = dot(a, a);
  float b2 = dot(b, b);
  float denom = a2 - b2;
  if (abs(denom) < 1e-6) {
    vec2 delta = b - a;
    float nlen = length(delta);
    if (nlen < 1e-8) {
      return 1e5;
    }
    return abs(dot(z, delta / nlen));
  }
  vec2 c = (a * (1.0 - b2) - b * (1.0 - a2)) / denom;
  float rad = sqrt(max(dot(c, c) - 1.0, 0.0));
  return abs(length(z - c) - rad);
}

float voronoi_dist(vec2 z, vec2 a0, vec2 a1, vec2 a2, vec2 a3) {
  float d0 = pseudo_hyperbolic(z, a0);
  float d1 = pseudo_hyperbolic(z, a1);
  float d2 = pseudo_hyperbolic(z, a2);
  float d3 = pseudo_hyperbolic(z, a3);
  vec2 nearest = a0;
  float best = d0;
  if (d1 < best) {
    best = d1;
    nearest = a1;
  }
  if (d2 < best) {
    best = d2;
    nearest = a2;
  }
  if (d3 < best) {
    nearest = a3;
  }
  return min(
    min(bisector_dist(z, nearest, a0), bisector_dist(z, nearest, a1)),
    min(bisector_dist(z, nearest, a2), bisector_dist(z, nearest, a3))
  );
}

float sample_stroke(
  vec2 z,
  vec2 a0, vec2 a1, vec2 a2, vec2 a3,
  float inv_pix,
  float stroke_px
) {
  float r = length(z);
  float cells = voronoi_dist(z, a0, a1, a2, a3);
  float circle = abs(r - 1.0);
  // Clip Voronoi edges to the disk, then union with the unit circle so
  // T-junctions use the same distance field as the Y-vertices.
  float graph = min(circle, max(cells, r - 1.0));
  return line_coverage(graph * inv_pix, stroke_px);
}

void main() {
  vec2 z = v_world / u_scale;
  vec2 a0 = u_sites[0] / u_scale;
  vec2 a1 = u_sites[1] / u_scale;
  vec2 a2 = u_sites[2] / u_scale;
  vec2 a3 = u_sites[3] / u_scale;

  float r = length(z);
  vec2 dx = dFdx(z);
  vec2 dy = dFdy(z);
  float pix = max(0.5 * (length(dx) + length(dy)), 1e-8);

  if (r > 1.0 + (u_stroke_px * 0.5 + 2.0) * pix) {
    discard;
  }

  float inv_pix = 1.0 / pix;
  float stroke = 0.0;
  stroke += sample_stroke(z + (-0.25) * dx + (-0.25) * dy, a0, a1, a2, a3, inv_pix, u_stroke_px);
  stroke += sample_stroke(z + (0.25) * dx + (-0.25) * dy, a0, a1, a2, a3, inv_pix, u_stroke_px);
  stroke += sample_stroke(z + (-0.25) * dx + (0.25) * dy, a0, a1, a2, a3, inv_pix, u_stroke_px);
  stroke += sample_stroke(z + (0.25) * dx + (0.25) * dy, a0, a1, a2, a3, inv_pix, u_stroke_px);
  stroke *= 0.25;
  frag_color = vec4(0.0, 0.0, 0.0, stroke);
}
`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    const kind = type === gl.VERTEX_SHADER ? "vertex" : "fragment";
    throw new Error(`voronoi: ${kind} shader\n${log}`);
  }
  return shader;
}

function createProgram(gl) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERT);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG);
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(`voronoi: link\n${log}`);
  }
  return program;
}

class VoronoiSketch extends HTMLElement {
  #canvas;
  #gl;
  #program;
  #vao;
  #locs;
  #sites;
  #frame = 0;
  #token = 0;

  connectedCallback() {
    this.style.display = "block";
    this.style.width = `${CANVAS_SIZE}px`;
    this.style.height = `${CANVAS_SIZE}px`;
    this.style.overflow = "hidden";

    if (!this.#canvas) {
      this.#canvas = document.createElement("canvas");
      this.#canvas.style.display = "block";
      this.#canvas.style.width = "100%";
      this.#canvas.style.height = "100%";
      this.append(this.#canvas);
    }

    const token = ++this.#token;
    if (!this.#gl && !this.#boot()) return;

    let start = 0;
    const frame = (now) => {
      if (token !== this.#token) return;
      if (!start) start = now;
      this.#draw((now - start) / 1000);
      this.#frame = requestAnimationFrame(frame);
    };
    this.#frame = requestAnimationFrame(frame);
  }

  disconnectedCallback() {
    this.#token++;
    cancelAnimationFrame(this.#frame);
  }

  #boot() {
    const gl = this.#canvas.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
    });
    if (!gl) {
      console.warn("voronoi: WebGL2 is not available");
      return false;
    }

    let program;
    try {
      program = createProgram(gl);
    } catch (error) {
      console.error(error);
      return false;
    }

    this.#gl = gl;
    this.#program = program;
    this.#vao = gl.createVertexArray();
    this.#locs = {
      scale: gl.getUniformLocation(program, "u_scale"),
      strokePx: gl.getUniformLocation(program, "u_stroke_px"),
      half: gl.getUniformLocation(program, "u_half"),
      sites: gl.getUniformLocation(program, "u_sites[0]"),
    };
    this.#sites = new Float32Array(8);
    return true;
  }

  #draw(seconds) {
    const gl = this.#gl;
    const dpr = window.devicePixelRatio || 1;
    const pixels = Math.max(1, Math.round(CANVAS_SIZE * dpr));
    if (this.#canvas.width !== pixels || this.#canvas.height !== pixels) {
      this.#canvas.width = pixels;
      this.#canvas.height = pixels;
    }

    gl.viewport(0, 0, pixels, pixels);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.#program);
    gl.bindVertexArray(this.#vao);
    gl.uniform1f(this.#locs.scale, SCALE);
    gl.uniform1f(this.#locs.strokePx, STROKE_CSS_PX * dpr);
    gl.uniform1f(this.#locs.half, HALF);

    const sites = sitePositions(seconds);
    const data = this.#sites;
    for (let i = 0; i < sites.length; i++) {
      data[i * 2] = sites[i][0] * SCALE;
      data[i * 2 + 1] = sites[i][1] * SCALE;
    }
    gl.uniform2fv(this.#locs.sites, data);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

customElements.define("voronoi-sketch", VoronoiSketch);
