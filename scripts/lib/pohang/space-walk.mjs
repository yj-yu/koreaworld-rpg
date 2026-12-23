// Pohang Space Walk, Hwanho Park. Published: 333 m track, 60 m by 57 m (717 steps is the usual count),
// 25 m high, a loop at the centre that is closed to walkers, all steel, lit at night.
// Place, loop direction and the lobes of the track follow aerial imagery (viewed only, 2026).
// Round blue grey columns, close upright bars in the railing, broad stepped underside: visitor photo
// https://tong.visitkorea.or.kr/cms/resource/63/4078963_image2_1.jpg (viewed only).
// Estimated: heights along the path, tube sizes, track width, column places.
import { tube, GLOW, addPolyFrustum } from '../leveled-kit.mjs';
import { createLeveled, add, unit, cross, spline, resample, beam, post, lerp } from './common.mjs';

const STEEL = 0xaeb4b8, DARK = 0x8d9498, TREAD = 0xa4a9ab, R = 5.7, COL = 0x8796a1;
// u runs along the loop (south east), v to its right.
const turn = ([u, v, y]) => [(u - v) * Math.SQRT1_2, y, (u + v) * Math.SQRT1_2];
// Terrain height relative to the origin (public elevation tiles, 15 m grid, from x -50, z -45).
const DEM = [[50.3, 55.3, 57.3, 56.3, 54.3, 51.7, 49.3], [50.5, 56, 58.4, 57.7, 55.4, 53.5, 52.1], [52, 57, 59.4, 58.6, 56.4, 54.4, 52.8], [53.2, 56.9, 59.2, 58.2, 56.3, 54.1, 51.7], [52.4, 55.2, 56.9, 56.7, 55.1, 52.6, 49.8], [49.5, 52.1, 53.2, 53.9, 53, 50.1, 47.4], [45.6, 48.3, 49.7, 50.6, 50.2, 47.7, 45.1]];
export function ground(x, z) {
  const u = Math.max(0, Math.min(5.999, (x + 50) / 15)), v = Math.max(0, Math.min(5.999, (z + 45) / 15)), i = u | 0, j = v | 0;
  return lerp(lerp(DEM[j][i], DEM[j][i + 1], u - i), lerp(DEM[j + 1][i], DEM[j + 1][i + 1], u - i), v - j) - 57.57;
}
export function build() {
  const L = createLeveled({ matte: { rough: .42, metal: .55 }, emissive: [1, .84, .6] }), { b, d } = L;
  // x, z from the loop, height above the origin. Clockwise from the south east end of the loop.
  const plan0 = [[.4, 2.4, 13.3], [3.5, 5.5, 12.9], [8, 7.6, 12.6], [13.5, 4, 14.2], [17.5, -4, 16.6], [17.5, -11.5, 17.6], [14.5, -17, 16.6], [10.5, -23, 14.2], [6, -29, 11.2], [.5, -30, 8.6], [-1.6, -24.5, 6.6], [.2, -18.5, 5], [-3.5, -13.4, 3.9], [-10, -13, 3.3], [-16, -11.4, 3.2], [-20.5, -15, 4.2], [-24.5, -21.5, 7.4], [-29, -27.4, 11.6], [-36, -29, 15.4], [-42.5, -22.5, 18.2], [-44.5, -13, 19], [-40.5, -6.6, 17.6], [-32.5, -6.6, 15],
    [-24.5, -2, 12.6], [-18.6, 1, 11.8], [-15.4, 7, 12.2], [-12.4, 13, 13.4], [-8.6, 21, 15.6], [-4.4, 28, 16.9], [.8, 30.4, 16.7], [4.6, 26.6, 15.5], [3.6, 19.6, 13.9], [-1, 13.4, 12.5], [-6, 9, 11.9], [-9, 3, 12.1], [-8.8, -3.4, 12.8], [-6, -6.6, 13.1], [-3.2, -5.4, 13.3], [-.4, -2.4, 13.3]];
  const open = resample(spline(plan0.map(([x, z, y]) => [x, y, z]), 14), .3).points.map(p => ({ p }));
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
      // Upright bars between posts, close up only, on one low rail.
      d.pushQuad(0, at(f, k * W, .1), at(f, k * W, .14), at(g, k * W, .14), at(g, k * W, .1), 0xa3abb0);
      for (const t of f.loop ? [.5] : [.33, .67]) { const a = at(f, k * W, .12), c = at(g, k * W, .12), a1 = at(f, k * W, 1.08), c1 = at(g, k * W, 1.08), m = a.map((v, z) => lerp(v, c[z], t)), m1 = a1.map((v, z) => lerp(v, c1[z], t)), v = f.h.map(v => v * .016); d.pushQuad(0, add(m, v), add(m1, v), add(m1, v, -1), add(m, v, -1), 0xa3abb0); }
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
    const lean = (j % 2 ? .3 : -.3), top = at(f, 0, -.4), foot = [top[0] + f.side[0] * lean, 0, top[2] + f.side[2] * lean];
    const g = ground(foot[0], foot[2]);
    if (top[1] - g < 1.6) { next = j + 2; return; }
    // Keep clear of the lower track.
    if (plan.some(p => p[1] < top[1] - 2 && Math.hypot(p[0] - foot[0], p[2] - foot[2]) < 1.6)) return;
    next = j + 4; foot[1] = g - 1.5;
    tube(b, [foot, top], t => lerp(.27, .23, t), COL, { sides: 5 });
    tube(b, [at(f, -.42, -.32), at(f, .42, -.32)], .1, COL, { sides: 4 });
    addPolyFrustum(b, { cx: foot[0], cz: foot[2], y0: g - 1.5, y1: g + .12, r0: .62, r1: .62, sides: 6, hex: 0xa9a69e });
    coll.push([foot[0], foot[2], g]);
  });
  // Four leaning struts carry the loop.
  for (const [e, k] of [[-1, -1], [1, 1]]) for (const s of [0, 1]) {
    const f = loop[Math.round(e < 0 ? N * .78 : N * .2)], p = add(f.p, turn([e * .1, k * .2, 0])), foot = turn([e * (6 + s * 4), k * (3.5 + s * 3), 0]);
    foot[1] = ground(foot[0], foot[2]) - 1.5;
    tube(b, [foot, p], .2, COL, { sides: 5 }); coll.push([foot[0], foot[2], foot[1] + 1.5]);
  }
  // Entrance deck at the low point with stairs down to the ground.
  const e = open.reduce((a, o) => o.p[1] < a.p[1] ? o : a), n0 = unit([e.h[2], 0, -e.h[0]]), g0 = ground(...[0, 2].map(k => e.p[k] + n0[k] * 5));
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
