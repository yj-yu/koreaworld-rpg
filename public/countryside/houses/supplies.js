// What heats, waters and feeds a heated greenhouse: boiler house, heat storage tank, tanks for carbon dioxide, water and fuel, crates by the door.
// ESTIMATED: all sizes and colours. A storage tank of 2.6 m across and 5 m holds some 25 cubic metres, the water of one warm night for a small house.
import { hash, tint } from '../../nature/kit.js';
import { CONCRETE, DARK, LAYER, PLASTIC, STEEL, crateStack, drum, footing, lyingTank, pane, sidePane } from './parts.js';

const PANEL = [.84, .85, .82];
const ROOF = [[.25, .4, .56], [.3, .45, .36], [.5, .52, .54]];
const YELLOW = [.88, .7, .16];

/** Shed of insulated panels with the chimney of the boiler and the duct of its burner */
export function* boiler(h) {
  const { far, near, drop, seed } = h;
  const roof = ROOF[seed % 3];
  footing(far, 0, 0, 4.6, 3.6, drop);
  far.box(0, .1, 0, 4.4, 2.8, 3.4, PANEL);
  far.box(0, 2.9, 0, 4.8, .16, 3.8, roof, { bottom: true });
  far.bar([1.3, 3, -.8], [1.3, 5.2, -.8], .17, .17, 7, STEEL);
  far.bar([1.3, 5.3, -.8], [1.3, 5.55, -.8], .3, .05, 7, tint(STEEL, .8), 2);
  yield;
  near.bar([1.3, 5.1, -.8], [1.3, 5.35, -.8], .05, .05, 4, STEEL);
  for (const x of [-1.25, -.35]) pane(near, x, .14, 1.7 + LAYER, .84, 2.1, tint(roof, .8));
  pane(near, 1.2, 1.2, 1.7 + LAYER, 1.1, .8, [.24, .31, .35]);
  for (let i = 0; i < 4; i++) sidePane(near, 2.2 + LAYER, 1 + i * .22, .5, 1, .1, DARK, 1); // louvre of the air inlet
  for (const x of [-1.5, -.75, 0, .75, 1.5]) near.box(x, 3.06, 0, .06, .05, 3.76, tint(roof, .8));
  h.block(0, 0, 4.6, 3.6, 3);
}

/** Lagged tank for hot water with a ladder and the two pipes to the boiler */
export function* heatTank(h) {
  const { far, near, drop } = h;
  footing(far, 0, 0, 3.4, 3.4, drop, .15);
  drum(far, 0, 0, 1.3, .15, 4.9, .35, 12, [.74, .77, .78]);
  yield;
  for (const y of [1.3, 2.6, 3.9]) near.bar([0, y, 0], [0, y + .07, 0], 1.34, 1.34, 12, [.58, .61, .62]);
  for (const x of [-.22, .22]) near.bar([x, .15, 1.45], [x, 5.4, 1.45], .025, .025, 3, STEEL);
  for (let i = 0; i < 12; i++) near.box(0, .5 + i * .4, 1.45, .42, .035, .035, STEEL, { bottom: true });
  for (const [x, y] of [[-.4, .5], [.4, 4.4]]) {
    near.bar([x, y, -1.2], [x, y, -1.6], .08, .08, 5, [.7, .3, .22], 1);
    near.bar([x, y, -1.55], [x, .1, -1.55], .08, .08, 5, [.7, .3, .22]);
  }
  h.block(0, 0, 2.6, 2.6, 5);
}

/** White tank for liquid carbon dioxide, which makes the peppers grow faster, behind a low fence */
export function* gasTank(h) {
  const { far, near, drop } = h;
  footing(far, 0, 0, 4.7, 2.2, drop);
  lyingTank(far, near, -.3, 0, .72, 3, .5, 0, [.93, .94, .93]);
  yield;
  near.box(1.75, .1, 0, .5, 1.3, .7, [.7, .72, .72], { bottom: true }); // vaporiser
  for (let i = 0; i < 4; i++) near.box(1.75, .3 + i * .28, .37, .52, .06, .05, DARK, { bottom: true });
  near.bar([1.2, 1.2, 0], [1.55, 1.2, 0], .04, .04, 4, STEEL);
  for (const x of [-2.25, -.75, .75, 2.25]) near.box(x, .1, 1.02, .06, 1.05, .06, YELLOW);
  for (const y of [.6, 1.08]) near.box(0, y, 1.02, 4.5, .05, .04, YELLOW, { bottom: true });
  h.block(0, 0, 4.6, 2.1, 1.9);
}

/** Two round tanks of blue or yellow plastic for rain and feed water */
export function* waterTanks(h) {
  const { far, near, drop, seed } = h;
  footing(far, 0, 0, 4.7, 2.3, drop);
  for (const e of [-1, 1]) {
    const col = hash(seed, e, 5) < .6 ? PLASTIC : [.78, .66, .26];
    drum(far, e * 1.15, 0, 1, .1, 1.7 + .5 * hash(seed, e, 6), .3, 10, col);
    for (const y of [.55, 1.05, 1.5]) near.bar([e * 1.15, y, 0], [e * 1.15, y + .06, 0], 1.03, 1.03, 10, tint(col, .82));
    near.bar([e * 1.15, .25, .95], [e * 1.15, .25, 1.12], .06, .06, 5, DARK, 1);
    yield;
  }
  near.bar([-1.15, .25, 1.08], [1.15, .25, 1.08], .04, .04, 4, DARK, 2);
  h.block(0, 0, 4.4, 2.1, 2.2);
}

/** Heating oil on legs beside a small warm air heater's flue */
export function* fuelTank(h) {
  const { far, near, drop } = h;
  footing(far, 0, 0, 2, 1.3, drop, .06);
  far.bar([-.7, 1.45, 0], [.7, 1.45, 0], .45, .45, 9, [.42, .5, .46], 2);
  for (const x of [-.5, .5]) for (const z of [-.3, .3]) far.bar([x, .05, z], [x, 1.15, z], .04, .04, 4, DARK);
  yield;
  near.bar([0, 1.88, 0], [0, 2.02, 0], .09, .09, 6, DARK, 1);
  near.bar([.5, 1.02, .0], [.5, .3, 0], .025, .025, 4, [.7, .3, .2]);
  near.box(.5, .06, 0, .22, .28, .22, [.7, .3, .2]);
  h.block(0, 0, 1.6, 1.1, 1.9);
}

/** Empty crates; in the morning filled ones wait for the lorry beside them */
export function* crates(h, [full]) {
  const { far, near, seed } = h;
  const col = [[.86, .74, .22], [.3, .5, .34], [.26, .42, .66]][seed % 3];
  const box = [.74, .6, .42];
  for (let i = 0; i < 3; i++) crateStack(far, near, -1 + i * .7, -.5, 3 + Math.floor(4 * hash(seed, i, 7)), col);
  if (full > 1) {
    near.box(0, .02, .42, 1.9, .1, .8, [.6, .48, .34], { bottom: true });
    for (let i = 0; i < 3; i++) far.box((i - 1) * .6, .12, .42, .54, .72 + .24 * (i % 2), .72, box, { bottom: true });
    for (let i = 0; i < 3; i++) for (const y of [.34, .58]) pane(near, (i - 1) * .6, y, .78 + LAYER, .54, .03, tint(box, .7));
  }
  yield;
  h.block(-.3, -.5, 2, .5, 1.5);
}
