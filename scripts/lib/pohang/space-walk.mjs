// Pohang Space Walk, Hwanho Park. Published: 333 m track, 60 m by 57 m (717 steps is the usual count),
// 25 m high, a loop at the centre that is closed to walkers, all steel, lit at night.
// Estimated: the exact path, tube sizes, track width, column places.
import { tube, GLOW, addPolyFrustum } from '../leveled-kit.mjs';
import { createLeveled, add, unit, cross, spline, resample, beam, post, lerp } from './common.mjs';

const STEEL = 0xaeb4b8, DARK = 0x8d9498, TREAD = 0xa4a9ab, R = 5.7;
const turn = ([u, v, y]) => [(u + v) * Math.SQRT1_2, y, (v - u) * Math.SQRT1_2];
// Terrain height relative to the origin (public elevation tiles, 15 m grid, x and z from -45).
const DEM = [[34.4, 34.6, 31.9, 27.9, 25.5, 23.8, 21.2], [37.2, 36.4, 32.9, 28.2, 24.5, 22.4, 20.4], [40, 38.1, 33.5, 28.2, 24.1, 21.9, 20.4], [43.5, 39.9, 33.4, 27.4, 23.6, 22.1, 21.4], [48, 42, 33.8, 27.3, 23.6, 22.8, 22.8], [51.9, 44.5, 35.6, 28.9, 25.3, 24.8, 25.2], [54.2, 46.8, 38.8, 32.5, 28.8, 27.8, 28.1]];
export function ground(x, z) {
  const u = Math.max(0, Math.min(5.999, (x + 60) / 15)), v = Math.max(0, Math.min(5.999, (z + 45) / 15)), i = u | 0, j = v | 0;
  return lerp(lerp(DEM[j][i], DEM[j][i + 1], u - i), lerp(DEM[j + 1][i], DEM[j + 1][i + 1], u - i), v - j) - 23.6;
}
export function build() {
  const L = createLeveled({ matte: { rough: .42, metal: .55 }, emissive: [1, .84, .6] }), { b, d } = L;
  const ctrl = [[2, 1.4, 13.3], [6, 1.6, 12.9], [13, 1.5, 12.4], [23, -3, 16], [31, 7, 17], [26, 19, 11], [15, 25, 5.8], [4, 21, 2.2], [-3, 21, 2], [-10, 25, 4], [-20, 27.5, 8.4],
    [-30, 20, 12.3], [-26.5, 6, 14.4], [-29, -7, 17.4], [-24.5, -20, 19], [-13, -27, 15.8], [0, -21.5, 11], [12, -27.5, 13.6], [23, -22, 16.8], [20.5, -12.5, 14.8], [8, -10.5, 11.6], [-5, -13, 10.6], [-19.5, -10, 11], [-20.5, -2.8, 12.2], [-8, -1.5, 12.9], [-2, -1.4, 13.3]];
  const open = resample(spline(ctrl, 14), .3).points.map(p => ({ p: turn(p) }));
  // Heading per point keeps the steps upright, also upside down in the loop.
  open.forEach((o, i) => { const a = open[Math.max(0, i - 1)].p, c = open[Math.min(open.length - 1, i + 1)].p; o.t = unit(add(c, a, -1)); o.h = unit([o.t[0], 0, o.t[2]]); });
  const loop = [], h = turn([1, 0, 0]), N = 130;
  const A = [-2, -1.4], B = [2, 1.4];
  for (let k = 1; k < N; k++) {
    const a = k / N * Math.PI * 2, e = k / N, u = lerp(A[0], B[0], e) + Math.sin(a) * R * (1 - .1 * (1 - Math.cos(a)) / 2), v = lerp(A[1], B[1], e * e * (3 - 2 * e)), y = 13.3 + (1 - Math.cos(a)) * R * 1.02;
    loop.push({ p: turn([u, v, y]), t: unit(add(h.map(x => x * Math.cos(a)), [0, 1, 0], Math.sin(a))), h, loop: true });
  }
  const all = [...open, ...loop], n = all.length;
  const dist = [0]; for (let i = 1; i <= n; i++) dist.push(dist[i - 1] + Math.hypot(...add(all[i % n].p, all[i - 1].p, -1)));
  const len = dist[n];
  L.note = `track ${len.toFixed(1)} m`;
  let i = 0;
  const frame = s => { while (i < n - 1 && dist[i + 1] < s) i++; const o = all[i], q = all[(i + 1) % n], t = Math.max(0, Math.min(1, (s - dist[i]) / (dist[i + 1] - dist[i]))); const side = unit([-o.h[2], 0, o.h[0]]);
    return { p: o.p.map((v, k) => lerp(v, q.p[k], t)), t: o.t, h: o.loop ? o.t : o.h, side, up: o.loop ? cross(side, o.t) : [0, 1, 0], loop: o.loop }; };
  // Stringer tubes, handrails, rail light. Tighter spacing in the loop.
  const S = []; for (let s = 0; s < len;) { const f = frame(s); S.push(f); s += f.loop ? 1.25 : 2.45; }
  const at = (f, o, u) => add(add(f.p, f.side, o), f.up, u);
  const W = .72;
  for (const k of [-1, 1]) {
    tube(b, S.map(f => at(f, k * .42, -.32)), .13, STEEL, { sides: 5, closed: true });
    tube(b, S.map(f => at(f, k * W, 1.1)), .032, STEEL, { sides: 3, closed: true });
    for (let j = 0; j < S.length; j++) {
      const f = S[j], g = S[(j + 1) % S.length];
      b.pushQuad(GLOW, at(f, k * (W - .05), 1.03), at(f, k * (W - .05), 1.07), at(g, k * (W - .05), 1.07), at(g, k * (W - .05), 1.03), 0xffe3b4);
      const p = at(f, k * W, -.06), q = at(f, k * W, 1.1), w = f.h.map(v => v * .028);
      b.pushQuad(0, add(p, w), add(q, w), add(q, w, -1), add(p, w, -1), STEEL);
      // Three fine wires between posts, close up only.
      for (const y of [.3, .56, .82]) d.pushQuad(0, at(f, k * W, y), at(f, k * W, y + .02), at(g, k * W, y + .02), at(g, k * W, y), 0xb7bcbe);
      // Bracket from tube to post.
      d.pushQuad(0, at(f, k * .42, -.3), at(f, k * W, -.1), at(f, k * W, -.03), at(f, k * .42, -.12), DARK);
    }
  }
  // 717 steps, open risers.
  i = 0;
  for (let k = 0; k < 717; k++) {
    const f = frame((k + .5) / 717 * len), o = .19, w = .66;
    const c = (a, e, u) => add(at(f, a * w, u), f.h, e * o);
    b.pushQuad(0, c(-1, -1, -.04), c(1, -1, -.04), c(1, 1, -.04), c(-1, 1, -.04), TREAD, f.up);
    for (const e of [-1, 1]) d.pushQuad(0, c(-1, e, -.09), c(-1, e, -.04), c(1, e, -.04), c(1, e, -.09), 0xc4c8c9);
  }
  // Slender columns with a small cross arm, set into round footings.
  let next = 7; const coll = [];
  const plan = open.filter((_, k) => k % 3 === 0).map(o => o.p);
  S.forEach((f, j) => {
    if (f.loop || j < next) return;
    const lean = (j % 2 ? .9 : -.9), top = at(f, 0, -.4), foot = [top[0] + f.side[0] * lean, 0, top[2] + f.side[2] * lean];
    const g = ground(foot[0], foot[2]);
    if (top[1] - g < 1.6) { next = j + 2; return; }
    // Keep clear of the lower track.
    if (plan.some(p => p[1] < top[1] - 2 && Math.hypot(p[0] - foot[0], p[2] - foot[2]) < 1.6)) return;
    next = j + 4; foot[1] = g - 1.5;
    tube(b, [foot, top], t => lerp(.17, .11, t), STEEL, { sides: 6 });
    tube(b, [at(f, -.42, -.32), at(f, .42, -.32)], .08, STEEL, { sides: 4 });
    addPolyFrustum(b, { cx: foot[0], cz: foot[2], y0: g - 1.5, y1: g + .12, r0: .5, r1: .5, sides: 6, hex: 0xa9a69e });
    coll.push([foot[0], foot[2], g]);
  });
  // Four leaning struts carry the loop.
  for (const [e, k] of [[-1, -1], [1, 1]]) for (const s of [0, 1]) {
    const f = loop[Math.round(e < 0 ? N * .78 : N * .2)], p = add(f.p, turn([e * .1, k * .2, 0])), foot = turn([e * (6 + s * 4), k * (3.5 + s * 3), 0]);
    foot[1] = ground(foot[0], foot[2]) - 1.5;
    tube(b, [foot, p], .15, STEEL, { sides: 6 }); coll.push([foot[0], foot[2], foot[1] + 1.5]);
  }
  // Entrance deck at the low point with stairs down to the ground.
  const e = open.reduce((a, o) => o.p[1] < a.p[1] ? o : a), n0 = unit([-e.h[2], 0, e.h[0]]), g0 = ground(...[0, 2].map(k => e.p[k] + n0[k] * 5));
  const pt = (o, a, y) => add(add([e.p[0], y, e.p[2]], n0, o), e.h, a), Y = e.p[1] - .04;
  beam(b, pt(.75, 0, Y), pt(3, 0, Y), 1.6, .18, TREAD);
  const rise = Y - g0, m = Math.max(4, Math.round(rise / .17)), run = .3;
  for (let k = 0; k < m; k++) beam(b, pt(3 + k * run, 0, Y - k * rise / m), pt(3.3 + k * run, 0, Y - k * rise / m), 1.2, .06, TREAD);
  for (const a of [-1.2, 1.2]) {
    tube(b, [pt(3, a, Y + 1.1), pt(3 + m * run, a, g0 + 1.1)], .035, STEEL, { sides: 4 });
    tube(b, [pt(3, a, Y - .1), pt(3 + m * run, a, g0 - .1)], .09, STEEL, { sides: 4 });
    for (let k = 0; k <= 3; k++) { const p = pt(3 + m * run * k / 3, a, lerp(Y, g0, k / 3)); post(b, p, 1.1, .03, STEEL); }
    post(b, pt(2.8, a, g0 - 1.5), rise + 1.4, .1, STEEL);
  }
  // Gates that keep walkers off the loop.
  for (const [q, s] of [[open[8], 1], [open.at(-9), -1]]) for (let k = -3; k <= 3; k++) {
    const sd = [-q.h[2], 0, q.h[0]]; post(d, add(q.p, sd, k * .2), 1.25, .02, DARK);
  }
  L.coll = coll; return L;
}
