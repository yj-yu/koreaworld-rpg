// Timber halls with tiled roofs on stone bases. C sets the colours of one place.
import { edge, slab, ribbon } from '../leveled-kit.mjs';
import { paljak } from './giwa.mjs';
import { toner } from './util.mjs';

const sink = { pushQuad() {}, pushTri() {} };

export function hanok(L, C) {
  const { b, d } = L, tone = toner(b.rng);
  /** Plan frame of a hall: x along the ridge, z toward the front; turn in degrees clockwise from above. */
  const spot = (c, turn) => { const a = turn * Math.PI / 180, k = Math.cos(a), s = Math.sin(a); return { at: ([x, y, z]) => [c[0] + x * k - z * s, y, c[1] + x * s + z * k], P: (x, z) => [c[0] + x * k - z * s, c[1] + x * s + z * k] }; };
  const steps = (P, x, w, z, y0, y1, n = 5) => { const D = z + n * .34; for (let i = 0; i < n; i++) { const e = edge(P(x + w / 2, D - i * .34), P(x - w / 2, D - i * .34), -1), t = y0 + (y1 - y0) * (i + 1) / n; const h = (y1 - y0) / n; e.quad(b, 0, e.len, i ? t - h : t - h - 1.2, t, 0, tone(C.stone)); const q = (a, c) => { const p = P(a, c); return [p[0], t, p[1]]; }; b.pushQuad(0, q(x - w / 2, D - i * .34), q(x + w / 2, D - i * .34), q(x + w / 2, D - i * .34 - .34), q(x - w / 2, D - i * .34 - .34), tone(C.cap), [0, 1, 0]); }
    for (const s of [-1, 1]) { const X = x + s * w / 2, q = (c, y) => { const p = P(X, c); return [p[0], y, p[1]]; }, n2 = P(s, 0), o = P(0, 0); b.pushQuad(0, q(D + .2, y0 - 1.2), q(z, y0 - 1.2), q(z, y1 + .12), q(D + .2, y0 + .2), tone(C.stone), [n2[0] - o[0], 0, n2[1] - o[1]]); } };
  /**
   * c centre, len along the ridge, dep, y ground, h wall height, plinth height. faces run back, right, front, left; one letter
   * a bay: S low stone and plaster, P plaster, D lattice doors, M open floor, G gate leaves, O open.
   */
  const hall = ({ c, turn = 0, len, dep, y, h = 2.7, rise = 2.3, over = 1, faces, foot = 2.6, plinth = .45, lip = .45, w = 2.8, seg = 2, lift = .42, rw = .34, base = true, band = false, tip = null, rafters = 2.6, col = .12, roof = {}, fine = true }) => {
    const xd = fine ? d : sink;                      // smallest parts, left out on plain halls
    const { at, P } = spot(c, turn), W = len / 2, D = dep / 2, u = W - over, v = D - over, f = y + plinth, top = f + h;
    if (base) { const r = [[-u - lip, -v - lip], [u + lip, -v - lip], [u + lip, v + lip], [-u - lip, v + lip]].map(p => P(...p)); r.forEach((p, i) => { const e = edge(p, r[(i + 1) % 4], 1); e.quad(b, 0, e.len, y - foot, f - .18, 0, tone(C.stone)); e.quad(b, 0, e.len, f - .18, f, .05, tone(C.cap)); if (plinth > .8) for (let k = 1; k < e.len / 1.6; k++) e.quad(xd, k * 1.6, k * 1.6 + .04, y - .4, f - .18, .015, C.joint); }); slab(b, r, f, C.cap); }
    const cor = [[-u, -v], [u, -v], [u, v], [-u, v]].map(p => P(...p));
    cor.forEach((p, i) => {
      const s = faces[i]; if (!s) return;
      const e = edge(p, cor[(i + 1) % 4], 1), n = s.length, bw = e.len / n, head = top - (band ? .55 : .28);
      for (let k = 0; k < n; k++) {
        const s0 = k * bw, s1 = s0 + bw, t = s[k];
        if (t === 'S') { e.quad(b, s0, s1, f, f + 1.05, .05, tone(C.low, .07)); e.quad(b, s0, s1, f + 1.05, head, 0, tone(C.wall, .02)); e.quad(xd, s0, s1, f + 1.02, f + 1.14, .07, C.wood);
          for (let j = 1; j < 4; j++) e.quad(xd, s0, s1, f + j * .26, f + j * .26 + .03, .062, C.joint);
          if ((k + i) % 2) { const m = (s0 + s1) / 2, g = Math.min(.7, bw * .3); e.quad(b, m - g, m + g, f + 1.35, f + 2.05, .02, C.door); e.quad(d, m - g - .07, m + g + .07, f + 1.28, f + 1.35, .05, C.wood); e.quad(d, m - g - .07, m + g + .07, f + 2.05, f + 2.12, .05, C.wood); for (let j = 0; j <= 6; j++) { const x = m - g + j * g / 3; e.quad(xd, x - .02, x + .02, f + 1.35, f + 2.05, .04, C.wood); } } }
        if (t === 'P') { e.quad(b, s0, s1, f, head, 0, tone(C.wall, .02)); e.quad(d, s0, s1, f + 1, f + 1.14, .04, C.wood); e.quad(d, (s0 + s1) / 2 - .07, (s0 + s1) / 2 + .07, f, head, .035, C.wood); }
        if (t === 'D') { const g = .16, m = head - f > 3.2 ? f + 2.5 : head; e.quad(b, s0, s1, f, f + .8, .02, tone(C.panel)); e.quad(b, s0, s1, f + .8, m, 0, tone(C.door, .03)); if (head - m > .35) e.quad(b, s0, s1, m, head, 0, tone(C.wall, .02));
          const q = Math.max(2, Math.round(bw / .75)); for (let j = 0; j <= q; j++) { const x = s0 + g + (bw - 2 * g) * j / q; e.quad(d, x - .05, x + .05, f, m, .05, C.wood); }
          for (let j = 0; j < q * 2; j++) { const x = s0 + g + (bw - 2 * g) * (j + .5) / (q * 2); e.quad(xd, x - .015, x + .015, f + .8, m, .03, C.lattice); }
          for (const z of fine ? [f + .8, f + 1.3, f + 1.8, m] : [f + .8, m]) e.quad(d, s0, s1, z - .035, z + .035, .045, C.wood); }
        if (t === 'M') { e.quad(b, s0, s1, f, f + .4, .05, tone(C.wood)); e.quad(b, s0, s1, f + .4, head, -1.25, tone(C.wall)); b.pushQuad(0, e.p(s0, f + .4, .05), e.p(s1, f + .4, .05), e.p(s1, f + .4, -1.25), e.p(s0, f + .4, -1.25), C.floor, [0, 1, 0]);
          e.quad(b, s0 + .3, s1 - .3, f + .55, f + 2.2, -1.2, tone(C.door, .03)); const q = 8; for (let j = 0; j <= q; j++) { const x = s0 + .3 + (bw - .6) * j / q; e.quad(d, x - (j % 4 ? .015 : .045), x + (j % 4 ? .015 : .045), f + .55, f + 2.2, -1.16, C.wood); } for (const z of [1, 1.6]) e.quad(d, s0 + .3, s1 - .3, f + z, f + z + .035, -1.15, C.wood); }
        if (t === 'G') { e.quad(b, s0, s1, f, top - .9, -.5, tone(C.gate)); e.quad(b, s0, s1, top - .9, head, 0, C.wall); e.quad(d, (s0 + s1) / 2 - .03, (s0 + s1) / 2 + .03, f, top - .9, -.46, C.joint); for (const z of [.7, 1.6, 2.4]) if (f + z < top - 1) e.quad(d, s0 + .15, s1 - .15, f + z, f + z + .12, -.45, C.wood); }
      }
      for (let k = 0; k <= n; k++) { const x = Math.min(e.len - col, Math.max(col, k * bw)); if (s[k] === 'O' || s[k - 1] === 'O') { const [X, , Z] = e.p(x, 0, -col); for (let j = 0; j < 4; j++) { const a = j * Math.PI / 2 + .785, g = a + Math.PI / 2; b.pushQuad(0, [X + Math.cos(a) * col * 1.3, f, Z + Math.sin(a) * col * 1.3], [X + Math.cos(a) * col * 1.3, top, Z + Math.sin(a) * col * 1.3], [X + Math.cos(g) * col * 1.3, top, Z + Math.sin(g) * col * 1.3], [X + Math.cos(g) * col * 1.3, f, Z + Math.sin(g) * col * 1.3], tone(C.wood, .03), [Math.cos(a + .785), 0, Math.sin(a + .785)]); } } else e.quad(b, x - col, x + col, f, top, .08, tone(C.wood, .03)); e.quad(xd, x - col * 1.6, x + col * 1.6, f, f + .16, .13, C.cap); }
      e.quad(b, 0, e.len, head, top - (band ? .28 : 0), .1, tone(C.wood, .03));
      if (band) { e.quad(b, 0, e.len, top - .28, top + .02, .16, C.green); for (let k = 0; k < e.len / 1.6; k++) { const x = (k + .5) * e.len / Math.round(e.len / 1.6); if (x < e.len - .2) { e.bar(xd, x - .16, x + .16, top - .3, top - .02, .16, .5, k % 2 ? C.green2 : C.wood); } } }
    });
    paljak({ b, d: xd }, at, { W, D, L: Math.max(W - D * .62, W * .45), g: D * .48, ye: top + .12, yr: top + rise, lift, w, seg, sag: .38, tile: C.tile, wallW: u, wallD: v, soffit: C.soffit, fascia: C.fascia, gable: C.gable, thick: .2, rw, ridge: C.ridge, rafters: fine ? rafters : 0, rafter: C.rafter, N: len > 19.6 ? 4 : 3, lite: true, line: C.line, back: seg, tip, ...roof });
    return { P, at, f, top, u, v };
  };
  /** Stone wall with a tiled cap along points; y gives the ground at each point. */
  const fence = (pts, y, { h = 1.7, t = .3, foot = 1.6, base = .55 } = {}) => { for (let i = 0; i + 1 < pts.length; i++) {
    const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    for (const s of [1, -1]) { const e = edge(pts[i], pts[i + 1], s), N = [e.p(0, 0, 1)[0] - e.p(0, 0, 0)[0], 0, e.p(0, 0, 1)[2] - e.p(0, 0, 0)[2]], q = (B, a, c, o, hex, s0 = 0, s1 = l) => { const g = k => y[i] + (y[i + 1] - y[i]) * k / l; B.pushQuad(0, e.p(s0, g(s0) + a, o), e.p(s0, g(s0) + c, o), e.p(s1, g(s1) + c, o), e.p(s1, g(s1) + a, o), hex, N); };
      q(b, -foot, base, t + .04, tone(C.stone)); q(b, base, h, t, tone(C.fence, .03));
      for (let k = 1; k * .55 < h - base; k++) q(d, base + k * .55, base + k * .55 + .035, t + .012, C.fenceLine);
      const g0 = y[i] + h, g1 = y[i + 1] + h; b.pushQuad(0, e.p(0, g0 - .02, t + .28), e.p(l, g1 - .02, t + .28), e.p(l, g1 + .42, .06), e.p(0, g0 + .42, .06), tone(C.tile[0]), [N[0], 1.2, N[2]]);
      q(d, h - .1, h, t + .27, C.fascia); }
    const e = edge(pts[i], pts[i + 1], 1); b.pushQuad(0, e.p(0, y[i] + h + .42, .06), e.p(l, y[i + 1] + h + .42, .06), e.p(l, y[i + 1] + h + .42, -.06), e.p(0, y[i] + h + .42, -.06), C.ridge, [0, 1, 0]);
  } };
  return { spot, hall, fence, steps, tone };
}
export { edge, slab, ribbon };
