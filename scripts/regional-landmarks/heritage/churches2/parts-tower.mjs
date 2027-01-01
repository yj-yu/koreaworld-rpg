// Bell towers in stages: a stage with the same openings on every side, corner piers, battlements, pinnacles, small gables.
import { belt, block } from '../churches-east/parts-walls.mjs';
import { cross, spire } from '../churches-east/parts-roofs.mjs';
import { dress } from './parts-openings.mjs';

/**
 * One storey of a tower over [x0, x1] x [z0, z1]. sets = [{ on: 'sew', P: outline, ...options of dress }]. Returns the four frames.
 * skin(f, holes, side) dresses the wall itself, e.g. with stones.
 */
export function stage(k, X, Z, Y, hex, { sets = [], skip = '', top = false, t = .35, skin = null } = {}) {
  const holes = Object.fromEntries([...'senw'].map(s => [s, sets.filter(q => q.on.includes(s)).map(q => q.P)])), F = block(k, X, Z, Y, hex, { holes, skip, top, t });
  for (const s of 'senw') if (!skip.includes(s)) { skin?.(F[s], holes[s], s); sets.forEach(({ on, P, ...o }) => { if (on.includes(s) && !o.bare) dress(F[s], [P], o); }); }
  return F;
}
/** Flat piers w wide at the corners of a stage, d proud of it. */
export function corners(F, y0, y1, w, d, hex, on = 'senw') { for (const s of on) for (const m of [-1, 1]) { const f = F[s], u = m * (f.half - w / 2 + d / 2); f.box(u - w / 2 - d / 2, u + w / 2 + d / 2, y0, y1, 0, d, hex, { skip: 'nb' }); } }
/** Battlement along a wall from u0 to u1: n merlons with a coping, th thick. */
export function merlons(f, u0, u1, y, n, { h = .5, share = .55, th = .3, hex, cope = hex } = {}) {
  const p = (u1 - u0 - (u1 - u0) / n * share) / (n - 1), w = (u1 - u0) / n * share;
  for (let i = 0; i < n; i++) { const a = u0 + p * i; f.box(a, a + w, y, y + h, -th, 0, hex, { skip: 'bt' }); f.box(a - .04, a + w + .04, y + h, y + h + .08, -th - .04, .04, cope); }
}
/** Pinnacle: a small pier with a cap and a pointed top. */
export function pinnacle(k, x, z, y, { w = .5, h = .8, tip = 1, hex, tipHex = hex, n = 4, ball = 0 } = {}) {
  k.box(x - w / 2, x + w / 2, y, y + h, z - w / 2, z + w / 2, hex, { skip: 'bt' }); k.box(x - w * .62, x + w * .62, y + h, y + h + w * .2, z - w * .62, z + w * .62, hex, { skip: '' });
  spire(k, x, z, y + h + w * .2, tip, w * (n === 4 ? .66 : .48), { n, hex: tipHex, flare: 1.05, a0: n === 4 ? .5 : 0 }); if (ball) k.cyl(x, z, y + h + tip + w * .1, y + h + tip + w * .1 + ball * 2, ball, ball, 6, hex, { cap: true });
}
/** Small gable standing on a wall, with a roof running back to depth. */
export function gableOn(f, u, y, w, h, depth, hex, { roof = hex, over = .1, thick = .1 } = {}) {
  f.poly([[u - w / 2, y, 0], [u + w / 2, y, 0], [u, y + h, 0]], hex);
  for (const s of [-1, 1]) {
    const A = [u + s * (w / 2 + over), y - over * h / w * 2, over], T = [u, y + h, over], Q = [A, [A[0], A[1], -depth], [u, y + h, -depth], T]; f.poly(s > 0 ? Q : Q.reverse(), roof);
    const e = [A, T, [T[0], T[1] + thick, T[2]], [A[0], A[1] + thick, A[2]]]; f.poly(s < 0 ? e : e.reverse(), roof);
  }
}
/** Stepped cornice round a stage. rows = [[height, out], ...] from y up. Returns the height reached. */
export function cap(k, X, Z, y, rows, hex) { for (const [h, o] of rows) { belt(k, X, Z, [[y, y + h, o]], hex); y += h; } return y; }
/** Raised letters are not known for all boards: a pale plate with strokes in their place. */
export function plate(f, u, y, w, h, { hex = '#e9e6dc', ink = '#4a4540', n = 5, d = .06 } = {}) { f.box(u - w / 2, u + w / 2, y, y + h, 0, d, hex, { skip: 'n' }); const s = w / (n + .6); for (let i = 0; i < n; i++) { const a = u - w / 2 + s * (i + .5); for (const [p, q, r, v] of [[0, .7, .62, .74], [0, .7, .28, .38], [.3, .42, .2, .8]]) f.poly([[a + s * p, y + h * r, d + .006], [a + s * q, y + h * r, d + .006], [a + s * q, y + h * v, d + .006], [a + s * p, y + h * v, d + .006]], ink); } }
export { cross, spire };
