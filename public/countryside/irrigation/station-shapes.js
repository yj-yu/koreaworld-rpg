// Parts of the pumping and drainage stations, metres, through the current frame. ESTIMATED: all shapes and sizes, after what is usual at the larger stations. Pumps
// of drainage stations: 1,500 and 2,000 mm at Baekgong in Gimje, the largest of the country (Jeonbuk Ilbo 2013-03-05); common ones are drawn with 800 to 1,200 mm.
import { mix, tint } from '../../nature/kit.js';
import { panel } from '../field/parts.js';
import { CONCRETE, DARK, GLASS, LEAVES, PIPE, STEEL, WALLS, WATER } from './palette.js';

/** Hall of plastered concrete with a parapet, a roller door in front (+z), windows on its sides. deep: height of the plinth, lit: the lamp over the door is on */
export function hall(far, near, { w, d, h, deep, seed, lit }) {
  const wall = WALLS[seed % WALLS.length];
  far.box(0, -deep, 0, w + .3, deep + .15, d + .3, tint(CONCRETE, .92));
  far.box(0, .15, 0, w, h - .15, d, wall);
  far.box(0, h, 0, w + .4, .35, d + .4, tint(CONCRETE, .97), { bottom: true });
  const door = Math.min(2.8, w * .5);
  panel(far, 0, d / 2 + .05, 0, .15, door, 2.7, [.5, .56, .6]);
  for (let k = 1; k < 7; k++) panel(near, 0, d / 2 + .09, 0, .15 + k * .38, door, .04, [.38, .44, .48]);
  for (const side of [1, 3]) {
    const n = Math.max(1, Math.floor(d / 2.4));
    for (let k = 0; k < n; k++) {
      const u = (k - (n - 1) / 2) * 2.2;
      panel(far, side, w / 2 + .05, u, h - 1.75, 1.3, .9, GLASS);
      panel(near, side, w / 2 + .09, u, h - 1.75, .05, .9, STEEL);
      panel(near, side, w / 2 + .07, u, h - 1.85, 1.44, .08, tint(CONCRETE, 1.05));
    }
  }
  for (const side of [0, 1, 2, 3]) panel(near, side, (side % 2 ? w : d) / 2 + .03, 0, .16, side % 2 ? d : w, .3, mix(wall, [.45, .42, .34], .5)); // splashed by the rain
  near.box(door / 2 + .5, 1, d / 2 + .12, .5, .7, .24, [.7, .71, .69], { bottom: true }); // switch box
  near.bar([door / 2 + .5, 1.7, d / 2 + .1], [door / 2 + .5, h, d / 2 + .1], .02, .02, 4, DARK);
  near.mark(0, lit ? .9 : 0).box(door / 2 + .5, 2.95, d / 2 + .12, .3, .14, .22, [.95, .9, .74], { bottom: true }).mark();
}

/** Pipe through nodes [[x, y, z], ...] with a flange at each bend */
export function pipe(far, near, nodes, r, sides = 8) {
  for (let i = 1; i < nodes.length; i++) far.bar(nodes[i - 1], nodes[i], r, r, sides, PIPE, i === nodes.length - 1 ? 1 : 0);
  for (const [x, y, z] of nodes.slice(1, -1)) near.bar([x, y, z - .06], [x, y, z + .06], r * 1.25, r * 1.25, sides, tint(PIPE, .8), 2);
}

/** Round flap that closes the mouth of a pipe when the river stands higher than the fields. It hangs from a hinge over the pipe */
export function flap(S, x, y, z, r) {
  S.bar([x, y, z + .02], [x, y - .04, z + .1], r * 1.12, r * 1.12, 8, tint(PIPE, .62), 1);
  S.box(x, y + r, z, r, .1, .16, STEEL, { bottom: true });
}

/** Open basin of w by d metres. deep: how far its walls reach down, high: over the origin, level: of the water in it */
export function basin(S, w, d, deep, high, level) {
  const t = .25;
  for (const e of [-1, 1]) {
    S.box(e * (w - t) / 2, -deep, 0, t, deep + high, d, tint(CONCRETE, .96));
    S.box(0, -deep, e * (d - t) / 2, w - 2 * t, deep + high, t, tint(CONCRETE, .93));
  }
  const [a, b] = [w / 2 - t, d / 2 - t];
  S.quad([-a, level, b], [a, level, b], [a, level, -b], [-a, level, -b], WATER);
}

/** Leaning screen of flat bars that keeps rubbish from the pumps: foot at z = 0, its top leans to +z. w: width, h: height */
export function screen(far, near, x, w, h, lean) {
  far.quad([x - w / 2, 0, 0], [x + w / 2, 0, 0], [x + w / 2, h, lean], [x - w / 2, h, lean], [.2, .22, .22]);
  far.quad([x + w / 2, 0, 0], [x - w / 2, 0, 0], [x - w / 2, h, lean], [x + w / 2, h, lean], [.2, .22, .22]);
  const n = Math.max(3, Math.round(w / .3));
  for (let k = 0; k <= n; k++) {
    const u = x + (k / n - .5) * w;
    near.quad([u - .025, 0, -.05], [u + .025, 0, -.05], [u + .025, h, lean - .05], [u - .025, h, lean - .05], STEEL);
    near.quad([u + .025, 0, -.05], [u - .025, 0, -.05], [u - .025, h, lean - .05], [u + .025, h, lean - .05], STEEL);
  }
}

/** Raking machine over the screens: portal with its motor, the comb at rest near the top, and the belt that carries the rubbish to +x. w: width of all screens */
export function rake(far, near, w, high) {
  const blue = [.24, .38, .52];
  for (const e of [-1, 1]) for (const z of [-.35, .75]) far.box(e * (w / 2 + .1), 0, z, .14, high, .14, blue);
  for (const z of [-.35, .75]) far.box(0, high, z, w + .4, .18, .16, blue, { bottom: true });
  far.box(-w * .3, high + .18, .2, .9, .5, .8, tint(blue, 1.25), { bottom: true });
  near.bar([-w * .3 + .45, high + .42, .2], [w / 2, high + .42, .2], .05, .05, 6, STEEL, 1);
  near.box(0, high - .9, .02, w - .2, .1, .2, STEEL, { bottom: true });
  for (let k = 0; k < 8; k++) near.box((k / 7 - .5) * (w - .4), high - .98, -.1, .04, .08, .22, STEEL, { bottom: true });
  far.box(.6, high - 1.25, .4, w + 1.4, .14, .55, DARK, { bottom: true });
}

/** Heap of straw, reeds and driftwood */
export function heap(S, seed) {
  S.rock(0, 0, 0, 1.1, .75, .85, LEAVES[1], { seed, rough: .35, sunk: .35, sides: 7, rows: 2, top: LEAVES[0] });
  for (let k = 0; k < 4; k++) S.bar([Math.cos(k * 1.7) * .9, .08, Math.sin(k * 1.7) * .7], [Math.cos(k * 1.7 + 2) * .4, .5 + k * .05, Math.sin(k * 1.7 + 2) * .4], .035, .02, 4, LEAVES[2], 2);
}

/** Two concrete poles with a transformer on a platform between them */
export function power(far, near) {
  for (const e of [-1, 1]) far.bar([e * 1.1, -.6, 0], [e * 1.1, 8.2, 0], .17, .11, 6, tint(CONCRETE, 1.04), 1);
  far.box(0, 4.3, 0, 2.7, .14, .6, STEEL, { bottom: true });
  for (const e of [-1, 1]) far.bar([e * .5, 4.44, 0], [e * .5, 5.35, 0], .28, .28, 6, [.6, .64, .66], 1);
  near.box(0, 7.4, 0, 3.1, .12, .12, STEEL, { bottom: true });
  for (const u of [-1.4, 0, 1.4]) near.bar([u, 7.52, 0], [u, 7.78, 0], .05, .035, 5, [.86, .85, .82], 1);
  for (const e of [-1, 1]) near.bar([e * .5, 5.35, 0], [e * 1.4, 7.4, 0], .014, .014, 3, DARK);
}
