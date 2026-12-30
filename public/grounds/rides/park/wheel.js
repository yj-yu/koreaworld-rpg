// A great wheel: two rims on spokes round an axle, two pairs of legs, closed cabins, stairs to a platform below. Seen from far, so it comes in two sites.
//   Rims and cabins have functions of their own: while it turns they are drawn by public/grounds/motion/machines/wheel.js. ESTIMATED: everything but that there is an amusement park.
//   The lamps along its rim are out when the park is closed.
import { tint } from '../../../nature/kit.js';
import { give, moves } from '../../motion/claims.js';
import { strip } from '../../barriers/lay.js';
import { blockRect, level } from '../../stand.js';
import { CONCRETE, DARK, GLASS, PAINT, STEEL, WHITE, pick } from '../paint.js';
import { hoop, slab, upright } from './round.js';

const UNDER = 2.6;   // metres from the ground to the lowest cabin's floor and its swing
const APART = 1.5;   // from the middle to each rim
export const cabinsOf = size => Math.max(12, Math.min(26, Math.round(size * .25) * 2));
export const axleOf = size => size / 2 + UNDER;

const radiusOf = size => size / 2 - 1.2;

/** All that turns but the cabins: rims, spokes, the lattice between them */
export function rims(far, near, site) {
  const { size, look, state } = site;
  const r = radiusOf(size);
  const hub = axleOf(size);
  const n = cabinsOf(size);
  for (const e of [-1, 1]) {
    const P = upright(r, hub, e * APART, n);
    // lamps run along the rim in front: from far they are one line
    if (e > 0) far.mark(0, state === 'lit' ? .8 : 0);
    hoop(far, P, e > 0 ? .15 : .11, [0, 0, 1], e > 0 ? tint(pick(PAINT, look)[1], 1.05) : WHITE);
    far.mark();
    for (let i = 0; i < n; i += 3) strip(far, [0, hub, e * .7], P[i], .06, [0, 0, 1], WHITE);
    const inner = upright(r * .82, hub, e * APART, n, Math.PI / n);
    hoop(near, inner, .07, [0, 0, 1], WHITE);
    P.forEach((p, i) => {
      strip(near, p, inner[i], .04, [0, 0, 1], WHITE);
      strip(near, p, inner[(i + n - 1) % n], .04, [0, 0, 1], WHITE);
    });
  }
  for (const [x, y] of upright(r, hub, 0, n)) near.bar([x, y, -APART], [x, y, APART], .06, .06, 3, STEEL);
}

function* structure(site, { far, near, drop }, turns) {
  const { size, look } = site;
  const hub = axleOf(size);
  const deep = 3 + size * .04;
  slab(far, size * .5, deep * 2 + 1.5, drop, .15);
  for (const e of [-1, 1]) {
    for (const s of [-1, 1]) far.bar([s * size * .22, 0, e * deep], [s * .4, hub, e * 1.9], .42, .3, 6, pick(PAINT, look)[0]);
    near.box(0, .15, e * deep, size * .44, .3, .5, CONCRETE);
  }
  far.bar([0, hub, -2.4], [0, hub, 2.4], .7, .7, 10, DARK, 2);
  yield;
  if (!turns) rims(far, near, site);
}

/** Where the cabins hang: [x, y, z] of each */
export const hangers = size => upright(radiusOf(size), axleOf(size), 0, cabinsOf(size));

/** Cabin i of a wheel, hanging from x, y */
export function cabin(far, near, site, i, x = 0, y = 0) {
  const [body, trim] = pick(PAINT, site.look + i % 4);
  far.box(x, y - 2.35, 0, 1.7, 2.1, 1.9, body, { bottom: true, top: trim });
  near.box(x, y - 1.5, 0, 1.74, .95, 1.94, GLASS);
  near.box(x, y - .55, 0, 1.8, .4, 2, trim, { taper: .7, bottom: true });
}

function* cabins(site, { far, near }, turns) {
  const { size, look } = site;
  if (!turns) {
    for (const [i, [x, y]] of hangers(size).entries()) {
      cabin(far, near, site, i, x, y);
      if (i % 5 === 4) yield;
    }
  }
  // platform and stairs under the lowest cabin
  far.box(0, .15, 0, 7, .45, 3.4, STEEL);
  near.box(0, .6, 1.75, 7, 1, .06, WHITE, { bottom: true });
  for (const e of [-1, 1]) for (let k = 0; k < 3; k++) near.box(e * (3.65 + k * .3), .15, 0, .3, .36 - k * .12, 1.6, tint(STEEL, .9));
  near.box(-5.4, .15, 2.4, 1.6, 2.3, 1.4, pick(PAINT, look)[0]);
}

export function* wheel(site, f, out) {
  const { size } = site;
  const w = Math.min(size * .5, 26);
  const turns = moves(site);
  const h = level(f, out, w / 2, 4);
  if (turns) yield* give(site, out, { x: site.x, y: h.high, z: site.z, yaw: site.yaw });
  if (site.part === 'cabins') {
    yield* cabins(site, h, turns);
    return;
  }
  yield* structure(site, h, turns);
  blockRect(f, out, 0, 0, 7, 3.6, h.high + .6);
  const deep = 3 + size * .04;
  for (const s of [-1, 1]) for (const e of [-1, 1]) blockRect(f, out, s * size * .22, e * deep, 1.2, 1.2, h.high + 6);
}
