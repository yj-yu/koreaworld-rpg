// Strawberries on raised beds in a film tunnel, which visitors may pick from December to May, and the stand at its door.
// Sources: calendar.js. ESTIMATED: tunnel 8 by 17 m and 3.6 m high, beds 1 m over the ground so that nobody has to stoop, four of them, the stand.
import { hash, mix, tint } from '../../nature/kit.js';
import { ARCH, DARK, FILM, LAYER, LEAF, STEEL, endWall, pane, skin } from './parts.js';

const W = 7.6;
const L = 16.4;
const HIGH = 3.6;
const RED = [.8, .1, .1];
const TROUGH = [.88, .89, .87];
const SECTION = ARCH.map(([x, y]) => [x * W, y * HIGH]);
const ROLL = 1; // the sides roll up to this point of the section, the shoulder

const profile = open => (open ? SECTION.slice(ROLL, -ROLL) : SECTION);

export function* berryHouse(h, [open, crop, lamps]) {
  const { far, near, drop } = h;
  const z = L / 2;
  const film = lamps ? mix(FILM, [1, .84, .56], .6) : FILM;
  far.mark(0, lamps ? .14 : 0);
  skin(far, profile(open), -z, z, film, open ? tint(film, .8) : null);
  far.mark();
  const ends = [[-W / 2, -drop], ...SECTION, [W / 2, -drop]];
  for (const way of [-1, 1]) {
    endWall(far, ends, way * z, way, tint(film, .95));
    if (open) endWall(near, SECTION, way * (z - .03), -way, tint(film, .75));
    pane(near, 0, .03, way * (z + LAYER), 2.2, 2.2, tint(FILM, .78), way);
    for (const x of [-1.1, 0, 1.1]) pane(near, x, .03, way * (z + 2 * LAYER), .07, 2.24, STEEL, way);
  }
  yield;
  for (const e of [-1, 1]) {
    // board that holds the film down, or the film rolled up on its pipe
    far.box(e * (W / 2 - .02), -drop, 0, .08, drop + .25, L, [.5, .52, .5]);
    const [x, y] = SECTION[ROLL];
    if (open) far.bar([e * -x, y - .03, -z], [e * -x, y - .03, z], .09, .09, 6, tint(FILM, .9), 2);
    for (let i = 0; i <= 8; i++) {
      const v = (i / 8 - .5) * (L - .2);
      if (open) near.bar([e * W / 2, 0, v], [e * -x, y, v], .025, .025, 3, STEEL);
    }
  }
  for (let i = 1; i < 8; i++) hoop(near, (i / 8 - .5) * L);
  yield;
  if (open) yield* beds(h, crop);
  h.block(0, 0, W, L, HIGH);
}

/** A hoop showing under the film: narrow strips just above it */
function hoop(S, z) {
  const P = SECTION.slice(ROLL, -ROLL).map(([x, y]) => [x * 1.006, y + .035]);
  skin(S, P, z - .025, z + .025, tint(FILM, .74));
}

function* beds({ far, near, seed }, crop) {
  const l = L - 2.6;
  for (let b = 0; b < 4; b++) {
    const x = (b - 1.5) * 1.75;
    far.box(x, .86, 0, .36, .2, l, TROUGH, { bottom: true, taper: 1 });
    if (crop) far.box(x, 1.06, 0, .5, .2, l - .1, LEAF, { taper: .72 });
    for (const v of [-.46, -.15, .15, .46]) near.box(x, -.02, v * l, .3, .88, .05, STEEL);
    if (crop < 2 || b % 3) continue;
    // fruit hangs over the edge on the side that is seen from outside
    const way = b ? 1 : -1;
    for (let i = 0; i < 26; i++) {
      const v = (hash(seed, i, b) - .5) * (l - .4);
      const y = .84 + .16 * hash(seed, i, b + 9);
      const u = x + way * .27;
      const tip = [u, y - .07, v];
      const [p, q] = [[u, y, v - .035], [u, y, v + .035]];
      if (way > 0) near.tri(tip, p, q, RED); else near.tri(tip, q, p, RED);
    }
    yield;
  }
}

/** Table under a canopy; from December to May the baskets are out and the board is up */
export function* berryStand(h, [open]) {
  const { far, near, seed, drop } = h;
  const cloth = seed % 2 ? [.8, .24, .22] : [.9, .9, .87];
  for (const [x, z] of [[-1.4, -1.1], [1.4, -1.1], [-1.4, 1.1], [1.4, 1.1]]) far.bar([x, -drop, z], [x, 2.15, z], .03, .03, 4, STEEL);
  const eave = [[-1.55, 2.15, 1.25], [1.55, 2.15, 1.25], [1.55, 2.15, -1.25], [-1.55, 2.15, -1.25]];
  for (let i = 0; i < 4; i++) {
    const [a, b] = [eave[i], eave[(i + 1) % 4]];
    far.tri(a, b, [0, 2.95, 0], cloth).tri(b, a, [0, 2.95, 0], tint(cloth, .72));
  }
  near.box(0, .68, .3, 2.3, .06, .8, [.86, .86, .83], { bottom: true });
  for (const x of [-1, 1]) for (const z of [0, .6]) near.box(x, -drop, z, .05, .68 + drop, .05, STEEL);
  h.block(0, .3, 2.3, .8, .8);
  yield;
  if (!open) return;
  for (let i = 0; i < 8; i++) {
    const [x, z] = [-.9 + (i % 4) * .6, .12 + (i >> 2) * .36];
    near.box(x, .74, z, .3, .11, .22, [.9, .9, .86], { bottom: true });
    near.box(x, .85, z, .27, .06, .19, tint(RED, .9 + .2 * hash(seed, i, 3)), { taper: .7 });
  }
  far.box(1.95, -drop, .9, .06, 1.9 + drop, .06, DARK);
  far.box(1.95, 1.05, .96, .92, .8, .05, [.95, .94, .9], { bottom: true });
  h.text('딸기 체험', 1.95, .99 + LAYER, .4, 1.42, .2, RED);
  h.text('농장', 1.95, .99 + LAYER, .22, 1.14, .2, [.2, .36, .2]);
}
