// What stands beside the ponds: store for feed, generator, scales and sorting table, the lorry with fish tanks, crates, the pump that feeds the digger's hose, the hut
//   where parsley is washed, and a board with what is raised here (never the name of a firm). ESTIMATED: all of it.
import { hash, tint } from '../../nature/kit.js';
import { gable, gableEnds, panel } from '../field/parts.js';
import { truck as lorry } from '../town/truck.js';
import { BLUE, POLE, poles, rect } from './parts.js';

const WALLS = [[.7, .72, .7], [.46, .56, .6], [.66, .61, .5]];
const DARK = [.14, .15, .16];
const WHITE = [.9, .91, .9];
const CONCRETE = [.62, .61, .57];
const CRATE = [[.86, .66, .14], [.16, .42, .62], [.62, .2, .16]];

export function* feedshed(h, { w, d }) {
  const { far, near, drop, seed } = h;
  const [a, b] = [w - 1, d - 1.4];
  const z = -.4;
  const col = WALLS[seed % 3];
  far.box(0, -drop, z, a, drop + 2.4, b, col);
  gable(far, 0, 2.4, z, a, b, .7, .3, tint(col, .62));
  gableEnds(far, 0, 2.4, z, a, b, .7, col);
  const front = z + b / 2;
  panel(far, 0, front + .05, -.9, 0, 1.9, 2.1, tint(col, .7));
  for (let k = 0; k < 6; k++) panel(near, 0, front + .09, -.9, .25 + k * .32, 1.85, .05, tint(col, .55));
  yield;
  // bags of feed on a pallet beside the door
  near.box(1.3, .02, front + .55, 1.2, .12, .8, [.55, .44, .3], { bottom: true });
  for (let k = 0; k < 6; k++) near.box(1.3 + (k % 2 - .5) * .56, .14 + Math.floor(k / 2) * .16, front + .55, .54, .15, .74, tint(WHITE, .88 + .1 * hash(seed, k, 2)), { taper: .94 });
  h.block(0, z, a, b, 2.4);
}

export function* generator(h, { w, d }) {
  const { far, near, drop } = h;
  far.box(0, -drop, 0, w - .3, drop + .12, d - .3, CONCRETE);
  far.box(-.3, .12, 0, 2, 1.35, 1.1, [.72, .56, .16]);
  far.bar([-1, 1.45, 0], [-1, 2.1, 0], .06, .06, 6, DARK, 1);
  far.bar([1.1, .12, -.2], [1.1, 1, -.2], .3, .3, 9, [.2, .3, .48], 1);
  for (let k = 0; k < 5; k++) panel(near, 0, .6, -.7, .4 + k * .17, .9, .07, DARK);
  panel(near, 0, .6, .35, .7, .4, .4, WHITE);
  poles(far, [[-1.4, -1.1], [1.4, -1.1], [1.4, 1.1], [-1.4, 1.1]], .1, 2.5);
  far.box(0, 2.5, 0, w - .2, .08, d - .3, [.5, .56, .58], { bottom: true });
  h.block(0, 0, 2.9, 1.3, 1.5);
}

function basket(S, x, y, z, col, full) {
  S.box(x, y, z, .56, .32, .4, col, { taper: 1.12, top: full || tint(col, .5) });
}

export function* weigh(h, _, { busy }) {
  const { far, near, drop, seed } = h;
  far.box(-1.3, -drop, 0, 1.2, drop + .14, 1, [.5, .53, .54]);
  far.bar([-1.3, .1, -.44], [-1.3, 1.15, -.44], .05, .05, 5, POLE);
  far.box(-1.3, 1.1, -.42, .36, .24, .1, DARK, { bottom: true });
  panel(near, 0, -.32, -1.3, 1.15, .26, .12, busy ? [.75, .2, .14] : [.3, .33, .3]);
  // sorting table: a trough of steel with a lip, on legs
  far.box(.9, .75, 0, 2, .12, 1, [.68, .7, .71], { bottom: true, top: busy ? [.32, .4, .4] : [.74, .76, .77] });
  poles(near, [[0, -.4], [1.8, -.4], [1.8, .4], [0, .4]], -drop, .76, .04);
  for (const z of [-.48, .48]) near.box(.9, .87, z, 2, .1, .04, [.74, .76, .77]);
  yield;
  if (busy) {
    basket(near, -1.3, .14, .1, CRATE[1], [.35, .36, .3]);
    for (let k = 0; k < 4; k++) basket(near, .2 + k * .62, -drop / 2, .85, CRATE[(seed + k) % 2], k < 2 ? [.35, .36, .3] : null);
  } else for (let k = 0; k < 4; k++) near.box(.9, .01 + k * .12, .85, .6, .3, .42, CRATE[(seed + k) % 2], { taper: 1.05 });
  h.block(-1.3, 0, 1.1, .9, 1.2);
  h.block(.9, 0, 2, 1, .9);
}

export function* truck(h, { load }) {
  lorry(h, { load: null });
  const { far, near, seed } = h;
  yield;
  if (load === 'tanks') {
    for (const z of [-1.95, -1.05, -.15]) {
      far.box(0, .86, z, 1.5, 1.05, .82, z === -1.05 ? tint(BLUE, 1.2) : WHITE);
      near.box(0, 1.91, z, .7, .07, .5, tint(BLUE, .8));
      near.bar([.5, 1.9, z], [.5, 2.05, z], .03, .03, 4, DARK);
    }
    near.bar([.5, 2.05, -2.2], [.5, 2.05, .2], .03, .03, 4, DARK, 2);
    for (const x of [-.5, -.2]) near.bar([x, .86, .34], [x, 2.05, .34], .1, .1, 7, [.2, .5, .34], 1); // oxygen
    return;
  }
  for (let k = 0; k < 8; k++) far.box((k % 2 - .5) * .74, .86, -2.05 + Math.floor(k / 2) * .62, .68, .7 + .35 * hash(seed, k, 3), .56, CRATE[k % 2], { top: [.8, .7, .54] });
}

/** Crates of roots or greens under a cloth roof on poles */
export function* crates(h, { w, goods }, { full }) {
  const { far, near, drop, seed } = h;
  poles(far, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [a * (w / 2 - .2), b]), -drop, 2.3);
  far.box(0, 2.3, 0, w, .07, 2.3, [.2, .4, .56], { bottom: true });
  const top = goods === 'roots' ? [.82, .7, .53] : [.42, .64, .26];
  const n = full ? 10 : 3;
  for (let k = 0; k < n; k++) {
    const [x, y, z] = [(k % 5 - 2) * .74, .02 + (k > 4 ? .34 : 0), -.3];
    far.box(x, y, z, .6, .33, .44, CRATE[(seed >> 1) % 3], { top: k > 4 || n < 6 ? top : tint(top, .5) });
    if (k > 4) for (let i = 0; i < 4; i++) {
      const u = x - .2 + i * .13;
      if (goods === 'roots') near.bar([u, y + .36, z - .2], [u, y + .37, z + .2], .055, .05, 5, tint(top, .9 + .06 * i), 2);
      else near.blade(u, y + .3, z, .22, .16, i * 2, .08, tint(top, .8 + .12 * i));
    }
    if (k === 4) yield;
  }
  h.block(0, -.3, Math.min(n, 5) * .74, .5, .7);
}

export function* hosepump(h, { w }, { on }) {
  const { far, near, drop } = h;
  far.box(0, .18, 0, 1, .55, .6, [.7, .2, .15], { bottom: true });
  far.box(0, -drop, 0, 1.3, drop + .18, .7, DARK);
  far.bar([.5, .45, 0], [.85, .45, 0], .2, .2, 8, POLE, 1);
  near.bar([-.3, .73, 0], [-.3, 1.05, 0], .05, .05, 5, DARK, 1);
  // the hose: in a coil, or run out to the field at the back
  if (!on) for (const y of [.03, .15]) near.bar([-.85, y - drop / 2, .55], [-.85, y + .1 - drop / 2, .55], .4, .4, 10, [.2, .4, .3], 2);
  else {
    const P = [[.85, .45, 0], [w / 2 - .2, .14, .25], [w / 2 - .3, .1, -.5], [w / 2 - .5, .1, -.95]];
    for (let i = 1; i < P.length; i++) near.bar(P[i - 1], P[i], .06, .06, 5, [.2, .4, .3]);
  }
  h.solid(0, 0, .5, .8);
}

/** Open hut with basins of ground water on a concrete floor */
export function* washhut(h, { w, d }) {
  const { far, near, drop, seed } = h;
  const [a, b] = [w / 2 - .5, d / 2 - .5];
  far.box(0, -drop, 0, w - .4, drop + .08, d - .4, CONCRETE);
  poles(far, [[-a, -b], [a, -b], [a, b], [-a, b], [0, b]], 0, 2.5, .07);
  const roof = WALLS[(seed + 1) % 3];
  far.box(0, 2.5, 0, w - .2, .1, d - .2, tint(roof, .75), { bottom: true });
  far.box(0, .08, -b, 2 * a, 2.4, .08, roof);
  yield;
  for (const x of [-1.6, 1.2]) {
    far.box(x, .08, -.5, 2.2, .75, 1, [.72, .73, .72]);
    far.mark(1).quad(...rect(x, .87, -.5, 1.95, .75), [.36, .48, .48]).mark();
    near.bar([x, .83, -.92], [x, 1.25, -.92], .03, .03, 4, POLE).bar([x, 1.25, -.92], [x, 1.2, -.65], .03, .03, 4, POLE, 1);
    h.block(x, -.5, 2.2, 1, .85);
  }
  for (let k = 0; k < 3; k++) basket(near, -1.6 + k * 1.1, .08, .8, CRATE[k % 2], null);
}

export function* sign(h, { w, words }) {
  const { far, drop } = h;
  const wide = Math.min(w - .5, .55 + words.length * .32);
  poles(far, [[-wide / 2 + .15, -.04], [wide / 2 - .15, -.04]], -drop - .2, 2, .05);
  far.box(0, 1.15, .03, wide, .7, .06, [.93, .93, .89], { bottom: true });
  h.text(words, 0, .06 + .045, wide / 2 - .12, 1.33, .36, [.1, .28, .42]);
  h.solid(0, 0, .25, 1.9);
}
