// Ground works round the halls: walls of rough stones, terraces, stone steps, lanterns, bushes, notice boards.
import { addBlob, latLonToXZ } from '../../../lib/heritage-park-kit.mjs';
import { groundAt, toWorld } from '../../../lib/modern-kit.mjs';
import { stairs } from '../../gangwon/wonju-hanok.mjs';

export const STONE = '#a59c8a', MOSSY = '#8f8a78', EARTH = '#a8977a';

/** Raw ground height at local x, z relative to the origin of a site. */
export function slopeOf(lat, lon, ry) {
  const [X, Z] = latLonToXZ(lat, lon), h0 = groundAt([[X, Z]], false)[0];
  return (x, z) => { const [a, c] = toWorld(x, z, ry); return groundAt([[X + a, Z + c]], false)[0] - h0; };
}

/** Rough stones on a vertical face from x0 to x1 at depth z, seen from y0 up to y1. Mortar or shade behind them goes down to deep. */
export function rubble(f, x0, x1, y0, y1, z, { size = .6, hex = STONE, gap = '#6d6557', deep = y0 - 2, flatness = .62, joint = .03 } = {}) {
  f.poly([[x0, deep, z - .05], [x1, deep, z - .05], [x1, y1, z - .05], [x0, y1, z - .05]], gap);
  const rows = Math.max(1, Math.round((y1 - y0) / (size * flatness))), h = (y1 - y0) / rows, j = joint;
  for (let i = 0; i < rows; i++) for (let x = x0; x < x1 - .05;) {
    let w = size * (.65 + .8 * f.rng()); if (x1 - x - w < size * .5) w = x1 - x;
    const a = x + j, e = x + w - j, b = y0 + h * i + j * f.rng() * 1.6, t = y0 + h * (i + 1) - j * f.rng() * 1.6, c = Math.min(w, h) * (.14 + .16 * f.rng()), q = z + .05 * f.rng(), s = c * (.4 + f.rng());
    f.poly(w > size * .85 ? [[a + c, b, q], [e, b, q], [e, t - s, q], [e - c, t, q], [a, t, q], [a, b + s, q]] : [[a, b, q], [e, b + s * .5, q], [e - s * .5, t, q], [a, t - s * .3, q]], f.v(hex, .2));
    x += w;
  }
}

/** Level ground held by rough stone walls. foot = { s, e, w, n }: how far down each face is seen; a face left out is not drawn. */
export function terrace(k, { x0, x1, z0, z1, top, foot, size = .6, hex = STONE, ground = EARTH, cap = .16, capHex = '#b3aa98', deep = -9, slab = 1.1 } = {}) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2;
  for (const [s, ang, a, d] of [['s', 0, hx, hz], ['e', Math.PI / 2, hz, hx], ['n', Math.PI, hx, hz], ['w', -Math.PI / 2, hz, hx]]) {
    if (foot[s] == null) continue;
    const f = k.at(cx, cz, ang); rubble(f, -a, a, foot[s], top - cap, d, { size, hex, deep });
    if (!cap) continue;
    const A = a + (ang % Math.PI ? 0 : .07);
    for (let x = -A; x < A - .01;) { let w = slab * (.7 + .6 * f.rng()); if (A - x - w < slab * .4) w = A - x; f.box(x, x + w - .015, top - cap, top + .012, d - .45, d + .07, capHex, { skip: 'newb', amt: .12 }); x += w; }
  }
  k.poly([[x0 + .05, top, z1 - .05], [x1 - .05, top, z1 - .05], [x1 - .05, top, z0 + .05], [x0 + .05, top, z0 + .05]], ground);
}

/** Stone steps going down towards +z from (x, z) at height top to foot. */
export function steps(k, x, z, w, top, foot, { rise = .19, tread = .3, color = '#b0a795', cheek = false } = {}) {
  stairs(k.at(x, z), w, top, { y0: foot, rise, tread, color, cheek });
}

/** Round or trimmed bush; the seed varies the shape. */
export const bush = (k, x, z, y, r, { h = r * .8, hex = '#4d6b34', sub = 1, seed = 3 } = {}) => { const p = k.w([x, y + h * .62, z]); addBlob(k.b, { x: p[0], y: p[1], z: p[2], rx: r, ry: h, rz: r, hex, sub, seed }); };

/** Eight sided roof stone and bud of a lantern, with its fire box. y = underside of the fire box, s = size. */
export function lanternHead(k, x, z, y, s, { hex = '#aea797', sides = 6, lit = true } = {}) {
  k.cyl(x, z, y, y + .5 * s, .27 * s, .27 * s, 4, lit ? '#5d523f' : '#4d473c', { bucket: lit ? 2 : 0 });
  for (const a of [0, 1, 2, 3]) { const g = k.at(x, z, a * Math.PI / 2); g.box(-.25 * s, -.1 * s, y, y + .5 * s, .1 * s, .24 * s, hex, { skip: 'tb' }); g.box(.1 * s, .25 * s, y, y + .5 * s, .1 * s, .24 * s, hex, { skip: 'tb' }); }
  k.cyl(x, z, y + .5 * s, y + .62 * s, .42 * s, .6 * s, sides, hex, { low: .6 }); k.cyl(x, z, y + .62 * s, y + .9 * s, .6 * s, .14 * s, sides, hex);
  k.cyl(x, z, y + .9 * s, y + 1.05 * s, .1 * s, .19 * s, 6, hex); k.cyl(x, z, y + 1.05 * s, y + 1.32 * s, .19 * s, .04 * s, 6, hex, { cap: true });
}

/** Plain stone lantern on an octagonal post. */
export function lantern(k, x, z, y, s = 1, opt = {}) {
  const hex = opt.hex ?? '#aea797';
  k.box(x - .42 * s, x + .42 * s, y - .5, y + .2 * s, z - .42 * s, z + .42 * s, hex); k.cyl(x, z, y + .2 * s, y + .42 * s, .4 * s, .2 * s, 8, hex);
  k.cyl(x, z, y + .42 * s, y + 1.25 * s, .16 * s, .15 * s, 8, hex); k.cyl(x, z, y + 1.25 * s, y + 1.48 * s, .18 * s, .42 * s, 8, hex, { cap: true, low: .7 });
  lanternHead(k, x, z, y + 1.48 * s, s, opt);
}

/** Notice board on two posts. */
export function notice(k, x, z, y, { w = 1, h = .7, ry = 0, wood = '#5b3626', face = '#e6e3da' } = {}) {
  const g = k.at(x, z, ry, y);
  for (const s of [-1, 1]) g.box(s * w / 2 - .05, s * w / 2 + .05, -.6, 1.5, -.05, .05, wood);
  g.box(-w / 2, w / 2, 1.4 - h, 1.4, -.03, .03, face, { skip: '' });
  for (let i = 0; i < 4; i++) g.poly([[-w * .38, 1.26 - i * .13, .034], [w * (i % 2 ? .2 : .36), 1.26 - i * .13, .034], [w * (i % 2 ? .2 : .36), 1.3 - i * .13, .034], [-w * .38, 1.3 - i * .13, .034]], '#8d8a83');
}
