// Cars of the guests and the caravans that stay on a site: plain shapes without a make.
// ESTIMATED: sizes (a car 4.6 by 1.85 m and 1.7 m high, a caravan 6.4 by 2.3 m) and colours.
import { hash, tint } from '../../nature/kit.js';

const PAINT = [[.88, .88, .87], [.12, .13, .14], [.5, .52, .54], [.3, .33, .37], [.78, .77, .73], [.16, .22, .32]];
const GLASS = [.1, .12, .14];
const TYRE = [.08, .08, .085];
const TRIM = [.2, .2, .21];

const wheel = (S, x, z, r) => S.bar([x - .1, r, z], [x + .1, r, z], r, r, 9, TYRE, 2);

/** Section of a body over its length: points [z, y] from tail to nose, half width at the sill and at the roof */
function hull(S, P, sill, roof, y0, colour) {
  const high = Math.max(...P.map(p => p[1]));
  const wide = y => sill + (roof - sill) * Math.max(0, (y - 1) / (high - 1));
  for (let i = 0; i + 1 < P.length; i++) {
    const [[z0, a], [z1, b]] = [P[i], P[i + 1]];
    const [u, v] = [wide(a), wide(b)];
    S.quad([-u, a, z0], [-v, b, z1], [v, b, z1], [u, a, z0], colour);
    if (z1 - z0 < .02) continue;
    S.quad([sill, y0, z1], [sill, y0, z0], [u, a, z0], [v, b, z1], tint(colour, .94));
    S.quad([-sill, y0, z0], [-sill, y0, z1], [-v, b, z1], [-u, a, z0], tint(colour, .94));
  }
}

/** Family car, its tail towards +z when `turned` */
export function car(far, near, seed, x, z, yaw, h) {
  const colour = PAINT[Math.floor(hash(seed, 11, 414) * PAINT.length)];
  const [px, pz] = h.point(x, z);
  const foot = h.env.H(px, pz);
  for (const S of [far, near]) S.at(px, foot, pz, h.yaw + yaw);
  hull(far, [[-2.3, .35], [-2.28, 1], [-1.95, 1.62], [-1.5, 1.7], [.35, 1.68], [1.05, 1.08], [2.15, .92], [2.3, .7], [2.32, .35]], .92, .74, .35, colour);
  const pane = (a, b, c, d) => far.quad(a, b, c, d, GLASS);
  pane([.8, 1.1, 1.1], [.68, 1.6, .5], [-.68, 1.6, .5], [-.8, 1.1, 1.1]);
  pane([-.8, 1.08, -2.27], [-.7, 1.55, -2.02], [.7, 1.55, -2.02], [.8, 1.08, -2.27]);
  for (const e of [-1, 1]) {
    const side = [[e * .925, 1.05, .8], [e * .925, 1.05, -2], [e * .8, 1.56, -1.8], [e * .8, 1.58, .3]];
    pane(...(e > 0 ? side : side.reverse()));
    for (const w of [-1.4, 1.4]) wheel(near, e * .82, w, .34);
    near.box(e * .65, .72, 2.22, .36, .14, .1, [.95, .95, .9]).box(e * .68, .86, -2.3, .3, .16, .08, [.6, .05, .05]);
  }
  for (const S of [far, near]) S.at(h.x, h.y, h.z, h.yaw);
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  for (const d of [-1.4, 0, 1.4]) h.solid(x + s * d, z + c * d, .9, 1.7);
}

/** Caravan with its door and awning towards +z. lit: somebody is in */
export function caravan(h, lit) {
  const { far, near, seed } = h;
  const body = [[.92, .91, .87], [.86, .87, .88], [.9, .86, .77]][seed % 3];
  const band = [[.45, .33, .22], [.25, .4, .45], [.3, .42, .3]][(seed >> 2) % 3];
  const [w, d, y, high] = [6.2, 2.2, .55, 2.75];
  far.box(0, y, 0, w, 1, d, body, { bottom: true });
  far.box(0, y + 1, 0, w, high - y - 1.2, d, body, { taper: .99 });
  far.box(0, high - .2, 0, w * .96, .2, d * .94, tint(body, 1.05), { taper: .92 });
  far.box(0, y + .32, 0, w + .02, .22, d + .02, band);
  far.bar([w / 2, y + .12, 0], [w / 2 + 1.2, y + .05, 0], .06, .05, 5, TRIM);
  for (const x of [-.45, .45]) for (const z of [-d / 2 + .1, d / 2 - .1]) near.bar([x, .33, z - .1], [x, .33, z + .1], .33, .33, 9, TYRE, 2);
  for (const [x, z] of [[-w / 2 + .3, -.8], [-w / 2 + .3, .8], [w / 2 - .3, -.8], [w / 2 - .3, .8]]) {
    const foot = h.ground(x, z) - .1;
    near.box(x, foot, z, .1, y - foot, .1, TRIM);
  }
  const window = (x, wide) => {
    if (lit) near.mark(0, .8);
    near.quad([x - wide / 2, 1.5, d / 2 + .02], [x + wide / 2, 1.5, d / 2 + .02], [x + wide / 2, 2.15, d / 2 + .02], [x - wide / 2, 2.15, d / 2 + .02], lit ? [1, .84, .56] : GLASS);
    near.mark();
  };
  window(-1.7, 1.3);
  window(1.9, 1.1);
  near.box(.4, y + .02, d / 2 + .01, .7, 1.9, .03, tint(body, .82)).box(.4, 0, d / 2 + .4, .8, .3, .45, TRIM);
  far.quad([-2.4, 2.45, d / 2], [-2.4, 2.2, d / 2 + 2.1], [1.4, 2.2, d / 2 + 2.1], [1.4, 2.45, d / 2], tint(band, 1.6));
  far.quad([-2.4, 2.45, d / 2], [1.4, 2.45, d / 2], [1.4, 2.2, d / 2 + 2.1], [-2.4, 2.2, d / 2 + 2.1], tint(band, 1.1));
  for (const x of [-2.35, 1.35]) near.bar([x, 0, d / 2 + 2.05], [x, 2.2, d / 2 + 2.05], .02, .02, 4, TRIM);
  h.wall(-w / 2 + .6, 0, w / 2 - .6, 0, 1.1, high);
}
