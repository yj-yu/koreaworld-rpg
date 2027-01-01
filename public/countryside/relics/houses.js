// Timber houses, put together with the parts of the registered heritage (public/heritage-kr/parts/hall.js): the hall and gate of a family shrine, a village
// schoolroom, an old house under straw or tiles and its shed.
// ESTIMATED: plans of three bays and their sizes, which are usual for such houses, and which rooms open to the front.
import { hash, tint } from '../../nature/kit.js';
import { hall, levels } from '../../heritage-kr/parts/hall.js';
import { block } from '../../heritage-kr/parts/lay.js';
import { GREEN, OLD, RED, WOOD, plaque } from '../../heritage-kr/parts/timber.js';
import { GRANITE, worn } from '../../heritage-kr/stone.js';

const EAVES = 1.9; // metres of the ground a house takes on each axis beyond its posts: the terrace, the eaves and a step

/** Hall of three closed bays on a stone terrace, with an incense stone in front */
export function* shrine(h, { w, d, sign }) {
  const { near, far, out, at, seed } = h;
  const [a, b] = [w - EAVES, d - EAVES - .4];
  const B = yield* hall(h, {
    w: a, d: b, nx: 3, nz: 1, terrace: .4, high: 2.5, wood: RED, thick: .24, closed: true, seed, wings: GREEN,
    fill: side => (side ? 'wall' : 'door'), roof: { form: 'gable', over: .8 },
  });
  plaque(near, out, at, 0, B.beam - .02, b / 2 + .2, sign, { high: .36 });
  yield;
  const g = at.ground(0, d / 2 - .2);
  far.box(0, g - .3, d / 2 - .25, .5, .85, .4, worn(GRANITE, seed, 7));
}

/** Gate of one bay with a door of two leaves, between the walls */
export function* gatehouse(h, { w }) {
  const { seed } = h;
  yield* hall(h, {
    w: w - 1.7, d: 1.2, nx: 1, nz: 1, terrace: .12, high: 2.3, wood: RED, thick: .2, closed: true, seed,
    fill: side => (side === 0 ? 'door' : side === 2 ? 'open' : 'wall'), roof: { form: 'gable', over: .6 },
  });
}

/** Schoolroom: a heated room, a wooden floor open to the yard and another room; shoes on the step and low desks on the floor */
export function* school(h, { w, d, sign }) {
  const { near, out, at, seed } = h;
  const [a, b] = [w - EAVES, d - EAVES - .4];
  const B = yield* hall(h, {
    w: a, d: b, nx: 3, nz: 1, terrace: .25, floor: .42, high: 2.25, wood: WOOD, thick: .2, closed: true, seed,
    fill: (side, bay) => (side === 0 ? (bay === 1 ? 'open' : 'door') : 'wall'), roof: { form: 'half', over: .8 },
  });
  plaque(near, out, at, 0, B.beam - .3, b / 2 + .14, sign, { high: .34 });
  yield;
  for (const z of [-.5, .35]) {
    near.box(0, B.floor + .22, z, .95, .04, .34, OLD, { bottom: true });
    for (const e of [-1, 1]) near.box(e * .42, B.floor, z, .04, .22, .3, tint(OLD, .85));
    near.box(-.12, B.floor + .26, z, .3, .03, .22, [.9, .87, .76]);
  }
  for (let k = 0; k < 3; k++) for (const e of [-.06, .06]) near.box(-a / 3 + k * .32 + e, B.stage, b / 2 + .32, .09, .07, .25, [.88, .86, .8]);
}

/** House of three bays: kitchen, a room and the open floor. Straw or tiles */
export function* house(h, { w, d, thatch }) {
  const { near, far, at, seed } = h;
  const [a, b] = [w - EAVES, d - EAVES - .4];
  const left = hash(seed, 1) < .5 ? 0 : 2; // side of the kitchen
  const B = yield* hall(h, {
    w: a, d: b, nx: 3, nz: 1, terrace: .3, floor: .35, high: 2.05, wood: WOOD, thick: .19, closed: true, seed,
    fill: (side, bay) => (side ? 'wall' : bay === 1 ? 'open' : bay === left ? 'wall' : 'door'),
    roof: thatch ? { form: 'thatch', over: .75 } : { form: 'half', over: .8 },
  });
  yield;
  // the kitchen has a door of boards of its own, and firewood is stacked by it
  const x = (left - 1) * a / 3;
  const front = b / 2 + .13;
  far.box(x, B.stage + .05, front, .95, 1.75, .06, tint(OLD, .75), { bottom: true });
  for (let k = 0; k < 5; k++) near.box(x - .38 + k * .19, B.stage + .08, front + .035, .02, 1.7, .02, tint(OLD, .5));
  const wood = Math.sign(x) * (a / 2 - .25);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 5 - (r > 2); k++) near.bar([wood - .3, B.stage + .08 + r * .13, b / 2 + .16 + k * .07], [wood + .3, B.stage + .08 + r * .13, b / 2 + .16 + k * .07], .055, .055, 5, tint([.5, .4, .29], .8 + .4 * hash(seed, r, k)), 2);
  // chimney behind the heated room
  const c = [-x, -b / 2 - .55];
  const g = at.ground(...c);
  far.box(c[0], g - .3, c[1], .5, 1.9, .5, [.66, .56, .44], { taper: .85 });
  far.box(c[0], g + 1.6, c[1], .56, .12, .56, [.3, .31, .33], { bottom: true });
}

/** Shed with an open bay for tools and a closed one */
export function* barn(h, { w, d, thatch }) {
  const { near, out, at, seed } = h;
  const [a, b] = [w - 1.6, d - 1.6];
  yield* hall(h, {
    w: a, d: b, nx: 2, nz: 1, high: 1.95, wood: OLD, thick: .16, seed,
    fill: (side, bay) => (side === 0 ? (bay ? 'open' : 'door') : 'wall'), roof: thatch ? { form: 'thatch', over: .6 } : { form: 'gable', over: .6 },
  });
  const { high: g } = levels(at, a, b);
  // an A-frame carrier leans in the open bay
  for (const e of [-1, 1]) near.bar([a / 4 + e * .3, g, .1], [a / 4 + e * .09, g + 1.35, -.25], .03, .025, 4, [.52, .4, .26]);
  for (const y of [.45, .8]) near.bar([a / 4 - .22, g + y, -.03], [a / 4 + .22, g + y, -.03], .02, .02, 4, [.52, .4, .26]);
  near.bar([a / 4 - .2, g + .45, 0], [a / 4 - .2, g + .55, .5], .02, .02, 4, [.52, .4, .26]).bar([a / 4 + .2, g + .45, 0], [a / 4 + .2, g + .55, .5], .02, .02, 4, [.52, .4, .26]);
  block(out, at, 0, 0, Math.min(a, b) / 2, 2);
}
