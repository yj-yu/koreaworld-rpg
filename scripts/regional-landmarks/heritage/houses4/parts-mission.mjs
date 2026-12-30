// What the two mission houses share: four masonry walls with their openings, flights of steps that people can climb, casings.
import { bar, jitter, panel } from '../../../lib/honam-kit.mjs';
import { sides } from '../civic-west/parts-site.mjs';
import { flight } from '../churches-west/parts-stone.mjs';
import { sash } from '../modern-east/parts-openings.mjs';
import { hip } from '../modern-east/parts-roofs.mjs';

/**
 * Walls of the rectangle x0..x1, z0..z1 drawn by draw(frame, u0, u1, openings, name). In `list` the openings of each side carry x, their
 * distance from the left end of that wall seen from outside, which becomes the u of the frame.
 */
export function fourWalls([x0, x1, z0, z1], list, draw) {
  const S = sides(x0, x1, z0, z1), from = { front: x0, right: -z1, back: -x1, left: z0 }, len = { front: x1 - x0, back: x1 - x0, right: z1 - z0, left: z1 - z0 };
  for (const name of ['front', 'right', 'back', 'left']) draw(S[name], from[name], from[name] + len[name], (list[name] ?? []).map(({ x, ...o }) => ({ ...o, u: from[name] + x })), name);
  return { S, from };
}

/** Steps down from the top edge at (x, z) along +z or, with ry, another direction. Adds the tops to coll, two steps at a time. */
export function climb(b, coll, x, z, w, y1, y0, { n = Math.round((y1 - y0) / .17), tread = .3, ry = 0, ...o } = {}) {
  flight(b, x, z, w, y1, y0, { n, tread, ry, ...o });
  const c = Math.round(Math.cos(ry)), s = Math.round(Math.sin(ry)), h = (y1 - y0) / n;
  for (let i = 0; i < n; i += 2) {
    const a = i * tread, e = Math.min(n, i + 2) * tread, X = [x - w / 2 * c + a * s, x + w / 2 * c + e * s], Z = [z + a * c - w / 2 * s, z + e * c + w / 2 * s];
    coll.push([Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z), y1 - h * (i + 1)]);
  }
}

/** Casing round windows: a border in the reveal, the meeting rail of the sashes, and slim side lights where `mullions` are given. */
export function casing(b, f, openings, hex, { d = -.1, t = .08, meet = true } = {}) {
  for (const o of openings) {
    const a = o.u - o.w / 2, c = o.u + o.w / 2, e = o.y + o.h;
    for (const [p, q, r, s] of [[a, a + t, o.y, e], [c - t, c, o.y, e], [a + t, c - t, e - t, e], [a + t, c - t, o.y, o.y + t]]) panel(b, f, p, q, r, s, d, hex);
    for (const v of o.mullions ?? []) panel(b, f, a + o.w * v - t * .7, a + o.w * v + t * .7, o.y, e, d + .005, hex);
    if (meet && o.h > 1) bar(b, f, a + t, c - t, o.y + o.h * .5 - .035, o.y + o.h * .5 + .035, d - .06, d + .02, jitter(b, hex, .04));
  }
}

/** Dormer with a low hipped roof, its cheeks covered with shingles: f is a Kit frame at the foot of its front, looking out of the slope. */
export function hipDormer(f, w, h, deep, { cover, shingle = '#7e8a92', trim = '#ecebe6', panes = 2, lit = true, step = .24 } = {}) {
  const X = w / 2, m = f.at(0, -deep / 2);
  for (const [g, L] of [[f, X], [f.at(X, -deep / 2, Math.PI / 2), deep / 2], [f.at(-X, -deep / 2, -Math.PI / 2), deep / 2]]) for (let y = 0, r = 0; y < h - .01; y += step, r++) {
    const n = Math.max(1, Math.round(L * 2 / .6)), top = Math.min(h, y + step);
    for (let i = 0; i < n; i++) { const a = -L + 2 * L * i / n, c = a + 2 * L / n; g.poly([[a, y, .03], [c, y, .03], [c, top, .005], [a, top, .005]], g.v(shingle, .13)); }
  }
  const s = w * .72 / panes;
  for (let i = 0; i < panes; i++) sash(f, (i - (panes - 1) / 2) * (s + .12), h * .24, s - .08, h * .62, { cols: 2, rows: 2, hex: trim, border: .07, depth: .1, rail: .5, lit });
  hip(m, { X, Z: deep / 2, top: h, pitch: .3, over: .42, cover });
}

/** Canopy before a door: a low pyramid of sheet on thin posts, with a deep white board along its edge. */
export function canopy(k, x0, x1, z0, z1, y, { cover, posts = '#6d8288', edge = '#eceae4', foot = 0, pitch = .3, over = .2 } = {}) {
  const c = k.at((x0 + x1) / 2, (z0 + z1) / 2), X = (x1 - x0) / 2, Z = (z1 - z0) / 2;
  if (X >= Z) hip(c, { X, Z, top: y, pitch, over, cover }); else hip(c.at(0, 0, Math.PI / 2), { X: Z, Z: X, top: y, pitch, over, cover });
  const e = y + .17 - pitch * over;
  c.box(-X - over, X + over, e - .22, e - .02, -Z - over, Z + over, edge, { skip: 't' });
  for (const s of [-1, 1]) for (const z of [Z - .06, -Z + .1]) c.box(s * (X - .06) - .035, s * (X - .06) + .035, foot, e - .2, z - .035, z + .035, posts, { skip: 'bt' });
}
