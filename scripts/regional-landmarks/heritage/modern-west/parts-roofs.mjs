// Roofs of the modern-west group: Japanese pan tiles, pent roofs, standing seam and corrugated sheet.
import { HUE, addStrut, shade, tiledRoof, jitter } from '../../../lib/honam-kit.mjs';

const lerp = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), drop = (p, h) => [p[0], p[1] - h, p[2]];

// Hip-and-gable or gable roof in grey Japanese tiles on tiledRoof of honam-kit, with three differences: no white lime joints,
// brown boards instead of temple red, and end slopes that stop at the foot of the gable instead of climbing to the ridge.
export function japaneseRoof(b, { wood = 0x5a4636, soffit = 0x6d5642, makse = 0x59606a, ...rest }) {
  const opt = { lime: false, lift: .16, pitch: .55, seg: 3, rollR: .1, gable: wood, cx: 0, cz: 0, ...rest }, { X, Z, gx = X - Z * .62, zg = Z * .5, cx, cz } = opt;
  const paint = new Map([[HUE.redDark, soffit], [HUE.woodDark, wood], [HUE.makse, makse], [HUE.lime, HUE.ridge]]), calls = [];
  const { high } = tiledRoof({ rng: b.rng, buckets: b.buckets, pushTri: (...a) => calls.push(['pushTri', a]), pushQuad: (...a) => calls.push(['pushQuad', a]) }, { ...opt, gx, zg });
  const at = p => Math.abs(p[0] - cx), foot = p => (at(p) < gx + 1e-4 && at(p) > gx - 1e-4 && Math.abs(p[2] - cz) < zg ? [p[0], p[1] + high(gx + 1e-3, p[2] - cz) - high(gx, p[2] - cz), p[2]] : p);
  for (const [name, a] of calls) {
    let P = a.slice(1, name === 'pushQuad' ? 5 : 4);
    if (gx < X - .01 && P.some(p => at(p) > gx + .01) && P.every(p => at(p) > gx - 1e-4)) P = P.map(foot);
    b[name](a[0], ...P, paint.get(a[P.length + 1]) ?? a[P.length + 1]);
  }
  // Bargeboards below the verge.
  if (gx < X - .01) for (const s of [-1, 1]) for (const k of [-1, 1]) for (let i = 0; i < 4; i++) {
    const p = (j, dy, x = gx + .02) => { const z = zg * j / 4; return [cx + s * x, high(gx, z) + dy, cz + k * z]; }, q = [p(i, -.34), p(i + 1, -.34), p(i + 1, .02), p(i, .02)];
    b.pushQuad(0, ...(s * k > 0 ? q.reverse() : q), wood);
    b.pushQuad(0, p(i, -.34, gx - .3), p(i + 1, -.34, gx - .3), p(i + 1, -.34), p(i, -.34), shade(wood, .7));
  }
  return high;
}

/**
 * Sloping plate a, c (eaves, left and right) and e, g (top, right and left), seen from above in that order.
 * ribs: distance of the raised seams, tile: rows of round cover tiles instead, thick with an underside.
 */
export function plate(b, a, c, e, g, { hex, ribs = 0, rib = .05, tile = false, thick = .1, under = shade(hex, .6), amount = .06, strips = 1, edge = shade(hex, .8) } = {}) {
  const width = Math.hypot(...a.map((v, i) => v - c[i])), n = ribs ? Math.max(1, Math.round(width / ribs)) : strips, w = tile ? .3 : .09;
  for (let i = 0; i < n; i++) b.pushQuad(0, lerp(a, c, i / n), lerp(a, c, (i + 1) / n), lerp(g, e, (i + 1) / n), lerp(g, e, i / n), jitter(b, hex, amount));
  if (ribs) for (let i = 0; i <= n; i++) {
    const t0 = Math.max(0, (i - w) / n), t1 = Math.min(1, (i + w) / n), tm = i / n, up = p => [p[0], p[1] + rib, p[2]], tone = tile ? jitter(b, shade(hex, 1.25), .1) : shade(hex, 1.1);
    const p = up(lerp(a, c, tm)), q = up(lerp(g, e, tm)), l = lerp(a, c, t0), r = lerp(a, c, t1);
    b.pushQuad(0, l, p, q, lerp(g, e, t0), tone);
    b.pushQuad(0, p, r, lerp(g, e, t1), q, shade(tone, .85));
    if (tile) b.pushTri(0, l, r, p, shade(tone, .7));
  }
  if (!thick) return;
  const [A, C, E, G] = [a, c, e, g].map(p => drop(p, thick));
  b.pushQuad(0, C, A, G, E, under);
  for (const [p, q, Q, P] of [[A, C, c, a], [C, E, e, c], [G, A, a, g], [E, G, g, e]]) b.pushQuad(0, p, q, Q, P, edge);
}

// Pent roof along a wall frame: from height top at the wall to low at a distance out.
export const pent = (b, f, u0, u1, { top, low, out, d = 0, ...opt }) => plate(b, f(u0, low, d + out), f(u1, low, d + out), f(u1, top, d), f(u0, top, d), opt);

// Gable roof of two plates. at(l, y, s) places a point: l along the ridge, s across it.
export function gableRoof(b, at, l0, l1, half, { eave, ridge, cap = .16, capHex, ...opt }) {
  plate(b, at(l0, eave, half), at(l1, eave, half), at(l1, ridge, 0), at(l0, ridge, 0), opt);
  plate(b, at(l1, eave, -half), at(l0, eave, -half), at(l0, ridge, 0), at(l1, ridge, 0), opt);
  if (cap) addStrut(b, at(l0, ridge + cap * .4, 0), at(l1, ridge + cap * .4, 0), cap, capHex ?? shade(opt.hex, .8));
}

// Shallow hipped roof over x0..x1, z0..z1 with a ridge of length 2 * run along x.
export function hipped(b, x0, x1, z0, z1, eave, ridge, run, opt) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, L = [cx - run, ridge, cz], R = [cx + run, ridge, cz], p = (x, z) => [x, eave, z];
  plate(b, p(x0, z1), p(x1, z1), R, L, { thick: 0, ...opt }); plate(b, p(x1, z0), p(x0, z0), L, R, { thick: 0, ...opt });
  for (const [u, v, t] of [[p(x1, z1), p(x1, z0), R], [p(x0, z0), p(x0, z1), L]]) b.pushTri(0, u, v, t, shade(opt.hex, .92));
  for (const [u, t] of [[p(x0, z0), L], [p(x0, z1), L], [p(x1, z0), R], [p(x1, z1), R], [L, R]]) addStrut(b, u, t, .08, shade(opt.hex, .75));
}
