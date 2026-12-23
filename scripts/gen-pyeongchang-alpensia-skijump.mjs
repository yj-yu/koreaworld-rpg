// Alpensia ski jumping centre: start tower with its lounge, large and normal hill inruns, landing slope and stadium.
// Local +z runs down the hill, x is across it. The model is turned by RY in the game.
// node scripts/gen-pyeongchang-alpensia-skijump.mjs && node scripts/regional-landmarks/gangwon/finish.mjs pyeongchang-alpensia-skijump
import { hexToLinear } from './lib/heritage-park-kit.mjs';
import { painted, frame, block, bar, lathe, tint, save, isMain } from './gen-pyeongchang-woljeongsa-pagoda.mjs';
import { ground } from './gen-ranch-pyeongchang-daegwallyeong.mjs';

const { PI, cos, sin, min, max, abs, hypot, round, sqrt } = Math;
const RY = 2.338, BASE = 844, LIFT = 66;
const C = cos(RY), S = sin(RY), clamp = v => max(0, min(1, v));
const HILLS = [
  { x: 5.6, edge: 94, top: 3, length: 98, table: 6.8, lip: 3.1, end: 275, w: 5.6 },
  { x: -20, edge: 119.6, top: -14, length: 89.5, table: 6.4, lip: 2.45, end: 275, w: 5.2 },
];
const FLOOR = -51.2;

function inrun(h) { // [z, y] from the take-off edge back to the top start gate
  const out = [[h.edge, h.top]]; let z = h.edge, y = h.top;
  for (let d = 0; d < h.length; d += 1) { const a = d < h.table ? 11 : min(35, 11 + (d - h.table) * .58); z -= cos(a * PI / 180); y += sin(a * PI / 180); if ((d + 1) % 4 === 0 || d + 1 >= h.length) out.push([z, y]); }
  return out;
}
const slopeY = (h, z) => { if (z < h.edge) return h.top - h.lip - (h.edge - z) * .55; const u = clamp((z - h.edge) / (h.end - h.edge)); return h.top - h.lip + (FLOOR - h.top + h.lip) * u * u * (3 - 2 * u); };

function ramp(b, h, G, startTop) {
  const P = inrun(h), W = h.w / 2, f = frame(b, h.x, 0, 0), white = '#e4e7e8', steel = '#8e989d';
  const at = (p, x, dy) => [x, p[1] + dy, p[0]];
  for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i], Q = (x0, y0, x1, y1, col, flip) => { const v = [at(p, x0, y0), at(p, x1, y1), at(q, x1, y1), at(q, x0, y0)]; f.pushQuad(0, ...(flip ? v.reverse() : v), col); };
    Q(-W, 0, W, 0, '#c3ccd0'); for (const s of [-1, 1]) { Q(s * .42 - .1, .03, s * .42 + .1, .03, '#f1f4f5');
      Q(s * W, -1.5, s * W, 1.15, white, s < 0); Q(s * (W - .16), 0, s * (W - .16), 1.15, tint(white, .85), s > 0); Q(s * W, 1.15, s * (W - .16), 1.15, white, s > 0); // parapets
      Q(s * (W + .02), .28, s * (W + .02), .42, '#4d86a8', s < 0); }
    Q(-W, -1.5, W, -1.5, '#7f898e', true);
    // Lattice girder under the deck
    const lo = s => [s * W * .55, -4.1]; for (const s of [-1, 1]) { const [x, y] = lo(s); bar(f, at(p, x, y), at(q, x, y), .17, steel); bar(f, at(i % 2 ? p : q, x, y), at(i % 2 ? q : p, s * W * .9, -1.5), .1, steel); }
    if (i % 2) bar(f, at(p, -W * .55, -4.1), at(p, W * .55, -4.1), .1, steel);
    // Steps beside the track
    if (i > 2) { const s = 1; Q(s * W, -.6, s * (W + 1.1), -.6, i % 2 ? '#a5adb0' : '#969fa3', true); bar(f, at(p, W + 1.1, .5), at(q, W + 1.1, .5), .035, '#6b757a'); bar(f, at(p, W + 1.1, -.6), at(p, W + 1.1, .5), .035, '#6b757a'); }
    f.pushQuad(2, ...[at(q, -W - .03, -1.45), at(p, -W - .03, -1.45), at(p, -W - .03, -1.2), at(q, -W - .03, -1.2)], '#9fc4d8'); f.pushQuad(2, ...[at(p, W + .03, -1.45), at(q, W + .03, -1.45), at(q, W + .03, -1.2), at(p, W + .03, -1.2)], '#9fc4d8');
  }
  // Take-off nose down to the landing knoll and the piers below the girder
  const e = P[0]; block(f, 0, h.top - h.lip - 4, h.edge - 1.4, h.w, h.lip + 3.9, 2.8, '#c9ced0');
  for (const k of startTop ? [.24, .5, .76] : [.3, .62, .97]) { const p = P[round((P.length - 1) * k)], g = min(G(h.x, p[0]), slopeY(h, p[0]) < p[1] - 5 ? 1e9 : 1e9);
    for (const s of [-1, 1]) { lathe(f, s * W * .55, p[0], [[g - 3, .62], [p[1] - 4.1, .48]], '#bcc2c3', 10); } if (p[1] - g > 12) bar(f, [-W * .55, (p[1] + g) / 2, p[0]], [W * .55, (p[1] + g) / 2, p[0]], .28, '#bcc2c3'); block(f, 0, g - 3, p[0], h.w + 1, 3.6, 3, '#9b9a94'); }
  // Start gates: benches on the upper part
  for (let i = P.length - 6; i < P.length - 1; i++) block(f, 0, P[i][1] + .3, P[i][0], h.w - .7, .14, .22, '#c94f35');
  return P;
}

function tower(b, G, top) { // round base, twin lift shafts, two storey oval lounge
  const g = G(0, 0), wall = '#d9dddd', glass = '#5d7a88', dark = '#4a565d', [z0, y0] = top, x0 = HILLS[0].x;
  // Drum with columns and glazing
  lathe(b, 0, -2, [[g - 6, 16.5], [g + .5, 16.5], [g + .51, 14.4]], '#a5a49d', 32, { smooth: false });
  lathe(b, 0, -2, [[g + .5, 14], [g + 5.2, 14]], dark, 32, { smooth: false });
  for (let i = 0; i < 32; i++) { const a = i / 32 * 2 * PI, f = frame(b, sin(a) * 14, g + .5, cos(a) * 14 - 2, a); if (i % 2) block(f, 0, 0, .4, .34, 5, .7, wall); if (i % 4 !== 3) f.pushQuad(i % 3 ? 0 : 2, [-1.15, .5, .06], [1.15, .5, .06], [1.15, 3.6, .06], [-1.15, 3.6, .06], i % 3 ? '#7895a2' : '#c4bd9e'); }
  lathe(b, 0, -2, [[g + 5.2, 14], [g + 5.3, 16.2], [g + 6.1, 16.2], [g + 6.2, 15.4], [g + 6.25, .05]], wall, 32, { smooth: false });
  // Main shaft, rounded, with vertical glazing on both sides; second slim stair shaft
  const X = x0, Z = z0 - 5.2, floor = y0 - 1.2, H = 9.6, ring = (w, d, y) => Array.from({ length: 24 }, (_, i) => { const a = i / 24 * 2 * PI, c = cos(a), s = sin(a), k = 1 / (abs(c) ** 3 + abs(s) ** 3) ** (1 / 3); return [X + c * k * w, y, Z + s * k * d]; });
  const skin = (A, B, col, bk = 0) => { for (let i = 0; i < 24; i++) { const j = (i + 1) % 24; b.pushQuad(bk, A[j], A[i], B[i], B[j], typeof col === 'function' ? col(i) : col); } };
  for (let k = 0, y = g; y < floor - .1; k++) { const y1 = min(floor, y + 4); skin(ring(5.2, 3.9, y), ring(5.2, 3.9, y1 - .16), i => [0, 1, 11, 12, 13, 23].includes(i) ? glass : tint(wall, .95 + .05 * (k % 2))); skin(ring(5.12, 3.82, y1 - .16), ring(5.12, 3.82, y1), '#8b9396'); y = y1; }
  for (const s of [-1, 1]) for (let y = g + 8; y < floor - 3; y += 8) b.pushQuad(2, ...[[X + s * 5.28, y, Z + s * .8], [X + s * 5.28, y, Z - s * .8], [X + s * 5.28, y + 2.4, Z - s * .8], [X + s * 5.28, y + 2.4, Z + s * .8]], '#bfc9c4');
  // Lounge: spreading soffit, ribbon windows, slab, upper windows, roof brim
  const L = [[5.2, 3.9, 0], [12.4, 7.6, 2.3], [13, 8, 2.7], [13, 8, 3.3]]; for (let i = 1; i < 4; i++) skin(ring(L[i - 1][0], L[i - 1][1], floor + L[i - 1][2]), ring(L[i][0], L[i][1], floor + L[i][2]), i === 1 ? '#9aa3a6' : wall);
  const cap = (w, d, y, col, up) => { const r = ring(w, d, y); for (let i = 0; i < 24; i++) { const a = r[i], c = r[(i + 1) % 24]; b.pushTri(0, [X, y, Z], up ? c : a, up ? a : c, col); } };
  for (const [y, h] of [[3.3, 2.5], [6.5, 2.5]]) { skin(ring(12.5, 7.6, floor + y), ring(12.7, 7.75, floor + y + h), '#9fb7bd', 2); const lo = ring(12.62, 7.7, floor + y), hi = ring(12.85, 7.85, floor + y + h); for (let i = 0; i < 24; i++) { bar(b, lo[i], hi[i], .09, dark); }
    skin(ring(12.6, 7.7, floor + y + h), ring(13.3, 8.3, floor + y + h), '#b9bfc0'); skin(ring(13.3, 8.3, floor + y + h), ring(13.3, 8.3, floor + y + h + .7), wall); cap(13.3, 8.3, floor + y + h + .7, '#a9afb0', true); }
  skin(ring(8, 4.6, floor + 9.7), ring(8, 4.6, floor + 11.3), '#c0c6c7'); cap(8, 4.6, floor + 11.3, '#aeb4b5', true);
  bar(b, [X, floor + 11.3, Z], [X, floor + 16.5, Z], .09, '#b54a35'); lathe(b, X, Z, [[floor + 16.5, .2], [floor + 16.8, .02]], '#d0503a', 6, { bk: 2 });
  // Covered way from the lounge to the start gate
  block(b, X, floor - .6, z0 - .9, 7.4, .5, 4.2, wall, 0, { bottom: true }); for (const s of [-1, 1]) block(b, X + s * 3.6, floor - .1, z0 - .9, .12, 1.3, 4.2, wall);
}

function slab(b, x, z, y, w, d, floors, G) { // judges and coaches towers
  const f = frame(b, x, y, z, x < 0 ? PI / 2 : -PI / 2); block(f, 0, -14, 0, w, 14.2, d, '#a4a49e'); for (let k = 0; k < floors; k++) { block(f, 0, .2 + k * 3.2, 0, w, 3.2, d, k % 2 ? '#d7dbda' : '#cdd2d2'); for (let i = 0; i < round(w / 2.2); i++) f.pushQuad(i % 3 ? 0 : 2, ...[[0, 1], [1, 1], [1, 2.6], [0, 2.6]].map(([u, v]) => [-w / 2 + .35 + (i + u * .82) * 2.12, .2 + k * 3.2 + v, d / 2 + .04]), i % 3 ? '#6a8592' : '#b9bda9'); block(f, 0, 3.05 + k * 3.2, d / 2 + .5, w + .4, .22, 1.4, '#b7bdbd', 0, { bottom: true }); }
  block(f, 0, .2 + floors * 3.2, 0, w + 1.2, .35, d + 1.6, '#7f8a8f', 0, { bottom: true });
}

function slopes(b, G) {
  const xs = [-66, -58, -50, -43, -37, -33.5, -30, -25, -20, -15, -10, -7, -3, 1, 5.6, 10, 14, 17.5, 22, 29, 38, 48], zs = []; for (let z = 62; z <= 286; z += 5) zs.push(z);
  const [L, N] = HILLS, out = x => x > 15.5 ? x - 15.5 : x < -33.5 ? -33.5 - x : 0;
  const Y = (x, z) => { const t = clamp((x + 10) / 7), k = t * t * (3 - 2 * t), y = slopeY(N, z) * (1 - k) + slopeY(L, z) * k - out(x) * .62; return max(y, G(x, z) + .45); };
  const inside = (x, z) => x > -33.5 && x < 15.5 && z > (x < -7 ? 119 : 94), P = [], NN = [], C2 = [], I = [];
  const mat = hexToLinear('#4f7d49'), grass = hexToLinear('#7d9450'), knoll = hexToLinear('#8d9a58');
  zs.forEach((z, j) => xs.forEach((x, i) => { P.push([x, Y(x, z), z]); const n = [Y(x - 2, z) - Y(x + 2, z), 4, Y(x, z - 2) - Y(x, z + 2)], l = hypot(...n); NN.push(n.map(v => v / l)); const v = .9 + .2 * abs(sin(i * 5.3 + j * 3.7)); C2.push((inside(x, z) ? (z < 262 ? mat : knoll) : grass).map(c => c * v));
    if (i && j) { const mz = z - 2.5, mx = (x + xs[i - 1]) / 2; if (inside(mx, mz) || Y(mx, mz) > G(mx, mz) + .5 && out(mx) < 34) { const a = (j - 1) * xs.length + i, c = j * xs.length + i; I.push(a - 1, c - 1, c, a - 1, c, a); } } }));
  b.pushIndexedMesh(0, P, NN, C2, I);
  // Distance lines, side boards, K point
  for (const [h, x0, x1, K, HS] of [[L, -4.5, 15, 125, 142], [N, -33, -8.5, 98, 109]]) {
    for (let d = 60; d <= HS + 5; d += 10) { const z = h.edge + d * .87, col = abs(d - (K - 5)) < 6 ? '#c8452f' : '#e8ebe6'; for (let i = 0; i < 4; i++) { const u = x0 + (x1 - x0) * i / 4, v = x0 + (x1 - x0) * (i + 1) / 4; b.pushQuad(0, [u, Y(u, z + .3) + .12, z + .3], [v, Y(v, z + .3) + .12, z + .3], [v, Y(v, z - .3) + .12, z - .3], [u, Y(u, z - .3) + .12, z - .3], col); } }
    for (const x of [x0, x1]) for (let z = h.edge + 4; z < 280; z += 8) { const w = z + 8, a = Y(x, z), c = Y(x, w); for (const s of [.05, -.05]) { const q = [[x + s, a, z], [x + s, c, w], [x + s, c + 1.1, w], [x + s, a + 1.1, z]]; b.pushQuad(0, ...(s > 0 ? q.reverse() : q), s > 0 ? '#d5dadb' : '#c6cccd'); } }
  }
  return Y;
}

function stadium(b, G) {
  const cx = -26, cz = 350, y = FLOOR, n = 40, K = .9, P = (a, rx1, rz1, h) => [cx + sin(a) * rx1 * K, h, cz + cos(a) * rz1 * K], TAU = 2 * PI;
  for (let i = 0; i < n; i++) { const a = i / n * TAU, c = (i + 1) / n * TAU; b.pushTri(0, [cx, y, cz], P(a, 47, 62, y), P(c, 47, 62, y), i % 2 ? '#6f8f46' : '#789a4c'); b.pushQuad(0, P(a, 47, 62, y), P(a, 52, 67, y + .05), P(c, 52, 67, y + .05), P(c, 47, 62, y), '#a9674e');
    b.pushQuad(0, P(a, 92, 92, y - 22), P(c, 92, 92, y - 22), P(c, 78, 90, y - .1), P(a, 78, 90, y - .1), '#8c8c7c'); b.pushQuad(0, P(a, 52, 67, y), P(a, 78, 90, y - .1), P(c, 78, 90, y - .1), P(c, 52, 67, y), '#a2a19a'); }
  // Pitch markings
  for (const [x0, x1, z0, z1] of [[-34, 34, -52, -51.8], [-34, 34, 51.8, 52], [-34, -33.8, -52, 52], [33.8, 34, -52, 52], [-34, 34, -.1, .1]]) b.pushQuad(0, ...[[x0, z1], [x1, z1], [x1, z0], [x0, z0]].map(([u, v]) => [cx + u * K, y + .06, cz + v * K]), '#dfe5da');
  // Open horseshoe of seating facing the hill, with a roofed main stand on one side
  const A0 = -2.15, A1 = 2.15, m = 30, rows = 9;
  for (let i = 0; i < m; i++) { const a = A0 + (A1 - A0) * i / m, c = A0 + (A1 - A0) * (i + 1) / m, aisle = i % 5 === 0, main = i > 19 && i < 28;
    for (let r = 0; r < rows; r++) { const R = r * .95, h0 = y + .9 + r * .5, seat = aisle ? '#b3b3ac' : ['#4b7ea6', '#5b8db1', '#d7dcdc'][(i * 3 + r) % 7 === 0 ? 2 : (i + r) % 2]; const e = [53 + R, 68 + R];
      b.pushQuad(0, P(c, ...e, h0 - .5), P(a, ...e, h0 - .5), P(a, ...e, h0), P(c, ...e, h0), '#9b9b95'); b.pushQuad(0, P(c, ...e, h0), P(a, ...e, h0), P(a, e[0] + .95, e[1] + .95, h0), P(c, e[0] + .95, e[1] + .95, h0), seat); }
    const e = [53 + rows * .95, 68 + rows * .95], h1 = y + .4 + rows * .5; b.pushQuad(0, P(a, ...e, y - .1), P(c, ...e, y - .1), P(c, ...e, h1 + 1.1), P(a, ...e, h1 + 1.1), i % 2 ? '#c5cac9' : '#d3d7d6'); b.pushQuad(0, P(c, ...e, h1), P(a, ...e, h1), P(a, ...e, h1 + 1.1), P(c, ...e, h1 + 1.1), '#b0b6b6');
    if (main) { const o = [e[0] + 6, e[1] + 6], q = [55, 70], H = y + 12; b.pushQuad(0, P(a, ...o, y - .1), P(c, ...o, y - .1), P(c, ...o, H - 1), P(a, ...o, H - 1), '#d5d9d8'); b.pushQuad(2, P(a, o[0] + .06, o[1] + .06, y + 5), P(c, o[0] + .06, o[1] + .06, y + 5), P(c, o[0] + .06, o[1] + .06, y + 7.4), P(a, o[0] + .06, o[1] + .06, y + 7.4), '#aebfbe');
      b.pushQuad(0, P(a, ...e, h1), P(a, ...o, h1), P(c, ...o, h1), P(c, ...e, h1), '#a5aaa9'); b.pushQuad(0, P(a, ...q, H + 1.2), P(a, o[0] + 1, o[1] + 1, H - .6), P(c, o[0] + 1, o[1] + 1, H - .6), P(c, ...q, H + 1.2), '#e3e6e5'); b.pushQuad(0, P(c, ...q, H + .8), P(c, o[0] + 1, o[1] + 1, H - 1), P(a, o[0] + 1, o[1] + 1, H - 1), P(a, ...q, H + .8), '#a8aeae'); b.pushQuad(0, P(c, ...q, H + .8), P(a, ...q, H + .8), P(a, ...q, H + 1.2), P(c, ...q, H + 1.2), '#cfd4d3'); bar(b, P(a, ...e, h1), P(a, 58, 73, H + .4), .16, '#8d979a'); } }
  // Lighting masts
  const mast = (x, z, g, h, ry) => { lathe(b, x, z, [[g - 3, .55], [g + h, .24]], '#aab1b3', 8); const f = frame(b, x, g + h, z, ry); block(f, 0, -.6, 0, 4.6, 2.8, .3, '#767f83', 0, { bottom: true }); for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) f.pushQuad(2, ...[[0, 0], [.85, 0], [.85, .95], [0, .95]].map(([u, v]) => [-2.05 + i * 1.08 + u, -.35 + k * 1.25 + v, .17]), '#e9e6d6'); };
  for (const s of [-1, 1]) for (const z of [314, 386]) mast(cx + s * 65, z, y, 30, s > 0 ? -PI / 2 : PI / 2);
  for (const z of [150, 215]) { mast(27, z, G(27, z), 26, -PI / 2); mast(-46, z, G(-46, z), 26, PI / 2); }
}

if (isMain(import.meta.url)) {
  const { xzToLatLon } = await import('./lib/heritage-park-kit.mjs');
  const [lat, lon] = xzToLatLon(150065.3, -10488), g0 = ground(lat, lon, 470, BASE), G = (x, z) => g0(x * C + z * S, -x * S + z * C);
  const root = painted(23, [.62, .7, .74]), b = frame(root, 0, LIFT, 0);
  console.log(lat.toFixed(6), lon.toFixed(6), 'ground', G(0, 0) + BASE);
  const Y = slopes(b, G), under = (x, z) => min(G(x, z), Y(x, z));
  const P = ramp(b, HILLS[0], under, true), Q = ramp(b, HILLS[1], under, false);
  tower(b, G, P.at(-1));
  // Small start house of the normal hill
  const q = Q.at(-1), gx = G(-20, q[0] - 4); block(b, -20, gx - 3, q[0] - 3.4, 6.4, q[1] - gx + 2, 5.4, '#c2c8c8'); block(b, -20, q[1] - 1, q[0] - 3.4, 7.6, 3.6, 6.4, '#d9dddd'); b.pushQuad(2, ...[[-23.2, .3], [-16.8, .3], [-16.8, 1.9], [-23.2, 1.9]].reverse().map(([x, y]) => [x, q[1] + y, q[0] - 6.65]), '#b4c0bf'); block(b, -20, q[1] + 2.6, q[0] - 3.4, 8.6, .4, 7.4, '#7f8a8f', 0, { bottom: true });
  slab(b, -54, 177, G(-54, 177), 14, 8, 4); slab(b, 27, 180, G(27, 180), 11, 6, 2);
  stadium(b, G);
  await save(root, 'pyeongchang-alpensia-skijump');
}
