// Juheulgwan, first gate of Mungyeong Saejae: arch 3.4 m wide, 3.6 m high and
// 5.4 m long, three by two bay pavilion, side doors. Matched to visitor photos on korean.visitkorea.or.kr:
// a rubble band and a black brick parapet with white joints, low in the middle, on top of the granite
// block; an open painted pavilion with a wide name board; stone stairs up both sides on the inner face. Both walls curve forward round
// the lawn before the gate as in an aerial view, with grassed steps behind them.
import { createLeveled, addBox, addPolyFrustum, mulberry32, edge, GLOW } from '../leveled-kit.mjs';
import { cells, face } from '../r8-andong/parts.mjs';
import { C, place, at, giwaRoof, body, tone, masonry, outEdges } from './hanok.mjs';

export const SPEC = { ry: .43 }, TOP = 5;
// Lawn side of the walls in world axes from the gate outward: x, z, wall-walk height, ground.
const CURVE = {
  w: [[-5.6, 5.5, 4.6, -.8], [-8.3, 9.4, 4, -.9], [-9.3, 14.5, 3.7, -.8], [-8.4, 21, 3.5, -.7], [-5.9, 28, 3.4, -.6], [-4.2, 35.5, 3.3, -.6], [-3.1, 43, 3.3, -.6]],
  e: [[7.85, -.65, 4.8, .8], [15.7, -3.7, 5.4, 1.9], [22, -5.9, 6.2, 2.7], [28.5, -7, 7, 3.3], [34.5, -6.4, 7.8, 3.9], [40.5, -3.9, 8.6, 4.8], [46.4, 1.5, 9.4, 5.9], [50.2, 7.5, 10.2, 6.9], [52.9, 14, 11, 7.6], [54.9, 21.5, 11.8, 8.4]],
};
/** Straight wall pieces: frame with x along the piece and +z to the lawn. */
export const WALLS = Object.entries(CURVE).flatMap(([side, P]) => P.slice(1).map((q, i) => {
  const [a, c] = side === 'w' ? [q, P[i]] : [P[i], q], len = Math.hypot(c[0] - a[0], c[1] - a[1]);
  return { side, i, x: a[0], z: a[1], ry: Math.atan2(-(c[1] - a[1]), c[0] - a[0]), len, top: (a[2] + c[2]) / 2, foot: Math.min(a[3], c[3]), water: side === 'e' && i === 2 };
}));
export const DEPTH = 3.4;
const GRAN = 0x979083;

/** Stone face at z with an arched opening. face = 1 south, -1 north. */
function archFace(b, x0, x1, y0, y1, z, face, { cx, w, h, course = .62, seed = 1, len = 1.35 }) {
  const rng = mulberry32(seed), rows = Math.round((y1 - y0) / course), k = (y1 - y0) / rows, spring = h - w;
  const half = y => y <= spring ? w : y >= h ? 0 : Math.sqrt(w * w - (y - spring) ** 2);
  const q = (a, e, a1, e1, u, v, o, c) => b.pushQuad(0, [a, u, z + o * face], [e, u, z + o * face], [e1, v, z + o * face], [a1, v, z + o * face], c, [0, 0, face]);
  for (let r = 0; r < rows; r++) {
    const u = y0 + r * k, v = u + k, g = half(u), t = half(v), m = Math.max(g, t) + (g || t ? .22 : 0);
    if (g || t) { q(x0, cx - g, x0, cx - t, u, v, 0, C.joint); q(cx + g, x1, cx + t, x1, u, v, 0, C.joint); } else q(x0, x1, x0, x1, u, v, 0, C.joint);
    for (const [a, e] of m ? [[x0, cx - m], [cx + m, x1]] : [[x0, x1]]) for (let s = a; s < e - .02;) { let n = Math.min(e, s + len * (.65 + rng() * .8)); if (e - n < len * .4) n = e;
      q(s + .025, n - .025, s + .025, n - .025, u + .025, v - .025, .02 + rng() * .03, tone(GRAN, .87 + rng() * .26)); s = n; }
  }
  // Voussoirs.
  const n = 11, D = .55, cap = (r, a) => [cx + Math.cos(a) * r, spring + Math.sin(a) * r];
  for (let i = 0; i < n; i++) { const a = Math.PI * i / n + .012, e = Math.PI * (i + 1) / n - .012, o = z + .1 * face, P = ([x, y]) => [x, y, o]; b.pushQuad(0, P(cap(w - .02, a)), P(cap(w - .02, e)), P(cap(w + D, e)), P(cap(w + D, a)), tone(0xb1aa9d, .94 + rng() * .12), [0, 0, face]); }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.pushQuad(0, [cx + s * (w - .02), spring * i / 3 + .02, z + .1 * face], [cx + s * (w + D + (i % 2) * .3), spring * i / 3 + .02, z + .1 * face], [cx + s * (w + D + (i % 2) * .3), spring * (i + 1) / 3 - .02, z + .1 * face], [cx + s * (w - .02), spring * (i + 1) / 3 - .02, z + .1 * face], tone(0xb1aa9d, .94 + rng() * .12), [0, 0, face]);
}
function tunnel(b, cx, w, h, z0, z1, foot = 0) {
  const sp = h - w, pts = [[cx - w, foot], [cx - w, sp]]; for (let i = 1; i < 10; i++) { const a = Math.PI * (1 - i / 10); pts.push([cx + Math.cos(a) * w, sp + Math.sin(a) * w]); } pts.push([cx + w, sp], [cx + w, foot]);
  const n = 6; for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < n; k++) { const [p, q] = [pts[i], pts[i + 1]], a = z0 + (z1 - z0) * k / n, e = z0 + (z1 - z0) * (k + 1) / n; b.pushQuad(0, [...p, a], [...p, e], [...q, e], [...q, a], tone(0x8f887c, .9 + ((i * 5 + k * 3) % 7) * .03)); }
}

/** Rubble band and brick parapet on one long face; the middle third is lower. */
function parapet({ b, d }, z, f) {
  const X = 7.4, y0 = TOP, y1 = TOP + .8, y2 = TOP + 1.75, lo = TOP + 1.3, N = [0, 0, f], P = o => (x, y) => [x, y, z + o * f], rng = mulberry32(31 + f);
  b.pushQuad(0, P(0)(-X, y0), P(0)(X, y0), P(0)(X, y1), P(0)(-X, y1), 0xb7a98f, N);
  const pts = []; for (let i = 0; i < 22; i++) for (let r = 0; r < 2; r++) pts.push([-X + .22 + i * .67 + (rng() - .5) * .2 + r * .3, y0 + .2 + r * .4 + (rng() - .5) * .1]);
  cells(pts, [-X, y0 + .02, X, y1 - .02], .035).forEach((c, i) => { if (c.length > 2) face(i % 5 ? d : b, c, P(.03), N, tone(0x9f907b, .82 + rng() * .3)); });
  const top = [[-X, y2], [-2.6, y2], [-1.9, lo], [1.9, lo], [2.6, y2], [X, y2]]; face(b, [[-X, y1], [X, y1], ...top.slice().reverse()], P(.02), N, 0x3a3d42); face(b, [[-X, y1], [X, y1], ...top.slice().reverse()], P(-.36), [0, 0, -f], 0x4a4c50);
  for (let i = 0; i < 5; i++) { const [p, q] = [top[i], top[i + 1]]; b.pushQuad(0, P(.06)(...p), P(.06)(...q), P(-.4)(...q), P(-.4)(...p), 0x55585c, [0, 1, 0]); b.pushQuad(0, P(.06)(p[0], p[1] - .09), P(.06)(q[0], q[1] - .09), P(.06)(...q), P(.06)(...p), 0x4b4e53, N); }
  for (const s of [-1, 1]) b.pushQuad(0, [s * X, y0, z], [s * X, y0, z - .38 * f], [s * X, y2, z - .38 * f], [s * X, y2, z], 0x4a4c50, [s, 0, 0]);
  // White mortar: seven courses, upright joints up close.
  for (let r = 0; r < 8; r++) { const y = y1 + .03 + r * .115, u = y < lo - .1 ? [[-X, X]] : [[-X, -2.62], [2.62, X]]; if (y > y2 - .1) break; for (const [p, q] of u) { b.pushQuad(0, ...[[p, y], [q, y], [q, y + .022], [p, y + .022]].map(v => P(.032)(...v)), 0xc6c2b8, N); if (r < 7) for (let x = p + .2 + (r % 2) * .2; x < q; x += 1.2) d.pushQuad(0, ...[[x, y], [x + .022, y], [x + .022, y + .115], [x, y + .115]].map(v => P(.032)(...v)), 0xc6c2b8, N); } }
}
// Name board letters as strokes in a unit box, y up.
const HAN = {
  one: [[.05, .5, .95, .5]],
  gate: [[.08, 0, .08, 1], [.92, 0, .92, 1], [.08, 1, .42, 1], [.58, 1, .92, 1], [.42, 1, .42, .66], [.58, 1, .58, .66], [.08, .66, .42, .66], [.58, .66, .92, .66], [.08, .83, .42, .83], [.58, .83, .92, .83], [.25, .5, .45, .5], [.55, .5, .78, .5], [.35, .56, .25, .3], [.65, .56, .75, .3], [.25, .3, .78, .3], [.38, .3, .3, .02], [.62, .3, .62, .02]],
  order: [[.1, .9, .45, .9], [.55, .9, .92, .9], [.2, 1, .08, .8], [.64, 1, .54, .8], [.18, .7, .82, .7], [.82, .7, .82, .52], [.2, .52, .82, .52], [.2, .52, .18, .34], [.18, .34, .85, .34], [.85, .34, .8, .1], [.5, .76, .5, 0], [.48, .32, .12, .04]],
  south: [[.1, .84, .9, .84], [.5, 1, .5, .66], [.14, .66, .86, .66], [.14, .66, .14, 0], [.86, .66, .86, 0], [.3, .48, .7, .48], [.28, .3, .72, .3], [.5, .46, .5, .06]],
  ridge: [[.5, 1, .5, .82], [.25, .94, .25, .82], [.75, .94, .75, .82], [.25, .82, .75, .82], [.3, .74, .06, .54], [.28, .72, .48, .56], [.1, .44, .44, .44], [.27, .44, .27, .06], [.55, .72, .98, .72], [.6, .6, .6, .2], [.94, .6, .94, .2], [.6, .6, .94, .6], [.6, .4, .94, .4], [.6, .2, .94, .2], [.68, .18, .56, .02], [.86, .18, .98, .02]],
  main: [[.44, 1, .56, .88], [.14, .8, .86, .8], [.2, .46, .8, .46], [.05, .06, .95, .06], [.5, .8, .5, .06]],
  tall: [[.2, .9, .2, .2], [.04, .66, .04, .2], [.36, .66, .36, .2], [.04, .2, .36, .2], [.58, 1, .46, .8], [.54, .86, .96, .86], [.56, .66, .92, .66], [.92, .66, .5, .16], [.5, .16, .96, .06]],
};
function board({ b, d }, z, f, w, n) {
  const y = TOP + 2.42, h = .52, P = (x, v, o) => [x, v, z + (o + (v - y) * .12) * f], N = [0, 0, f], q = (k, x0, x1, v0, v1, o, c) => k.pushQuad(0, P(x0, v0, o), P(x1, v0, o), P(x1, v1, o), P(x0, v1, o), c, N);
  q(b, -w - .09, w + .09, y - .09, y + h * 2 + .09, .2, 0x55604f); q(b, -w, w, y, y + h * 2, .22, 0x1c1c1e); b.pushQuad(0, P(-w - .09, y + 1.13, .2), P(w + .09, y + 1.13, .2), P(w + .09, y + 1.13, .08), P(-w - .09, y + 1.13, .08), 0x55604f, [0, 1, 0]); b.pushQuad(0, P(-w - .09, y - .09, .08), P(w + .09, y - .09, .08), P(w + .09, y + 1.13, .08), P(-w - .09, y + 1.13, .08), 0x4a4038, [0, 0, -f]);
  const t = n === 5 ? ['ridge', 'south', 'order', 'one', 'gate'] : ['main', 'tall', 'gate'], s = n === 5 ? .62 : .68, step = w * 2 / n; // first letter at the reader's right
  t.forEach((k, i) => { const cx = f * (w - step * (i + .5)), x = u => cx + f * (u - .5) * s, v = u => y + h - s * .62 + u * s * 1.24; for (const [a, c, e, g] of HAN[k]) { const p = [x(a), v(c)], m = [x(e), v(g)], l = Math.hypot(m[0] - p[0], m[1] - p[1]), o = .032, nx = -(m[1] - p[1]) / l * o, ny = (m[0] - p[0]) / l * o; (k === 'one' ? b : d).pushQuad(0, P(p[0] - nx, p[1] - ny, .24), P(m[0] - nx, m[1] - ny, .24), P(m[0] + nx, m[1] + ny, .24), P(p[0] + nx, p[1] + ny, .24), 0xd9d5c8, N); } });
}
/** Stair block on the inner face: a flight outward, a landing, a short flight up to the wall walk. */
function stairs({ b, d }, s) {
  const n = 12, x0 = 7.42, run = .38, H = 3.4, zf = -4.75, zb = -3.1, X = v => s * v, top = v => v < x0 ? 0 : v > x0 + n * run ? H : (Math.floor((v - x0) / run) + 1) * H / n, x1 = x0 + n * run, x2 = 14.2, box = (k, a, e, y0, y1, z0, z1, c, o) => addBox(k, Math.min(X(a), X(e)), Math.max(X(a), X(e)), y0, y1, z0, z1, c, 0, o), rng = mulberry32(70 + s);
  for (let i = 0; i < n; i++) box(b, x0 + i * run, x0 + (i + 1) * run, i ? i * H / n - .05 : -2, (i + 1) * H / n, zf + .02, zb, tone(GRAN, i % 2 ? .95 : 1.05)); box(b, x1, x2, H - .2, H, zf, zb, tone(GRAN, 1.02));
  const f = (a, e, u, v, o, c, k = b) => k.pushQuad(0, [X(a), u, zf - o], [X(e), u, zf - o], [X(e), v, zf - o], [X(a), v, zf - o], c, [0, 0, -1]);
  f(x0, x2, -2.5, .02, -.005, tone(GRAN, .8)); b.pushQuad(0, [X(x2), -2.5, zf], [X(x2), -2.5, -.6], [X(x2), H, -.6], [X(x2), H, zf], tone(GRAN, .85), [s, 0, 0]);
  for (let r = 0; r < 7; r++) { const u = r * H / 7, v = u + H / 7, a = x0 + Math.ceil(v / H * n - .01 - 1) * run; f(Math.max(x0, a), x2, u, v, 0, C.joint); for (let x = Math.max(x0, a); x < x2 - .05;) { let e = Math.min(x2, x + .9 + rng() * .6); if (x2 - e < .4) e = x2; f(x + .02, e - .02, u + .02, v - .02, .03, tone(GRAN, .82 + rng() * .28)); x = e; } }
  // Platform behind it and the short flight with cheek stones.
  const w = s > 0 ? edge([7.4, zb], [x2, zb], -1) : edge([-x2, zb], [-7.4, zb], -1), g = w.p(0, 0, 1)[2] < zb ? w : edge([w.p(0, 0)[0], zb], [w.p(w.len, 0)[0], zb], 1);
  masonry(b, g, { y0: 1.6, y1: TOP, course: .8, len: 1.8, hex: GRAN, seed: 90 + s }); g.quad(b, 0, g.len, -2, 1.6, 0, tone(GRAN, .86)); box(b, 7.4, x2, TOP - .3, TOP + .02, zb, -.5, 0x9c9483); box(b, x2 - .4, x2, H, TOP, zb, -.5, tone(GRAN, .9));
  for (let i = 0; i < 5; i++) box(b, 12.4, 13.6, H, H + (i + 1) * (TOP - H) / 5, zf + .55 + i * .23, zb, tone(GRAN, i % 2 ? 1.04 : .96)); for (const x of [12.2, 13.6]) { b.pushTri(0, [X(x), H, zf + .5], [X(x), H, zb], [X(x), TOP + .1, zb], tone(GRAN, .9), [-s, 0, 0]); b.pushTri(0, [X(x + .2), H, zf + .5], [X(x + .2), H, zb], [X(x + .2), TOP + .1, zb], tone(GRAN, .9), [s, 0, 0]); b.pushQuad(0, [X(x), H, zf + .5], [X(x + .2), H, zf + .5], [X(x + .2), TOP + .1, zb], [X(x), TOP + .1, zb], tone(GRAN, 1.1), [0, 1, -1]); }
}

export function juheulgwan() {
  const L = createLeveled({ matte: { rough: .85, metal: 0 }, emissive: [1, .78, .45], seed: 6 });
  const RED = 0x7a4335, GREEN = 0x587467;
  place(L, SPEC, L => {
    const { b, d } = L, Z = 2.7;
    // Gate block with the arch.
    for (const f of [1, -1]) archFace(b, -7.4, 7.4, 0, TOP, f * Z, f, { cx: 0, w: 1.7, h: 3.6, seed: 9 + f });
    for (const s of [-1, 1]) { b.pushQuad(0, [s * 7.4, -4, -Z], [s * 7.4, -4, Z], [s * 7.4, TOP, Z], [s * 7.4, TOP, -Z], tone(GRAN, .8)); for (const f of [-1, 1]) b.pushQuad(0, [s * 1.7, -4, f * Z], [s * 7.4, -4, f * Z], [s * 7.4, 0, f * Z], [s * 1.7, 0, f * Z], tone(GRAN, .85)); }
    tunnel(b, 0, 1.7, 3.6, -Z, Z, -1);
    addBox(b, -1.75, 1.75, -1.5, .06, -Z - 1.6, Z + 1.6, 0x9a9387);
    for (let i = 0; i < 4; i++) d.pushQuad(0, [-1.7, .068, -3.9 + i * 1.4], [-1.7, .068, -3.85 + i * 1.4], [1.7, .068, -3.85 + i * 1.4], [1.7, .068, -3.9 + i * 1.4], C.joint);
    // Plank doors, iron studded, folded back against the passage.
    for (const s of [-1, 1]) { const x = s * 1.6; addBox(b, x - .06, x + .06, .08, 2.6, -.4, 1.35, 0x4e4238); for (let i = 0; i < 7; i++) for (let k = 0; k < 5; k++) { const y = .3 + i * .34, z = -.25 + k * .36; d.pushQuad(0, [x - s * .075, y, z], [x - s * .075, y + .1, z + .05], [x - s * .075, y, z + .1], [x - s * .075, y - .1, z + .05], 0x77716a); } }
    addBox(b, -7.4, 7.4, TOP, TOP + .2, -Z + .4, Z - .4, 0xaaa396); for (const f of [1, -1]) parapet(L, f * Z, f);
    // Pavilion: open all round, shutters only on the short sides.
    const y = TOP + .2, xs = [-4.8, -1.7, 1.7, 4.8], zs = [-2, 0, 2], wt = y + 2.75, ST = [0x4f7a68, 0xa04a38, 0x3f6384, 0xb58a4a];
    body(L, { xs, zs, y0: y, y1: wt, r: .2, wood: RED, round: 8, head: .3, base: .16, sides: { front: 'open', back: 'open', left: 'plank', right: 'plank' }, opt: { wood: 0x74382e } });
    addBox(d, -4.8, 4.8, y + .02, y + .1, -2, 2, 0x7a6552);
    // Painted beam ends, hangers and two rows of brackets under the eaves.
    outEdges(-4.8, 4.8, -2, 2).forEach((e, i) => { const n = i % 2 ? 4 : 10;
      e.bar(b, -.25, e.len + .25, wt - .02, wt + .12, -.16, .16, GREEN); e.quad(b, -.1, e.len + .1, wt + .12, wt + .78, .02, 0x8a7a62); e.bar(b, -.45, e.len + .45, wt + .66, wt + .82, .3, .5, 0x5b7f70);
      for (const c of i % 2 ? [0, 2, 4] : [0, 3.1, 6.5, 9.6]) for (const k of [-1, 1]) if (c + k * 1 > -.1 && c + k > 0 && c + k < e.len) { e.quad(b, Math.min(c, c + k * .95), Math.max(c, c + k * .95), wt - .3, wt - .02, .13, 0x3f7263); e.quad(d, Math.min(c, c + k * .5), Math.max(c, c + k * .5), wt - .55, wt - .3, .1, 0x3c5f78); }
      for (let k = 0; k <= n; k++) { const t = e.len * k / n; e.bar(d, t - .1, t + .1, wt + .12, wt + .36, 0, .32, ST[k % 2 ? 1 : 0]); e.quad(d, t - .24, t + .24, wt + .24, wt + .36, .2, ST[2]); e.bar(d, t - .09, t + .09, wt + .4, wt + .64, .02, .58, ST[k % 2 ? 0 : 1]); e.quad(d, t - .28, t + .28, wt + .52, wt + .64, .42, ST[3]); } });
    giwaRoof(L, { X: 7.25, Z: 4.3, y: wt + .85, h: 2.75, g: .42, lift: .62, wx: 4.8, wz: 2, nu: 8, gap: .6, rafters: .5, flat: true, soffit: 0x5f8373, rafter: 0x49695c, gable: 0x7d4236, ornament: .4, ridgeH: .5 });
    // Name boards: the inner one reads from right to left, the outer one has three letters.
    board(L, 2.18, 1, 1.35, 3); board(L, -2.18, -1, 1.85, 5);
    addBox(b, -.13, .13, 3.28, 3.58, -.12, .12, 0xf0d7a0, GLOW, { bottom: true });
    // Side doors standing on the wall walk beside the pavilion.
    for (const s of [-1, 1]) {
      const x = s * 6.15, t = TOP + .2;
      for (const z of [-.95, .95]) addBox(b, x - .1, x + .1, t, t + 2.1, z - .1, z + .1, RED);
      addBox(b, x - .05, x + .05, t + .1, t + 1.95, -.85, .85, 0x66766a); addBox(b, x - .12, x + .12, t + 1.95, t + 2.15, -1.2, 1.2, RED);
      place(L, { x, y: t + 2.2, ry: Math.PI / 2 }, L => giwaRoof(L, { X: 1.5, Z: .75, y: 0, h: .62, kind: 'matbae', lift: .08, ridgeLift: .05, wx: 1, wz: .1, nu: 2, gap: .3, rafters: 0, ridgeH: .18, ridgeW: .2, ornament: 0, soffit: 0x6d5540 }));
    }
    for (const s of [-1, 1]) stairs(L, s);
    // Banner flags on the parapets.
    [[-7.9, 1.9, 0xb0482f], [7.9, 1.9, 0xb0482f], [-13, 1.5, 0xc8963a], [12.6, 1.5, 0x3a4a78]].forEach(([x, z, c], i) => { const y = TOP; addBox(b, x - .03, x + .03, y - .3, y + 3.5, z - .03, z + .03, 0x55504a); b.pushQuad(0, [x, y + 3.4, z], [x + .5, y + 2.6, z + .12], [x + .42, y + 1.7, z + .05], [x, y + 1.5, z], c, [0, 0, 1]); d.pushQuad(0, [x, y + 3.2, z + .02], [x + .3, y + 2.6, z + .14], [x + .26, y + 1.9, z + .08], [x, y + 1.8, z + .02], 0xd0b45c, [0, 0, 1]); });
  });
  const { b } = L, back = DEPTH, grass = 0x7f7b55;
  WALLS.forEach((w, i) => {
    const n = WALLS[i + 1]?.side === w.side ? WALLS[i + 1] : null;
    place(L, w, L => {
      const { b, d } = L, { len, top, foot } = w;
      // Lawn face, back course, walk and the end faces that show where the walk steps.
      if (w.water) archFace(b, 0, len, foot - 1, top, 0, 1, { cx: len / 2, w: 1, h: foot + 1.6, seed: 40, course: .6 }), b.pushQuad(0, [len / 2 - 1.1, foot - 1, -.5], [len / 2 + 1.1, foot - 1, -.5], [len / 2 + 1.1, foot + 1.7, -.5], [len / 2 - 1.1, foot + 1.7, -.5], 0x25231f, [0, 0, 1]);
      else masonry(b, edge([0, 0], [len, 0], -1), { y0: foot, y1: top, course: .78, len: 1.7, hex: GRAN, seed: 50 + i });
      b.pushQuad(0, [0, foot - 2.5, 0], [len, foot - 2.5, 0], [len, foot, 0], [0, foot, 0], tone(GRAN, .8), [0, 0, 1]);
      b.pushQuad(0, [0, top + .01, -back], [0, top + .01, 0], [len, top + .01, 0], [len, top + .01, -back], 0x9c9483, [0, 1, 0]);
      for (const [x, k] of [[0, -1], [len, 1]]) b.pushQuad(0, [x, foot - 2.5, -back], [x, foot - 2.5, 0], [x, top, 0], [x, top, -back], tone(GRAN, .86), [k, 0, 0]);
      // Three grassed steps with low stone risers behind; plain stone beside the gate stairs.
      if (!w.i) masonry(b, edge([0, -back], [len, -back], 1), { y0: foot - 2.5, y1: top, course: .95, len: 2, hex: tone(GRAN, .92), seed: 44 });
      else for (let k = 0; k < 3; k++) { const h = (top - foot - .2) / 3, y = top - k * h, z = -back - k * 1.5; b.pushQuad(0, [0, y - h, z], [len, y - h, z], [len, y, z], [0, y, z], tone(GRAN, .9 - k * .03), [0, 0, -1]); b.pushQuad(0, [0, y - h, z - 1.5], [0, y - h, z], [len, y - h, z], [len, y - h, z - 1.5], tone(grass, 1 + k * .04), [0, 1, 0]); if (k === 2) b.pushQuad(0, [0, y - h - 2.5, z - 1.5], [len, y - h - 2.5, z - 1.5], [len, y - h, z - 1.5], [0, y - h, z - 1.5], tone(GRAN, .8), [0, 0, -1]); }
      const m = Math.max(1, Math.round(len / 3.2)), q = len / m;
      for (let k = 0; k < m; k++) { const a = k * q + .08, e = (k + 1) * q - .08; addBox(b, a, e, top, top + 1.05, -.5, -.04, tone(0xaca597, .94 + (k * 3 % 4) * .04)); addBox(b, a - .05, e + .05, top + 1.05, top + 1.2, -.6, .06, 0x857f75, 0, { bottom: true });
        for (const [u, v] of [[.25, .45], [.5, .3], [.75, .45]]) for (const [z, f] of [[-.025, 1], [-.515, -1]]) { const x = a + (e - a) * u; d.pushQuad(0, [x - .09, top + v, z], [x + .09, top + v, z], [x + .09, top + v + .22, z], [x - .09, top + v + .22, z], 0x35322e, [0, 0, f]); } }
    });
    // Wedge that closes the bend at the back.
    if (n) { const cap0 = !w.i, [p, q] = w.side === 'w' ? [n, w] : [w, n], O = [q.x, q.z], A = at(p, [p.len, -back - 4.5]), B = at(q, [0, -back - 4.5]), t = Math.min(p.top, q.top), f = Math.min(p.foot, q.foot);
      if ((A[0] - O[0]) * (B[1] - O[1]) - (A[1] - O[1]) * (B[0] - O[0]) !== 0) { const M = k => [k(A), k(B)], mix = (C, r) => [O[0] + (C[0] - O[0]) * r, O[1] + (C[1] - O[1]) * r], r0 = back / (back + 4.5);
        const tri = (r, y, c) => { const [a1, b1] = M(C => mix(C, r)); const up = (a1[1] - O[1]) * (b1[0] - O[0]) - (a1[0] - O[0]) * (b1[1] - O[1]) > 0, [u, v] = up ? [a1, b1] : [b1, a1]; b.pushTri(0, [O[0], y, O[1]], [u[0], y, u[1]], [v[0], y, v[1]], c); };
        tri(r0, t, 0x9c9483); for (let k = 0; k < 3; k++) { const h = (t - f - .2) / 3, r = (back + k * 1.5) / (back + 4.5), y = t - k * h, [a1, b1] = M(C => mix(C, r)); b.pushQuad(0, [a1[0], y - h, a1[1]], [b1[0], y - h, b1[1]], [b1[0], y, b1[1]], [a1[0], y, a1[1]], tone(GRAN, .88)); tri((back + (k + 1) * 1.5) / (back + 4.5), y - h, tone(grass, 1 + k * .04)); if (cap0) { const E = w.side === 'w' ? B : A, m = r => mix(E, r), u = m(r), v = m((back + (k + 1) * 1.5) / (back + 4.5)); b.pushQuad(0, [u[0], f - 2.5, u[1]], [v[0], f - 2.5, v[1]], [v[0], y - h, v[1]], [u[0], y - h, u[1]], tone(GRAN, .85)); } } } }
  });
  return { L };
}
