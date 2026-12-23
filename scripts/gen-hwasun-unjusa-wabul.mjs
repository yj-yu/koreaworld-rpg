// The reclining Buddha pair of Unjusa, Hwasun (Jeonnam Tangible Cultural
// Heritage). Two figures cut in low relief into one bedrock slab, heads to
// the south on the lower end. A survey paper gives the seated Buddha as
// 12.73 m long (head 4.0 by 2.67, shoulders 3.4, knees 6.23, relief 0.8 m),
// the standing one as about 10.3 m (head 2.61, shoulders 1.74), and the
// separate standing guardian as 4.41 m. Folds and faces are drawn by eye.
// The slab lies in the bare rock clearing on the ridge that the satellite view
// shows, with the timber viewing deck along its east side. y = G is the ground
// at the pivot; the terrain (public elevation tiles) falls to the east.
import { BOTH, addQuad, addBox, addStrut, addTri, finishModel, jitter, mulberry32, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(273), id = 'hwasun-unjusa-wabul', G = 5;
const rnd = mulberry32(12), stone = 0x9a968c, dark = 0x5c5a53, moss = 0x72745f;
const mix = (a, c, t) => a + (c - a) * t;
const ground = (z, x = 0) => G + .5 - z * .062 - x * .09 + Math.min(0, z + 3) * -.02;
const terr = (x, z) => G - (x < 0 ? .135 : .2 + Math.min(1, x / 14) * .035) * x - z * .062;
const lerp = (rows, t) => { let i = 0; while (i < rows.length - 2 && t > rows[i + 1][0]) i++; const [a, c] = [rows[i], rows[i + 1]], k = Math.min(1, Math.max(0, (t - a[0]) / (c[0] - a[0]))), s = k * k * (3 - 2 * k); return a.map((v, j) => mix(v, c[j], s)); };

// Smooth-shaded grid mesh: point(i, j) and a weathered colour per vertex.
function grid(n, m, point, tone) {
  const P = [], N = [], C = [], I = [], at = (i, j) => i * (m + 1) + j;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { P.push(point(i, j)); C.push(tone(i, j)); N.push([0, 0, 0]); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) for (const t of [[at(i, j), at(i + 1, j), at(i + 1, j + 1)], [at(i, j), at(i + 1, j + 1), at(i, j + 1)]]) {
    const [p, q, r] = t.map(k => P[k]), u = q.map((v, k) => v - p[k]), w = r.map((v, k) => v - p[k]);
    const c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (Math.hypot(...c) < 1e-7) continue;
    I.push(...t); for (const k of t) for (let e = 0; e < 3; e++) N[k][e] += c[e];
  }
  b.pushIndexedMesh(0, P, N.map(v => { const l = Math.hypot(...v) || 1; return v.map(e => e / l); }), C, I);
}
const weather = (x, z, gain = 1) => { // broad stains, lichen and dark damp hollows
  const s = Math.sin(x * 1.7 + z * .6) + Math.sin(z * 1.3 - x * .8 + 2) * .8 + (rnd() - .5) * 1.1;
  return shade(s > 1.25 ? moss : s < -1.35 ? 0x77746b : stone, gain * (.93 + s * .05 + rnd() * .06));
};

// Bedrock slab: rounded behind the heads, stepped and broken at the rim.
const slabX = z => 7.7 - .035 * z * z * (z > 0 ? 1 : .55) + Math.sin(z * 1.9) * .45 + Math.sin(z * .7 + 1) * .4;
const Z0 = -8.6, Z1 = 9;
grid(22, 18, (i, j) => {
  const z = mix(Z0, Z1, i / 22), u = j / 9 - 1, k = Math.abs(u), x = Math.sign(u) * Math.min(1, k / .91) * slabX(z) * (u < 0 ? 1 : .98) + .4;
  const rim = k > .95 || i === 0 || i === 22, edge = k > .85 || i < 2 || i > 20;
  return [x + (rim ? Math.sign(u) * .25 : 0), rim ? .05 : ground(z, x) - (edge ? .22 + rnd() * .3 : 0) + (rnd() - .5) * .07, z + (edge ? (rnd() - .5) * .35 : 0)];
}, (i, j) => { const k = Math.abs(j / 9 - 1); return k > .95 || i < 1 || i > 21 ? shade(dark, .8 + rnd() * .3) : weather(j * 1.2, i * .95, .9); });

// One figure: rows [t from the feet, half width, relief], t = 0 at its feet.
function figure(cx, z0, len, rows, n, lean = 0) {
  const F = [-1, -.97, -.82, -.5, 0, .5, .82, .97, 1], H = [-.12, .5, .8, .95, 1, .95, .8, .5, -.12];
  const y = (a, t) => { const [, w, h] = lerp(rows, t), k = Math.min(1, Math.abs(a) / w); let i = 4; while (i < 7 && k > F[i + 1]) i++; return ground(z0 + t, cx + a + lean * t) + h * mix(H[i], H[i + 1], (k - F[i]) / (F[i + 1] - F[i])); };
  const at = (a, t, up = 0) => [cx + a + lean * t, y(a, t) + up, z0 + t];
  grid(n, 8, (i, j) => { const t = i / n * len, [, w, h] = lerp(rows, t), end = i === 0 || i === n; return [cx + F[8 - j] * w + lean * t, ground(z0 + t, cx + F[8 - j] * w + lean * t) + (end ? -.12 : h * H[j]), z0 + t]; },
    (i, j) => j === 0 || j === 8 ? shade(dark, .75) : weather(cx + j * .8, z0 + i / n * len, 1.08));
  // Raised line cut on the figure: a low ridge with a dark lee side.
  const ridge = (pts, w = .07, h = .07, hex = stone) => {
    const nor = pts.map((_, i) => { const p = pts[Math.max(0, i - 1)], q = pts[Math.min(pts.length - 1, i + 1)], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1; return [-dz / l * w, dx / l * w]; });
    const row = pts.map((p, i) => [at(p[0] + nor[i][0], p[1] + nor[i][1], .004), at(p[0], p[1], pts.length > 3 && (!i || i === pts.length - 1) ? .01 : h), at(p[0] - nor[i][0], p[1] - nor[i][1], .004)]);
    for (let i = 1; i < row.length; i++) { const [p, q] = [row[i - 1], row[i]]; addQuad(b, p[1], q[1], q[0], p[0], shade(hex, 1.1)); addQuad(b, p[2], q[2], q[1], p[1], shade(hex, .82)); }
  };
  const groove = (pts, w = .035) => { for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w, nz = dx / l * w; addQuad(b, at(p[0] - nx, p[1] - nz, .018), at(q[0] - nx, q[1] - nz, .018), at(q[0] + nx, q[1] + nz, .018), at(p[0] + nx, p[1] + nz, .018), shade(dark, .7)); } };
  const arc = (f, k = 8) => Array.from({ length: k + 1 }, (_, i) => f(i / k));
  // Long face with a straight nose joined to the brows, closed eyes and small mouth.
  const face = (c, w, h) => {
    for (const s of BOTH) {
      ridge(arc(i => [s * mix(.06, .62, i) * w, c + h * (.17 + .05 * Math.sin(i * Math.PI))], 5), w * .05, w * .06);
      groove(arc(i => [s * mix(.17, .58, i) * w, c + h * (.085 - .028 * Math.sin(i * Math.PI))], 4), w * .026);
      ridge([[s * .96 * w, c + h * .2], [s * 1.0 * w, c], [s * .93 * w, c - h * .27]], w * .09, w * .1);
      groove([[s * .1 * w, c - h * .125], [s * .15 * w, c - h * .1]], w * .03);
    }
    ridge([[0, c + h * .18], [0, c - h * .06], [0, c - h * .13]], w * .1, w * .13);
    ridge([[-w * .11, c - h * .12], [w * .11, c - h * .12]], w * .06, w * .08);
    ridge(arc(i => [mix(-.27, .27, i) * w, c - h * (.245 - .012 * Math.cos(i * 2 * Math.PI))], 4), w * .045, w * .05);
    groove([[-w * .27, c - h * .222], [w * .27, c - h * .222]], w * .018);
    groove(arc(i => [mix(-.84, .84, i) * w, c + h * (.3 + .05 * Math.sin(i * Math.PI))], 6), w * .03);
  };
  return { ridge, groove, arc, face, at };
}

// Seated Buddha on the east side: crossed legs, narrow chest, joined hands.
{
  const { ridge, groove, arc, face } = figure(2.1, -6.6, 12.73, [[0, 2.1, .3], [.45, 2.95, .6], [1.5, 3.11, .66], [2.35, 2.55, .62], [3.1, 1.75, .62], [5, 1.55, .72], [7, 1.7, .74], [7.75, 1.6, .7], [8.25, .92, .56], [8.65, .8, .52], [9.1, 1.0, .66], [10.1, 1.31, .8], [11.4, 1.3, .8], [12.1, .98, .7], [12.35, .62, .62], [12.73, .3, .3]], 40);
  face(10.35, 1.3, 3.5);
  for (const s of BOTH) {
    for (let i = 0; i < 3; i++) ridge(arc(k => [s * mix(.2 + i * .1, 2.75 - i * .42, k), .55 + i * .36 + Math.sin(k * Math.PI * .8) * (.42 - i * .08)], 6), .07, .07);
    groove(arc(k => [s * mix(2.6, 1.35, k), 1.7 + k * 1.15], 4), .05);
    ridge(arc(k => [s * mix(1.5, 1.28, k) + s * .12 * Math.sin(k * Math.PI), mix(7.1, 4.2, k)], 6), .08, .08);   // sleeve
    for (let i = 0; i < 4; i++) ridge(arc(k => [s * mix(1.42, 1.02, k), 6.5 - i * .55 - k * .4], 3), .05, .05);
  }
  groove([[-1.6, .3], [1.2, 1.5]], .05); groove([[1.7, .3], [.5, 1.05]], .05);
  for (let i = 0; i < 7; i++) ridge(arc(k => { const a = mix(-.92, .92, k); return [a, 7.75 - i * .34 - (1 - (a / .92) ** 2) * (.62 - i * .02) + a * .18]; }, 7), .06, .042);   // even folds of the robe
  for (let i = 0; i < 3; i++) ridge(arc(k => { const a = mix(-1.05, 1.05, k); return [a, 3.55 - i * .3 - (1 - a * a / 1.1) * .25]; }, 6), .055, .055);
  ridge([[-.62, 4.35], [-.2, 4.75], [.05, 5.15]], .17, .13); ridge([[.62, 4.3], [.25, 4.55], [-.05, 4.7]], .17, .15); for (let i = 0; i < 3; i++) groove([[-.18 + i * .11, 4.62], [-.05 + i * .1, 5.02]], .02);
}
// Standing Buddha to the west, robe to the hem and no legs shown.
{
  const { ridge, groove, arc, face } = figure(-3.35, -6.0, 10.26, [[0, .95, .3], [.4, 1.18, .5], [3, 1.12, .56], [5.4, 1.0, .58], [6.7, .92, .56], [7.1, .84, .52], [7.45, .5, .42], [7.75, .52, .44], [8.1, .74, .56], [9, .87, .64], [9.7, .74, .58], [9.95, .42, .5], [10.26, .2, .2]], 32, .03);
  face(8.72, .85, 2.3);
  for (let i = 0; i < 9; i++) ridge(arc(k => { const a = mix(-.8, .8, k); return [a, 4.55 - i * .47 - (1 - (a / .8) ** 2) * .34]; }, 6), .055, .04);
  for (const s of BOTH) ridge(arc(k => [s * (.72 - .06 * Math.sin(k * 3)), mix(6.6, .5, k)], 7), .055, .06);
  for (let i = 0; i < 4; i++) ridge(arc(k => { const a = mix(-.55, .55, k); return [a, 6.95 - i * .26 - (1 - (a / .55) ** 2) * .3]; }, 5), .05, .04);
  ridge([[-.72, 5.3], [-.2, 5.5], [.25, 5.42]], .13, .11); ridge([[.72, 5.1], [.2, 5.24], [-.2, 5.16]], .13, .11);
}
// Quarry trace on the east edge, where a third figure was split away.
const tr = [[5.95, 3.1], [5.8, 1.4], [6.1, -.3], [5.95, -2], [6.15, -4.4]];
for (let i = 1; i < tr.length; i++) {
  const p = tr[i - 1], q = tr[i], y = (v, h) => ground(v[1], v[0]) + h, w = .16 + rnd() * .12;
  addQuad(b, [p[0], y(p, .1), p[1]], [p[0] + .1, y(p, -.12), p[1]], [q[0] + .1, y(q, -.12), q[1]], [q[0], y(q, .1), q[1]], shade(dark, .85));
  addQuad(b, [p[0] - w, y(p, -.06), p[1]], [p[0], y(p, .1), p[1]], [q[0], y(q, .1), q[1]], [q[0] - w, y(q, -.06), q[1]], jitter(b, stone, .08));
}
for (let i = 0; i < 9; i++) { const z = 4.2 - i * 1.0, x = 5.45 + Math.sin(i * 1.7) * .06, y = ground(z, x) + .04; addQuad(b, [x - .09, y, z + .05], [x + .09, y, z + .05], [x + .09, y, z - .05], [x - .09, y, z - .05], shade(dark, .6)); }

// Joints that cross the bedrock.
for (const line of [[[-5.6, 3.9], [-5.1, 3.5], [-4.6, 3.7]], [[-1.5, 5.8], [-1.15, 3.4], [-1.45, .6], [-1.2, -2.6], [-1.5, -5.6]], [[-5.6, -4.7], [-5.1, -4.3], [-4.7, -4.5]], [[4.7, 3.3], [4.3, 1.5], [4.5, .2]]])
  for (let i = 1; i < line.length; i++) { const [p, q] = [line[i - 1], line[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = .03, nx = -(q[1] - p[1]) / l * k, nz = (q[0] - p[0]) / l * k, P = (v, s) => [v[0] + nx * s, ground(v[1], v[0]) + .045, v[1] + nz * s]; addQuad(b, P(p, 1), P(q, 1), P(q, -1), P(p, -1), shade(dark, .75)); }

// The guardian (siwibul), a separate flat slab that stands beside the path.
{
  const X = 16.4, Z = -4.2, B = terr(X, Z) - .25, W = [[-.6, .5], [.2, .52], [1.6, .5], [2.95, .44], [3.2, .3], [3.42, .25], [3.7, .33], [4.15, .31], [4.41, .14]];
  const f = wallFrame('front', 0, X, Z), D = .275;
  for (let i = 1; i < W.length; i++) {
    const [p, q] = [W[i - 1], W[i]], c = jitter(b, 0x8a867c, .07), P = (r, s, d) => f(s * r[1] * (Math.abs(d) > .2 ? .86 : 1), B + r[0], d);
    addQuad(b, P(p, -1, D), P(p, 1, D), P(q, 1, D), P(q, -1, D), c); addQuad(b, P(p, 1, -D), P(p, -1, -D), P(q, -1, -D), P(q, 1, -D), shade(c, .8));
    for (const s of BOTH) for (const d of BOTH) { const r = [P(p, s, d * D), P(p, s, 0), P(q, s, 0), P(q, s, d * D)]; addQuad(b, ...(s * d > 0 ? r : r.reverse()), shade(c, .9)); }
  }
  addTri(b, f(-.12, B + 4.41, D), f(.12, B + 4.41, D), f(0, B + 4.47, 0), stone);
  const cut = (u0, u1, y0, y1, hex = dark, d = D + .012) => panel(b, f, u0, u1, B + y0, B + y1, d, hex);
  for (const s of BOTH) { cut(s * .17 - .08, s * .17 + .08, 3.92, 3.95); cut(s * .16 - .1, s * .16 + .1, 4.02, 4.045); cut(s * .4 - .015, s * .4 + .015, .5, 2.7); }
  cut(-.035, .035, 3.74, 4.03, shade(stone, 1.1), D + .05); cut(-.09, .09, 3.6, 3.63);
  for (let i = 0; i < 8; i++) cut(-.34, .34, .55 + i * .23, .575 + i * .23, shade(dark, 1.15));
  cut(-.34, .3, 2.5, 2.66, shade(stone, 1.12), D + .04); cut(-.3, .34, 2.28, 2.43, shade(stone, 1.06), D + .04);
}
// Timber viewing deck along the east edge of the rock, rail on the rock side
// low, steps down to the hill path at its north end.
{
  const x0 = 8.5, x1 = 12.4, z0 = -10.8, z1 = 10.6, wood = 0x8a7458, dk = 0x5b4a39, h = z => ground(z, 7) + .15, n = 28;
  for (let i = 0; i < n; i++) { const a = mix(z0, z1, i / n), c = mix(z0, z1, (i + 1) / n) - .03; addQuad(b, [x0, h(a), c], [x1, h(a), c], [x1, h(a), a], [x0, h(a), a], jitter(b, wood, .12)); }
  addQuad(b, [x0, h(z0) - .08, z0], [x1, h(z0) - .08, z0], [x1, h(z1) - .08, z1], [x0, h(z1) - .08, z1], dk);
  for (const x of [x0, x1]) for (const s of BOTH) { const q = [[x + s * .04, h(z0) - .34, z0], [x + s * .04, h(z1) - .34, z1], [x + s * .04, h(z1) + .01, z1], [x + s * .04, h(z0) + .01, z0]]; addQuad(b, ...(s < 0 ? q : q.reverse()), dk); }
  for (const z of [z0, z1]) addBox(b, x0, x1, h(z) - .34, h(z) + .01, z - .04, z + .04, dk, 0, { bottom: true });
  const post = (x, z) => { addBox(b, x - .06, x + .06, Math.max(0, terr(x, z) - .5), h(z) + 1.1, z - .06, z + .06, wood); };
  const rail = (x, a, c, m) => { for (let i = 0; i <= m; i++) post(x, mix(a, c, i / m)); for (const [y, t] of [[1.08, .05], [.72, .028], [.38, .028]]) addStrut(b, [x, h(a) + y, a], [x, h(c) + y, c], t, wood); };
  rail(x0 + .1, z0 + .1, z1 - .1, 7); rail(x1 - .1, z0 + 2.3, z1 - .1, 6);
  for (const z of [z0 + .1, z1 - .1]) { for (const [y, t] of [[1.08, .05], [.72, .028], [.38, .028]]) addStrut(b, [x0 + .1, h(z) + y, z], [x1 - .1, h(z) + y, z], t, wood); }
  post(x1 - .1, z0 + .1);
  const top = h(z0 + 1), low = terr(x1 + 5, z0 + 1), m = Math.round((top - low) / .17), run = .3; // steps to the path
  for (let i = 0; i < m; i++) { const y = top - (i + 1) * (top - low) / m, x = x1 + i * run; addBox(b, x, x + run + .04, y - .07, y, z0 + .15, z0 + 2.15, jitter(b, wood, .1), 0, { bottom: true }); }
  for (const z of [z0 + .12, z0 + 2.18]) { const e = [x1 + m * run, low]; addStrut(b, [x1, top - .15, z], [e[0], low, z], .08, dk); addStrut(b, [x1, top + 1.05, z], [e[0], low + 1, z], .045, wood); for (let i = 1; i <= 3; i++) { const x = x1 + m * run * i / 3, y = mix(top, low, i / 3); addStrut(b, [x, Math.max(0, y - .4), z], [x, y + 1, z], .05, wood); } }
}
// Low posts with a rope on the other three sides of the rock.
{
  const P = [[8, 10], [3.5, 10.4], [-1.5, 10.2], [-6, 8.6], [-8.4, 5], [-9, .8], [-8.9, -3.4], [-7.6, -7.4], [-4, -10], [.6, -10.6], [5, -10.4]].map(([x, z]) => [x, terr(x, z), z]);
  P.forEach(([x, y, z], i) => { addStrut(b, [x, y - .3, z], [x, y + .85, z], .05, 0x6f5a45); if (i) for (const v of [.7]) addStrut(b, [P[i - 1][0], P[i - 1][1] + v, P[i - 1][2]], [x, y + v, z], .015, 0xa89a80); });
}
await finishModel(b, id, { fine: .5 });
