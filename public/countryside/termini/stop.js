// The end of a village line: a pad of gravel or concrete with the track of the turning buses, and along its back what the drivers and the waiting use.
// ESTIMATED: all shapes, sizes and colours.
import { tint } from '../../nature/kit.js';
import * as glass from '../roadside/mirror.js';
import { nameStone } from '../village/stones.js';
import { DARK, GLASS, RUBBER, STEEL, WOOD, panel } from '../field/parts.js';
import { CONCRETE, GRAVEL, WHITE, arc, lay, sheet, stripe } from './surface.js';

const { PI } = Math;
const SKIN = [[.8, .8, .76], [.52, .62, .66], [.66, .7, .6]];
const WAY = 9; // metres: width of the way in from the street

export function* pad(site, env, out) {
  const { w, d, way, paved, ring } = site.piece;
  const g = lay(site, env, out);
  if (!g) return;
  const col = paved ? CONCRETE : GRAVEL;
  yield* sheet(g, env, [-w / 2, -d / 2, w / 2, d / 2], col, site.seed);
  yield* sheet(g, env, [-WAY / 2, d / 2, WAY / 2, d / 2 + way], tint(col, .96), site.seed + 1, false);
  const { u, v, r } = ring;
  if (paved) {
    // the painted circle, open to the street, with an arrow the way the buses go round: counter clockwise from above
    stripe(g, arc(u, v, r - 1.6, .5, 2 * PI - .5, 24), .15, WHITE);
    const tip = r - 1.6;
    stripe(g, [[u - tip + .7, v + 1.1], [u - tip, v], [u - tip - .7, v + 1.1]], .15, WHITE);
  } else {
    // two worn wheel tracks
    for (const e of [-.95, .95]) stripe(g, arc(u, v, r + e, 0, 2 * PI, 24), .5, tint(GRAVEL, .84));
  }
}

/** Rest hut of the drivers: a container with a door, a window and the pipe of its stove */
export function* hut({ far, near, seed, drop, block }, { w, d }) {
  const col = SKIN[seed % SKIN.length];
  const h = 2.5;
  far.box(0, -drop, 0, w, drop + .15, d, DARK);
  far.box(0, .15, 0, w, h, d, col, { top: tint(col, .75) });
  const front = d / 2 + .05;
  panel(far, 0, front, -w / 2 + .8, .2, .85, 2, tint(col, .55));
  panel(far, 0, front, w / 2 - 1, 1.05, 1.1, .9, GLASS);
  if (w > 4) panel(far, 0, front, 0, 1.05, 1.1, .9, GLASS);
  yield;
  // stove pipe: out of the side wall, up past the roof, with its cap
  far.bar([w / 2, 1.9, -.5], [w / 2 + .3, 1.9, -.5], .06, .06, 6, STEEL);
  far.bar([w / 2 + .3, 1.8, -.5], [w / 2 + .3, 3.5, -.5], .06, .06, 6, STEEL);
  far.bar([w / 2 + .3, 3.55, -.5], [w / 2 + .3, 3.68, -.5], .15, .04, 6, tint(STEEL, .8), 1);
  for (let u = -w / 2 + .3; u < w / 2; u += .6) panel(near, 2, front, u, .3, .06, 2.2, tint(col, .84));
  near.box(-w / 2 + .8, -drop, d / 2 + .3, 1, drop + .14, .5, CONCRETE);
  near.box(-w / 2 + 1.12, 1.15, front + .02, .05, .12, .05, STEEL, { bottom: true });
  near.box(0, 2.62, d / 2 + .3, w, .05, .6, tint(col, .7), { bottom: true });
  block(0, 0, w, d, h + .15);
}

export function* bench({ far, near, drop, block }, { w, d }) {
  for (const u of [-w / 2 + .2, w / 2 - .2]) far.box(u, -drop, 0, .12, drop + .4, d * .8, CONCRETE);
  for (const v of [-.16, 0, .16]) far.box(0, .4, v, w, .05, .13, WOOD, { bottom: true });
  yield;
  for (const u of [-w / 2 + .2, w / 2 - .2]) near.box(u, .4, -d / 2 + .02, .06, .5, .05, STEEL);
  for (const y of [.6, .78]) near.box(0, y, -d / 2 + .06, w, .11, .04, WOOD, { bottom: true });
  block(0, 0, w, d, .5);
}

/** Post with the timetable behind glass under a small roof. The rows are lines, not times: the real ones are on the boards of the game */
export function* board({ far, near, drop, solid, text }, { w }) {
  for (const u of [-w / 2, w / 2]) far.bar([u, -drop, 0], [u, 2.2, 0], .035, .035, 5, STEEL, 1);
  far.box(0, 1, 0, w - .06, 1.1, .06, [.2, .36, .5], { bottom: true });
  far.box(0, 2.15, 0, w + .3, .05, .4, STEEL, { bottom: true });
  panel(far, 0, .075, 0, 1.06, w - .2, .78, [.92, .92, .89]);
  text('버스 시간표', 0, .085, w / 2 - .12, 1.89, .15, [.95, .95, .92]);
  yield;
  for (let k = 0; k < 7; k++) panel(near, 0, .12, 0, 1.13 + k * .095, w - .3, .02, [.35, .37, .4]);
  for (const u of [-.18, .1]) panel(near, 0, .125, u, 1.1, .015, .7, [.35, .37, .4]);
  solid(0, 0, .3, 2.2);
}

/** Tap on a stand pipe over a small basin */
export function* tap({ far, near, drop, block }, { w }) {
  far.box(0, -drop, 0, w, drop + .28, w, CONCRETE);
  far.box(0, .28, -w / 2 + .1, w, .12, .2, CONCRETE);
  far.bar([0, .2, -.3], [0, 1, -.3], .05, .05, 6, [.3, .42, .5], 1);
  yield;
  near.box(0, .285, .06, w - .24, .012, w - .34, [.2, .24, .25]);
  near.bar([0, .86, -.3], [0, .86, -.08], .022, .022, 5, STEEL);
  near.bar([0, .86, -.08], [0, .74, -.07], .022, .02, 5, STEEL, 1);
  near.box(0, .9, -.14, .14, .025, .03, [.66, .16, .12], { bottom: true });
  block(0, 0, w, w, .4);
}

/** Old tyres set half into the ground as the stop for the wheels of a bus that backs up */
export function* tyres({ far, drop, block }, { w }) {
  const n = Math.max(2, Math.round(w / 1.1));
  const r = .48;
  for (let k = 0; k < n; k++) {
    const u = (k + .5 - n / 2) * w / n;
    const P = Array.from({ length: 6 }, (_, i) => [u + r * Math.cos(i * PI / 5), r * Math.sin(i * PI / 5)]);
    P[0][1] = P[5][1] = -Math.min(drop, .3);
    const I = P.map(([x, y]) => [u + (x - u) * .55, y * (y > 0 ? .55 : 1)]);
    for (let i = 0; i < 5; i++) {
      const [a, b, c, e] = [P[i], P[i + 1], I[i], I[i + 1]];
      far.quad([a[0], a[1], .11], [a[0], a[1], -.11], [b[0], b[1], -.11], [b[0], b[1], .11], k % 2 ? [.86, .84, .78] : RUBBER);
      far.quad([a[0], a[1], .11], [b[0], b[1], .11], [e[0], e[1], .11], [c[0], c[1], .11], RUBBER);
      far.quad([b[0], b[1], -.11], [a[0], a[1], -.11], [c[0], c[1], -.11], [e[0], e[1], -.11], RUBBER);
    }
    yield;
  }
  block(0, 0, w, .3, .45);
}

/** The convex mirror of the lanes, looking to both ends of the street */
export function* mirror(site, env, out) {
  yield* glass.build({ ...site, twin: true }, env, out) || [];
}

/** The village stone of public/countryside/village, here with the name of the village the stop is called after */
export function* stone(site, env, out) {
  if (!env.free(site.x, site.z, 1.1)) return;
  const basalt = site.z > 4e5;
  nameStone(env, out, { x: site.x, z: site.z, yaw: site.yaw, shape: 'wide', basalt }, { town: site.piece.sign }, false, env.winter);
}
