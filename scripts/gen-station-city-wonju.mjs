// Wonju station of 2021: one shallow metal roof over a bronze glass hall whose lower front is a row of leaning ridge shaped frames.
// Plan measured on satellite pictures, front from a photograph. Front +Z (south, toward the bus plaza).
import { hexToLinear } from './lib/heritage-park-kit.mjs';
import { Kit } from './regional-landmarks/gangwon/wonju-hanok.mjs';
import { write } from './regional-landmarks/gangwon/hangul-strokes.mjs';

const k = new Kit({ seed: 2021, emissive: [0.66, 0.58, 0.42], rough: 0.5 });
const lin = (h, f = 1) => hexToLinear(h).map(v => Math.min(1, v * f));
const ROOF = '#8fa0ac', FASCIA = '#a9a79f', SOFFIT = '#5f5e5b', BRONZE = ['#2f2923', '#3a322a', '#463b2f', '#2a2622'], PIPE = '#d3d4d0', FRAME = '#8d8a83', BEIGE = '#b3a68f', TERRA = '#a4532f', STONE_D = '#77736b', DARK = '#23262a';
const arc = (P) => x => P.reduce((s, [a, z], i) => s + z * P.reduce((m, [b], j) => j === i ? m : m * (x - b) / (a - b), 1), 0);
const zf = arc([[-37.3, 10.4], [-3.6, 16.7], [39, 12.7]]), zb = arc([[-37.3, -14.9], [-2.7, -10.9], [39, -12.9]]), glass = x => zf(x) - 3.6, H = 13.2;

// roof sheet with seams, slanted metal fascia and dark soffit
{
  const n = 28, X = i => -37.3 + 76.3 * i / n;
  for (let i = 0; i < n; i++) {
    const a = X(i), c = X(i + 1), v = k.v(ROOF, 0.04), F = k.v(FASCIA, 0.05), top = [[a, H, zf(a)], [c, H, zf(c)], [c, H - 0.9, zb(c)], [a, H - 0.9, zb(a)]];
    k.poly(top, v); k.beam([a, H + 0.02, zf(a)], [a, H - 0.88, zb(a)], i % 7 ? 0.06 : 0.35, 0.1, i % 7 ? '#7b8b97' : '#5d6b76', { ends: '', under: false });
    k.poly([[a, H - 1.35, zf(a) - 1.1], [c, H - 1.35, zf(c) - 1.1], [c, H - 0.08, zf(c)], [a, H - 0.08, zf(a)]], [F.map(t => t * 0.72), F.map(t => t * 0.72), F, F]); k.poly([[a, H - 0.08, zf(a)], [c, H - 0.08, zf(c)], [c, H + 0.05, zf(c)], [a, H + 0.05, zf(a)]], lin('#d0cec6'));
    k.poly([[a, H - 1.35, zf(a) - 1.1], [a, H - 1.4, glass(a) - 0.2], [c, H - 1.4, glass(c) - 0.2], [c, H - 1.35, zf(c) - 1.1]], lin(SOFFIT, i % 2 ? 1 : 0.88));
    k.poly([[c, H - 1.7, zb(c)], [a, H - 1.7, zb(a)], [a, H - 0.85, zb(a)], [c, H - 0.85, zb(c)]], F);
  }
  for (const [x, s] of [[-37.3, -1], [39, 1]]) { const q = [[x, H - 1.35, zf(x) - 1.1], [x, H - 1.7, zb(x)], [x, H - 0.85, zb(x)], [x, H + 0.05, zf(x)]]; k.poly(s > 0 ? q : q.reverse(), lin(FASCIA)); const w = [[x, H - 1.35, zf(x) - 1.1], [x - s * 2.2, H - 1.45, zf(x) - 1.1], [x - s * 2.2, H - 1.75, zb(x)], [x, H - 1.7, zb(x)]]; k.poly(s > 0 ? w : w.reverse(), lin(SOFFIT)); }
}
const x0 = -35.2, x1 = 36.8;
// upper band of tall bronze panes under the eave, lower wall behind the leaning frames
{
  const n = 36; for (let i = 0; i < n; i++) {
    const a = x0 + (x1 - x0) * i / n, c = x0 + (x1 - x0) * (i + 1) / n, f = [glass(a), glass(c)], solid = a < -29.5 || (a > -21 && a < -17.2), Q = (lo, hi, col, b = 0, d = 0) => k.poly([[a, lo, f[0] + d], [c, lo, f[1] + d], [c, hi, f[1] + d], [a, hi, f[0] + d]], col, b);
    if (solid) { for (let j = 0; j < 5; j++) Q(j ? -0.2 + j * 2.4 : -4, 2.2 + j * 2.4, k.v(BEIGE, 0.05), 0, 0.03); continue; }
    Q(-4, 0.3, lin(STONE_D)); const lit = (i * 7) % 5 < 2; Q(0.3, 3.4, lit ? lin('#5a4834') : k.v(BRONZE[i % 4], 0.1), lit ? 2 : 0); Q(3.4, 7.2, k.v(BRONZE[(i + 1) % 4], 0.12)); Q(7.2, 9.6, k.v(i % 3 ? '#5e4c38' : BRONZE[2], 0.12), lit ? 2 : 0); Q(9.6, 11.9, k.v(BRONZE[(i + 2) % 4], 0.12), 0);
    k.beam([a, 0.3, f[0] + 0.06], [a, 11.9, f[0] + 0.06], 0.1, 0.12, FRAME, { ends: '', back: false }); for (const y of [3.4, 7.2, 9.6]) Q(y - 0.05, y + 0.05, lin(FRAME), 0, 0.07);
  }
}
// leaning ridge frames: slanted panes in a rounded pipe outline, each one a little higher to the east and overlapping the next
const rope = (P, r, c) => { for (let i = 0; i + 1 < P.length; i++) k.beam(P[i], P[i + 1], r, r, c, { ends: '' }); };
for (const [a, w, h0, h1] of [[-28.6, 9.6, 5.2, 6.9], [-16.2, 10.6, 5.6, 7.6], [-6.4, 11.4, 5.9, 8.2], [4.4, 12, 6.2, 8.9], [15.9, 13.4, 6.6, 9.8]]) {
  // u runs along the front; the upper edge leans 3 m east of the foot and back toward the glass
  const at = (u, y, o = 0) => { const x = a + u + y * 0.42, t = y / 10; return [x, y, glass(x) + 2.7 - 1.9 * t + o]; }, top = u => h0 + (h1 - h0) * u / w, n = 8, R = 1.5;
  for (let i = 0; i < n; i++) { const p = w * i / n, q = w * (i + 1) / n, tp = top(p), tq = i === n - 1 ? top(q) - 1 : top(q); for (const [lo, hi, j] of [[0, 0.36, 0], [0.36, 0.72, 1], [0.72, 1, 2]]) { const lit = !j && i % 4 === 1; k.poly([at(p, tp * lo), at(q, tq * lo), at(q, tq * hi), at(p, tp * hi)], lit ? lin('#4b3c2c') : k.v(BRONZE[(i + j) % 4], 0.12).map(v => v * (1 + j * 0.45)), lit ? 2 : 0); if (j) k.beam(at(p, tp * lo, 0.05), at(q, tq * lo, 0.05), 0.07, 0.07, PIPE, { ends: '' }); } if (i) k.beam(at(p, 0, 0.05), at(p, tp, 0.05), 0.09, 0.09, PIPE, { ends: '', back: false }); }
  const c = 0.12, pts = [at(0, 0, c), at(0, h0 - 0.7, c), at(0.35, top(0.35) - 0.12, c), at(1, top(1), c), at(w - R, top(w - R), c), at(w - 0.55, top(w) - 0.25, c), at(w, top(w) - 1.1, c), at(w, 0, c)]; rope(pts, 0.2, PIPE); k.beam(at(0, 0.12, c), at(w, 0.12, c), 0.2, 0.2, PIPE, { ends: '' });
  for (const u of [w * 0.3, w * 0.75]) k.beam(at(u, top(u) - 0.3, 0), [at(u, top(u))[0], top(u) - 0.3, glass(at(u, top(u))[0])], 0.12, 0.12, FRAME, { ends: '' });
  const y = 0.02, s0 = at(w, 0), s1 = at(w, top(w) - 1); k.poly([s0, [s0[0], y, glass(s0[0])], [s1[0], s1[1], glass(s1[0])], s1], lin(BRONZE[0]));
}
// entrance doors with a slim canopy at the middle, letters on the upper band
{ const a = -3.6; k.box(a - 4.6, a + 4.6, 3.5, 3.75, zf(a) - 1.8, zf(a) + 2.4, '#c9ccca', { skip: '' }); for (const x of [a - 4.3, a + 4.3]) k.box(x - 0.09, x + 0.09, -0.3, 3.5, zf(a) + 2, zf(a) + 2.2, PIPE, { skip: 'bt' }); }
{ const x = 23.5, ry = Math.atan2(-(zf(28) - zf(19)), 9), f = k.at(x, glass(x) + 0.35, ry); write({ face: (q, c) => f.poly(q, c) }, '원주역', 0, 10.75, 0, 1.75, '#e4e6e4') }

// flat clad volumes: terracotta east wing, rear and sides
function clad(xa, za, xb, zb_, top, col, rows, wins = null) {
  const L = Math.hypot(xb - xa, zb_ - za), f = k.at(xa, za, Math.atan2(-(zb_ - za), xb - xa)); f.poly([[0, -4, -0.15], [L, -4, -0.15], [L, top, -0.15], [0, top, -0.15]], lin(col, 0.55));
  const n = Math.max(1, Math.round(L / 4.2)); for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const o = j % 2 ? 0.5 : 0, a = Math.min(L, L * (i + o) / n), c = Math.min(L, a + L / n), lo = top * j / rows, hi = top * (j + 1) / rows; if (c - a > 0.2) f.poly([[a + 0.02, lo + 0.03, 0.02], [c - 0.02, lo + 0.03, 0.02], [c - 0.02, hi, 0.02], [a + 0.02, hi, 0.02]], k.v(col, 0.07)); }
  if (wins) for (const [y0, y1] of wins) for (let i = 0; i < n; i++) { const a = L * i / n + 0.5, c = L * (i + 1) / n - 0.5, lit = i % 3 === 1; f.box(a, c, y0, y1, 0.02, 0.07, lit ? '#c7b58c' : DARK, { skip: 'n', bucket: lit ? 2 : 0 }); }
}
clad(36.8, 3.6, 50, 3.6, 12.6, TERRA, 9, [[1.0, 2.2]]); clad(50, 3.6, 50, -9.4, 12.6, '#3b3835', 5, [[1.2, 3], [4.6, 6.4], [8, 9.8]]); clad(50, -9.4, 36.8, -9.4, 12.6, TERRA, 5); k.poly([[36.8, 12.45, 3.6], [50, 12.45, 3.6], [50, 12.45, -9.4], [36.8, 12.45, -9.4]], '#d9d7d0');
for (const [a, b, c, d] of [[36.8, 50.1, 3.3, 3.7], [49.7, 50.1, -9.5, 3.7]]) k.box(a, b, 12.4, 12.75, c, d, '#4a2c20', { skip: 'b' });
clad(36.8, glass(36.8), 36.8, 3.6, 11.9, BEIGE, 5); clad(-35.2, zb(-35.2) + 0.4, -35.2, glass(-35.2), 11.9, BEIGE, 5, [[4.6, 6.6]]);
clad(36.8, zb(36.8) + 0.4, 4.4, zb(4.4) + 0.4, 11.7, '#a7a49b', 4, [[5, 7.2]]); clad(-5, zb(-5) + 0.4, -35.2, zb(-35.2) + 0.4, 11.7, '#a7a49b', 4, [[5, 7.2]]);
// link to the platforms
clad(4.2, -11, 4.2, -29.4, 11.6, '#a7a49b', 4, [[8.2, 10.6]]); clad(-4.8, -29.4, -4.8, -11, 11.6, '#a7a49b', 4, [[8.2, 10.6]]); clad(4.2, -29.4, -4.8, -29.4, 11.6, '#a7a49b', 4); k.box(-5.1, 4.5, 11.6, 12, -29.8, -11, '#b9bdbb', { skip: 'b' }); k.box(-3.6, 3, 12, 12.25, -28.6, -22, DARK);

// covered way across the bus plaza with four shelters beside it, glass on steel frames
{
  // the game terrain rises toward the south, so the roofs step up with it
  const up = z => Math.max(0, (z - 26) * 0.064), GL = '#7e9ba4', bay = (a, b, c, d, y) => { k.box(a, b, y, y + 0.16, c, d, GL, { skip: '' }); };
  for (let i = 0; i < 9; i++) { const z = 18.4 + i * 4.9; const g = up(z + 2.4); bay(-4.9, -0.7, z, z + 4.75, 4.5 + g); bay(1.1, 5.2, z, z + 4.75, 4.5 + g); k.box(-0.7, 1.1, 4.4 + g, 4.85 + g, z, z + 4.9, '#9fb0b4', { skip: '' }); if (i % 2 === 0) for (const x of [-3.6, 3.9]) k.box(x - 0.13, x + 0.13, -0.6, 4.5 + g, z + 2, z + 2.26, PIPE, { skip: 'bt' }); if (i % 2 === 0) k.box(-4.9, 5.2, 4.25 + g, 4.5 + g, z + 2.02, z + 2.24, PIPE, { skip: 'ew' }); }
  for (const z of [29.4, 38.9, 48.8, 59.6]) for (const [a, b] of [[-50, -5.6], [5.8, 18]]) { const g = up(z) + 0.45; k.box(a, b, 3.55 + g, 3.75 + g, z - 1.5, z + 1.5, GL, { skip: '' }); k.box(a, b, 3.4 + g, 3.62 + g, z - 0.12, z + 0.12, PIPE, { skip: 'ew' }); const n = Math.round((b - a) / 7.4); for (let i = 0; i <= n; i++) { const x = a + 0.6 + (b - a - 1.2) * i / n; k.box(x - 0.1, x + 0.1, -0.6, 3.5 + g, z - 0.1, z + 0.1, PIPE, { skip: 'bt' }); } }
}
// Tracks, platforms and platform canopies are drawn by the game's rail layer.
await k.save('station-city-wonju');
