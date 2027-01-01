// A low tunnel with a quilt that is rolled up in the morning and let down before dusk in winter, and what lies beside every greenhouse: rolls of film, hoops.
// ESTIMATED: sizes (tunnel 5.4 by 10.6 m, 2.5 m high, quilt 6 cm thick), colours, the stock. Dates and hours: calendar.js.
import { hash, tint } from '../../nature/kit.js';
import { ARCH, FILM, LAYER, STEEL, endWall, pane, skin } from './parts.js';

const W = 5.4;
const L = 10.6;
const HIGH = 2.5;
const QUILT = [[.42, .45, .4], [.68, .7, .7], [.3, .36, .44]];

/** quilt: 0 put away, 1 rolled up on the ridge, 2 spread */
export function* quiltTunnel(h, [open, quilt]) {
  const { far, near, drop, seed } = h;
  const z = L / 2;
  const cloth = QUILT[seed % 3];
  const P = ARCH.map(([x, y]) => [x * W, y * HIGH]);
  const Q = open ? P.slice(1, -1) : P;
  skin(far, Q, -z, z, FILM, open ? tint(FILM, .78) : null);
  for (const way of [-1, 1]) {
    endWall(far, [[-W / 2, -drop], ...P, [W / 2, -drop]], way * z, way, tint(FILM, .94));
    if (open) endWall(near, P, way * (z - .03), -way, tint(FILM, .75));
    pane(near, 0, .03, way * (z + LAYER), 1.1, 1.8, tint(FILM, .76), way);
    for (const x of [-.55, .55]) pane(near, x, .03, way * (z + 2 * LAYER), .06, 1.84, STEEL, way);
  }
  yield;
  if (open) {
    const [x, y] = P[1];
    for (const e of [-1, 1]) {
      far.bar([e * -x, y, -z], [e * -x, y, z], .08, .08, 6, tint(FILM, .9), 2);
      for (let i = 0; i <= 6; i++) near.bar([e * W / 2, 0, (i / 6 - .5) * (L - .2)], [e * -x, y, (i / 6 - .5) * (L - .2)], .022, .022, 3, STEEL);
    }
    // rows of lettuce on the ground inside
    for (let r = 0; r < 3; r++) far.box((r - 1) * 1.5, -.05, 0, 1.05, .2, L - 1, [.4, .56, .24], { taper: .85 });
  }
  yield;
  if (quilt === 1) {
    far.bar([0, HIGH + .17, -z - .1], [0, HIGH + .17, z + .1], .2, .2, 8, cloth, 2);
    for (const v of [-.4, -.13, .13, .4]) near.bar([0, HIGH + .17, v * L - .03], [0, HIGH + .17, v * L + .03], .22, .22, 8, tint(cloth, .6), 2);
  } else if (quilt === 2) {
    const O = P.map(([x, y]) => [x * 1.03, y * 1.02 + .05]);
    O[0][1] = O.at(-1)[1] = -.02;
    skin(far, O, -z - .12, z + .12, cloth);
    // quilted seams, and the thick edge at both ends
    for (let i = 1; i < 6; i++) skin(near, O.map(([x, y]) => [x * 1.006, y + .03]), (i / 6 - .5) * L - .03, (i / 6 - .5) * L + .03, tint(cloth, .75));
    for (const way of [-1, 1]) {
      for (let i = 1; i < P.length; i++) {
        const ring = [[...P[i - 1]], [...P[i]], [...O[i]], [...O[i - 1]]];
        endWall(near, ring, way * (z + .12), way, tint(cloth, .8));
      }
    }
  }
  h.block(0, 0, W, L, HIGH);
}

/** New film on its cores in white wrapping, and the old film in a bundle until it is collected */
export function* filmRolls(h) {
  const { far, near, seed } = h;
  const long = 2.4;
  const rows = [[-.4, .2], [0, .2], [.4, .2], [-.2, .53], [.2, .53]].slice(0, 3 + seed % 3);
  for (const [z, y] of rows) {
    far.bar([-long / 2, y, z - .5], [long / 2, y, z - .5], .19, .19, 7, tint([.9, .91, .9], .92 + .1 * hash(seed, y * 10, z * 10)), 2);
    for (const e of [-1, 1]) near.bar([e * long / 2, y, z - .5], [e * (long / 2 + .05), y, z - .5], .06, .06, 5, [.6, .5, .38], 1);
  }
  yield;
  far.rock(.1, 0, .65, 1.1, .32, .4, tint(FILM, .84), { seed, rough: .35, sunk: .15, sides: 8, rows: 2 });
  for (const x of [-.4, .5]) near.box(x, 0, .65, .06, .56, .8, [.3, .3, .32], { taper: .7 });
  h.block(0, -.5, long, 1.3, .7);
}

/** Steel hoops for a tunnel, lying on two bearers */
export function* hoops(h) {
  const { far, near, seed } = h;
  for (const v of [-1.8, 1.8]) near.box(0, 0, v, 1.1, .12, .14, [.5, .42, .32]);
  far.box(0, .12, 0, .8, .26, 5.4, tint(STEEL, .82), { taper: .95 });
  yield;
  for (let i = 0; i < 9; i++) {
    const x = (i / 8 - .5) * .84;
    const end = 2.75 + .12 * hash(seed, i, 2);
    near.bar([x, .4 + .02 * (i % 2), -end], [x, .4 + .02 * (i % 2), end], .025, .025, 4, STEEL, 2);
  }
  h.block(0, 0, .9, 5.4, .45);
}
