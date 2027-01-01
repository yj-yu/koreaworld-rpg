// Shops, offices and schools as they go up: columns and slabs of concrete that one can look through, on props where the last slab is still young, dust sheets below;
// and halls of steel: frames, then roof, then walls.
// ESTIMATED: storeys of 3.9 m, columns about 8 m apart, how far the sheets have come, colours.
import { hash, mix, tint } from '../../nature/kit.js';
import { RAIL, STOREY } from './rules.js';
import { CONCRETE, FRESH, ORANGE, PLY, RED, RUST, STEEL, YELLOW, both, block, handrail, seat, stand } from './parts.js';
import { SHEETS, nets, sheets } from './wrap.js';

const BAY = 8;
const GLASS = [.27, .34, .38];
const CLAD = [[.68, .69, .67], [.5, .56, .6], [.62, .6, .54], [.45, .5, .47]];

/** Places of columns along a side */
const grid = (long, most) => {
  const n = Math.min(most, Math.max(1, Math.round((long - 1) / BAY)));
  return Array.from({ length: n + 1 }, (_, i) => (i / n - .5) * (long - 1));
};

export function* frame(site, f, env, out) {
  const { long, wide, floors, built, look } = site;
  const at = seat(site, f, env, long, wide, 6);
  if (!at) return;
  const { far, near } = out;
  const h = STOREY.frame;
  const top = built * h;
  const done = built === floors;
  stand(out, site, at.y);
  far.box(0, -at.drop, 0, long, at.drop + .1, wide, CONCRETE);
  for (let i = 1; i <= built; i++) {
    far.box(0, i * h - .3, 0, long, .3, wide, i === built && !done ? FRESH : CONCRETE, { bottom: true });
    if (i % 5 === 0) yield;
  }
  const [us, vs] = [grid(long, 6), grid(wide, 3)];
  for (const u of us) for (const v of vs) {
    if (Math.abs(u) < long / 2 - 1 && Math.abs(v) < wide / 2 - 1) continue; // those inside are lost in the shade
    far.bar([u, 0, v], [u, top, v], .4, .4, 4, tint(CONCRETE, .93));
  }
  yield;
  const core = [Math.min(7, long * .3), Math.min(6, wide * .4)];
  far.box(-long * .12, 0, 0, core[0], top + (done ? 3 : 1.2), core[1], tint(CONCRETE, .86));
  // the walls follow from below, behind their scaffold
  const closed = done ? floors : Math.max(0, built - 3);
  if (closed) {
    const wall = done && look % 3 ? GLASS : mix(CONCRETE, CLAD[look % 4], .4);
    for (const e of [-1, 1]) both(far, [-long / 2 + .1, 0, e * (wide / 2 - .1)], [long / 2 - .1, 0, e * (wide / 2 - .1)], [long / 2 - .1, closed * h, e * (wide / 2 - .1)], [-long / 2 + .1, closed * h, e * (wide / 2 - .1)], wall);
    for (const e of [-1, 1]) both(far, [e * (long / 2 - .1), 0, -wide / 2 + .1], [e * (long / 2 - .1), 0, wide / 2 - .1], [e * (long / 2 - .1), closed * h, wide / 2 - .1], [e * (long / 2 - .1), closed * h, -wide / 2 + .1], wall);
    sheets(far, long, wide, .2, closed * h + 1, look, done ? 2 : 3);
    poles(near, long, wide, closed * h + 1);
    yield;
  }
  if (top > 10) nets(far, long, wide, top, top < 30);
  if (!done) fresh(near, long, wide, top, h, look);
  block(out, f, 0, 0, long, wide, at.y + top);
}

/** Tubes of the scaffold that carries the sheets */
function poles(S, long, wide, top) {
  const high = Math.min(top, 16);
  for (const e of [-1, 1]) {
    const n = Math.min(11, Math.round(long / 1.8));
    for (let i = 0; i <= n; i++) S.bar([(i / n - .5) * (long + 2), 0, e * (wide / 2 + 1.05)], [(i / n - .5) * (long + 2), high, e * (wide / 2 + 1.05)], .03, .03, 3, STEEL);
    for (let y = 1.9; y < high; y += 1.9) S.box(0, y, e * (wide / 2 + .7), long, .05, .5, PLY, { bottom: true });
  }
}

/** Props under the last slab, bars of the columns above it, rails at its edge */
function fresh(S, long, wide, top, h, look) {
  const n = Math.min(12, Math.round(long / 2));
  for (let i = 0; i < n; i++) for (const v of [-.36, 0, .36]) {
    const u = ((i + .5) / n - .5) * long;
    S.bar([u, top - h + .02, v * wide], [u, top - .3, v * wide], .04, .04, 3, ORANGE);
  }
  for (const u of grid(long, 6)) for (const v of grid(wide, 3)) S.bar([u - .2, top, v + .2], [u - .2, top + 1.1 + .3 * hash(look, Math.round(u), 94), v + .2], .03, .03, 3, RUST);
  const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [a * (long / 2 - .1), top, b * (wide / 2 - .1)]);
  P.forEach((a, i) => handrail(S, a, P[(i + 1) % 4], RAIL, YELLOW));
}

/** Hall of steel frames with a low roof. built: 1 the frames, 2 with the roof, 3 with walls */
export function* hall(site, f, env, out) {
  const { long, wide, high, built, look } = site;
  const at = seat(site, f, env, long, wide, 7);
  if (!at) return;
  const { far, near } = out;
  const ridge = high + wide * .06;
  const n = Math.min(8, Math.max(2, Math.round(long / BAY)));
  const [skin, steel] = [CLAD[look % 4], look % 2 ? tint(RED, .75) : STEEL];
  stand(out, site, at.y);
  far.box(0, -at.drop, 0, long + .6, at.drop + .12, wide + .6, CONCRETE);
  for (let i = 0; i <= n; i++) {
    const u = (i / n - .5) * (long - .5);
    for (const e of [-1, 1]) {
      far.bar([u, .1, e * wide / 2], [u, high, e * wide / 2], .22, .26, 4, steel);
      if (built < 2 || i % n === 0) far.bar([u, high, e * wide / 2], [u, ridge, 0], .26, .2, 4, steel);
      near.box(u, .1, e * wide / 2, .7, .08, .7, STEEL);
    }
    if (i % 3 === 2) yield;
  }
  for (let k = 0; k <= 3; k++) for (const e of k === 3 ? [1] : [-1, 1]) { // purlins
    const [y, v] = [high + (ridge - high) * k / 3 + .22, e * wide / 2 * (1 - k / 3)];
    if (built < 2) far.box(0, y, v, long, .14, .12, tint(steel, 1.1), { bottom: true });
  }
  for (const e of [-1, 1]) {
    const v = e * wide / 2;
    if (built < 3) for (const y of [high * .35, high * .7]) far.box(0, y, v, long, .12, .1, steel, { bottom: true });
    if (built >= 2) both(far, [-long / 2, high + .3, v], [long / 2, high + .3, v], [long / 2, ridge + .3, 0], [-long / 2, ridge + .3, 0], tint(skin, .9));
    // braces in the first field
    for (const [a, b] of [[.2, high], [high, .2]]) near.bar([-long / 2 + .25, a, v], [-long / 2 + long / n, b, v], .04, .04, 3, steel);
    if (built < 3) continue;
    both(far, [-long / 2, .12, v], [long / 2, .12, v], [long / 2, high + .3, v], [-long / 2, high + .3, v], skin);
    both(far, [e * long / 2, .12, -wide / 2], [e * long / 2, .12, -wide * .18], [e * long / 2, high + .3, -wide * .18], [e * long / 2, high + .3, -wide / 2], skin);
    both(far, [e * long / 2, .12, wide * .18], [e * long / 2, .12, wide / 2], [e * long / 2, high + .3, wide / 2], [e * long / 2, high + .3, wide * .18], skin);
    both(far, [e * long / 2, high * .62, -wide * .18], [e * long / 2, high * .62, wide * .18], [e * long / 2, high + .3, wide * .18], [e * long / 2, high + .3, -wide * .18], SHEETS[look % 4]);
    far.tri([e * long / 2, high + .3, -wide / 2], [e * long / 2, ridge + .3, 0], [e * long / 2, high + .3, wide / 2], skin).tri([e * long / 2, high + .3, wide / 2], [e * long / 2, ridge + .3, 0], [e * long / 2, high + .3, -wide / 2], skin);
  }
  block(out, f, 0, 0, long, wide, at.y + high);
}
