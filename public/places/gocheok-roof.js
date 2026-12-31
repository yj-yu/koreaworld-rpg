import { batch } from './gocheok-mesh.js';
import { point, panels } from './gocheok-plan.js';
import { sheet } from './shapes.js';

const { PI, sin, cos } = Math;
const steel = '#bbc2c8',
  shade = '#7c8996',
  spar = '#d6dbe0',
  dark = '#354455';
const arc = (a, r, y) => [116 * r * sin(a), y, 48 - 116 * r * cos(a)];
const vault = (r) => 67.59 - 31.8 * r * r;
const ring = (a, r, drop = 0) => arc(a, r, vault(r) - drop);

// Radial ribs, nested compression rings and a suspended maintenance catwalk.
// Separate colour gradients on the membrane and the tubes keep depth visible
// against the bright roof without any per-frame lights or shadow maps.
export function buildRoof(T, group) {
  const B = batch(T),
    glow = batch(T);
  for (const p of panels) {
    const d = p.upper ? 36.6 : 27;
    const v = (t, h) => point(p, t, d, h);
    B.wall(v(0, 32), v(1, 32), 5.3, '#56657a', [0.46, 0.46, 0.79, 0.79]);
    for (let j = 0; j < 4; j++) {
      B.beam(v(j / 4, 32), v((j + 1) / 4, 35.4), 0.17, steel);
      B.beam(v((j + 1) / 4, 32), v(j / 4, 35.4), 0.17, steel);
    }
    B.beam(v(0, 34.85), v(1, 34.85), 0.36, spar);
    // The roof skirt follows the asymmetric bowl, so the outer bays can
    // carry a ring of clerestory glazing and paired diagonal roof braces.
    const node = (t, r, dy = 0) => {
      const [x, , z] = v(t, 0),
        q = Math.hypot(x, z - 48);
      const size = 1 - r * (1 - 78 / q);
      return [x * size, 35.34 + 7.66 * r + dy, 48 + (z - 48) * size];
    };
    for (let j = 0; j < 8; j++) {
      const a = j / 8,
        b = (j + 1) / 8;
      const panel = (r, s, dy, color, shade) => B.quad(node(a, r, dy), node(b, r, dy), node(b, s, dy), node(a, s, dy), color, null, shade);
      panel(0, 0.28, 0, '#8595a2', [0.47, 0.47, 0.83, 0.78]);
      panel(0.28, 0.68, 0, '#dae7e7', [0.63, 0.73, 0.93, 0.89]);
      panel(0.68, 1, 0, '#9baaba', [0.48, 0.55, 0.86, 0.72]);
      for (const u of [0, 0.28, 0.48, 0.68, 1]) B.beam(node(a, u, -0.14), node(b, u, -0.14), 0.16, shade);
      B.beam(node(a, 0, -0.13), node(a, 1, -0.13), 0.16, shade);
      if (j % 2) continue;
      B.beam(node(a, 0, -1.8), node(a, 1, -1.8), 0.21, spar);
      for (let k = 0; k < 4; k++) {
        B.beam(node(a, k / 4, -1.8), node(a, (k + 1) / 4, -0.14), 0.13, steel);
        B.beam(node(a, k / 4, -0.14), node(a, (k + 1) / 4, -1.8), 0.13, steel);
      }
    }
    if (p.i === 8 || p.i === 20) {
      const t = p.i === 20 ? 1 : 0;
      const edge = p.i === 20 ? panels[19] : p;
      B.wall(point(edge, t, 26.94, 10.1), point(edge, t, 36.6, 10.1), 26.9, '#374658');
      for (let j = 0; j < 4; j++) {
        const d = 27 + j * 2.4;
        B.beam(point(edge, t, d, 12), point(edge, t, d, 36.8), 0.2, steel);
      }
      B.quad(point(edge, t, 27, 35.2), point(edge, t, 36.6, 35.2), node(0, 1), node(0, 0), '#77828d');
    }
  }
  const n = 96,
    step = (PI * 2) / n,
    rings = 16;
  for (let j = 0; j < n; j++) {
    const a = step * j,
      b = a + step;
    for (let i = 0; i < rings; i++) {
      const r = i / rings,
        s = (i + 1) / rings;
      const tint = r < 0.38 ? '#eaece8' : r < 0.5 ? '#cbd4d7' : r < 0.75 ? '#bbc2c7' : '#98a8b7';
      const k = (1 - r * r * 0.26) * (j % 2 ? 0.97 : 1);
      B.quad(ring(a, r), ring(b, r), ring(b, s), ring(a, s), tint, null, [k * 0.93, k, k * 0.93, k * 0.85]);
      if (r > 0.08) {
        B.beam(ring(a, r, 0.14), ring(b, r, 0.14), 0.11, shade);
        B.beam(ring(a, r, 0.14), ring(a, s, 0.14), 0.135, steel);
        if (i >= 8) {
          for (let u = 1; u < 4; u++) {
            const t = a + (step * u) / 4;
            B.beam(ring(t, r, 0.08), ring(t, s, 0.08), 0.07, '#808e9c');
          }
        }
      }
      if (j % 3 || i < 3) continue;
      const main = (u, v) => ring(u, v, 1.35 + 3.6 * v);
      const l = a - step * 0.63,
        u = a + step * 0.63;
      B.beam(main(a, r), main(a, s), 0.295, spar, 6);
      for (const t of [l, u]) {
        B.beam(ring(t, r, 0.52), ring(t, s, 0.52), 0.21, steel, 6);
        B.beam(ring(t, r, 0.52), main(a, r), 0.135, steel);
        B.beam(ring(t, r, 0.52), main(a, s), 0.14, spar);
        B.beam(ring(t, s, 0.52), main(a, r), 0.105, shade);
      }
    }
    for (const i of [3, 6, 9, 12, 15]) {
      const r = i / rings,
        drop = 1.35 + 3.6 * r;
      B.beam(ring(a, r, drop), ring(b, r, drop), 0.25, spar, 6);
      for (const v of [-0.012, 0.012]) {
        B.beam(ring(a, r + v, 0.56), ring(b, r + v, 0.56), 0.16, shade);
        B.beam(ring(a, r + v, 0.56), ring(a, r, drop), 0.132, steel);
        B.beam(ring(a, r + v, 0.56), ring(b, r, drop), 0.121, spar);
      }
      if (i !== 6 && i !== 12) continue;
      const h = vault(r) - drop - 0.5;
      const way = (t, x, z = 0) => arc(t, r + x, h + z);
      B.quad(way(a, -0.01), way(b, -0.01), way(b, 0.01), way(a, 0.01), dark);
      for (const v of [-0.01, 0.01]) {
        B.beam(way(a, v), way(a, v, 1.25), 0.067, steel);
        for (const z of [0, 0.56, 1.22]) B.beam(way(a, v, z), way(b, v, z), z ? 0.045 : 0.148, shade);
      }
    }
    B.wall(arc(a, 78 / 116, 42.65), arc(b, 78 / 116, 42.65), 10.9, '#717e89', [0.3, 0.3, 1, 1]);
    for (const h of [43.7, 47.5, 50]) B.beam(arc(a, 78 / 116, h), arc(b, 78 / 116, h), 0.23, steel);
    B.beam(arc(a, 78 / 116, 43.7), arc(b, 78 / 116, 50), 0.17, spar);
    B.beam(arc(b, 78 / 116, 43.7), arc(a, 78 / 116, 50), 0.17, spar);
    B.wall(arc(a, 1, 34.8), arc(b, 1, 34.8), 1.2, dark);
    // Line arrays and their cables hang below the inner catwalk.
    if (j % 8 === 0) {
      const [x, h, z] = ring(a, 0.375, 3.2);
      for (const s of [-0.64, 0.64]) B.beam([x + s, h, z], [x + s, h - 4.9, z], 0.041, dark);
      for (let m = 0; m < 6; m++) {
        B.box(x, h - 5 - m * 0.52, z, 1.92, 0.48, 1.22, '#192330', -a);
        B.box(x, h - 5 - m * 0.52, z, 1.95, 0.05, 1.24, '#5a6973', -a);
      }
    }
    if (j % 3 === 0) flood(B, glow, a, 0.649, 44.1, 10, 4);
    if (j % 6 === 0) flood(B, glow, a + step * 1.5, 0.437, 53.17, 7, 3);
  }
  // Arched lattice spanning the translucent centre.
  const chord = (u, v, d) => [u, vault(Math.hypot(u, v) / 116) - d, 48 + v];
  for (let i = -4; i <= 4; i++) {
    const x = i * 8.7,
      reach = Math.sqrt(43 ** 2 - x * x);
    for (let j = 0; j < 12; j++) {
      const a = reach * (j / 6 - 1),
        b = a + reach / 6;
      B.beam(chord(x, a, 1.65), chord(x, b, 1.65), 0.19, steel);
      B.beam(chord(x, a, 0.35), chord(x, b, 0.35), 0.125, shade);
      B.beam(chord(x, a, 1.65), chord(x, b, 0.35), 0.1, steel);
      B.beam(chord(x, a, 0.35), chord(x, b, 1.65), 0.1, shade);
    }
  }
  group.add(B.mesh('gocheok-vault'));
  const map = sheet(T, 128, 128, (c) => {
    const light = c.createRadialGradient(64, 64, 1, 64, 64, 63);
    light.addColorStop(0, 'rgba(239,248,255,.96)');
    light.addColorStop(0.21, 'rgba(204,227,255,.58)');
    light.addColorStop(0.51, 'rgba(185,219,255,.18)');
    light.addColorStop(1, 'rgba(173,203,255,0)');
    c.fillStyle = light;
    c.fillRect(0, 0, 128, 128);
  });
  const lamps = glow.mesh('gocheok-floodlights', map);
  Object.assign(lamps.material, { transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  group.add(lamps);
}

function flood(B, glow, a, r, h, n, m) {
  const [x, , z] = arc(a, r, h),
    c = cos(a),
    s = sin(a);
  const at = (i, j, f = 0) => [x + c * i - s * (0.6 * j + 0.8 * f), h + 0.8 * j - 0.6 * f, z + s * i + c * (0.6 * j + 0.8 * f)];
  const face = (x, y, w, d, f, color) => B.quad(at(x - w, y - d, f), at(x + w, y - d, f), at(x + w, y + d, f), at(x - w, y + d, f), color);
  const w = n * 0.37,
    d = m * 0.37;
  for (const j of [-w * 0.82, w * 0.82]) B.beam(at(j, d), [x + c * j, vault(r) - 0.4, z + s * j], 0.112, dark);
  face(0, 0, w + 0.14, d + 0.17, 0, '#172335');
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const u = (i + 0.5) * 0.74 - w,
        v = (j + 0.5) * 0.74 - d;
      face(u, v, 0.334, 0.335, 0.04, '#a9c9ec');
      face(u, v, 0.285, 0.29, 0.065, '#ffffff');
    }
  glow.quad(
    at(-w * 2.32, -6, 0.11),
    at(w * 2.32, -6, 0.11),
    at(w * 2.32, 6, 0.11),
    at(-w * 2.32, 6, 0.11),
    '#ffffff',
    [0.06, 0.06, 0.94, 0.94],
  );
}
