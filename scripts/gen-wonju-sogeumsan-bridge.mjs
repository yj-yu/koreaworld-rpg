// Sogeumsan suspension footbridge: 200 m between two rock spurs, 1.5 m deck, no pylons: the cables run beside and under the deck.
// The origin is the ground at the south east landing, the span runs along -x to the north west one.
import { hexToLinear } from './lib/heritage-park-kit.mjs';
import { Kit } from './regional-landmarks/gangwon/wonju-hanok.mjs';

const k = new Kit({ seed: 2018, emissive: [0.6, 0.72, 0.85], rough: 0.55 });
const BLUE = '#2b93d6', BLUE_D = '#1f74b0', STEEL = '#aab1b5', CABLE = '#b9c0c4', GRATE = '#8b9093', RUST = '#a0603f', WOOD = '#6d4636', WOOD_D = '#4d3126', ROCK = ['#8a8375', '#7a7468', '#97907f', '#6c675d'];
const lin = (h, f = 1) => hexToLinear(h).map(v => Math.min(1, v * f));
const L = 200, N = 100, W = 0.78, SAG = 7.5, Y0 = 4.4, Y1 = 9.2; // deck ends above the origin ground: south east, north west
const deck = x => { const t = -x / L; return Y0 + (Y1 - Y0) * t - 4 * SAG * t * (1 - t); };
function rope(p, q, r, h, n = 3) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d), u = Math.abs(d[1] / l) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const a = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], la = Math.hypot(...a), A = a.map(v => v / la), B = [d[1] * A[2] - d[2] * A[1], d[2] * A[0] - d[0] * A[2], d[0] * A[1] - d[1] * A[0]].map(v => v / l);
  const P = i => { const t = i * 2 * Math.PI / n, c = Math.cos(t) * r, s = Math.sin(t) * r; return A.map((v, j) => v * c + B[j] * s); }, c = k.v(h, 0.06);
  for (let i = 0; i < n; i++) { const m = P(i), o = P(i + 1), at = (s, e) => s.map((v, j) => v + e[j]); k.poly([at(p, m), at(p, o), at(q, o), at(q, m)], c, 0, [m, o, o, m].map(v => v.map(t => t / r))); }
}
for (let i = 0; i < N; i++) {
  const a = -L * i / N, c = -L * (i + 1) / N, ya = deck(a), yc = deck(c), f = i % 2;
  // galvanised grating with rust red anti slip boards in the walking line
  const strip = (z0, z1, h) => k.poly([[a, ya, z0], [c, yc, z0], [c, yc, z1], [a, ya, z1]], k.v(h, 0.1));
  strip(-W, -0.28, f ? RUST : GRATE); strip(-0.28, 0.28, f ? GRATE : RUST); strip(0.28, W, f ? RUST : GRATE);
  for (const s of [1, -1]) {
    const z = s * W, zo = s * (W + 0.07);
    k.poly([[a, ya - 0.24, zo], [c, yc - 0.24, zo], [c, yc + 0.08, zo], [a, ya + 0.08, zo]], k.v(BLUE, 0.05)); // edge channel
    k.box(a - 0.07, a + 0.07, ya - 0.1, ya + 1.3, Math.min(z, z + s * 0.09), Math.max(z, z + s * 0.09), BLUE, { skip: 'b' });
    rope([a, ya + 1.22, z], [c, yc + 1.22, z], 0.035, STEEL);
    for (const y of [0.3, 0.65, 1.0]) k.poly([[a, ya + y, z], [c, yc + y, z], [c, yc + y + 0.018, z], [a, ya + y + 0.018, z]], k.v(STEEL, 0.06));
    if (i % 2 === 0) {
      // tapered outrigger carrying three main cables
      const e = s * (W + 1.0), y = ya - 0.24, C = k.v(BLUE, 0.05), D = C.map(v => v * 0.6), b = 0.13;
      const top = [[a + b, y + 0.02, zo], [a + b, y - 0.1, e], [a - b, y - 0.1, e], [a - b, y + 0.02, zo]], lo = top.map(([x, , zz], j) => [x, y - (j === 1 || j === 2 ? 0.2 : 0.34), zz]);
      k.poly(top, C); k.poly([lo[0], lo[1], top[1], top[0]], [D, D, C, C]); k.poly([lo[2], lo[3], top[3], top[2]], [D, D, C, C]); k.poly([lo[1], lo[2], top[2], top[1]], C); k.poly(lo, D);
      const q = a - 8, yq = deck(q) - 0.38;
      if (i % 4 === 0) for (const d of [0.45, 0.68, 0.9]) rope([a, ya - 0.38, s * (W + d)], [q, yq, s * (W + d)], 0.034, CABLE);
      if (i % 8 === 4) k.box(a - 0.5, a - 0.14, ya + 0.05, ya + 0.1, Math.min(z, z - s * 0.03), Math.max(z, z - s * 0.03), lin('#cfe6f2'), { skip: '', bucket: 2 });
    }
  }
  if (i % 2 === 0) k.box(a - 0.06, a + 0.06, ya - 0.26, ya - 0.03, -W, W, BLUE_D, { skip: 'tns' });
}
// faceted rock spur under each landing
function crag(cx, cz, r, top, depth, n = 11) {
  const R = (y, i) => { const v = Math.sin(i * 12.9 + y * 7.1 + cx) * 43758.5; return v - Math.floor(v); };
  const ring = [[-1, 1.7], [-0.55, 1.45], [-0.25, 1.2], [-0.06, 1.02], [0, 0.85]].map(([y, f], j) => Array.from({ length: n }, (_, i) => { const a = i * 2 * Math.PI / n + (j % 2 ? 0.28 : 0), q = r * f * (0.84 + 0.3 * R(j, i)); return [cx + Math.sin(a) * q, top + y * depth, cz + Math.cos(a) * q]; }));
  for (let j = 0; j + 1 < ring.length; j++) for (let i = 0; i < n; i++) { const m = (i + 1) % n, A = ring[j][i], B = ring[j][m], D = ring[j + 1][m], E = ring[j + 1][i], c = () => lin(ROCK[Math.floor(k.rng() * 4)], 0.8 + 0.3 * k.rng()); k.poly([A, B, D], c()); k.poly([A, D, E], c()); }
  k.poly(ring.at(-1), lin(ROCK[0]));
}
const fence = (p, q) => { const l = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.max(1, Math.round(l / 1.6)); for (let i = 0; i <= n; i++) { const t = i / n, x = p[0] + (q[0] - p[0]) * t, z = p[2] + (q[2] - p[2]) * t; k.box(x - 0.06, x + 0.06, p[1], p[1] + 1.25, z - 0.06, z + 0.06, WOOD, { skip: 'b' }); } for (const y of [0.4, 0.8, 1.18]) k.beam([p[0], p[1] + y, p[2]], [q[0], q[1] + y, q[2]], 0.05, 0.1, WOOD, { ends: '' }); };
function landing(x0, x1, z0, z1, y, posts) {
  for (let i = 0, n = Math.round((x1 - x0) / 0.5); i < n; i++) k.box(x0 + i * 0.5, x0 + i * 0.5 + 0.47, y - 0.08, y, z0, z1, WOOD, { skip: 'bew', amt: 0.14 });
  for (const [a, b, c, d] of [[x0, x1, z0, z0 + 0.15], [x0, x1, z1 - 0.15, z1], [x0, x0 + 0.15, z0, z1], [x1 - 0.15, x1, z0, z1]]) k.box(a, b, y - 0.4, y - 0.08, c, d, WOOD_D, { skip: 't' });
  if (posts) for (let x = x0 + 0.6; x < x1; x += (x1 - x0 - 1.2) / 3) for (const z of [z0 + 0.5, (z0 + z1) / 2, z1 - 0.5]) k.box(x - 0.12, x + 0.12, -4, y - 0.08, z - 0.12, z + 0.12, WOOD_D, { skip: 'bt' });
}
// south east landing: bridge head then the wider timber viewing deck, both on posts over the rock
crag(1.5, 0, 4.4, Y0 - 0.45, 9); landing(0, 6, -2.4, 2.4, Y0, false); landing(6, 21, -10, 3.5, Y0, true);
fence([0, Y0, 2.4], [6, Y0, 2.4]); fence([0, Y0, -2.4], [6, Y0, -2.4]); fence([6, Y0, 2.4], [6, Y0, 3.5]); fence([6, Y0, 3.5], [21, Y0, 3.5]); fence([6, Y0, -10], [6, Y0, -2.4]); fence([6, Y0, -10], [21, Y0, -10]); fence([21, Y0, -10], [21, Y0, -1.6]); fence([21, Y0, 1], [21, Y0, 3.5]);
// timber steps from the deck down to the trail
for (let i = 0; i < 22; i++) { const x = 21 + i * 0.32, y = Y0 - (i + 1) * 0.17; k.box(x, x + 0.32, y - 0.1, y, -1.6, 1, WOOD, { skip: 'b', amt: 0.12 }); }
for (const z of [-1.6, 1]) { k.beam([21, Y0 - 0.25, z], [28, 0.45, z], 0.1, 0.3, WOOD_D); k.beam([21, Y0 + 1, z], [28, 1.7, z], 0.06, 0.1, WOOD); for (let i = 1; i < 5; i++) { const x = 21 + i * 1.7, y = Y0 - i * 0.93; k.box(x - 0.06, x + 0.06, y - 1, y + 1, z - 0.06, z + 0.06, WOOD, { skip: 'bt' }); } }
// north west landing
crag(-L - 1.5, 0, 4.2, Y1 - 0.45, 9); landing(-L - 8, -L, -3.2, 3.2, Y1, false);
for (const z of [3.2, -3.2]) { fence([-L - 8, Y1, z], [-L, Y1, z]); fence([-L, Y1, Math.sign(z) * 1], [-L, Y1, z]); }
// concrete cable seats and anchor plates at both bridge heads
for (const [x, y, s] of [[0, Y0, 1], [-L, Y1, -1]]) for (const z of [1, -1]) {
  k.box(Math.min(x, x + s * 2.2), Math.max(x, x + s * 2.2), y - 2.6, y - 0.1, Math.min(z, z * 2.2), Math.max(z, z * 2.2), '#a9a59b', { low: 0.7 });
  k.box(x - 0.12, x + 0.12, y - 0.1, y + 1.55, Math.min(z * 0.86, z * 1.1), Math.max(z * 0.86, z * 1.1), BLUE, { skip: 'b' });
}
await k.save('wonju-sogeumsan-bridge');
