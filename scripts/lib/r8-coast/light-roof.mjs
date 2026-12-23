// Curved gable roof from scripts/lib/r6-changwon/light.mjs (same repository, same licence), with a thin dark eave board.
import { addBox, ribbon } from '../leveled-kit.mjs';
import { C, tone } from '../r6-changwon/timber.mjs';

/** Curved gable roof in about 60 triangles, ribs and verge ridges up close. X, Z are half eave sizes. */
export function lightRoof({ b, d }, { X, Z, y, h, wx, wz, lift = .2, gap = 1, gable = C.plaster, tile = C.tile, nu = 2, ridgeH = .34, wood = 0x4d3427 }) {
  const f = t => .6 * t + .4 * t * t, T = [0, .5, 1], Y = (u, t) => y + h * f(t) + lift * u * u * (1 - .4 * t), P = (u, t, s, o = 0) => [u * X, Y(u, t) + o, s * Z * (1 - t)];
  const us = Array.from({ length: nu + 1 }, (_, i) => i / nu * 2 - 1), ys = y + h * f((Z - wz) / Z) - .16;
  for (const s of [-1, 1]) {
    for (let i = 0; i < nu; i++) { const [u, v] = [us[i], us[i + 1]];
      for (let j = 0; j < 2; j++) b.pushQuad(0, P(u, T[j], s), P(v, T[j], s), P(v, T[j + 1], s), P(u, T[j + 1], s), tone(tile, j ? 1.03 : .97), [0, 1, s * .7]);
      b.pushQuad(0, P(u, 0, s, -.15), P(v, 0, s, -.15), P(v, 0, s), P(u, 0, s), wood, [0, 0, s]);
      ribbon(d, [P(u, 0, s, -.05).map((q, k) => q + (k === 2 ? s * .03 : 0)), P(v, 0, s, -.05).map((q, k) => q + (k === 2 ? s * .03 : 0))], .13, C.rib);
      b.pushQuad(0, [u * X, ys, s * wz], [v * X, ys, s * wz], P(v, 0, s, -.15), P(u, 0, s, -.15), wood, [0, -1, 0]); }
    const n = Math.round(2 * X / gap);
    for (let i = 0; i < n; i++) { const u = (i + .5) / n * 2 - 1, w = .08; for (let j = 0; j < 2; j++) { const [p, q] = [P(u, T[j], s, .1), P(u, T[j + 1], s, .1)]; d.pushQuad(0, [p[0] - w, p[1], p[2]], [p[0] + w, p[1], p[2]], [q[0] + w, q[1], q[2]], [q[0] - w, q[1], q[2]], tone(C.rib, .9), [0, 1, s * .7]); } }
    for (const e of [-1, 1]) {
      const m = e * (X - .16); for (let j = 0; j < 2; j++) { const [p, q] = [P(e, T[j], s), P(e, T[j + 1], s)];
        b.pushQuad(0, [p[0], p[1] - .4, p[2]], [q[0], q[1] - .4, q[2]], q, p, wood, [e, 0, 0]);
        d.pushQuad(0, [m - .14, p[1] + .22, p[2]], [m + .14, p[1] + .22, p[2]], [m + .14, q[1] + .22, 0 + q[2]], [m - .14, q[1] + .22, q[2]], C.tileDark, [0, 1, s * .6]);
        for (const o of [-.14, .14]) d.pushQuad(0, [m + o, p[1] - .02, p[2]], [m + o, q[1] - .02, q[2]], [m + o, q[1] + .22, q[2]], [m + o, p[1] + .22, p[2]], C.tileDark, [Math.sign(o), 0, 0]); }
    }
  }
  for (const e of [-1, 1]) { const x = e * wx, a = ys - .1, k = Y(wx / X, 1) - .1, z = wz; b.pushQuad(0, [x, a, -z], [x, a, z], [x, (a + k) / 2 + .12, z * .5], [x, (a + k) / 2 + .12, -z * .5], gable, [e, 0, 0]); b.pushTri(0, [x, (a + k) / 2 + .12, -z * .5], [x, (a + k) / 2 + .12, z * .5], [x, k, 0], gable); }
  for (let i = 0; i < nu; i++) { const [p, q] = [P(us[i], 1, 1), P(us[i + 1], 1, 1)], w = .16; b.pushQuad(0, [p[0], p[1] + ridgeH, -w], [p[0], p[1] + ridgeH, w], [q[0], q[1] + ridgeH, w], [q[0], q[1] + ridgeH, -w], C.tileDark, [0, 1, 0]);
    for (const s of [-1, 1]) b.pushQuad(0, [p[0], p[1] - .1, s * w], [q[0], q[1] - .1, s * w], [q[0], q[1] + ridgeH, s * w], [p[0], p[1] + ridgeH, s * w], C.tileDark, [0, 0, s]); }
  for (const e of [-1, 1]) { const p = P(e, 1, 1); b.pushQuad(0, [p[0], p[1] - .4, -.16], [p[0], p[1] - .4, .16], [p[0], p[1] + ridgeH + .1, .16], [p[0], p[1] + ridgeH + .1, -.16], C.tileDark, [e, 0, 0]); }
}
