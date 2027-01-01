// Shapes of the waterworks: canal of concrete flumes with its gates, pumping station, tube well. Metres, through the current frame of a sculpt().
import { CONCRETE, DARK, STEEL, handWheel, panel } from './parts.js';
import { mix, tint } from '../../nature/kit.js';

export const FLUME = { half: .45, inner: .33, rim: .32 }; // outer and inner half width, height of the rim over the ground
const WATER = [.27, .33, .29];
const SILT = [.41, .36, .27];
const GATE = [.2, .36, .5];
const PIPE = [.31, .42, .47];

/** U shaped channel along x. nodes: [{ t, y (height of its rim) }], wet: water in it */
export function channel(S, nodes, wet) {
  const { half, inner } = FLUME;
  const inside = tint(CONCRETE, .82);
  for (let i = 1; i < nodes.length; i++) {
    const { t: a, y: p } = nodes[i - 1];
    const { t: b, y: q } = nodes[i];
    const wall = (z, front, down, col) => {
      const [l, m, u, v] = front ? [a, b, p, q] : [b, a, q, p];
      S.quad([l, u - down, z], [m, v - down, z], [m, v, z], [l, u, z], col);
    };
    const c = tint(CONCRETE, i % 2 ? 1 : .95); // the joints of the pieces show
    wall(half, true, .8, c);
    wall(-half, false, .8, c);
    wall(inner, false, .3, inside);
    wall(-inner, true, .3, inside);
    const flat = (z1, z0, down, col) => S.quad([a, p - down, z1], [b, q - down, z1], [b, q - down, z0], [a, p - down, z0], col);
    flat(half, inner, 0, tint(c, 1.08));
    flat(-inner, -half, 0, tint(c, 1.08));
    flat(inner, -inner, wet ? .1 : .27, wet ? WATER : SILT);
  }
}

/** Block of concrete at the end of a channel, where the water goes underground. The origin is on the rim */
export function headwall(S) {
  S.box(0, -.9, 0, .3, 1.0, 1.25, tint(CONCRETE, .94), { top: tint(CONCRETE, 1.05) });
}

/** Sluice gate across a channel. The origin is on the rim. lift: how far the plate is drawn up, 0 to 1 */
export function sluice(far, near, lift) {
  for (const e of [-1, 1]) far.box(0, -.3, e * .39, .14, 1.25, .12, CONCRETE);
  far.box(0, .95, 0, .2, .12, .96, tint(CONCRETE, 1.06), { bottom: true });
  far.box(0, -.28 + lift * .42, 0, .04, .5, .64, GATE, { bottom: true });
  near.bar([0, .2 + lift * .42, 0], [0, 1.42, 0], .022, .022, 5, STEEL, 1);
  near.box(0, 1.07, 0, .12, .1, .12, DARK);
  handWheel(near, 0, 1.36, 0, .2, [.62, .16, .12]);
}

/** Opening in the side of the channel towards a paddy, closed with a board, and the box under it. side: -1 or 1 */
export function turnout(S, side, wet) {
  const z = side * (FLUME.half + .18);
  S.box(0, -.75, z, .5, .52, .38, tint(CONCRETE, .9), { top: wet ? WATER : SILT });
  S.box(0, -.28, side * (FLUME.half + .03), .34, .24, .05, [.42, .33, .22]);
}

/** Slab over the channel where people cross to the field */
export function crossing(S) {
  S.box(0, -.02, 0, 1.1, .12, 1.7, tint(CONCRETE, 1.02), { bottom: true });
}

export const HOUSE = { w: 4.2, d: 3.6, h: 3.1 };
const PLASTER = [[.8, .78, .7], [.72, .75, .72], [.77, .72, .62]];

/** Pumping station: a flat roofed box of plastered block. Its front (+z) has the door, the pipe comes in at the back. deep: height of the plinth */
export function pumpHouse(far, near, seed, deep) {
  const { w, d, h } = HOUSE;
  const wall = PLASTER[seed % PLASTER.length];
  const trim = [.36, .46, .5];
  far.box(0, -deep, 0, w + .3, deep + .12, d + .3, tint(CONCRETE, .92));
  far.box(0, .12, 0, w, h - .12, d, wall);
  far.box(0, h, 0, w + .5, .2, d + .5, tint(CONCRETE, .96), { bottom: true });
  panel(far, 0, d / 2 + .05, -.95, .14, 1.5, 2.15, trim); // a double door, wide enough for the motor
  for (const side of [1, 3]) panel(far, side, w / 2 + .05, 0, 1.75, 1.3, .7, [.24, .29, .31]);
  panel(near, 0, d / 2 + .08, -.95, .2, .03, 2.0, DARK);
  panel(near, 0, d / 2 + .08, -.72, 1.1, .05, .2, STEEL);
  for (const side of [1, 3]) for (const u of [-.4, 0, .4]) panel(near, side, w / 2 + .08, u, 1.75, .04, .7, STEEL); // bars before the window
  for (const side of [0, 1, 3]) panel(near, side, (side ? w : d) / 2 + .04, 0, .13, side ? d : w, .35, mix(wall, [.45, .42, .34], .5)); // splashed by the rain
  near.box(1.15, .95, d / 2 + .1, .5, .7, .2, [.7, .71, .69], { bottom: true }); // switch box
  near.bar([1.15, 1.65, d / 2 + .08], [1.15, h, d / 2 + .08], .02, .02, 4, DARK);
}

/** Suction pipe from the back of the station down to the water. nodes: [[x, y, z], ...] of its middle, feet: ground under each */
export function suction(far, near, nodes, feet) {
  const r = .16;
  for (let i = 1; i < nodes.length; i++) far.bar(nodes[i - 1], nodes[i], r, r, 7, PIPE);
  nodes.forEach(([x, y, z], i) => {
    if (i && i < nodes.length - 1) far.box(x, feet[i] - .4, z, .5, y - feet[i] + .36, .3, CONCRETE);
    if (i && i < nodes.length - 1) near.bar([x, y, z - .05], [x, y, z + .05], .24, .24, 8, tint(PIPE, .8), 2); // flange
  });
  const [x, y, z] = nodes.at(-1);
  near.bar([x, y + .05, z], [x, y - .35, z - .1], .2, .24, 7, tint(PIPE, .6), 1); // strainer
}

/** Box the pumped water comes up in before it runs to the canal */
export function stillingBox(far, near, running) {
  const c = tint(CONCRETE, .97);
  for (const e of [-1, 1]) {
    far.box(e * .7, -.5, 0, .16, 1.3, 1.56, c);
    far.box(0, -.5, e * .7, 1.24, 1.3, .16, c);
  }
  far.quad([-.62, running ? .6 : .1, .62], [.62, running ? .6 : .1, .62], [.62, running ? .6 : .1, -.62], [-.62, running ? .6 : .1, -.62], running ? WATER : SILT);
  far.bar([0, .3, -.95], [0, 1.15, -.95], .16, .16, 7, PIPE);
  far.bar([0, 1.12, -1.05], [0, 1.12, -.3], .16, .16, 7, PIPE, 2);
  if (running) near.quad([-.13, .6, -.2], [.13, .6, -.2], [.12, 1.05, -.29], [-.12, 1.05, -.29], [.75, .82, .83]);
}

const TANKS = [[.16, .35, .6], [.2, .42, .62], [.72, .6, .2]];

/** Tube well: concrete pad, the box over its head, a rising pipe with a tap, the meter on a post, and a tank where the field has one */
export function tubeWell(far, near, seed, tank) {
  far.box(0, -.35, 0, 1.7, .47, 1.7, CONCRETE);
  far.box(0, .12, -.15, .95, .92, .95, [.33, .47, .41]);
  far.box(0, 1.04, -.15, 1.06, .07, 1.06, [.27, .39, .35]);
  near.bar([.62, .12, .45], [.62, .75, .45], .04, .04, 6, STEEL);
  near.bar([.62, .72, .45], [.62, .72, .75], .035, .035, 6, STEEL, 1);
  near.box(.62, .76, .45, .05, .1, .05, [.65, .15, .12]);
  panel(near, 0, .365, 0, .2, .7, .72, [.29, .42, .37]);
  panel(near, 0, .395, .25, .5, .04, .14, DARK);
  far.bar([-1.15, -.3, -.5], [-1.15, 2.2, -.5], .05, .05, 6, CONCRETE, 1);
  far.box(-1.15, 1.25, -.38, .32, .45, .18, [.72, .73, .7], { bottom: true });
  if (!tank) return;
  const c = TANKS[seed % TANKS.length];
  far.bar([1.75, 0, -.4], [1.75, 1.35, -.4], .68, .66, 10, c);
  far.bar([1.75, 1.35, -.4], [1.75, 1.6, -.4], .66, .2, 10, c, 1);
  near.bar([1.75, 1.6, -.4], [1.75, 1.66, -.4], .22, .22, 8, DARK, 1);
  near.bar([1.75, .1, .22], [1.75, .1, .42], .04, .04, 6, STEEL, 1);
}
