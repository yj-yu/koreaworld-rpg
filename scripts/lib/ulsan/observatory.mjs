// Ulsan Bridge Observatory: tapered shaft with layered cladding under a faceted glass drum, on a low base
// whose clay coloured cafe wing rises to the south and hangs over its rounded end.
// Elevations compared by eye with visitor photos (Korea Tourism Organization, nothing stored):
//   https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=bb7024e3-0e50-495e-9d4f-7a1050a21793
// Base outline: OpenStreetMap contributors (ODbL). Place and turn of the shaft: aerial view.
// Estimated: the west and north faces (taken as the mirror of those seen), drum size, roof house height.
import { slab, tube, walls, railing, ribbon, GLASS, GLOW } from '../leveled-kit.mjs';
import { lettering } from '../r8-busan-b/jamo.mjs';
import { circle, grow, ringWall } from './shared.mjs';

// OSM outline, local metres. The south end is round.
const PLAN = [[-12.4, -24.3], [-4.3, -26.2], [-2.6, -20], [-2.9, -27.8], [4.7, -29.6], [8.4, -5.8], [12.1, 18], [11.7, 20.9], [10.2, 23.2], [7.1, 25.2], [4.2, 25.9], [1.2, 25.2], [-1, 23.6], [-2.6, 21.2], [-6.1, 5.2], [-10.7, -1.3], [-9.1, -9.3]];
const WHITE = 0xc3c8c8, CREAM = 0xcfcabd, CLAY = 0xa8654b, PALE = 0xb9bebe, STONE = 0x9b968c, GL = 0x477f8c, GL2 = 0x568f9b, DARK = 0x4d575c, JOINT = 0x9da2a1, STEEL = 0xb4b9ba;
const CLAYS = [0xa5664e, 0xb27156, 0x98594a, 0xab6b54, 0xba7c60];
const TERRACE = 5.95, SOFFIT = 47.5, CX = .3, mix = (a, c, t) => a + (c - a) * t;

export function observatory(L) {
  const { b, d } = L;
  base(L);
  // Shaft. t runs 0 at the terrace to 1 at the soffit, u from the south corner to the north corner.
  const zS = -1.2, zN = t => mix(-13.6, -9.4, t), hx = t => mix(5, 4.1, t);
  const H = t => mix(TERRACE, SOFFIT, t);
  for (const s of [-1, 1]) {
    const P = (u, t, o = 0) => [CX + s * (hx(t) + o), H(t), mix(zS, zN(t), u)], out = [s, .02, 0];
    const cell = (B, u0, u1, t0, t1, o, hex, k = 0) => B.pushQuad(k, P(u0, t0, o), P(u0, t1, o), P(u1, t1, o), P(u1, t0, o), hex, out);
    cell(b, .19, 1, .35, 1, 0, WHITE); cell(b, 0, .19, .25, 1, -.18, GL, GLASS);
    for (let k = 0; k < 16; k++) cell(k % 4 ? d : b, 0, .19, .3 + k * .0437, .3 + k * .0437 + .0025, -.1, STEEL);
    cell(b, .185, .205, .3, 1, .03, PALE);
    // Three cladding layers, each standing out over the one below it. [u, t] corners from the photo.
    const layer = (poly, o, hex) => {
      const c = poly.reduce((a, p) => [a[0] + p[0] / poly.length, a[1] + p[1] / poly.length], [0, 0]);
      for (let i = 0; i < poly.length; i++) {
        const p = poly[i], q = poly[(i + 1) % poly.length];
        b.pushTri(0, P(c[0], c[1], o), P(p[0], p[1], o), P(q[0], q[1], o), hex, out);
        if (p[1] + q[1] > 0) b.pushQuad(0, P(p[0], p[1], o), P(q[0], q[1], o), P(q[0], q[1], -.6), P(p[0], p[1], -.6), hex);
      }
    };
    layer([[.02, 0], [-.05, .3], [.0, .52], [.19, .66], [.42, .727], [1.03, .665], [1.03, 0]], .3, CREAM);
    layer([[.0, 0], [-.11, .1], [-.15, .26], [.05, .37], [.21, .47], [.41, .46], [.6, .605], [1.05, .58], [1.05, 0]], .62, CLAY);
    layer([[.46, 0], [.62, .377], [1.06, .363], [1.06, 0]], .92, CREAM);
    // Panel joints, cut to the layer they lie on.
    for (let k = 1; k < 9; k++) cell(d, .21, 1, .66 + k * .038, .6617 + k * .038, .015, JOINT);
    for (let k = 1; k < 5; k++) cell(d, .19 + k * .162, .196 + k * .162, .73, 1, .015, JOINT);
    for (let k = 0; k < 5; k++) cell(d, [.08, .2, .27, .4, .45][k], [.32, .44, .55, .72, .98][k], .49 + k * .04, .4915 + k * .04, .315, JOINT);
    for (let k = 0; k < 8; k++) cell(d, .5 + k * .0165, 1.05, .04 + k * .041, .0415 + k * .041, .935, JOINT);
    for (const u of [.68, .8, .92]) cell(d, u, u + .005, 0, .365, .935, JOINT);
    for (let k = 0; k < 7; k++) cell(d, .03 + Math.max(0, k - 5) * .1, .47 + k * .02, .05 + k * .06, .0513 + k * .06, .635, 0x98563e);
  }
  // Narrow sides: a white pier between two glass strips, set back from the layers.
  for (const [n, z, out] of [[0, () => zS, 1], [1, zN, -1]]) {
    const P = (v, t, o) => [CX + v * hx(t), H(t), z(t) + out * o], cell = (B, v0, v1, t0, t1, o, hex, k = 0) => B.pushQuad(k, P(v0, t0, o), P(v0, t1, o), P(v1, t1, o), P(v1, t0, o), hex, [0, 0, out]);
    cell(b, -1, -.72, 0, 1, -.15, GL, GLASS); cell(b, .72, 1, 0, 1, -.15, GL, GLASS); cell(b, -.72, .72, 0, 1, .2, WHITE);
    for (const v of [-.72, .72]) b.pushQuad(0, P(v, 0, .2), P(v, 1, .2), P(v, 1, -.15), P(v, 0, -.15), PALE);
    for (let k = 1; k < 17; k++) { for (const v of [-1, .72]) cell(d, v, v + .28, k / 17, k / 17 + .0025, -.08, STEEL); cell(d, -.72, .72, k / 17, k / 17 + .0015, .215, JOINT); }
    for (const v of [-.36, 0, .36]) cell(d, v - .006, v + .006, 0, 1, .215, JOINT);
    if (!n) { cell(b, -.3, .3, 0, .062, .24, 0x51666e, GLASS); cell(b, -.36, .36, .062, .072, .9, PALE); }
  }
  // Glazed porch on the terrace against the east face.
  { const q = [[6.2, -8.4], [8.2, -8], [8.2, -11.6], [6.2, -11.2]]; walls(q, e => { e.quad(b, 0, e.len, TERRACE, TERRACE + 2.7, 0, GL2, GLASS); e.bar(b, 0, e.len, TERRACE + 2.7, TERRACE + 3.1, 0, .12, PALE); for (let k = 1; k < 4; k++) e.quad(d, k * e.len / 4 - .04, k * e.len / 4 + .04, TERRACE, TERRACE + 2.7, .03, STEEL); }); slab(b, grow(q, .12), TERRACE + 3.1, PALE); }

  // Drum: 24 flat facets that lean out, five rows of panes, over a wide pale soffit.
  const N = 24, cz = -5.4, T = SOFFIT + 8.6, r = y => mix(9.3, 10.4, (y - SOFFIT - .5) / 8.1);
  const lo = circle(CX, cz, r(SOFFIT + .5), N), hi = circle(CX, cz, r(T), N), foot = circle(CX, cz, 4.2, N), up = (p, y) => [p[0], y, p[1]];
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N, p = up(lo[i], SOFFIT + .5), q = up(lo[j], SOFFIT + .5), s = up(hi[j], T), t = up(hi[i], T), at = (k, f, m = 0) => { const a = p.map((x, n) => mix(x, t[n], f)), c = q.map((x, n) => mix(x, s[n], f)), v = a.map((x, n) => mix(x, c[n], k)); return [CX + (v[0] - CX) * (1 + m / 10), v[1], cz + (v[2] - cz) * (1 + m / 10)]; };
    b.pushQuad(0, up(foot[i], SOFFIT - .35), up(foot[j], SOFFIT - .35), q, p, i % 2 ? 0xc6c6bf : 0xc0c1bb, [0, -1, 0]);
    // Use the facet normal for a continuous sky reflection across the ring.
    // Darker spandrels above and below the view band stay in the glass batch.
    const a = (i + .5) * 2 * Math.PI / N;
    const sky = Math.cos(a - .6) + .38 * Math.cos(3 * a + .5);
    const tone = sky > .8 ? 3 : sky > .2 ? 2 : sky > -.5 ? 1 : 0;
    const pane = (low, high, palette) => b.pushQuad(GLASS, at(0, low), at(0, high),
      at(1, high), at(1, low), palette[tone]);
    pane(0, .2, [0x233e51, 0x304f63, 0x44677b, 0x5d7c87]);
    pane(.2, .8, [0x26455d, 0x386379, 0x51839a, 0x81a9b5]);
    pane(.8, 1, [0x385367, 0x4a7286, 0x6594a5, 0x98b7bd]);
    // Recessed vents and opening lights on alternate sides.
    if (i % 6 === 1) {
      for (const k of [.12, .36, .6]) {
        const frame = (u, v, y, z, color) => d.pushQuad(0, at(u, y, .075),
          at(u, z, .075), at(v, z, .075), at(v, y, .075), color);
        frame(k, k + .21, .255, .55, STEEL);
        frame(k + .023, k + .187, .267, .54, 0x243b48);
        frame(k + .023, k + .187, .282, .51, 0x416479);
      }
    }
    // Radial seams and recessed soffit lights seen from the entrance.
    const under = (v, f) => up(foot[i], SOFFIT - .35).map((x, n) =>
      mix(mix(x, up(foot[j], SOFFIT - .35)[n], v), mix(p[n], q[n], v), f) - (n === 1 ? .026 : 0));
    d.pushQuad(0, under(0, .04), under(.018, .04), under(.018, .99), under(0, .99), JOINT, [0,-1,0]);
    if (i % 2 === 0) d.pushQuad(GLOW, under(.43, .76), under(.57, .76),
      under(.57, .8), under(.43, .8), 0xffedcc, [0,-1,0]);
    b.pushQuad(0, at(0, 0, .05), at(0, 1, .05), at(.045, 1, .05), at(.045, 0, .05), STEEL);
    for (let k = 1; k < 5; k++) b.pushQuad(0, at(0, k / 5 - .007, .04), at(0, k / 5 + .007, .04), at(1, k / 5 + .007, .04), at(1, k / 5 - .007, .04), STEEL);
    d.pushQuad(0, at(.49, 0, .04), at(.49, 1, .04), at(.51, 1, .04), at(.51, 0, .04), STEEL);
    b.pushQuad(0, at(0, -.02, .08), at(0, .015, .08), at(1, .015, .08), at(1, -.02, .08), PALE);
    // Rim, with the pale blue line of light seen at night.
    b.pushQuad(0, at(0, .985, .1), at(0, 1.03, .1), at(1, 1.03, .1), at(1, .985, .1), PALE);
    b.pushQuad(GLOW, at(0, 1.03, .12), at(0, 1.045, .12), at(1, 1.045, .12), at(1, 1.03, .12), 0xb9dcef);
    for (const k of [.33, .66]) d.pushQuad(0, up(foot[i], SOFFIT - .34).map((x, n) => mix(x, p[n], k)), up(foot[j], SOFFIT - .34).map((x, n) => mix(x, q[n], k)), up(foot[j], SOFFIT - .36).map((x, n) => mix(x, q[n], k + .012)), up(foot[i], SOFFIT - .36).map((x, n) => mix(x, p[n], k + .012)), JOINT, [0, -1, 0]);
  }
  const rim = circle(CX, cz, 10.45, N), inner = circle(CX, cz, 9.7, N);
  slab(b, rim, T + .38, PALE, { holes: [inner] }); slab(b, inner, T - .7, 0xa7a48f); ringWall(b, inner.slice().reverse(), T - .7, T + .38, PALE);
  // Keep the guard rail inside the coping and the walking strip clear.
  const rail = circle(CX, cz, 10.07, N).map(p => up(p, T + .38));
  railing(d, [...rail, rail[0]], { h: .54, gap: 1.35, bars: 2, r: .029, hex: STEEL });
  walls(inner, e => {
    e.quad(d, .04, e.len - .04, T - .58, T - .31, -.035, DARK);
    e.quad(d, .17, e.len - .17, T - .47, T - .41, -.05, 0xffe6be, GLOW);
  });
  // Roof house of the aerial view: planted roof south, dark open plant well north.
  { const Y = T + 2.9, a = -.1, c = Math.cos(a), w = Math.sin(a), at = (x, z) => [CX + x * c - z * w, cz + x * w + z * c], box = (x0, x1, z0, z1) => [at(x0, z0), at(x1, z0), at(x1, z1), at(x0, z1)], q = box(-3.9, 3.9, -5.6, 5.6);
    walls(q, e => { e.quad(b, 0, e.len, T - .7, Y, 0, WHITE); e.bar(b, 0, e.len, Y - .1, Y + .4, -.3, .15, PALE); });
    // Two sliding leaves below a shallow drip edge on the south wall.
    const door = (l, r, low, high, offset, color, bucket = 0) => {
      const point = (x, h) => up(at(x, 5.6 + offset), T - .7 + h);
      d.pushQuad(bucket, point(l, low), point(r, low), point(r, high), point(l, high), color, [-w, 0, c]);
    };
    door(-1.55, 1.55, 0, 2.74, .04, DARK);
    for (const x of [-.72, .72]) {
      door(x - .68, x + .68, .16, 2.58, .065, GL, GLASS);
      door(x - .68, x + .68, .95, 1.04, .089, STEEL);
    }
    slab(d, box(-1.78, 1.78, 5.59, 6.36), T + 2.1, STEEL);
    slab(b, box(-3.9, 3.9, -1.4, 5.6), Y, 0x7f8a68); slab(b, box(-3.9, 3.9, -5.6, -1.4), Y - .5, 0x3f4f52); for (let k = 0; k < 5; k++) { const x = -3.3 + k * 1.6; slab(b, box(x - .1, x + .1, -5.5, -1.5), Y + .2, PALE); }
    tube(b, [[CX, Y, cz], [CX, 61.4, cz], [CX, 63, cz]], t => .14 - t * .09, 0xb4b9ba, { sides: 6 }); }
}

/** Low base: grey panels and glass on the car park side, the clay cafe wing to the south, terrace on top. */
function base(L) {
  const { b, d } = L, y = TERRACE;
  // Heights of the wing: top edge, and the underside where it hangs free.
  const Z0 = 3.4, Z1 = 25.9, top = z => z < Z0 ? y : mix(6.7, 9.5, Math.min(1, (z - Z0) / (Z1 - Z0))), low = z => z < 11.4 ? 0 : mix(3, 6, Math.min(1, (z - 11.4) / (Z1 - 11.4)));
  // Outline of the wing, cut fine enough for its slanted boards.
  const cut = [], from = 5, to = 14;
  for (let i = from; i < to; i++) { const p = PLAN[i], q = PLAN[i + 1], n = i === from || i === to - 1 ? 14 : 2; for (let k = 0; k < n; k++) { const v = [mix(p[0], q[0], k / n), mix(p[1], q[1], k / n)]; if (v[1] >= Z0 || cut.length) cut.push(v); } }
  cut.unshift([8.4 + 3.7 * (Z0 + 5.8) / 23.8, Z0]); cut.push([-6.1, 5.2]);
  // Main block under the terrace: plinth, piers, panels and glazing.
  const block = [...PLAN.slice(0, 6), cut[0], [10.8, 11.4], [9.2, 17], [-1.2, 17], [-4.4, 11.4], ...PLAN.slice(14)];
  ringWall(b, grow(block, .25), -7, .25, STONE); slab(b, grow(block, .25), .25, 0xa9a59b);
  walls(block, (e, i) => {
    const n = Math.max(1, Math.round(e.len / 3)), w = e.len / n;
    if (i === 4 || i === 5) {
      // Car park front: dark entrance glazing under a pale band with a sign panel.
      e.quad(b, 0, e.len, 3.7, y, 0, 0xb7bab6); for (let k = 1; k < n * 2; k++) e.quad(d, k * w / 2 - .025, k * w / 2 + .025, 3.7, y, .015, JOINT); e.quad(d, 0, e.len, 4.85, 4.9, .015, JOINT);
      const open = i === 4 ? [14, e.len] : [0, 4.6];
      e.quad(b, 0, e.len, .25, 3.7, -.5, i === 4 ? 0xb0b3af : 0xb7bab6); e.quad(b, open[0], open[1], .25, 3.5, -.46, GL, GLASS);
      for (let s = open[0]; s < open[1] - .1; s += 1.55) e.bar(s === open[0] ? b : d, s, s + .1, .25, 3.5, -.45, -.3, STEEL); e.bar(d, open[0], open[1], 2.6, 2.7, -.45, -.32, STEEL);
      b.pushQuad(0, e.p(0, 3.7, 0), e.p(e.len, 3.7, 0), e.p(e.len, 3.7, -.5), e.p(0, 3.7, -.5), PALE, [0, -1, 0]);
      if (i === 4) { const a = 14.6, c = 22.4; e.bar(b, a, c, 3.95, 5.6, 0, .16, 0x3a3f42); const m = e.dz < 0 ? 1 : -1; lettering(b, '울산대교 전망대', .7, (u, v) => e.p((a + c) / 2 + m * u, 4.38 + v, .19), 0xd6d8d6, { weight: .1 }); }
    } else if (i >= 7 && i <= 9) {
      // Cafe glass, set back under the wing.
      e.quad(b, 0, e.len, .25, 5, 0, GL, GLASS); e.quad(b, 0, e.len, 3.4, 5.4, .03, CREAM); e.bar(b, 0, .5, .25, 5, 0, .08, CREAM);
      for (let k = 1; k <= n * 2; k++) e.quad(d, k * w / 2 - .05, k * w / 2 + .05, .25, 3.4, .04, STEEL);
    } else {
      e.quad(b, 0, e.len, .25, y, 0, i % 2 ? 0xb5b6b0 : 0xacada7); for (let k = 1; k < n; k++) e.quad(d, k * w - .025, k * w + .025, .25, y, .015, JOINT); e.quad(d, 0, e.len, 3, 3.05, .015, JOINT);
      if (i > 10 && e.len > 7) for (let k = 0; k < n; k += 2) { e.quad(b, k * w + .4, k * w + w - .4, 1.1, 3.2, .03, GL, GLASS); e.quad(d, (k + .5) * w - .04, (k + .5) * w + .04, 1.1, 3.2, .06, STEEL); }
    }
  });
  slab(b, grow(PLAN.slice(0, 6).concat([cut[0], cut.at(-1)], PLAN.slice(15)), .2), y, 0xb9b0a0);
  // Wing: slanted clay boards of changing tone, a pale coping, the sloping underside.
  for (let i = 0; i + 1 < cut.length; i++) {
    const p = cut[i], q = cut[i + 1], len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(len / .85)), nx = -(q[1] - p[1]) / len, nz = (q[0] - p[0]) / len, sg = nx * (p[0] - 4) + nz * (p[1] - 12) > 0 ? 1 : -1, out = [nx * sg, 0, nz * sg];
    for (let k = 0; k < n; k++) {
      const A = [mix(p[0], q[0], k / n), mix(p[1], q[1], k / n)], C = [mix(p[0], q[0], (k + 1) / n), mix(p[1], q[1], (k + 1) / n)], [la, lc, ta, tc] = [low(A[1]), low(C[1]), top(A[1]), top(C[1])], h = (i * 7 + k * 5 + (i * k) % 3) % 5, m = .3 + ((i * 3 + k * 2) % 5) * .1, bot = v => v || -3;
      const at = (v, l, t, f) => [v[0], mix(bot(l), t, f), v[1]], s = (i * 3 + k) % CLAYS.length;
      if ((A[1] - 11.4) * (C[1] - 11.4) < 0) { b.pushQuad(0, at(A, 0, ta, 0), at(A, 0, ta, 1), at(C, 0, tc, 1), at(C, 0, tc, 0), CLAYS[s], out); continue; }
      b.pushQuad(0, at(A, la, ta, 0), at(A, la, ta, m), at(C, lc, tc, m), at(C, lc, tc, 0), CLAYS[h], out); b.pushQuad(0, at(A, la, ta, m), at(A, la, ta, 1), at(C, lc, tc, 1), at(C, lc, tc, m), CLAYS[s], out);
    }
    const e = (v, t, o) => [v[0] + out[0] * o, t, v[1] + out[2] * o];
    b.pushQuad(0, e(p, top(p[1]), .08), e(p, top(p[1]) + .18, .08), e(q, top(q[1]) + .18, .08), e(q, top(q[1]), .08), PALE, out);
    b.pushQuad(0, e(p, top(p[1]) + .18, .08), e(q, top(q[1]) + .18, .08), e(q, top(q[1]) + .18, -.3), e(p, top(p[1]) + .18, -.3), PALE, [0, 1, 0]);
    b.pushQuad(0, e(p, top(p[1]) + .18, -.3), e(q, top(q[1]) + .18, -.3), e(q, y - .3, -.3), e(p, y - .3, -.3), CLAY);
    if (i % 2 === 0) ribbon(d, [e(p, top(p[1]) + .18, 0), e(p, top(p[1]) + 1, 0)], .05, STEEL, { across: [out[2], 0, -out[0]] });
    for (const u of [.6, 1]) ribbon(d, [e(p, top(p[1]) + u, 0), e(q, top(q[1]) + u, 0)], .04, STEEL);
  }
  // Clay end face where the wing meets the lower terrace.
  b.pushQuad(0, [cut[0][0], y - .1, cut[0][1]], [cut[0][0], top(Z0) + .1, cut[0][1]], [cut.at(-1)[0], top(5.2) + .1, cut.at(-1)[1]], [cut.at(-1)[0], y - .1, cut.at(-1)[1]], CLAY);
  // Underside and roof in strips from the east edge to the west edge. The roof carries the seating steps.
  const side = z => { let e = 9.8, w = -5; for (let i = 0; i + 1 < cut.length; i++) { const p = cut[i], q = cut[i + 1]; if ((p[1] - z) * (q[1] - z) <= 0 && p[1] !== q[1]) { const x = mix(p[0], q[0], (z - p[1]) / (q[1] - p[1])); if (q[1] > p[1]) e = x; else w = x; } } return [w, e]; };
  for (let z = 11.4; z < 25.8; z += 1.8) { const n = Math.min(25.85, z + 1.8), [a, c] = side(z), [e, f] = side(n); b.pushQuad(0, [a, low(z) + .02, z], [c, low(z) + .02, z], [f, low(n) + .02, n], [e, low(n) + .02, n], 0xa8a9a4, [0, -1, 0]); }
  for (let k = 0; k < 9; k++) {
    const z = k ? 14.6 + (k - 1) * 1.4 : 4.6, n = k ? z + 1.4 : 14.6, [a, c] = side(z), [e, f] = side(Math.min(n, 25.8)), h = k ? 6.6 + k * .3 : 6.35, hex = k ? (k % 2 ? 0x565f5d : 0x646d6a) : 0xb9b0a0, i = .3;
    b.pushQuad(0, [a + i, h, z], [c - i, h, z], [f - i, h, Math.min(n, 25.6)], [e + i, h, Math.min(n, 25.6)], hex, [0, 1, 0]);
    if (k) b.pushQuad(0, [a + i, h - .3, z], [c - i, h - .3, z], [c - i, h, z], [a + i, h, z], 0x8a8f8a, [0, 0, -1]);
  }
  for (let k = 0; k < 3; k++) b.pushQuad(0, [-4 + k * .1, y + .13 * k, 3.7 + k * .3], [9, y + .13 * k, 3.7 + k * .3], [9, y + .13 * (k + 1), 3.7 + k * .3], [-4, y + .13 * (k + 1), 3.7 + k * .3], 0xa9a294, [0, 0, -1]);
  // Raking round legs under the free end.
  for (const x of [0, 2.9, 5.8, 8.7]) { const z = Math.abs(x - 4.4) > 3 ? 21.6 : 23.4; tube(b, [[x + .3, -5, z - 3.6], [x, low(z) + .1, z]], .24, 0xc9ccca, { sides: 8 }); }
  // Lamps under the wing and over the entrance.
  for (const x of [1, 4, 7]) b.pushQuad(GLOW, [x - .4, 3.02 + .5, 14.9], [x + .4, 3.02 + .5, 14.9], [x + .4, 3.55, 15.1], [x - .4, 3.55, 15.1], 0xdfe9ee, [0, -1, 0]);
  { const p = PLAN[4], q = PLAN[5]; ribbon(b, [.62, .98].map(t => [mix(p[0], q[0], t) - .3, 3.6, mix(p[1], q[1], t)]), .12, 0xdfe9ee, { bucket: GLOW }); }
  // Terrace rail along the free edges north of the wing.
  const rail = [cut[0], ...PLAN.slice(0, 6).reverse(), PLAN[16], PLAN[15], cut.at(-1)].map(([x, z]) => [x * .985, y, z * .99]);
  railing(d, rail, { h: 1.1, gap: 2.4, bars: 2, hex: STEEL });
  for (let i = 0; i + 1 < rail.length; i++) ribbon(b, [rail[i], rail[i + 1]].map(([x, h, z]) => [x, h + 1.1, z]), .07, STEEL);
}
