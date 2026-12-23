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
const FLOOR = -48.2;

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

function tower(b, G, top) { // tapered concrete shaft, flat disc lounge, notched head, blue start house
  const g = G(0, -4) - 5, wall = '#dfe1de', dark = '#4a565d', [z0, y0] = top, Z = -4, disc = y0 + 13, head = disc + 17;
  const half = y => { const t = clamp((y - g) / (head - g)); return [6 - 1.5 * t, 3.6 - .9 * t]; };
  const face = (y, yy, col, k = 1) => { const [w, d] = half(y), [u, e] = half(yy), A = [[-w, d], [w, d], [w, -d], [-w, -d]], B = [[-u, e], [u, e], [u, -e], [-u, -e]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.pushQuad(0, [A[i][0], y, Z + A[i][1]], [A[j][0], y, Z + A[j][1]], [B[j][0], yy, Z + B[j][1]], [B[i][0], yy, Z + B[i][1]], tint(col, k * (i % 2 ? .93 : 1))); } };
  for (let y = g, k = 0; y < head - 5; k++) { const n = min(head - 5, y + 4.5); face(y, n - .1, wall, .96 + .05 * (k % 2)); face(n - .1, n, '#9aa09d'); y = n; }
  { const [w, d] = half(head - 5); b.pushQuad(0, [-w, head - 5, Z + d], [w, head - 5, Z + d], [w, head - 5, Z - d], [-w, head - 5, Z - d], '#9aa09d');
    for (const s of [-1, 1]) block(b, s * (w - .7), head - 5, Z, 1.4, 5, 2 * d, wall); block(b, 0, head - 1.2, Z, 2 * w, 1.2, 2 * d, wall, 0, { bottom: true }); }
  // Slit windows up the front, lit at night
  for (let y = g + 9; y < disc - 5; y += 6) { const d = half(y)[1]; b.pushQuad(2, [-.45, y, Z + d + .04], [.45, y, Z + d + .04], [.45, y + 2.6, Z + d + .02], [-.45, y + 2.6, Z + d + .02], '#8fa3aa'); }
  // Disc: shallow dished soffit with ribs, thin rim, glazed ring, low roof
  const n = 40, cz = -2; lathe(b, 0, cz, [[disc - 4.6, 4.6], [disc - 3.6, 9], [disc - 1.2, 17.6], [disc - .4, 18.4], [disc + .5, 18.4], [disc + .9, 17.6]], '#d3d6d2', n, { smooth: false });
  for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI; bar(b, [cos(a) * 6, disc - 4.3, cz + sin(a) * 6], [cos(a) * 17.4, disc - 1.35, cz + sin(a) * 17.4], .16, '#aeb3b0'); }
  for (let i = 0; i < n; i++) { const P = (k, r, y) => [cos(k / n * 2 * PI) * r, y, cz + sin(k / n * 2 * PI) * r]; b.pushQuad(i % 5 ? 2 : 0, P(i + 1, 16.4, disc + .9), P(i, 16.4, disc + .9), P(i, 16, disc + 3.5), P(i + 1, 16, disc + 3.5), i % 5 ? '#7f98a0' : dark); }
  lathe(b, 0, cz, [[disc + .9, 17.6], [disc + .95, 16.4]], '#a4aaa7', n, { smooth: false });
  lathe(b, 0, cz, [[disc + 3.5, 17.2], [disc + 3.9, 17.2], [disc + 4.7, 9], [disc + 4.8, 4]], '#e6e7e3', n, { smooth: false });
  lathe(b, 0, Z, [[g - 3, 9], [g + 3.2, 9], [g + 3.5, 8.6], [g + 3.5, 1]], '#b5b4ac', 16, { smooth: false });
  // Blue start house between the shaft and the top of the inrun, small one on the other side
  const X = HILLS[0].x; for (const [x, z, w, d] of [[X + 1.5, z0 - 3.4, 8.6, 6.4], [-6.4, Z, 5, 5]]) { const y = y0 - 1.6; block(b, x, y, z, w, 5.2, d, '#2f7ac8', 0, { bottom: true }); block(b, x, y + 5.2, z, w + .5, .3, d + .5, '#d5d9d8', 0, { bottom: true });
    b.pushQuad(2, [x - w * .38, y + 2.4, z + d / 2 + .04], [x + w * .38, y + 2.4, z + d / 2 + .04], [x + w * .38, y + 4.1, z + d / 2 + .04], [x - w * .38, y + 4.1, z + d / 2 + .04], '#8fb0bd'); }
  bar(b, [0, head, Z], [0, head + 4, Z], .08, '#b54a35');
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
  const mat = hexToLinear('#6d9487'), grass = hexToLinear('#7d9450'), knoll = hexToLinear('#8d9a58');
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

// Football pitch on the outrun with three straight stands: a bowed one on the west side, one at the far end,
// and the main stand on the east side below a leaf shaped roof over a blue two storey building.
function stadium(b, G) {
  const y = FLOOR, quad = (p, q, r, s, col, bk = 0) => { const n = (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]); b.pushQuad(bk, ...(n >= 0 ? [p, q, r, s] : [s, r, q, p]), col); };
  const L2 = (a, c, t) => [lerp(a[0], c[0], t), lerp(a[1], c[1], t)], lerp = (a, c, t) => a + (c - a) * t, V = (p, h) => [p[0], h, p[1]];
  for (let i = 0; i < 13; i++) { const z = 300 + i * 10; quad([-59, y, z], [43, y, z], [43, y, z + 10], [-59, y, z + 10], i % 2 ? '#6f8f46' : '#7c9c4e'); }
  for (const [x0, x1, z0, z1] of [[-52, 36, 306, 306.3], [-52, 36, 424, 424.3], [-52, -51.7, 306, 424], [35.7, 36, 306, 424], [-52, 36, 365, 365.3]]) quad([x0, y + .07, z0], [x1, y + .07, z0], [x1, y + .07, z1], [x0, y + .07, z1], '#dfe5da');
  // Outer ground: retaining bank down to the real terrain
  const rim = [[52, 296], [62, 328], [68, 365], [65, 400], [55, 436], [44, 452], [-62, 449], [-82, 440], [-104, 404], [-108, 366], [-104, 330], [-88, 310], [-64, 296]], inn = [[43, 299], [43, 330], [44, 365], [44, 400], [43, 430], [42, 431], [-59, 431], [-60, 430], [-60, 404], [-60, 366], [-60, 330], [-60, 312], [-59, 299]];
  rim.forEach((p, i) => { const q = rim[i + 1], u = inn[i], w = inn[i + 1]; if (!q) return; quad(V(u, y - .05), V(w, y - .05), V(q, y - .05), V(p, y - .05), '#a5a39a'); const o = v => [-8 + (v[0] + 8) * 1.09, 370 + (v[1] - 370) * 1.09], P = o(p), Q = o(q);
    b.pushQuad(0, V(q, y - .05), V(p, y - .05), V(P, min(y - 1, G(...P) - 2)), V(Q, min(y - 1, G(...Q) - 2)), '#8c8c74'); });
  // Seating: inner and outer edge lists, rows rise outward
  const stand = (inner, outer, rows, rise, cols) => { const m = inner.length - 1;
    for (let i = 0; i < m; i++) { for (let r = 0; r < rows; r++) { const a = L2(inner[i], outer[i], r / rows), c = L2(inner[i + 1], outer[i + 1], r / rows), d = L2(inner[i], outer[i], (r + 1) / rows), e = L2(inner[i + 1], outer[i + 1], (r + 1) / rows), h = y + .6 + r * rise;
        const col = cols[(i * 5 + r) % 7 === 0 ? 1 : 0]; const f = [V(c, h - rise), V(a, h - rise), V(a, h), V(c, h)]; b.pushQuad(0, ...f, tint(col, .72)); quad(V(a, h), V(c, h), V(e, h), V(d, h), tint(col, .94 + .08 * (r % 2))); }
      const a = outer[i], c = outer[i + 1], h = y + .6 + rows * rise; b.pushQuad(0, V(a, y - 1), V(c, y - 1), V(c, h + .9), V(a, h + .9), i % 2 ? '#bcc0bd' : '#cbcecb'); b.pushQuad(0, V(c, h - rise), V(a, h - rise), V(a, h + .9), V(c, h + .9), '#aab0b0'); }
    for (const [i, s] of [[0, 1], [m, -1]]) { const a = inner[i], c = outer[i], h = y + .6 + rows * rise; b.pushTri(0, ...(s > 0 ? [V(a, y - .1), V(c, y - .1), V(c, h)] : [V(c, y - .1), V(a, y - .1), V(c, h)]), '#a9adab'); } };
  const cut = (P, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n * (P.length - 1), k = min(P.length - 2, Math.floor(t)); return L2(P[k], P[k + 1], t - k); });
  stand(cut([[42.4, 306], [43.6, 343], [44.5, 367], [43.7, 398], [42.7, 428]], 8), cut([[46.5, 303], [59, 328], [65, 365], [62, 400], [51.5, 431]], 8), 8, .62, ['#a9c3d4', '#c9d8e0']);
  stand(cut([[40, 431], [-59, 431]], 7), cut([[42, 449], [-60, 447]], 7), 8, .62, ['#c9a8a8', '#dccfcd']);
  stand(cut([[-59, 428], [-59, 315]], 8), cut([[-72, 428], [-78, 320]], 8), 7, .7, ['#7f97a8', '#c3ccd0']);
  // Main building: curved, blue shingle floor over a glazed concrete base
  const N = 14, line = k => Array.from({ length: N + 1 }, (_, i) => { const t = i / N, bow = sin(t * PI); return [-86 - 5 * t - k * bow - 1, 326 + t * 76]; }), front = line(-6), back = line(9), F = y + 5.6, R = y + 13.5;
  for (let i = 0; i < N; i++) { const a = back[i], c = back[i + 1], p = front[i], q = front[i + 1], w = (h0, h1, col, u, v, bk = 0, o = 0) => b.pushQuad(bk, V([v[0] - o, v[1]], h0), V([u[0] - o, u[1]], h0), V([u[0] - o, u[1]], h1), V([v[0] - o, v[1]], h1), col);
    w(G(a[0], a[1]) - 2, F, i % 3 ? '#cfcac0' : '#b98a4e', c, a); w(F, R, i % 2 ? '#2f66c4' : '#3872d2', c, a); w(F + 2.6, F + 5, i % 5 ? '#93aab5' : '#2f66c4', c, a, i % 5 ? 2 : 0, .06); w(F - .3, F + .3, '#e4e4de', c, a, 0, .5);
    b.pushQuad(0, V(p, F), V(q, F), V(q, R), V(p, R), '#c8ccca'); b.pushQuad(2, V([p[0] + .05, p[1]], F + 2), V([q[0] + .05, q[1]], F + 2), V([q[0] + .05, q[1]], F + 4.6), V([p[0] + .05, p[1]], F + 4.6), '#9fb4bc'); }
  for (const [i, s] of [[0, -1], [N, 1]]) { const a = front[i], c = back[i]; b.pushQuad(0, ...(s < 0 ? [V(c, y - 6), V(a, y - 6), V(a, R), V(c, R)] : [V(a, y - 6), V(c, y - 6), V(c, R), V(a, R)]), '#2f66c4'); }
  // Leaf roof
  const T = 16, edge = side => Array.from({ length: T + 1 }, (_, i) => { const t = i / T, k = sin(t * PI) ** .85; return [lerp(-87, -91, t) + side * k * (side > 0 ? 12 : 12.5), 319 + t * 89, R + 2.2 + side * k * 2.2 + 1.4 * k]; }), A = edge(1), B = edge(-1);
  for (let i = 0; i < T; i++) { const v = (p, k) => [p[0], p[2] + k, p[1]], [a, c, d, e] = [A[i], A[i + 1], B[i + 1], B[i]];
    b.pushQuad(0, v(e, 0), v(d, 0), v(c, 0), v(a, 0), i % 2 ? '#eceae4' : '#e2e1db'); b.pushQuad(0, v(a, -.9), v(c, -.9), v(d, -.9), v(e, -.9), '#8d9698'); b.pushQuad(0, v(c, -.9), v(a, -.9), v(a, 0), v(c, 0), '#f1f0eb'); b.pushQuad(0, v(e, -.9), v(d, -.9), v(d, 0), v(e, 0), '#f1f0eb');
    if (i % 3 === 1) bar(b, [a[0] * .5 + d[0] * .5, R, (a[1] + d[1]) / 2], [a[0], a[2] - .9, a[1]], .16, '#7e888b'); }
  // Lighting masts where the satellite shows them
  const mast = (x, z, h, ry) => { const g = max(y - 4, G(x, z)); lathe(b, x, z, [[g - 3, .55], [g + h, .24]], '#aab1b3', 6, { smooth: true }); const f = frame(b, x, g + h, z, ry); block(f, 0, -.6, 0, 4.6, 2.8, .3, '#767f83', 0, { bottom: true }); for (let i = 0; i < 4; i++) f.pushQuad(2, ...[[0, 0], [.85, 0], [.85, 2.1], [0, 2.1]].map(([u, v]) => [-2.05 + i * 1.08 + u, -.3 + v, .17]), '#e9e6d6'); };
  for (const [x, z, s] of [[66, 390, 1], [57, 414, 1], [77, 326, 1], [66, 283, 1], [-66, 228, -1], [-74, 280, -1], [-66, 436, -1]]) mast(x, z, 34, s > 0 ? -PI / 2 : PI / 2);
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
  const q = Q.at(-1), gx = G(-20, q[0] - 4); block(b, -20, gx - 3, q[0] - 3.4, 6.4, q[1] - gx + 2, 5.4, '#c2c8c8'); block(b, -20, q[1] - 1, q[0] - 3.4, 7.6, 3.6, 6.4, '#d9dddd'); block(b, -23.4, gx - 3, q[0] - 3.4, .5, q[1] - gx, 3.4, '#2f7ac8'); b.pushQuad(2, ...[[-23.2, .3], [-16.8, .3], [-16.8, 1.9], [-23.2, 1.9]].reverse().map(([x, y]) => [x, q[1] + y, q[0] - 6.65]), '#b4c0bf'); block(b, -20, q[1] + 2.6, q[0] - 3.4, 8.6, .4, 7.4, '#7f8a8f', 0, { bottom: true });
  slab(b, -54, 177, G(-54, 177), 14, 8, 4); slab(b, 27, 180, G(27, 180), 11, 6, 2);
  stadium(b, G);
  await save(root, 'pyeongchang-alpensia-skijump');
}
