// Sogeumsan suspension footbridge: 200 m between two rock spurs, 1.5 m deck. Span along x, y = 0 at the deck ends.
import { hexToLinear } from './lib/heritage-park-kit.mjs';
import { Kit, stairs } from './regional-landmarks/gangwon/wonju-hanok.mjs';

// The game seats a model on the ground under its origin, so the origin is the east landing, not midspan.
const root = new Kit({ seed: 2018, emissive: [0.6, 0.72, 0.85], rough: 0.6 }), k = root.at(-106, 0, 0, 0);
const BLUE = '#2f6fa8', BLUE_D = '#24557f', STEEL = '#b4bbbf', CABLE = '#8d979d', WOOD = '#8a6547', ROCK = ['#8a8375', '#7a7468', '#97907f', '#6c675d'], CON = '#a9a59b';
const lin = (h, f = 1) => hexToLinear(h).map(v => Math.min(1, v * f));
const H = 100, W = 0.75, N = 100, PY = 8.6;
const deck = x => -3.0 * (1 - (x / H) ** 2), main = x => PY - (PY - 1.35 + 3.0) * (1 - (x / (H + 1.5)) ** 2), low = x => -1.2 - 4.6 * (1 - (x / H) ** 2), lz = x => 1.2 + 5.2 * (1 - (x / H) ** 2);
// three sided rope between two points
function rope(p, q, r, h, bucket = 0) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d); if (l < 1e-4) return;
  const u = Math.abs(d[1] / l) > 0.9 ? [1, 0, 0] : [0, 1, 0], a = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], la = Math.hypot(...a), A = a.map(v => v / la), B = [d[1] * A[2] - d[2] * A[1], d[2] * A[0] - d[0] * A[2], d[0] * A[1] - d[1] * A[0]].map(v => v / l);
  const P = i => { const t = i * 2 * Math.PI / 3, c = Math.cos(t) * r, s = Math.sin(t) * r; return A.map((v, j) => v * c + B[j] * s); }, c = k.v(h, 0.08);
  for (let i = 0; i < 3; i++) { const m = P(i), n = P(i + 1), at = (o, e) => o.map((v, j) => v + e[j]); k.poly([at(p, m), at(p, n), at(q, n), at(q, m)], c, bucket, [m, n, n, m].map(v => v.map(t => t / r))); }
}
for (let i = 0; i < N; i++) {
  const a = -H + 2 * H * i / N, c = a + 2 * H / N, ya = deck(a), yc = deck(c), mid = (a + c) / 2, ym = deck(mid);
  // open steel grating: bearing bars across, a clear strip down the middle
  for (let j = 0; j < 4; j++) { const p = a + 2 * j / 4, q = p + 0.4, yp = deck(p), yq = deck(q); for (const [z0, z1] of [[-W, -0.27], [0.27, W]]) k.poly([[p, yp, z1], [q, yq, z1], [q, yq, z0], [p, yp, z0]], k.v('#767d80', 0.12)); }
  k.poly([[a, ya + 0.01, 0.26], [c, yc + 0.01, 0.26], [c, yc + 0.01, -0.26], [a, ya + 0.01, -0.26]], k.v(i % 2 ? '#a7b0b3' : '#98a2a6', 0.08));
  // floor beam and stringers
  k.box(a - 0.05, a + 0.05, ya - 0.26, ya - 0.02, -W - 0.2, W + 0.2, BLUE_D, { skip: 't' });
  for (const s of [1, -1]) {
    const z = s * (W + 0.05), zi = s * W;
    const side = (y0, y1, zz, h) => { const q = [[a, ya + y0, zz], [c, yc + y0, zz], [c, yc + y1, zz], [a, ya + y1, zz]]; k.poly(s > 0 ? q : q.reverse(), k.v(h, 0.06)); };
    side(-0.2, 0.06, z + s * 0.04, BLUE); // edge channel
    // posts, handrail, netting wires
    k.box(a - 0.03, a + 0.03, ya - 0.02, ya + 1.25, Math.min(z, z + s * 0.06), Math.max(z, z + s * 0.06), BLUE, { skip: 'bt' });
    k.beam([a, ya + 1.25, z], [c, yc + 1.25, z], 0.07, 0.07, BLUE, { ends: '' });
    for (const y of [0.2, 0.42, 0.64, 0.86, 1.06]) side(y, y + 0.022, z, STEEL);
    // hanger with clamp, main cable pair, lower wind cable and its tie
    const zm = 1.12; rope([a, ya - 0.1, s * (W + 0.18)], [a, main(a), s * zm], 0.022, STEEL);
    rope([a, main(a), s * zm], [c, main(c), s * zm], 0.085, CABLE); rope([a, main(a) + 0.2, s * (zm + 0.12)], [c, main(c) + 0.2, s * (zm + 0.12)], 0.06, CABLE);
    if (i % 2 === 0) { const e = a + 4; rope([a, low(a), s * lz(a)], [e, low(e), s * lz(e)], 0.06, CABLE); if (i) rope([a, ya - 0.18, s * (W + 0.18)], [a, low(a), s * lz(a)], 0.018, STEEL); }
    if (i % 4 === 2) { const q = [[a + 0.15, ya + 0.07, zi - s * 0.02], [a + 0.75, ya + 0.07, zi - s * 0.02], [a + 0.75, ya + 0.12, zi - s * 0.02], [a + 0.15, ya + 0.12, zi - s * 0.02]]; k.poly(s > 0 ? q.reverse() : q, lin('#cfe6f2'), 2); }
  }
}
// faceted rock spur under each landing
function crag(cx, cz, r, h, top, n = 11) {
  const R = (y, i) => { const v = Math.sin(i * 12.9 + y * 7.1 + cx) * 43758.5; return v - Math.floor(v); }, lv = [[-9, 1.35], [-5, 1.2], [-2.4, 1.08], [-0.6, 0.98], [0, 0.86]], ring = lv.map(([y, f], j) => Array.from({ length: n }, (_, i) => { const a = i * 2 * Math.PI / n + (j % 2 ? 0.28 : 0), q = r * f * (0.86 + 0.28 * R(j, i)); return [cx + Math.sin(a) * q * 1.15, top + y * h + (j && j < 4 ? 0.7 * (R(j + 5, i) - 0.5) : 0), cz + Math.cos(a) * q]; }));
  for (let j = 0; j + 1 < ring.length; j++) for (let i = 0; i < n; i++) { const m = (i + 1) % n, A = ring[j][i], B = ring[j][m], D = ring[j + 1][m], E = ring[j + 1][i], c = () => lin(ROCK[Math.floor(k.rng() * 4)], 0.85 + 0.3 * k.rng()); k.poly([A, B, D], c()); k.poly([A, D, E], c()); }
  k.poly(ring.at(-1), lin(ROCK[0]));
}
const fence = (p, q, h = 1.15) => { const L = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.max(1, Math.round(L / 1.5)); for (let i = 0; i <= n; i++) { const t = i / n, x = p[0] + (q[0] - p[0]) * t, z = p[2] + (q[2] - p[2]) * t; k.box(x - 0.04, x + 0.04, p[1], p[1] + h, z - 0.04, z + 0.04, BLUE, { skip: 'b' }); } for (const y of [0.25, 0.5, 0.75]) rope([p[0], p[1] + y, p[2]], [q[0], q[1] + y, q[2]], 0.018, STEEL); k.beam([p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]], 0.08, 0.07, BLUE, { ends: 'both' }); };
for (const s of [1, -1]) {
  const f = (a, c) => [Math.min(s * a, s * c), Math.max(s * a, s * c)];
  crag(s * 104.5, 0, 6.4, 1, -0.75);
  // landing slab, timber boards
  k.box(...f(100, 110.5), -1.4, -0.12, -4.1, 4.1, CON, { skip: 't', low: 0.7 });
  for (let i = 0; i < 26; i++) k.box(...f(100.02 + i * 0.403, 100.02 + (i + 1) * 0.403 - 0.015), -0.12, 0, -4.1, 4.1, WOOD, { skip: 'b', amt: 0.16 });
  // concrete seats and portal pylon of paired steel legs with cross beams and bracing
  const X = s * 101.5;
  for (const z of [1, -1]) {
    k.box(X - 1, X + 1, -3, 0.55, Math.min(z * 0.95, z * 2.35), Math.max(z * 0.95, z * 2.35), CON, { skip: 'b', low: 0.8 });
    for (const d of [-0.42, 0.42]) { k.beam([X + d, 0.5, z * 1.75], [X + d * 0.55, PY - 0.2, z * 1.16], 0.26, 0.26, BLUE, { ends: '' }); k.box(X + d - 0.26, X + d + 0.26, 0.55, 0.62, z * 1.75 - 0.28, z * 1.75 + 0.28, STEEL); }
    for (let i = 0; i < 6; i++) { const y = 1.2 + i * 1.2, t = v => (v - 0.5) / (PY - 0.7), at = (v, e) => [X + e * (0.42 - 0.19 * t(v)), v, z * (1.75 - 0.59 * t(v))]; rope(at(y, i % 2 ? -1 : 1), at(y + 1.2 > PY - 0.4 ? PY - 0.4 : y + 1.2, i % 2 ? 1 : -1), 0.055, BLUE_D); }
    k.box(X - 0.5, X + 0.5, PY - 0.3, PY + 0.02, z * 1.18 - 0.32, z * 1.18 + 0.32, BLUE_D); k.cyl(X, z * 1.18, PY + 0.02, PY + 0.34, 0.24, 0.2, 8, STEEL, { cap: true });
    // backstays into anchor blocks set in the rock
    for (const [dz, r, up] of [[0, 0.085, 0], [0.12, 0.06, 0.2]]) rope([X, PY + up, z * (1.12 + dz)], [s * 118.6, 0.2 + up, z * (2.9 + dz)], r, CABLE);
    k.box(...f(117.6, 120.8), -4, 0.9, Math.min(z * 1.9, z * 4), Math.max(z * 1.9, z * 4), CON, { skip: 'b', low: 0.75 }); k.box(...f(117.35, 117.62), -0.4, 0.7, Math.min(z * 2.3, z * 3.5), Math.max(z * 2.3, z * 3.5), STEEL, { skip: '' });
    // lower cable shoes
    k.box(...f(99.2, 101), -2.6, -0.7, Math.min(z * 0.95, z * 1.6), Math.max(z * 0.95, z * 1.6), CON, { skip: '', low: 0.7 });
    if (s * z > 0 && s > 0) { fence([100.2, 0, 4], [104.6, 0, 4]); fence([107.4, 0, 4], [110.4, 0, 4]); } else fence([s * 100.2, 0, z * 4], [s * 110.4, 0, z * 4]); fence([s * 100.2, 0, z * 1.05], [s * 100.2, 0, z * 4]);
  }
  for (const y of [3.3, PY - 0.55]) { const t = (y - 0.5) / (PY - 0.7), zz = 1.75 - 0.59 * t; k.beam([X, y, -zz], [X, y, zz], 0.42, 0.34, BLUE, { ends: '' }); }
  k.box(X - 0.06, X + 0.06, 3.5, 4.15, -1.1, 1.1, '#e7e5dc', { skip: '' });
  for (const z of [1, -1]) k.box(X - 0.62, X + 0.62, PY - 0.75, PY - 0.68, z * 1.2 - 0.36, z * 1.2 + 0.36, '#d6ebf5', { skip: '', bucket: 2 });
  crag(s * 119.2, 3.4, 3.2, 0.8, 0.1, 9); crag(s * 119.4, -3.6, 3.4, 0.8, 0.0, 9);
  // timber deck path leaving the landing
  for (let i = 0; i < 12; i++) { const a = 110.5 + i * 0.6; k.box(...f(a, a + 0.58), -0.14, 0, -1.2, 1.2, WOOD, { skip: 'b', amt: 0.15 }); } k.box(...f(110.5, 117.7), -3, -0.14, -1, 1, '#5c4a3a', { skip: 'bt' });
  for (const z of [1.2, -1.2]) fence([s * 110.5, 0, z], [s * 117.4, 0, z]);
}
// 12 m skywalk beside the east landing, steel trusses with a grating floor over the cliff
{
  const x0 = 104.6, x1 = 107.4, z0 = 4.1, z1 = 16.1;
  for (let i = 0; i < 30; i++) { const z = z0 + i * 0.4; k.box(x0, x1, -0.06, 0, z, z + 0.33, '#8b9599', { skip: '', amt: 0.12 }); }
  for (const x of [x0, x1]) { k.beam([x, -0.2, z0], [x, -0.2, z1], 0.16, 0.24, BLUE, { ends: 'both' }); k.beam([x, -1.9, z0 - 0.6], [x, -0.75, z1 - 0.4], 0.14, 0.18, BLUE, { ends: 'both' }); for (let i = 0; i < 8; i++) { const a = z0 + i * 1.45, c = a + 1.45, y = z => -1.9 + 1.15 * (z - z0 + 0.6) / 12.2; rope([x, i % 2 ? y(a) : -0.3, a], [x, i % 2 ? -0.3 : y(c), c], 0.05, BLUE_D); } fence([x, 0, z0], [x, 0, z1]); k.beam([x, -7, z0 + 0.2], [x, -1.4, z0 + 5], 0.2, 0.2, BLUE_D, { ends: '' }); }
  fence([x0, 0, z1], [x1, 0, z1]); for (let i = 0; i < 5; i++) k.beam([x0, -0.3, z0 + 1 + i * 2.7], [x1, -0.3, z0 + 1 + i * 2.7], 0.1, 0.14, BLUE_D, { ends: '' });
}
await root.save('wonju-sogeumsan-bridge');
