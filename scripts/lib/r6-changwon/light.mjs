// From scripts/lib/r5-villages/light.mjs (same repository, same licence). Low-cost gable range for the many side buildings: flat-faced walls with doors, posts and a curved tiled roof.
import { addBox, ribbon } from '../leveled-kit.mjs';
import { C, outEdges, tone } from './timber.mjs';

/** Curved gable roof in about 60 triangles, ribs and verge ridges up close. X, Z are half eave sizes. */
export function lightRoof({ b, d }, { X, Z, y, h, wx, wz, lift = .2, gap = 1, gable = C.plaster, tile = C.tile, nu = 2, ridgeH = .34 }) {
  const f = t => .6 * t + .4 * t * t, T = [0, .5, 1], Y = (u, t) => y + h * f(t) + lift * u * u * (1 - .4 * t), P = (u, t, s, o = 0) => [u * X, Y(u, t) + o, s * Z * (1 - t)];
  const us = Array.from({ length: nu + 1 }, (_, i) => i / nu * 2 - 1), ys = y + h * f((Z - wz) / Z) - .16;
  for (const s of [-1, 1]) {
    for (let i = 0; i < nu; i++) { const [u, v] = [us[i], us[i + 1]];
      for (let j = 0; j < 2; j++) b.pushQuad(0, P(u, T[j], s), P(v, T[j], s), P(v, T[j + 1], s), P(u, T[j + 1], s), tone(tile, j ? 1.03 : .97), [0, 1, s * .7]);
      b.pushQuad(0, P(u, 0, s, -.26), P(v, 0, s, -.26), P(v, 0, s), P(u, 0, s), C.woodDark, [0, 0, s]);
      ribbon(d, [P(u, 0, s, -.05).map((q, k) => q + (k === 2 ? s * .03 : 0)), P(v, 0, s, -.05).map((q, k) => q + (k === 2 ? s * .03 : 0))], .13, C.rib);
      b.pushQuad(0, [u * X, ys, s * wz], [v * X, ys, s * wz], P(v, 0, s, -.26), P(u, 0, s, -.26), C.wood, [0, -1, 0]); }
    const n = Math.round(2 * X / gap);
    for (let i = 0; i < n; i++) { const u = (i + .5) / n * 2 - 1, w = .08; for (let j = 0; j < 2; j++) { const [p, q] = [P(u, T[j], s, .1), P(u, T[j + 1], s, .1)]; d.pushQuad(0, [p[0] - w, p[1], p[2]], [p[0] + w, p[1], p[2]], [q[0] + w, q[1], q[2]], [q[0] - w, q[1], q[2]], tone(C.rib, .9), [0, 1, s * .7]); } }
    for (const e of [-1, 1]) {
      const m = e * (X - .16); for (let j = 0; j < 2; j++) { const [p, q] = [P(e, T[j], s), P(e, T[j + 1], s)];
        b.pushQuad(0, [p[0], p[1] - .4, p[2]], [q[0], q[1] - .4, q[2]], q, p, C.woodDark, [e, 0, 0]);
        d.pushQuad(0, [m - .14, p[1] + .22, p[2]], [m + .14, p[1] + .22, p[2]], [m + .14, q[1] + .22, 0 + q[2]], [m - .14, q[1] + .22, q[2]], C.tileDark, [0, 1, s * .6]);
        for (const o of [-.14, .14]) d.pushQuad(0, [m + o, p[1] - .02, p[2]], [m + o, q[1] - .02, q[2]], [m + o, q[1] + .22, q[2]], [m + o, p[1] + .22, p[2]], C.tileDark, [Math.sign(o), 0, 0]); }
    }
  }
  for (const e of [-1, 1]) { const x = e * wx, a = ys - .1, k = Y(wx / X, 1) - .1, z = wz; b.pushQuad(0, [x, a, -z], [x, a, z], [x, (a + k) / 2 + .12, z * .5], [x, (a + k) / 2 + .12, -z * .5], gable, [e, 0, 0]); b.pushTri(0, [x, (a + k) / 2 + .12, -z * .5], [x, (a + k) / 2 + .12, z * .5], [x, k, 0], gable); }
  for (let i = 0; i < nu; i++) { const [p, q] = [P(us[i], 1, 1), P(us[i + 1], 1, 1)], w = .16; b.pushQuad(0, [p[0], p[1] + ridgeH, -w], [p[0], p[1] + ridgeH, w], [q[0], q[1] + ridgeH, w], [q[0], q[1] + ridgeH, -w], C.tileDark, [0, 1, 0]);
    for (const s of [-1, 1]) b.pushQuad(0, [p[0], p[1] - .1, s * w], [q[0], q[1] - .1, s * w], [q[0], q[1] + ridgeH, s * w], [p[0], p[1] + ridgeH, s * w], C.tileDark, [0, 0, s]); }
  for (const e of [-1, 1]) { const p = P(e, 1, 1); b.pushQuad(0, [p[0], p[1] - .4, -.16], [p[0], p[1] - .4, .16], [p[0], p[1] + ridgeH + .1, .16], [p[0], p[1] + ridgeH + .1, -.16], C.tileDark, [e, 0, 0]); }
}
/** Range of n bays, w by z, floor at y. Faces: 'door' paper doors, 'plank', 'window', 'plaster', 'open'. */
export function shed(L, { bays, w, z, y, h = 2.35, deep = -1.4, front = ['door'], back = ['plaster'], over = .75, side = .55, rise, out = [.3, .4], wood = tone(C.wood, .92), stone = 0xa39b8c, gap = 1, roof = true, ends = [1, 1], lift = .2, plaster = C.plaster }) {
  const { b, d } = L, g = y - .3, x0 = w / 2, z0 = z / 2, top = y + h;
  for (const e of outEdges(-x0 - out[0], x0 + out[0], -z0 - .35, z0 + out[1])) { e.quad(b, 0, e.len, deep, g, 0, tone(stone, .92)); e.quad(d, 0, e.len, g - .16, g, .02, tone(stone, 1.1)); for (let k = 1; k < e.len / 3.4; k++) e.quad(d, k * 3.4, k * 3.4 + .03, g - .6, g - .16, .01, 0x6d675d); }
  b.pushQuad(0, [-x0 - out[0], g, -z0 - .35], [-x0 - out[0], g, z0 + out[1]], [x0 + out[0], g, z0 + out[1]], [x0 + out[0], g, -z0 - .35], tone(stone, 1.08), [0, 1, 0]);
  outEdges(-x0, x0, -z0, z0).forEach((e, i) => {
    const long = i % 2 === 0, n = long ? bays : 1, t = i === 0 ? front : i === 2 ? back : ['plaster'], q = e.len / n; if (!long && !ends[i === 1 ? 1 : 0]) return;
    const open = long && t.includes('open'); if (!open) { e.quad(b, 0, e.len, g, top, 0, plaster); e.quad(b, 0, e.len, g, y + .16, .02, wood); }
    e.quad(b, -.05, e.len + .05, top - .26, top, .05, wood); if (!open) e.quad(d, 0, e.len, y + h * .42, y + h * .42 + .13, .03, wood);
    for (let k = 0; k <= n; k++) { const s = k * q; e.quad(b, Math.max(0, s - .12), Math.min(e.len, s + .12), g, top, .045, wood); }
    for (let k = 0; k < n; k++) { const s0 = k * q + .14, s1 = (k + 1) * q - .14, m = (s0 + s1) / 2, ty = t[k % t.length], lo = y + .18, hi = top - .28;
      if (ty === 'plank') { e.quad(b, s0, s1, lo, hi, .035, tone(wood, .95)); for (let v = 1; v < 5; v++) e.quad(d, s0 + (s1 - s0) * v / 5 - .015, s0 + (s1 - s0) * v / 5 + .015, lo, hi, .045, tone(wood, .6)); e.quad(d, m - .06, m + .06, lo, hi, .055, tone(wood, .8)); }
      if (ty === 'door' || ty === 'window') { const win = ty === 'window', u = win ? .55 : Math.min(.95, (s1 - s0) / 2 - .1), a = win ? y + h * .42 + .13 : lo, c = win ? hi - .15 : hi - .06; e.quad(b, m - u, m + u, a, c, .035, C.paper);
        if (!win) e.quad(b, m - u, m + u, a, a + .42, .045, tone(wood, .95)); for (const v of [-u, -.05, u - .1]) e.quad(d, m + v, m + v + .1, a, c, .06, tone(wood, .8)); for (const v of [-.5, .5]) e.quad(d, m + v * u - .013, m + v * u + .013, a, c, .05, tone(wood, .75)); for (const v of [.3, .6, .9]) e.quad(d, m - u, m + u, a + (c - a) * v - .013, a + (c - a) * v + .013, .055, tone(wood, .75)); }
      if (ty === 'open') { addBox(b, -x0 + (k + .02) * q, -x0 + (k + .98) * q, y - .28, y, -z0 + .1, z0, tone(wood, .85)); }
      else if (open) e.quad(b, s0, s1, g, top, 0, plaster); }
  });
  if (roof) lightRoof(L, { X: x0 + side, Z: z0 + over, y: top - .04, h: rise ?? (z0 + over) * .66, wx: x0, wz: z0, gap, lift });
}
