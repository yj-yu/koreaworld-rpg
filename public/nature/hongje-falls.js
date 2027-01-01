// The artificial waterfall of Hongjecheon at the foot of Ansan (Hongje falls, Seodaemun-gu, 2011): 25 m high, 60 m wide (Korea Tourism Organization).
//   One mesh, one draw call, no shadow pass, seen within 260 m: the rock face, vines, the wooded shoulder behind it, and trees made of leaf cards.
//   The picture on it is drawn here once (640 x 576, about 2 MB with its smaller copies): dark fractured rock, wet and nearly black beside the falls;
//   white strands that fall in spring, summer and autumn; bulging curtains of ice with icicles in winter. Nothing is taken from a photograph.
//   Order, height and course of the falls, the buttress in the middle and the vines follow published views of the place by eye, so their
//   metres are ESTIMATES, as are the depth of the rock, the trees and all of the ice. Water runs in every month but December to February (estimate).
import { hash, mix } from './kit.js';
const { max, min, floor, abs, hypot, sin, cos, PI, exp, round } = Math;
export const Y0 = 27.4, AT = [-3551, -1624], SEEN = 260, LIMIT = 5100;
const PW = 640, PH = 448, CELL = 128, TH = PH + CELL, TOP = PH - 14; // the last rows repeat the crest, so that the smaller copies do not mix it with the leaves
const FOOT = [[-3570, -1591], [-3563.5, -1602], [-3557.5, -1612], [-3553, -1623], [-3549, -1634], [-3547.5, -1646], [-3547, -1652]], CREST = [[0, 15], [6, 17], [12, 19], [18, 22], [26, 24.5], [34, 25], [45, 25.6], [49, 22], [54, 15], [60, 6]];
// the falls from top to foot: [u, height, half width]; thin: a veil of single threads over the bare cliff. u: metres along the foot, 0 downstream
const RUNS = [
  { p: [[44.7, 25.3, .5], [43.7, 22, .7], [44.9, 18.3, .8], [44, 13.6, .6], [44.2, 8.3, .8], [45.6, -1, 1.5]] }, { p: [[41.4, 22.5, .5], [40.8, 20, .7], [41.7, 16, .4], [42, 9.6, .5], [39, -1, .9]] },
  { p: [[38, 18.4, .3], [37.4, 15, .35], [36.7, 13, .3], [39, 8.3, .3]] }, { p: [[28.9, 22, .7], [28.6, 13.7, .7], [25, 8.3, .9], [21.4, -1, 1.7]] }, { p: [[27.4, 21.6, 4.6], [27, 9, 4.6]], thin: 1 },
  { p: [[21.4, 18.4, .5], [20.6, 13, .7], [20.2, 7, .7], [18.8, -1, 1.3]] }, { p: [[14.2, 11.5, .6], [15.2, 7, 1], [14.8, -1, 1.5]] }];
const SEEP = [[[41.6, 23.6, 2.6], [40.6, 14, 3.4], [41.5, 2, 2.6]], [[36.8, 21, 1.5], [37, 9, 2]], [[24.5, 15, 2.4], [23, 3, 2.6]], [[17.6, 14, 1.2], [17, -1, 1.6]], [[32.4, 10, 1.4], [31.6, -1, 1.8]]].map(p => ({ p, thin: 1 })); // where only winter shows, by its ice, that water seeps out (all estimated)
const VINES = [[38.6, 19, 2.6, 2], [39, 13.7, 2, 2.6], [34.8, 5, 4, 3.4], [23.6, 18.4, 2.4, 2.8], [32.5, 17.5, 1.6, 4], [10, 7, 3.4, 5], [17.4, 9, 1.2, 4], [50, 6, 4, 7]];
export const lerp = (T, u) => { let i = 1; while (i < T.length - 1 && T[i][0] < u) i++; const a = T[i - 1], b = T[i], t = max(0, min(1, (u - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * t; };
const sm = (a, b, t) => { t = max(0, min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
const vn = (x, y, s) => { const i = floor(x), j = floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v; };
const FL = [0]; for (let i = 1; i < FOOT.length; i++) FL.push(FL[i - 1] + hypot(FOOT[i][0] - FOOT[i - 1][0], FOOT[i][1] - FOOT[i - 1][1]));
const line = u => { u *= FL.at(-1) / 60; let i = 1; while (i < FL.length - 1 && FL[i] < u) i++; const a = FOOT[i - 1], b = FOOT[i], t = (u - FL[i - 1]) / (FL[i] - FL[i - 1]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
/** u metres along the foot, d metres into the hill, y above the water -> world */
export const world = (u, d, y) => { const p = line(u), a = line(max(0, u - 4)), b = line(min(60, u + 4)), l = hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / l * d, Y0 + y, p[1] + (b[0] - a[0]) / l * d]; };
// middle and half width of a fall at a height, or null where it does not run
const run = (r, h) => { const P = r.p; if (h > P[0][1] || h < P.at(-1)[1]) return null; let i = 1; while (P[i][1] > h) i++; const a = P[i - 1], b = P[i], z = P[i - 2] || a, y = P[i + 1] || b, t = (a[1] - h) / (a[1] - b[1]), q = (k, A = a[k], B = b[k], m = (B - z[k]) / 2, n = (y[k] - A) / 2) => A + t * (m + t * (3 * (B - A) - 2 * m - n + t * (2 * (A - B) + m + n))); return [q(0) + (vn(h * .35, P[0][0] * 3, 31) - .5) * .7 + (vn(h * 1.5, P[0][0] * 3, 30) - .5) * .16, max(.25, q(2))]; };
const vines = (u, h) => { let m = 0; for (const [a, b, c, d] of VINES) m = max(m, 1 - hypot((u - a) / c, (h - b) / d) * .8 + (vn(u * .8, h * .8, 41) - .5) * .7); const T = lerp(CREST, u); return max(m, sm(46.5, 50, u) * .9, sm(11.5, 8, u) * .8, .9 * sm(T - 3.2, T - .6, h + (vn(u * .5, 3, 42) - .5) * 3)); };
// how much ice hangs at a point of the wall
const frost = (u, h) => { let m = 0; for (const r of [...RUNS, ...SEEP]) { const q = run(r, h); if (!q) continue; const w = q[1] * (r.thin ? 1 : 1.35) + (r.thin ? 0 : .75), x = abs(u - q[0]) / w + (vn(u * .9, h * .3, 57) - .5) * 1.1 + (vn(u * 3.7, h * .34, 52) - .5) * .55; m = max(m, sm(1.12, .62, x) * sm(0, 1.6, r.p[0][1] + .6 - h - 1.6 * vn(u * .9, 1, 53)) * (r.p.at(-1)[1] < 0 ? 1 : sm(0, .8, h - r.p.at(-1)[1] - 4.5 * vn(u * 1.9, 2, 54)))); } return m; };
/** depth of the face at a height */
export function depth(u, h, ice) {
  const T = lerp(CREST, u), p = (h + 2.6 * vn(u / 4.5, h / 9, 1)) / 4.4, f = p - floor(p), step = (sm(.62, 1, f) - f) * 1.25;
  let d = 1.1 + max(0, h) * .3 + step - 3.4 * (vn(u / 7, h / 13, 2) - .5) - 1.5 * (vn(u / 2.7, h / 3.4, 3) - .5) - 2.8 * exp(-(((u - 28 - (h - 5) * .25) / 4.6) ** 2)) * sm(13.5, 7.5, h) + 1.5 * sm(20.5, 23, u) * sm(33.5, 31.5, u) * sm(10, 13, h);
  d -= .8 * sm(.15, .7, vines(u, h)); if (h > T - 2) d += (h - T + 2) ** 2 * .3;
  if (ice) { const m = frost(u, h); if (m > 0) d -= m * (.65 * step - .9 * (vn(u / 2.7, h / 3.4, 3) - .5) + .3 + .55 * vn(u * .9, h * .7, 61) + .35 * vn(u * 1.7, h * .3, 62) + 1 * exp(-max(0, h) / 2.6)); }
  return d;
}
// how far the shoulder reaches back: short of the foot path behind it and of the small house and stairs at the downstream end (OpenStreetMap)
const reach = u => 6 + 20 * sm(2, 17, u) - 10 * sm(35, 47, u);
/** the shoulder behind the crest: height at k metres behind it, down to the ground g(k) */
const back = (u, k, g) => { const T = lerp(CREST, u); k *= 26 / reach(u); return max(g + .12, (T + .9 * sm(0, 5, k)) * (1 - sm(5, 25, k)) + (g - .6) * sm(5, 25, k)); };
/** what stops a walker at u: middles [x, z, top] from the foot to where the shoulder meets the ground */
export const solidRow = (u, H) => { const T = lerp(CREST, u), d0 = depth(u, T, false), o = []; for (let d = depth(u, 1, false) + 1.2; d < d0 + reach(u) - 2; d += 2.4) { const p = world(u, d, 0), g = H(p[0], p[2]) - Y0; let y; if (d >= d0) y = back(u, d - d0, g) + .1; else { y = T; while (y > .5 && depth(u, y, false) > d) y -= .5; } if (y > g + .9) o.push([p[0], p[2], Y0 + y]); } return o; };
const TREES = Array.from({ length: 36 }, (_, i) => { const q = j => hash(i, j, 80), row = i % 3, u = 1.5 + i * 1.62 + (q(1) - .5) * 1.4, wet = RUNS.some(r => r.p[0][1] > lerp(CREST, u) - 4 && abs(r.p[0][0] - u) < r.p[0][2] + 1.6); return [u, row === 0 ? (wet ? 1.8 : -1.2 - q(2) * 1.6) : row * 2.6 + q(2) * 2, (row ? 8.5 : 6) + q(3) * 3.6, q(4) < .55 ? 1 : 0]; }); // [u, metres behind the crest (below 0: down the face), height, 1 pine]
const ROWS = 25, COLS = 62, BACK = [1.2, 3.4, 7, 12, 18, 26];
/** All corners. aFall: place in the picture, kind (0 wall, .33 ground, .66 leaves, 1 bark) and shade */
export function* shape(H, ice, bare) {
  const P = [], N = [], F = [], I = [], g = [], put = (p, n, f) => { P.push(...p); N.push(...n); F.push(...f); return P.length / 3 - 1; };
  for (let i = 0; i <= COLS; i++) {
    const u = i - 1, uu = max(0, min(60, u)), end = i === 0 || i === COLS ? 5 : 0, T = lerp(CREST, uu), c = [];
    for (let r = 0; r <= ROWS; r++) { const t = r / ROWS, h = -1.2 + (T + 1.2) * t; c.push(world(u, depth(uu, h, ice) + end, h - (end ? T * .3 : 0))); }
    const d0 = depth(uu, T, ice) + end; for (const k0 of BACK) { const k = k0 * reach(uu) / 26, p = world(u, d0 + k, 0), y = back(uu, k, H(p[0], p[2]) - Y0) - (end ? 1.5 : 0); c.push([p[0], Y0 + (k0 > 25 ? H(p[0], p[2]) - Y0 - .7 : y + (vn(u * .4, k * .3, 71) - .5) * 1.2 * sm(0, 3, k)), p[2]]); }
    g.push(c); if (i % 4 === 3) yield;
  }
  const R = g[0].length;
  for (let i = 0; i <= COLS; i++) { for (let r = 0; r < R; r++) {
    const a = g[max(0, i - 1)][r], b = g[min(COLS, i + 1)][r], c = g[i][max(0, r - 1)], d = g[i][min(R - 1, r + 1)], x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], n = [y[1] * x[2] - y[2] * x[1], y[2] * x[0] - y[0] * x[2], y[0] * x[1] - y[1] * x[0]], l = hypot(...n) || 1, u = max(0, min(60, i - 1)); // outwards: over the water and up
    const wall = r <= ROWS; put(g[i][r], n.map(v => v / l), wall ? [((i === 0 ? 5 : i === COLS ? 55 : u) / 60 * (PW - 2) + 1) / PW, (r / ROWS * TOP + 1) / TH, 0, 1] : [(u / 60 * (PW - 2) + 1) / PW, (TOP + 1) / TH, .33, .9]);
  } if (i % 8 === 7) yield; }
  for (let i = 0; i < COLS; i++) for (let r = 0; r + 1 < R; r++) { const a = i * R + r, b = a + R; const q = (e, f) => hypot(P[e * 3] - P[f * 3], P[e * 3 + 1] - P[f * 3 + 1], P[e * 3 + 2] - P[f * 3 + 2]); q(b, a + 1) < q(a, b + 1) ? I.push(a, a + 1, b, b, a + 1, b + 1) : I.push(a, a + 1, b + 1, a, b + 1, b); }
  // leaf cards: cell of the lower strip, middle, size, turn, tilt; lit like a ball round o
  const card = (cell, m, w, h, yaw, tilt, o, sh) => { const x = [cos(yaw), 0, -sin(yaw)], y = [sin(yaw) * sin(tilt), cos(tilt), cos(yaw) * sin(tilt)], q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const p = [0, 1, 2].map(k => m[k] + x[k] * a * w / 2 + y[k] * b * h / 2), n = [p[0] - o[0], p[1] - o[1] + 1.2, p[2] - o[2]], l = hypot(...n) || 1; return put(p, n.map(v => v / l), [(cell * CELL + 2 + (a + 1) / 2 * (CELL - 4)) / PW, (PH + 2 + (b + 1) / 2 * (CELL - 4)) / TH, .66, sh * (.86 + .14 * b)]); }); I.push(q[0], q[1], q[2], q[0], q[2], q[3]); };
  const stem = (a, b, r) => { const o = []; for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) { const t = i * PI / 2, p = k ? b : a, s = r * (k ? .5 : 1), n = [cos(t), 0, sin(t)]; o.push(put([p[0] + n[0] * s, p[1], p[2] + n[2] * s], n, [0, 0, 1, .8 + .3 * k])); } for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; I.push(o[i], o[i + 4], o[j], o[j], o[i + 4], o[j + 4]); } };
  const top = (u, k) => { const T = lerp(CREST, u); if (k < 0) { const h = max(.6, T + k * 1.5); return world(u, depth(u, h, 0) + .4, h); } const d = depth(u, T, ice), p = world(u, d + k, 0); return [p[0], Y0 + back(u, k, H(p[0], p[2]) - Y0), p[2]]; };
  for (const [i, [u, k, h, pine]] of TREES.entries()) {
    const q = j => hash(i, j, 81), b = top(u, k), t = [b[0] + (q(1) - .7) * h * .16, b[1] + h * .72, b[2] + (q(2) - .5) * h * .2], leafy = pine || !bare, n = pine ? 8 : 9; b[1] -= .5; stem(b, t, h * .022 + .03);
    for (let j = 0; j < n; j++) { const a = j * 2.4 + q(3), f = j / (n - 1), l = h * (pine ? .23 : .2) * (1 - f * .75), y = b[1] + h * ((pine ? .36 : .3) + f * (pine ? .6 : .6)), s = h * (pine ? .45 : .5) * (1 - f * .25) * (.85 + q(10 + j) * .3), o = [t[0], b[1] + h * .6, t[2]]; card(leafy ? (pine ? 0 : 1) : 4, [t[0] + sin(a) * l, y, t[2] + cos(a) * l], s * 1.15, s * (pine ? .72 : .95), a + (q(20 + j) - .5), pine ? -.5 : -.25, o, .78 + .3 * f + q(30 + j) * .12); }
    if (i % 3 === 2) yield;
  }
  // brush: tufts on the ledges, along the crest and at the foot; vines are drawn in the picture and only fringed here
  for (let i = 0, n = 0; i < 500 && n < 150; i++) { const q = j => hash(i, j, 91), u = 1 + q(0) * 58, T = lerp(CREST, u), h = .6 + q(1) * (T - .4), m = vines(u, h); if (m < .3 || (ice ? frost(u, h) > .2 : RUNS.some(r => { const w = !r.thin && run(r, h); return w && abs(w[0] - u) < w[1] + .7; }))) continue; const s = (1 + q(2) * 1.5) * (bare ? .8 : 1), p = world(u, depth(u, h, 0) - .15, h), o = world(u, depth(u, h, 0) + 1.5, h - .5); card(bare ? 2 : 1, p, s * 1.3, s, 4.3 + (q(3) - .5) * 1.6 + PI * (n & 1), .3, o, .8 + q(4) * .3); n++; if (n % 16 === 0) yield; }
  if (!ice) for (const r of RUNS) if (r.p.at(-1)[1] < 0) { const [u, w] = run(r, 0); for (let j = 0; j < 3; j++) { const p = world(u + (j - 1) * w * .8, depth(u, 0, 0) - .5 - hash(j, u | 0, 5) * .5, .32); card(4, p, w * 1.5, .9, 4.5 + (j - 1) * .5, -.5, [p[0], p[1] - 3, p[2]], 1.05); } }
  return { p: new Float32Array(P), n: new Float32Array(N), f: new Float32Array(F), i: new Uint16Array(I) };
}
/** The picture: colour (sRGB) and relief in the fourth channel; below row PH the wall from its foot up, above it five cells of leaves with their cover: pine, broad leaves, dry brush, ground, and twigs (winter) or spray */
export function* paint(ice, bare) {
  const o = new Uint8Array(PW * TH * 4), set = (q, c, a) => { for (let k = 0; k < 3; k++) o[q + k] = 255 * max(0, min(1, c[k])); o[q + 3] = 255 * max(0, min(1, a)); };
  const VG = bare ? [.47, .425, .335] : [.30, .365, .16], VD = bare ? [.265, .24, .195] : [.095, .145, .055];
  for (let y = 0; y < PH; y++) {
    const t = max(0, y - 1) / TOP; let sl = null;
    for (let x = 0; x < PW; x++) {
      const u = max(0, x - 1) / (PW - 2) * 60, T = lerp(CREST, u), h = -1.2 + (T + 1.2) * min(1, t);
      if (x % 8 === 0) sl = (depth(u + .4, h + .55, 0) - depth(u + .4, h - .55, 0)) / 1.1; // ledge > .7, overhang < .1
      // broken blocks: two sizes of leaning cells, each with its own tone and tilt
      let rel = 0, tone = 0, crack = 1; const wx = (vn(u * .7, h * .7, 11) - .5) * 1.4, wy = (vn(u * .7 + 9, h * .7, 12) - .5) * 1.4;
      for (const [k, sx, sy] of [[0, .62, .42], [1, 1.7, 1.25]]) { const a = (u + wx + h * .16) * sx, b = (h + wy - u * .12) * sy, ci = floor(a), cj = floor(b); let d1 = 9, d2 = 9, id = 0, ia = 0, ib = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const e = a - ci - i - hash(ci + i, cj + j, 13 + k), f = b - cj - j - hash(ci + i, cj + j, 15 + k), l = e * e + f * f; if (l < d1) { d2 = d1; d1 = l; id = hash(ci + i, cj + j, 17 + k); ia = e; ib = f; } else if (l < d2) d2 = l; } const w = Math.sqrt(d2) - Math.sqrt(d1), s = k ? .4 : .6; crack = min(crack, 1 - (k ? .4 : .62) * sm(k ? .07 : .045, 0, w) * sm(.3, .62, vn(u * .55 + k * 7, h * .5, 10))); tone += ((id - .5) + ia * (id - .5) * .8 + ib * .5) * s; rel += s * (.5 + (ia * (id - .5) + ib * ((id * 7.3 % 1) - .65)) * 1.9); }
      const g1 = vn(u * 6.5, h * 6.5, 18), g2 = vn(u * 2.1, h * 1.6, 19), g3 = vn(u * .33, h * .28, 20); const bed = vn(u * .35 + 3, h * 2.3 + u * .22, 44), rib = vn(u * 2.4 + h * .35, h * .45, 45); crack *= 1 - .5 * sm(.1, 0, abs(bed - .5)) * sm(.4, .7, vn(u * .4, h * .6, 46)) - .45 * sm(.09, 0, abs(rib - .5)) * sm(.45, .7, vn(u * .5 + 4, h * .4, 47)); rel = rel * .75 + .2 * (bed - .5) + .2 * (rib - .5) + .16 * g1 + .12 * g2 - .22 * (1 - crack);
      let c = mix([.30, .283, .26], [.60, .565, .505], max(0, min(1, .45 + tone * .8 + (g2 - .5) * .35 + (g3 - .5) * .8))); c = mix(c, [.42, .33, .235], .45 * sm(.55, .85, vn(u * .8, h * .5, 21))); // rust and earth in it
      let wet = 0, water = 0, foam = 0;
      for (const r of RUNS) { const q = run(r, h); if (!q) continue; const e = u - q[0], brk = sm(.25, .8, sl), x1 = abs(e) / (q[1] * (ice || r.thin ? 1 : .8 + .3 * brk + .5 * vn(h * .4, q[1], 48))); wet = max(wet, r.thin ? .85 * sm(1.1, .8, x1) : sm(q[1] + 1.9, q[1] + .2, abs(e) + (vn(u, h * .3, 22) - .5) * 1.6)); if (ice) continue;
        const s = .5 * vn(e * 4.2 + 50, h * .3 + q[0], 23) + .3 * vn(e * 10 + 50, h * .55, 24) + .2 * vn(e * 21 + 90, h * 1.4, 25), m = r.thin ? .8 * sm(1.05, .7, x1) * sm(.61, .74, s) * sm(.35, .6, vn(u * .8, h * .12, 26)) : sm(1.15, .75, x1 + (vn(h * .9, q[0], 27) - .5) * .5) * sm(.41, .6, s + .15 * (1 - x1) + .1 * brk + .07 * sm(3, 0, h)) * sm(0, .5, r.p[0][1] - h); if (m > water) { water = m; foam = s; } }
      c = mix(c, mix([.12, .118, .112], c.map(v => v * .5), .5), .88 * wet); c = c.map(v => v * (.42 + .58 * crack) * (.72 + .5 * g1 * .5 + .16 * g2) * (.62 + .38 * sm(-.12, .32, sl)) * (.55 + .45 * sm(-.3, 1.4, h)));
      // moss, dry grass and vines
      const vm = vines(u, h) + .5 * sm(.55, 1.1, sl) + (g2 - .5) * .35 + (g1 - .5) * .3, veg = sm(.38, .56, vm) * (1 - .8 * sm(.2, .7, wet) * sm(.9, .5, vm)); if (veg > 0) { const l1 = vn(u * 9, h * 9, 28), l2 = vn(u * 2.6, h * 2.6, 29), l3 = vn(u * .75 + 5, h * .75, 39), l = .42 * l1 + .33 * l2 + .25 * l3; c = mix(c, mix(VD, VG, sm(.28, .7, l)).map((v, k) => v * (.62 + .5 * l3 + .2 * g3) + (k ? 0 : .05 * (g2 - .5))), veg); rel = rel * (1 - veg) + veg * (.2 + .9 * l); }
      if (water > 0) { c = mix(c, mix([.50, .57, .58], [.95, .97, .97], sm(.36, .62, foam + .12 * sm(.3, .8, sl))), water); rel = rel * (1 - water) + water * (.35 + .4 * foam); }
      if (ice) {
        let m = frost(u, h); if (m > 0) { const bend = vn(u * .45, h * .3, 32) * 2.2, a = vn(u * 1.5 + bend, h * .2, 33), b = vn(u * 4.6 + bend * 2, h * .3, 34), e = vn(u * 12 + bend * 3, h * .55, 35), k = vn(u * 1.3, h * 1.5, 36), l = vn(u * 3.4, h * 3.6, 37), under = sm(.2, -.1, sl); // under an edge the curtain breaks up into icicles
          const f = .22 * a + .19 * b + .1 * e + .29 * k + .2 * l; m = sm(.3, .62, m + (b - .5) * .5 + (e - .5) * .25 - under * .45 * sm(.62, .3, b * .7 + e * .3)); const thin = 1 - m;
          let q = mix([.52, .635, .69], [.93, .95, .96], sm(.3, .58, f + .07 * sm(0, .8, sl) - .05 * under)); q = mix(q, [.70, .70, .62], .25 * sm(.6, .9, vn(u * .6, h * .4, 38))); q = q.map(v => v * (.86 + .14 * sm(.2, .5, b)) * (1 - .16 * under)); c = mix(c, q, m * (.93 - .4 * thin)); rel = rel * (1 - m) + m * (.05 + 1.3 * f); }
      }
      set((y * PW + x) * 4, c, rel);
    }
    yield;
  }
  // the leaf cells: strokes on a ground of their own mean colour, so no edge shows a halo
  const cell = (n, bg, fn) => { const D = new Float32Array(CELL * CELL * 4); for (let i = 0; i < CELL * CELL; i++) { D[i * 4] = bg[0]; D[i * 4 + 1] = bg[1]; D[i * 4 + 2] = bg[2]; }
    fn((x0, y0, x1, y1, w0, w1, c) => { const L = max(1, Math.ceil(hypot(x1 - x0, y1 - y0) * 1.6)); for (let i = 0; i <= L; i++) { const t = i / L, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, w = w0 + (w1 - w0) * t; for (let b = floor(y - w); b <= y + w + 1; b++) for (let a = floor(x - w); a <= x + w + 1; a++) { if (a < 2 || b < 2 || a > CELL - 3 || b > CELL - 3) continue; const v = max(0, min(1, w + .5 - hypot(a - x, b - y))), q = (b * CELL + a) * 4; if (v > 0) { for (let k = 0; k < 3; k++) D[q + k] += (c[k] - D[q + k]) * v; D[q + 3] = max(D[q + 3], v); } } } });
    for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) { const q = (y * CELL + x) * 4; set(((PH + y) * PW + n * CELL + x) * 4, [D[q], D[q + 1], D[q + 2]], D[q + 3]); } };
  const h = (i, j) => hash(i, j, 101);
  cell(0, [.15, .22, .11], S => { for (let i = 0; i < 46; i++) { const a = h(i, 0) * 6.3, r = Math.sqrt(h(i, 1)) * 48, x = 64 + cos(a) * r * 1.05, y = 62 + sin(a) * r * .78, k = .65 + .55 * (y / 128) + h(i, 2) * .25; S(64, 40, x, y, .9, .6, [.24, .17, .11]); for (let j = 0; j < 26; j++) { const b = h(i, j + 10) * 6.3, l = 6 + h(i, j + 40) * 6; S(x, y, x + cos(b) * l, y + sin(b) * l * .8 + 2, .75, .35, [.255 * k, .345 * k, .18 * k]); } } }); yield;
  const LG = bare ? [.33, .27, .17] : [.28, .375, .15]; cell(1, LG.map(v => v * .7), S => { for (let i = 0; i < 620; i++) { const a = h(i, 200) * 6.3, r = Math.sqrt(h(i, 201)) * (46 + 11 * sin(a * 5 + 1)), x = 64 + cos(a) * r, y = 64 + sin(a) * r, b = h(i, 202) * 6.3, k = .5 + .5 * (i / 620) * (.7 + .5 * y / 128) + h(i, 203) * .3; S(x, y, x + cos(b) * 4, y + sin(b) * 4, 1.7 + h(i, 204), .7, LG.map(v => v * k)); } }); yield;
  cell(2, [.40, .35, .25], S => { for (let i = 0; i < 210; i++) { const x = 64 + (h(i, 300) - .5) * 70, l = 40 + h(i, 301) * 72, b = (h(i, 302) - .5) * 60, k = .55 + h(i, 303) * .65, c = i % 5 ? [.52 * k, .455 * k, .325 * k] : [.38 * k, .31 * k, .235 * k]; S(x, 3, x + b * .4, 3 + l * .6, .9, .7, c); S(x + b * .4, 3 + l * .6, x + b * (1 + h(i, 304) * .4), 3 + l * (.95 - .15 * h(i, 305)), .7, .35, c); } }); yield;
  for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) { const a = vn(x * .12, y * .12, 111), b = vn(x * .45, y * .45, 112), e = hash(x, y, 113); set(((PH + y) * PW + 3 * CELL + x) * 4, mix(bare ? [.22, .17, .115] : [.13, .17, .07], bare ? [.42, .335, .225] : [.30, .35, .15], .3 * a + .45 * b + .25 * e), b); } yield;
  if (bare) cell(4, [.40, .37, .335], S => { const twig = (x, y, a, l, w, s) => { const x1 = x + sin(a) * l, y1 = y + cos(a) * l; S(x, y, x1, y1, w, w * .7, [.45, .415, .375].map(v => v * (.8 + h(s, 400) * .4))); if (l > 5) for (let i = 0; i < 3; i++) twig(x + (x1 - x) * (.45 + .275 * i), y + (y1 - y) * (.45 + .275 * i), a + (h(s * 3 + i, 401) - .5) * 1.7, l * (.62 + h(s * 3 + i, 402) * .16), w * .68, s * 3 + i + 1); }; for (let i = 0; i < 4; i++) twig(64 + (i - 1.5) * 5, 3, (i - 1.5) * .38, 33, 1.5, i + 1); });
  else cell(4, [.86, .90, .91], S => { for (let i = 0; i < 520; i++) { const a = (h(i, 500) - .5) * 2, r = h(i, 501) ** 1.6, x = 64 + a * 58, y = 4 + r * 100 * (1 - a * a), s = .5 + h(i, 502) * (2.6 - 2 * r); S(x, y, x + a * 3, y + 2, s, s * .6, [.88, .92, .93]); } });
  return o;
}
const PATCH = `uniform sampler2D uFall;
uniform vec3 uFallFill;
uniform float uFallT, uFallIce, uFallSnow;
varying vec4 vFall;
varying vec3 vFallP, vFallN;
float fh(vec2 p) { p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
float fn(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(fh(i), fh(i + vec2(1., 0.)), f.x), mix(fh(i + vec2(0., 1.)), fh(i + 1.), f.x), f.y); }
`;
export function createFalls(env, scene) {
  const { THREE } = env, BA = THREE.BufferAttribute, U = { uFall: { value: null }, uFallFill: { value: new THREE.Color(0) }, uFallT: { value: 0 }, uFallIce: { value: 0 }, uFallSnow: { value: 0 } }; let gen = null, key = '', mesh = null, dead = 0, raf = 0;
  const free = () => { if (!mesh) return; mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); U.uFall.value.dispose(); mesh = null; };
  function make(M, px, ice) {
    const t = U.uFall.value = new THREE.DataTexture(px, PW, TH, THREE.RGBAFormat); t.colorSpace = 'srgb'; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new BA(M.p, 3)); g.setAttribute('normal', new BA(M.n, 3)); g.setAttribute('aFall', new BA(M.f, 4)); g.setIndex(new BA(M.i, 1)); g.computeBoundingSphere(); U.uFallIce.value = ice ? 1 : 0;
    const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, U); s.vertexShader = 'attribute vec4 aFall;\nvarying vec4 vFall;\nvarying vec3 vFallP, vFallN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFall = aFall; vFallP = position; vFallN = normal;');
      s.fragmentShader = PATCH + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
vec3 fallG = vec3(0.); {
  float near = 1. - smoothstep(12., 60., length(vViewPosition)); vec3 n = normalize(vFallN);
  if (vFall.z < .16) {
    vec2 e = vec2(1. / ${PW}., 1. / ${TH}.); vec4 a = texture2D(uFall, vFall.xy); vec3 c = a.rgb; float l = dot(c, vec3(.3, .5, .2)), white = smoothstep(.22, .5, l) * smoothstep(-.06, .02, c.b - c.r);
    vec2 g = vec2(texture2D(uFall, vFall.xy + vec2(e.x, 0.)).a - texture2D(uFall, vFall.xy - vec2(e.x, 0.)).a, texture2D(uFall, vFall.xy + vec2(0., e.y)).a - texture2D(uFall, vFall.xy - vec2(0., e.y)).a);
    vec3 along = normalize(cross(n, vec3(0., 1., 0.))); // the way of u is minus or plus this, settled below
    float w = fn(vec2(dot(vFallP, along) * 9., vFallP.y * mix(9., 2.5, white * uFallIce))), k = fn(vec2(vFallP.x + vFallP.z, vFallP.y) * 31.); c *= 1. + near * (.34 * (w - .5) + .22 * (k - .5)) * (1. - .7 * white);
    if (uFallIce < .5) { float q = vFall.x * 640., s = fn(vec2(q * .9, vFallP.y * .8 + uFallT * 6.)) * .6 + fn(vec2(q * 2.3, vFallP.y * 1.9 + uFallT * 9.)) * .4; c *= mix(1., .62 + .7 * s, white); } // the water comes down
    diffuseColor.rgb = c; fallG = (along * -g.x + vec3(0., 1., 0.) * g.y) * 2.1; fallG *= mix(1., .7, white);
  } else if (vFall.z < .5) {
    vec2 m = abs(fract(vFallP.xz / 9.) * 2. - 1.); vec4 a = texture2D(uFall, (vec2(${3 * CELL + 4}., ${PH + 4}.) + m * ${CELL - 8}.) / vec2(${PW}., ${TH}.)); diffuseColor.rgb = a.rgb * (.75 + .5 * fn(vFallP.xz * .5));
  } else if (vFall.z < .8) {
    vec4 a = texture2D(uFall, vFall.xy); if (a.a < .36) discard; diffuseColor.rgb = a.rgb * vFall.w;
  } else diffuseColor.rgb = vec3(.115, .07, .045) * vFall.w;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.7, .74, .8), uFallSnow * smoothstep(.35, .75, n.y) * (vFall.z > .5 ? .5 : .85));
}`).replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
{ vec3 n = normalize(vFallN); normal = normalize(mat3(viewMatrix) * normalize(n - (fallG - n * dot(fallG, n)))); } // leaves are lit as one crown from both sides`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uFallFill;');
    };
    mat.customProgramCacheKey = () => 'hongje-falls-1'; mesh = new THREE.Mesh(g, mat); mesh.name = 'hongje-falls'; mesh.castShadow = false; mesh.receiveShadow = true; if (!ice) mesh.onBeforeRender = () => { U.uFallT.value = performance.now() / 1000 % 1000; }; scene.add(mesh);
  }
  function* work(ice, bare) { const M = yield* shape(env.H, ice, bare), px = yield* paint(ice, bare); return [M, px, ice]; }
  const pump = () => { raf = 0; if (dead || !gen) return; const t0 = performance.now(); let r; do r = gen.next(); while (!r.done && performance.now() - t0 < 2); if (r.done) { gen = null; make(...r.value); } else raf = requestAnimationFrame(pump); };
  return {
    get mesh() { return mesh; },
    /** called twice a second with the player's place; ready: is the ground there loaded */
    tick(x, z, ready, lamp) {
      const d = hypot(x - AT[0], z - AT[1]); if (d > SEEN + 140) { free(); gen = null; key = ''; return; } if (mesh) mesh.visible = d < SEEN; if (!ready({ x: AT[0], z: AT[1], r: 40 })) return;
      const bare = !!env.bare, ice = bare && env.winter, k = `${ice}${bare}`; if (k !== key) { key = k; free(); gen = work(ice, bare); } if (gen) raf ||= requestAnimationFrame(pump);
      const w = globalThis.__game?.weather; U.uFallSnow.value = min(1, max(0, w?.snow || 0, w?.snowCover || 0)); if (lamp) U.uFallFill.value.copy(lamp).multiplyScalar(.12);
    },
    dispose() { dead = 1; cancelAnimationFrame(raf); free(); },
  };
}
