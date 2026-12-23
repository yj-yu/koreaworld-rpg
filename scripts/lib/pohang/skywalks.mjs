// Three sea walks. y = 0 is the sea surface near the model origin.
// Igari anchor deck, published: anchor plan, 102 m long, 10 m high, points toward Dokdo.
//   Plan: aerial imagery (viewed only). Estimated: piles, railing, stair, light-tower ornament and ship wheel.
// Samsa sea walk: 233 m is the usual figure. Plan: aerial imagery (viewed only).
//   Estimated: deck height, piles, railing, the use of the four six-sided frames on the arc.
// Deunggisan skywalk, published: 135 m long, 20 m high, 57 m of it glass floor. Plan: aerial
//   imagery (viewed only). Estimated: pier forms, girder, land end, outline of the figure at the end.
import { tube, lathe, surface, addBox, addPolyFrustum, slab, GLASS, GLOW } from '../leveled-kit.mjs';
import { createLeveled, add, unit, spline, resample, sweep, offset, fence, beam, post, rbox, lerp } from './common.mjs';

const RUST = 0xa8884f, STEEL = 0xbfc4c5, WOOD = 0x97826c, PLANK = 0x756150;
/** Deck strip with fascia, girders below, plank joints and small lights at the edge. */
function walk(L, line, w, { deck = WOOD, joint = PLANK, fascia = STEEL, glass = null, girder = .5, fenceOpt = {}, rails = true, lights = 2 } = {}) {
  const { b, d } = L, left = offset(line, w), right = offset(line, -w), dl = offset(line, w - .12), dr = offset(line, -w + .12);
  for (let i = 0; i + 1 < line.length; i++) {
    const g = glass?.(i);
    b.pushQuad(g ? GLASS : 0, dr[i], dr[i + 1], dl[i + 1], dl[i], g ? 0x9fc3cc : deck, [0, 1, 0]);
    // Underside, a hand below the boards.
    const u = p => add(p, [0, -.14, 0]);
    if (!g) b.pushQuad(0, u(dr[i]), u(dl[i]), u(dl[i + 1]), u(dr[i + 1]), 0x7b7f80, [0, -1, 0]);
    const k = Math.max(1, Math.round(Math.hypot(...add(line[i + 1], line[i], -1)) / (g ? 1.25 : .6)));
    for (let j = 0; j < k; j++) {
      const at = (q, t) => q[i].map((v, m) => lerp(v, q[i + 1][m], t)), t = j / k, e = g ? .035 : .012, s = e / Math.hypot(...add(line[i + 1], line[i], -1));
      const up = [0, .012, 0];
      d.pushQuad(0, add(at(dr, t), up), add(at(dr, t + s * 2), up), add(at(dl, t + s * 2), up), add(at(dl, t), up), g ? STEEL : joint, [0, 1, 0]);
    }
    if (g) d.pushQuad(0, add(offsetAt(line, i, .04), [0, .012, 0]), add(offsetAt(line, i, -.04), [0, .012, 0]), add(offsetAt(line, i + 1, -.04), [0, .012, 0]), add(offsetAt(line, i + 1, .04), [0, .012, 0]), STEEL, [0, 1, 0]);
  }
  for (const [k, o] of [[1, left], [-1, right]]) {
    sweep(b, offset(line, k * (w - .06)), [[-.06, .1], [.06, .1], [.06, -.34], [-.06, -.34]], fascia);
    sweep(b, offset(line, k * w * .55), [[-.11, -.14], [.11, -.14], [.11, -.14 - girder], [-.11, -.14 - girder]], 0xa4a9aa);
    if (rails) fence(b, d, offset(line, k * (w - .06), .1), { hex: STEEL, wires: 4, h: 1.15, ...fenceOpt });
    // Light line on the inner face of the curb.
    if (lights) { const q = offset(line, k * (w - .125)); for (let i = 0; i + 1 < q.length; i++) b.pushQuad(GLOW, add(q[i], [0, .04, 0]), add(q[i], [0, .08, 0]), add(q[i + 1], [0, .08, 0]), add(q[i + 1], [0, .04, 0]), 0xffe6b8); }
  }
}
function offsetAt(line, i, o) { return offset(line, o)[i]; }
/** Pile bent across the walk: two or one round piles, cap beam, brace. */
function bent(L, line, i, w, low, { r = .28, hex = 0xb9bdbd, drop = .64, two = true, brace = true, foot = null, stain = false } = {}) {
  const { b } = L, a = offsetAt(line, i, w), c = offsetAt(line, i, -w), y = line[i][1] - drop;
  beam(b, [...a.slice(0, 1), y, a[2]], [c[0], y, c[2]], .24, .42, 0xaaaead);
  for (const p of two ? [add(a, add(c, a, -1), .16), add(c, add(a, c, -1), .16)] : [line[i]]) {
    lathe(b, p[0], p[2], [[r, low], [r, y - .42]], hex, { sides: 10 });
    if (stain) { lathe(b, p[0], p[2], [[r + .012, low], [r + .012, 2.2]], RUST, { sides: 10 }); (L.coll ??= []).push([p[0], p[2], r + .2, y]); continue; }
    lathe(b, p[0], p[2], [[r + .22, low], [r + .22, foot ?? .9], [r, (foot ?? .9) + .12]], 0x9d9b93, { sides: 10 }); (L.coll ??= []).push([p[0], p[2], r + .2, y]);
  }
  if (two && brace && y > 4) { const p = add(a, add(c, a, -1), .16), q = add(c, add(a, c, -1), .16); for (const [s, t] of [[p, q], [q, p]]) tube(L.b, [[s[0], 1.8, s[2]], [t[0], y - .7, t[2]]], .06, hex, { sides: 4 }); }
}

/** Igari plan traced from aerial imagery (viewed only): bent shank, round deck, stock, crown and arms. */
function igari() {
  const WOOD = 0x776b61, PLANK = 0x584e47, PILE = 0xbfc9cd, EDGE = 0x8b9194, RED = 0xb8352b;
  const L = createLeveled({ emissive: [1, .84, .56] }), { b, d } = L, Y = 10, P = (x, z, y = Y) => [x, y, z], rail = { hex: STEEL, wires: 4, h: 1.15 };
  const split = (pts, n) => pts.flatMap((p, i) => i + 1 < pts.length ? Array.from({ length: n }, (_, k) => p.map((v, m) => lerp(v, pts[i + 1][m], k / n))) : [p]);
  const C = [3, -20.6], R = 5.2, S = unit([.855, 0, -.52]), N = [-S[2], 0, S[0]], at = (s, t, y = Y) => add(add([C[0], y, C[1]], S, s), N, t);
  // Shank from the bluff to the round deck.
  const shank = resample(spline([[-57, 16.8], [-53, 14.6], [-45, 10.6], [-40, 7.8], [-35, 4], [-30, -.6], [-26, -5], [-22, -9.2], [-17, -12.6], [-12, -15.6], [-7, -18], [-1.3, -20]].map(q => P(...q)), 4), 2.9).points;
  walk(L, shank, 1.6, { deck: WOOD, joint: PLANK, fascia: EDGE, fenceOpt: { gaps: [[-37.4, 7.9, 1.5]] } });
  [3, 7, 11, 15, 19].forEach(i => bent(L, shank, i, 1.5, -4, { foot: i < 7 ? 6 : 2.4, hex: PILE, brace: false, stain: i > 8 }));
  // Round deck with the red light tower, opening to the shank and to the neck.
  const circ = (r, y, n) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 2 * Math.PI; return [C[0] + Math.cos(a) * r, y, C[1] + Math.sin(a) * r]; });
  slabbed(L, circ(R, Y - .012, 32).slice(1), WOOD, EDGE);
  fence(b, d, circ(R - .08, Y + .05, 24), { ...rail, gaps: [[-2.1, -19.9, 1.7], [...[at(R, 0)[0], at(R, 0)[2]], 2.9]] });
  lathe(b, ...C, [[3.6, Y + .004], [3.42, Y + .004]], PLANK, { sides: 32 });
  for (const a of [.5, 2.1, 3.7, 5.3]) { const x = C[0] + Math.cos(a) * 3.7, z = C[1] + Math.sin(a) * 3.7; lathe(b, x, z, [[.3, 2.2], [.3, Y - .4]], PILE, { sides: 8 }); lathe(b, x, z, [[.3, -4], [.31, 2.2]], RUST, { sides: 8 }); (L.coll ??= []).push([x, z, .5, Y]); }
  // Neck, stock across it, then the narrow stem out to the arms.
  const deck = pts => slabbed(L, pts, WOOD, EDGE);
  deck([at(4.4, -2.7), at(9.8, -2.7), at(9.8, 2.7), at(4.4, 2.7)]);
  deck([at(6.3, -6), at(8.3, -6), at(8.3, -2.7), at(6.3, -2.7)]); deck([at(6.3, 2.7), at(8.3, 2.7), at(8.3, 6), at(6.3, 6)]);
  for (const k of [-1, 1]) {
    fence(b, d, split([at(4.7, k * 2.62, Y + .06), at(6.38, k * 2.62, Y + .06), at(6.38, k * 5.92, Y + .06), at(8.22, k * 5.92, Y + .06), at(8.22, k * 2.62, Y + .06), at(9.72, k * 2.62, Y + .06), at(9.72, k * 1.2, Y + .06)], 2), rail);
    const q = at(7.3, k * 4.6); lathe(b, q[0], q[2], [[.28, 2.2], [.28, Y - .4]], PILE, { sides: 8 }); lathe(b, q[0], q[2], [[.28, -4], [.29, 2.2]], RUST, { sides: 8 }); L.coll.push([q[0], q[2], .45, Y]);
  }
  const stem = resample([at(9.7, 0), at(15.9, 0)], 2.1).points; walk(L, stem, 1.2, { deck: WOOD, joint: PLANK, fascia: EDGE, fenceOpt: { gaps: [[...[at(16.6, 0)[0], at(16.6, 0)[2]], 1.6]] } });
  // Arms swept back to the land, with a barb on each tip.
  const arm = resample(spline([[5, -34.4], [8, -35], [11.5, -34.4], [15, -32.6], [18, -29.8], [19.6, -26.4], [19.4, -22.6], [18.2, -19.2], [16.6, -16.6]].map(q => P(...q)), 4), 2.3).points;
  walk(L, arm, 1.35, { deck: WOOD, joint: PLANK, fascia: EDGE, fenceOpt: { gaps: [[16.3, -29, 1.5], [20, -30.8, 1.2], [20.9, -25.6, .9], [8.6, -36.4, 1.3], [19.6, -18, 1.3]] } });
  for (const t of [[[6, -35.7], [10.2, -36.2], [9.6, -37.6]], [[17.9, -16.4], [22, -18.5], [19.7, -19.8]]]) {
    deck(t.map(q => P(...q, Y - .015))); const g = t.map(q => P(...q, Y + .06)); fence(b, d, split([g[0], g[2], g[1]], 2), rail);
  }
  for (const i of [1, 4, 8, arm.length - 2]) bent(L, arm, i, 1.2, -4, { r: .3, hex: PILE, brace: false, stain: true, foot: -3 });
  // Two short prongs at the crown, toward the open sea.
  for (const [p, q] of [[[19.6, -31], [23.8, -32.2]], [[20.7, -25.5], [23.9, -25]]]) { const line = split([P(...p), P(...q)], 2); beam(b, line[0], line[2], .75, .3, WOOD); for (const k of [-1, 1]) fence(b, d, offset(line, k * .7, .05), rail); const e = offset(line, .7, .05)[2], f = offset(line, -.7, .05)[2]; fence(b, d, [e, f], rail); }
  // Light tower ornament.
  const [cx, cz] = C, WHITE = 0xd6d4cd;
  lathe(b, cx, cz, [[1.5, Y], [1.5, Y + .22], [1.22, Y + .24], [1.22, Y + .5]], RED, { sides: 16 });
  lathe(b, cx, cz, [[1.18, Y + .5], [1.02, Y + 2.75]], WHITE, { sides: 16 });
  lathe(b, cx, cz, [[1.03, Y + 2.7], [1.5, Y + 2.8], [1.5, Y + 3.02], [1.02, Y + 3.1], [.62, Y + 4.5], [.3, Y + 5.75], [.05, Y + 6.1]], RED, { sides: 16 });
  lathe(b, cx, cz, [[.13, Y + 5.95], [.16, Y + 6.1], [.05, Y + 6.25], [0, Y + 6.26]], WHITE, { sides: 6 });
  // Blue band windows under the eave with one lit pane, and a red arched door.
  for (let k = 0; k < 8; k++) { const a = k / 4 * Math.PI + .2, x = cx + Math.cos(a) * 1.035, z = cz + Math.sin(a) * 1.035; rbox(b, x, z, a + Math.PI / 2, .42, .1, Y + 1.72, Y + 2.35, k % 4 ? 0x3d6a92 : 0xe6cf98, k % 4 ? 0 : GLOW); }
  { const a = 2.6, x = cx + Math.cos(a) * 1.1, z = cz + Math.sin(a) * 1.1; rbox(b, x, z, a + Math.PI / 2, .66, .2, Y + .5, Y + 1.55, 0x8d2f27); }
  // Ship wheel on a stand on the neck, facing the sea.
  const c = at(8.8, 0, Y + 1.35); post(b, at(8.8, 0), 1.35, .09, 0x6d5136);
  const wheel = (r, a) => add(c, [N[0] * Math.cos(a) * r, Math.sin(a) * r, N[2] * Math.cos(a) * r]);
  for (const r of [.62, .4]) tube(r > .5 ? b : d, Array.from({ length: 16 }, (_, i) => wheel(r, i / 8 * Math.PI)), .04, 0x7a5a3a, { sides: 5, closed: true });
  for (let i = 0; i < 8; i++) tube(b, [c, wheel(.82, i / 4 * Math.PI)], .025, 0x7a5a3a, { sides: 4 });
  // Stair along the landward side down to the beach path.
  const s0 = [-36.6, 9.6], sd = unit([12.4, 0, -7.6]), sn = [-sd[2], 0, sd[0]], st = (s, t, y) => add(add([s0[0], y, s0[1]], sd, s), sn, t), G = 1.6, m = 46, run = .3;
  beam(b, add(shank[8], [0, -.01, 0]).map((v, k) => k === 1 ? Y - .01 : [-37.4, 0, 7.6][k]), [-37.2, Y - .01, 10.4], 1.5, .3, WOOD);
  for (let k = 0; k < m; k++) { const y = Y - (k + 1) * (Y - G) / m; beam(b, st(k * run, .9, y), st((k + 1) * run, .9, y), 1.3, .07, PLANK, 0, { ends: false, bottom: false }); }
  for (const t of [-.42, 2.22]) {
    const e = [st(0, t, Y - .12), st(m * run, t, G - .12)]; tube(b, e, .1, STEEL, { sides: 4 });
    fence(b, d, Array.from({ length: 9 }, (_, k) => st(m * run * k / 8, t, lerp(Y, G, k / 8))), rail);
    for (const k of [.3, .65]) { const p = st(m * run * k, t, 0); post(b, [p[0], -2, p[2]], lerp(Y, G, k) + 1.9, .1, STEEL); }
  }
  { const q = st(m * run, .9, 0), a = Math.atan2(sd[2], sd[0]); rbox(b, q[0], q[2], a, 1.6, 3, -3, G - .05, 0xa9a69e); }
  // Abutment on the bluff.
  rbox(b, -58.4, 17.6, -.5, 4.6, 4.2, 3, Y - .02, 0xa9a69e);
  for (const k of [-1, 1]) fence(b, d, [add(shank[0], [-2.6, 0, 1.4]), shank[0]].map((p, i) => add(p, [.48 * k * (i ? 1.6 : 1.9), 0, .87 * k * (i ? 1.6 : 1.9)])), { hex: STEEL, wires: 4 });
  return L;
}
/** Thick polygon deck. */
function slabbed(L, ring, hex, side, bucket = 0) {
  const { b } = L, r2 = ring.map(p => [p[0], p[2]]), y = ring[0][1];
  slab(b, r2, y, hex, { bucket }); slab(b, r2, y - .4, 0x7b7f80, { down: true });
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; b.pushQuad(0, [p[0], y - .4, p[2]], [p[0], y + .06, p[2]], [q[0], y + .06, q[2]], [q[0], y - .4, q[2]], side); });
}
/** Round deck with railing; the railing stays open at gaps [x, z, r]. */
function round(L, c, r, gaps, { hex = WOOD, wires = 4, fascia = STEEL, h = 1.15, n = 32, floor = 0 } = {}) {
  const ring = (q, y, m) => Array.from({ length: m + 1 }, (_, i) => { const a = i / m * 2 * Math.PI; return [c[0] + Math.cos(a) * q, y, c[2] + Math.sin(a) * q]; });
  slabbed(L, ring(r, c[1] - .012, n).slice(1), hex, fascia, floor);
  fence(L.b, L.d, ring(r - .08, c[1] + .05, Math.round(r * 5)), { hex: STEEL, wires, h, gaps });
}
/** Samsa plan traced from aerial imagery (viewed only): approach, round junction, two legs and an arc. */
function samsa() {
  const L = createLeveled({ flat: true, emissive: [1, .84, .56] }), { b, d } = L, Y = 4.2, DECK = 0x94847a, FASCIA = 0xc9c6c0; L.coll = [];
  const P = ([x, z], y = Y) => [x, y, z], arc = pts => spline(pts, 3);
  const outer = [[-61.5, -18.4], [-28.2, -10.9], [-27.2, -12], [-25, -12.9], [-22.2, -12.7], [-20.4, -12],
    [10, -35.6], ...arc([[13.2, -30.4], [16.6, -23.4], [19.2, -16], [20.5, -8], [20.2, 0], [18, 8.6], [14, 16.4], [8.6, 23], [2, 28.5]]), [-5, 33.4],
    [-22.8, -2.5], [-25.4, -2.3], [-27.8, -4], [-28.8, -6.4], [-61.5, -14.4]];
  const inner = [[-17.9, -9.4], [8.4, -29], ...arc([[11.4, -24], [14, -17], [15.6, -8], [15.2, 1], [12.4, 9], [8.2, 15.6], [3, 21.4]]), [-3.8, 26.9], [-18.8, -3.9], [-18, -6.4]];
  slab(b, outer, Y, DECK, { holes: [inner] }); slab(b, outer, Y - .45, 0x74777a, { holes: [inner], down: true });
  for (const r of [outer, inner]) r.forEach((p, i) => {
    const q = r[(i + 1) % r.length]; if (r === outer && i === r.length - 1) return;
    b.pushQuad(0, P(p, Y - .5), P(p, Y + .1), P(q, Y + .1), P(q, Y - .5), FASCIA);
    b.pushQuad(GLOW, P(p, Y + .101), P(p, Y + .14), P(q, Y + .14), P(q, Y + .101), 0xffe6b8);
  });
  // Rails follow both edges, posts about 2.4 m apart, open at the shore.
  const steps = pts => pts.flatMap((p, i) => { const q = pts[i + 1]; if (!q) return [p]; const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2.4)); return Array.from({ length: n }, (_, k) => [lerp(p[0], q[0], k / n), lerp(p[1], q[1], k / n)]); });
  // Pull a ring in by 8 cm so that the rail stands on the deck.
  const inset = (r, k) => r.map((p, i) => { const a = r[Math.max(0, i - 1)], c = r[Math.min(r.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [p[0] - (c[1] - a[1]) / l * .09 * k, p[1] + (c[0] - a[0]) / l * .09 * k]; });
  const rail = { hex: 0xc4c8c8, wires: 4, h: 1.2 };
  fence(b, d, steps(inset(outer, 1)).map(p => P(p, Y + .08)), rail);
  fence(b, d, steps([...inset(inner, -1), inset(inner, -1)[0]]).map(p => P(p, Y + .08)), rail);
  // Board joints, laid across each part of the walk.
  const joints = (a, c, w) => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]), h = [(c[0] - a[0]) / l, (c[1] - a[1]) / l]; for (let t = .4; t < l; t += .8) { const x = a[0] + h[0] * t, z = a[1] + h[1] * t, at = (u, v) => [x + h[0] * u - h[1] * v, Y + .012, z + h[1] * u + h[0] * v]; d.pushQuad(0, at(-.012, -w), at(.012, -w), at(.012, w), at(-.012, w), 0x74605a, [0, 1, 0]); } };
  joints([-61.4, -16.4], [-29, -8.6], 1.85); joints([-18.6, -11.2], [8.2, -30.6], 1.45); joints([-20.6, -1.8], [-5.6, 28], 1.5);
  const mid = arc([[10.6, -30.6], [14, -23.6], [16.6, -16.4], [18, -8], [17.7, .6], [15.2, 8.8], [11.2, 16], [5.8, 22.2], [-1.6, 28]]);
  for (let i = 0; i + 1 < mid.length; i++) joints(mid[i], mid[i + 1], 2.05);
  // Round floor pattern at the junction and four six-sided floor windows on the arc.
  for (const [r0, r1] of [[4.2, 4], [2.2, 2], [.7, .02]]) lathe(b, -24.2, -7.6, [[r0, Y + .008], [r1, Y + .008]], 0xc9b9ac, { sides: 24 });
  for (const [x, z] of [[17.5, -17.4], [18.1, 2.1], [13.4, 14.8], [6.6, 23.8]]) {
    lathe(b, x, z, [[1.15, Y], [1.15, Y + .1], [.8, Y + .1], [.8, Y + .01]], 0xd2cdb9, { sides: 6, hard: true });
    lathe(b, x, z, [[.8, Y + .02], [.01, Y + .02]], 0x5f8c93, { sides: 6, hard: true, bucket: GLASS });
  }
  // Pile pairs with cap beams, in shallow water.
  const bents = [[[-57, -15.6], [-.23, -1]], [[-48, -13.4], [-.23, -1]], [[-39, -11.3], [-.23, -1]], [[-31.5, -9.4], [-.23, -1]], [[-24.2, -7.6], [1, 0]],
    [[-12, -15.8], [.59, .81]], [[-3, -22.4], [.59, .81]], [[5.5, -28.6], [.59, .81]], [[-17, 5.2], [.89, -.45]], [[-12.4, 14.4], [.89, -.45]], [[-7.6, 24], [.89, -.45]],
    ...[1, 6, 10, 14, 18, 22].map(i => { const a = mid[i - 1], c = mid[i + 1], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [mid[i], [-(c[1] - a[1]) / l, (c[0] - a[0]) / l]]; })];
  for (const [[x, z], n] of bents) {
    beam(b, [x - n[0] * 1.6, Y - .45, z - n[1] * 1.6], [x + n[0] * 1.6, Y - .45, z + n[1] * 1.6], .3, .45, 0xaaa79f);
    for (const k of [-1.15, 1.15]) { const px = x + n[0] * k, pz = z + n[1] * k; lathe(b, px, pz, [[.32, -4], [.32, .7], [.29, .72], [.29, Y - .85]], 0x9c9a92, { sides: 10 }); L.coll.push([px, pz, .45, Y - .4]); }
  }
  // Shore landing with blue posts.
  rbox(b, -64, -17, .23, 5.4, 5.4, -2, Y - .02, 0xa9a69e);
  for (const z of [-19.4, -14.2]) post(b, [-62, Y - .02, z], 1.6, .17, 0x6a8794);
  return L;
}
/** Deunggisan plan traced from aerial imagery (viewed only): thin land part, round lookout, glass part, end lookout. */
function deunggi() {
  const L = createLeveled({ emissive: [.75, .88, 1] }), { b, d } = L, Y = 20, WH = 0xd2d3cf, BOARD = 0x9b8a74; L.coll = [];
  const P = (x, z, y = Y) => [x, y, z], f = { hex: STEEL, wires: 5, h: 1.25 };
  const land = resample([P(-87, .4), P(-9.8, 0)], 3.2).points, sea = resample([P(-2.2, -.05), P(41, -.7)], 3.1).points;
  walk(L, land, 1.05, { deck: BOARD, fascia: WH, girder: .7, fenceOpt: { wires: 5, h: 1.25 } });
  walk(L, sea, 1.5, { deck: BOARD, fascia: WH, girder: .7, glass: () => true, fenceOpt: { wires: 5, h: 1.25 } });
  round(L, P(-6, 0), 4, [[-10, 0, 1.15], [-2, 0, 1.6]], { hex: BOARD, fascia: WH, wires: 5, h: 1.25 });
  round(L, P(45, -.75), 4.2, [[40.8, -.7, 1.6]], { hex: BOARD, fascia: WH, wires: 5, h: 1.25 });
  // White outer ring beam of the lookouts.
  for (const [x, z, r] of [[-6, 0, 4.35], [45, -.75, 4.55]]) lathe(b, x, z, [[r - .35, Y - .75], [r, Y - .7], [r, Y - .12], [r - .35, Y - .08]], WH, { sides: 32 });
  // Slender truss below, deepest between the piers.
  const piers = [[-76, 1], [-49, 1.15], [-6, 1.3], [45, 1.35]];
  const depth = x => { for (let i = 0; i + 1 < piers.length; i++) if (x >= piers[i][0] && x <= piers[i + 1][0]) return 1.2 + 1.5 * Math.sin(Math.PI * (x - piers[i][0]) / (piers[i + 1][0] - piers[i][0])); return 1.2; };
  for (const line of [land, sea]) {
    const low = line.map(p => [p[0], Y - depth(p[0]), p[2]]);
    tube(b, low, .17, WH, { sides: 6 });
    for (let i = 0; i + 1 < line.length; i++) for (const k of [-1, 1]) { const q = offsetAt(line, i + (i % 2 ? 1 : 0), k * .7); tube(b, i % 2 ? [low[i], add(q, [0, -.8, 0])] : [add(q, [0, -.8, 0]), low[i + 1]], .055, WH, { sides: 3 }); }
  }
  // Piers: tapering concrete shafts with a steel V head. The coast road passes between the first two.
  const g = [10, 3, -4, -4];
  piers.forEach(([x, r], i) => {
    const z = i === 3 ? -.75 : i ? 0 : .3, base = g[i] - 3, y = Math.max(0, g[i]) + (i > 1 ? 1.8 : .4);
    lathe(b, x, z, [[r * 1.9, base], [r * 1.9, y], [r * 1.05, y + .5], [r * .74, Y - 5], [r * .95, Y - 4.7], [r * .95, Y - 4.4], [.02, Y - 4.38]], 0xb7b5ad, { sides: 18 });
    L.coll.push([x, z, r * 1.7, Y - 4]);
    for (const k of [-1, 1]) for (const s of [-1, 1]) tube(b, [[x + k * .35, Y - 4.4, z + s * .2], [x + k * 2.9, Y - .8, z + s * .75]], t => lerp(.22, .14, t), WH, { sides: 8 });
  });
  figure(L, P(45, -.75));
  // Land end: stone faced abutment on the knoll and one flight of steps down.
  const G = 11.4, x0 = -87;
  rbox(b, x0 - 2.4, .4, 0, 5, 4.4, G - 4, Y - .03, 0xa39c8e);
  for (let r = 0; r < 9; r++) for (const s of [-1, 1]) d.pushQuad(0, [x0 - 4.9, G + r, .4 + s * 2.215], [x0 - 4.9, G + r + .05, .4 + s * 2.215], [x0 + .1, G + r + .05, .4 + s * 2.215], [x0 + .1, G + r, .4 + s * 2.215], 0x7c766b, [0, 0, s]);
  const m = 44, run = .3, rise = (Y - G) / m;
  for (let k = 0; k < m; k++) beam(b, [x0 - 4.9 - k * run, Y - (k + 1) * rise, .4], [x0 - 4.9 - (k + 1) * run, Y - (k + 1) * rise, .4], 1.3, rise + .02, 0x9f998d, 0, { bottom: false, ends: true });
  for (const s of [-1, 1]) {
    const z = .4 + s * 1.36, e = x0 - 4.9 - m * run;
    b.pushQuad(0, [x0 - 4.9, G - 3, z], [x0 - 4.9, Y + .05, z], [e, G + .05, z], [e, G - 3, z], 0xa39c8e, [0, 0, s]);
    fence(b, d, Array.from({ length: 9 }, (_, k) => [lerp(x0 - 4.9, e, k / 8), lerp(Y, G, k / 8), z]), f);
    fence(b, d, [[x0 - 4.8, Y, z], [x0 - 4.8, Y, .4 + s * 2.1], [x0 - 2.4, Y, .4 + s * 2.1], [x0, Y, .4 + s * 2.1], [x0, Y, .4 + s * 1.1]], f);
  }
  L.coll.push([x0 - 2.4, .4, 2.4, Y]);
  return L;
}
/** Bronze woman in a flowing robe standing in the coil of a dragon. */
function figure(L, c) {
  const { b, d } = L, BR = 0x8c8a78, S = 1.15, P = (x, y, z) => [c[0] + x * S, c[1] + y * S, c[2] + z * S];
  lathe(b, c[0], c[2], [[1.5, c[1]], [1.5, c[1] + .35], [1.35, c[1] + .4], [.02, c[1] + .41]], 0x6f716d, { sides: 24 });
  const coil = Array.from({ length: 44 }, (_, i) => { const t = i / 43, a = t * Math.PI * 3.6; return P(Math.cos(a) * lerp(1.05, .5, t), .5 + t * 1.55 + Math.sin(t * 12) * .06, Math.sin(a) * lerp(1.05, .5, t)); });
  tube(b, coil, t => .05 + .2 * Math.sin(Math.PI * Math.min(1, t * .75 + .2)), 0x7d8c80, { sides: 8 });
  coil.forEach((p, i) => { if (i % 3 === 1 && i < 42) { const o = unit([p[0] - c[0], 0, p[2] - c[2]]); d.pushTri(0, add(add(p, o, .1), [0, .16, 0]), add(add(p, o, .16), [0, .42, 0]), add(add(coil[i + 1], o, .1), [0, .16, 0]), 0xa29a72); } });
  // Dragon head looking out to sea.
  const h = coil.at(-1), f = P(1.05, 2.45, -.25);
  tube(b, [h, add(h, add(f, h, -1), .5), f, add(f, [.32, -.08, -.08])], t => [.2, .22, .2, .07][Math.round(t * 3)], 0x7d8c80, { sides: 8 });
  for (const s of [-1, 1]) tube(d, [add(f, [-.05, .14, s * .1]), add(f, [-.4, .42, s * .2])], t => lerp(.045, .01, t), 0xa29a72, { sides: 5 });
  // Robe, sash, shoulders, head with a bun.
  surface(b, (u, v) => { const a = -u * Math.PI * 2, r = [.62, .5, .38, .27, .22, .3, .29, .1][Math.min(7, Math.round(v * 7))] * (1 + .1 * (1 - v) * Math.sin(a * 7)); return P(Math.cos(a) * r * .95, .35 + v * 2.55, Math.sin(a) * r * .8); }, 28, 7, BR);
  surface(b, (u, v) => { const a = -u * Math.PI * 2, e = (v - .5) * Math.PI * .99; return P(Math.cos(a) * Math.cos(e) * .15, 3.08 + Math.sin(e) * .2, Math.sin(a) * Math.cos(e) * .16); }, 12, 8, BR);
  surface(b, (u, v) => { const a = -u * Math.PI * 2, e = (v - .5) * Math.PI * .99; return P(-.08 + Math.cos(a) * Math.cos(e) * .1, 3.3 + Math.sin(e) * .1, Math.sin(a) * Math.cos(e) * .1); }, 10, 6, 0x6d6b5c);
  for (const s of [-1, 1]) tube(b, [P(0, 2.7, s * .25), P(.22, 2.4, s * .42), P(.6, 2.55 + s * .12, s * .3)], t => lerp(.1, .05, t), BR, { sides: 6 });
  // Scarf streaming back.
  const sc = i => P(-.15 - i * .16, 2.65 + Math.sin(i * .9) * .13 + i * .05, Math.sin(i * .7) * .16);
  for (let i = 0; i < 8; i++) b.pushQuad(0, sc(i), add(sc(i), [0, .26, 0]), add(sc(i + 1), [0, .24, 0]), sc(i + 1), 0x9c9a86);
}
export const build = id => ({ 'sky-pohang-igari-anchor': igari, 'sky-yeongdeok-samsa-walk': samsa, 'sky-uljin-deunggisan': deunggi })[id]();
