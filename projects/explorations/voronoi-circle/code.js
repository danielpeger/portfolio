import { dPoint } from "./point.js";
import { createFunctionImage2D } from "./image.js";
import { updateDependencies } from "./dependency.js";

// Unit disc from examples/unitdisc.m.
// Four sites circle inside the disk in different directions. The blue site drifts
// from the middle of the disk out toward the boundary, so its region grows and
// shrinks. Sites are kept a minimum distance apart, which stops the borders
// from spinning across the screen when two of them pass.
const SCALE = 200;

// MATLAB rng(0) rand sequence, used for the initial angles and radii.
const RAND = [
  0.814723686393179, 0.905791937075619, 0.126986816293506, 0.913375856139019,
  0.63235924622541, 0.09754040499941, 0.278498218867048, 0.546881519204984,
];

// Radii are inside the unit disk. A, B, and D keep to their own rings.
// C, the blue site, travels between those rings. sitePositions pushes any
// pair apart when they would come closer than SEPARATION.
const SEPARATION = 0.18;
const TEMPO = 3;
const ORBITS = [
  { label: "A", phase: RAND[0] * Math.PI * 2, radius: 0.22, speed: 0.12, radial: 0.015, f: [0.31, 0.83, 0.19, 0.41] },
  { label: "B", phase: RAND[2] * Math.PI * 2, radius: 0.5, speed: -0.2, radial: 0.015, f: [0.53, 1.11, 0.23, 0.37] },
  { label: "C", phase: RAND[4] * Math.PI * 2, radius: 0.55, speed: 0.09, radial: 0.2, f: [0.47, 0.91, 0.08, 0.05] },
  { label: "D", phase: RAND[6] * Math.PI * 2, radius: 0.36, speed: -0.11, radial: 0.015, f: [0.29, 0.67, 0.17, 0.33] },
];

function orbitPosition(orbit, t) {
  t *= TEMPO;
  const [f0, f1, f2, f3] = orbit.f;
  // Angular speed stays the same sign: the two sine terms add to at most 0.3.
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
      for (let j = i + 1; j < pol.length; j++) {
        separate(pol[i], pol[j]);
      }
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
  const nx = px - ux * push;
  const ny = py - uy * push;
  const mx = qx + ux * push;
  const my = qy + uy * push;
  p.r = Math.hypot(nx, ny);
  p.a = Math.atan2(ny, nx);
  q.r = Math.hypot(mx, my);
  q.a = Math.atan2(my, mx);
}

export function draw(scene) {
  const time = {
    t: 0,
    getValue() {
      return [this.t];
    },
  };

  const sites = ORBITS.map((_, index) =>
    dPoint(
      scene,
      time,
      ([t]) => {
        const [x, y] = sitePositions(t)[index];
        return [x * SCALE, y * SCALE, 1];
      },
      { hidden: true }
    )
  );

  const view = 4000;
  createFunctionImage2D(scene, {
    inputs: { sites },
    corner0: [-view, -view],
    corner1: [view, view],
    z: -1,
    shaderInputCapacity: sites.length,
    shader: {
      uniforms: {
        uScale: { value: SCALE },
      },
      fragmentShader: HYPERBOLIC_VORONOI_SHADER,
    },
  });

  return (seconds) => {
    time.t = seconds;
    updateDependencies(time);
  };
}

const HYPERBOLIC_VORONOI_SHADER = `
uniform float uScale;
varying vec2 vWorld;

vec2 cconj(vec2 a) {
  return vec2(a.x, -a.y);
}

vec2 cmul(vec2 a, vec2 b) {
  return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x);
}

float pseudoHyperbolic(vec2 z, vec2 a) {
  vec2 num = z - a;
  vec2 den = vec2(1.0, 0.0) - cmul(z, cconj(a));
  return length(num) / max(length(den), 1e-5);
}

vec3 regionColor(int id) {
  if (id == 0) return vec3(254.0, 236.0, 192.0) / 255.0; // Champagne
  if (id == 1) return vec3(244.0, 185.0, 184.0) / 255.0; // Rose Quartz
  if (id == 2) return vec3(85.0, 104.0, 144.0) / 255.0; // Blue Gray
  return vec3(31.0, 32.0, 32.0) / 255.0; // Black
}

void main() {
  vec2 z = vWorld / uScale;
  float d0 = pseudoHyperbolic(z, u_sites[0].xy / uScale);
  float d1 = pseudoHyperbolic(z, u_sites[1].xy / uScale);
  float d2 = pseudoHyperbolic(z, u_sites[2].xy / uScale);
  float d3 = pseudoHyperbolic(z, u_sites[3].xy / uScale);
  float best = d0;
  int bestI = 0;
  if (d1 < best) { best = d1; bestI = 1; }
  if (d2 < best) { best = d2; bestI = 2; }
  if (d3 < best) { best = d3; bestI = 3; }
  gl_FragColor = vec4(regionColor(bestI), 1.0);
}
`;

// - @TODO curve --> tMin és tMax állíthatósága 0 és 1 helyett
// - @TODO image --> Legyen megadható akár több curve is
// - @TODO Dependency egységesítése (Tulajdonképpen csak annyi különbözik, hogy mit ad vissza)
// - @TODO Point sequence és poligno callback-el generáltatni (jelenleg a customValue-val helyettesíthető)
// - @TODO HTML beviteli mezőket hazsnálni a dependency rendszerbe (pl. egy numINput field aminek az értékét pl. egy dPoint megkapja)
// - @TODO Valamelyik callback hibával tér vissza, akkor objektum ne jelenjen meg és a tőle függő dolgok se jelenjenek meg
