// The yard of a bus depot: asphalt with bays, the workshop with its pits, the wash, and the fuel tank behind its wall.
// ESTIMATED: all shapes, sizes and colours.
import { tint } from '../../nature/kit.js';
import { DARK, GLASS, STEEL, panel } from '../field/parts.js';
import { ladder, walls } from '../works/parts.js';
import { BAY } from './plan.js';
import { ASPHALT, CONCRETE, WHITE, lay, sheet, stripe } from './surface.js';

const { PI, cos, sin } = Math;
const WAY = 8;
const CLAD = [[.62, .68, .72], [.72, .72, .68], [.5, .6, .58]];
const HAZARD = [.88, .72, .14];

export function* yard(site, env, out) {
  const { w, d, way, gate } = site.piece;
  const g = lay(site, env, out);
  if (!g) return;
  yield* sheet(g, env, [-w / 2 + 1, -d / 2 + 1, w / 2 - 1, d / 2 - 1], ASPHALT, site.seed);
  yield* sheet(g, env, [gate - WAY / 2, d / 2 - 1, gate + WAY / 2, d / 2 + way], tint(ASPHALT, 1.08), site.seed + 1, false);
  stripe(g, [[gate - 2.8, d / 2 - 2.2], [gate, d / 2 - 2.2]], .4, WHITE); // where a leaving bus stops
}

/** White lines between the buses and the bars at their back wheels */
export function* bays(site, env, out) {
  const { n, w, d } = site.piece;
  const g = lay(site, env, out);
  if (!g) return;
  for (let k = 0; k <= n; k++) {
    const u = -w / 2 + k * BAY.w;
    if (!env.free(...g.f.at(u, 0), .3)) continue;
    stripe(g, [-1, -.33, .33, 1].map(t => [u, t * d / 2]), .13, WHITE);
    if (k % 4 === 3) yield;
  }
  stripe(g, Array.from({ length: n + 1 }, (_, k) => [-w / 2 + k * BAY.w, -d / 2]), .13, WHITE);
  const N = out.near.at(g.f.x, 0, g.f.z, g.f.yaw);
  for (let k = 0; k < n; k++) {
    const u = -w / 2 + (k + .5) * BAY.w;
    const [x, z] = g.f.at(u, -d / 2 + .7);
    if (env.free(x, z, .3)) N.box(u, env.H(x, z) + .03, -d / 2 + .7, 1.9, .14, .16, k % 2 ? HAZARD : tint(CONCRETE, 1.1));
  }
}

/** Workshop: two doors high enough for a bus, one of them open over its pit */
export function* shed({ far, near, seed, drop, block }, { w, d }) {
  const col = CLAD[seed % CLAD.length];
  const h = 5.2;
  const wall = d - 1;
  far.box(0, -drop, -.5, w, drop + h, wall, col);
  // the ridge runs along the front
  const roof = { rise: 1.3, over: .3 };
  const e = wall / 2 + roof.over;
  const f = w / 2 + roof.over;
  const [zf, zb, zr] = [-.5 + e, -.5 - e, -.5];
  const lid = tint(col, .62);
  far.quad([-f, h, zf], [f, h, zf], [f, h + roof.rise, zr], [-f, h + roof.rise, zr], lid);
  far.quad([f, h, zb], [-f, h, zb], [-f, h + roof.rise, zr], [f, h + roof.rise, zr], lid);
  far.quad([f, h - .02, zf], [-f, h - .02, zf], [-f, h - .02, zb], [f, h - .02, zb], tint(lid, .8));
  far.tri([w / 2, h, zf], [w / 2, h, zb], [w / 2, h + roof.rise, zr], col).tri([-w / 2, h, zb], [-w / 2, h, zf], [-w / 2, h + roof.rise, zr], col);
  yield;
  const front = d / 2 - 1 + .05;
  const door = 4.2;
  for (const [k, u] of [-w * .3, 0].entries()) {
    panel(far, 0, front, u, .02, door, 4.4, k ? tint(STEEL, .95) : DARK);
    if (k) for (let y = .4; y < 4.3; y += .4) panel(near, 0, front + .045, u, y, door, .05, tint(STEEL, .75));
    else {
      // the roller half way in its box, the lit mouth of the pit and its yellow edge
      panel(far, 0, front + .045, u, 3.5, door, .9, STEEL);
      panel(near, 0, front + .045, u, .05, 1.1, .5, tint(HAZARD, .8));
    }
    for (const s of [-1, 1]) near.box(u + s * (door / 2 + .35), -drop, front + .25, .18, drop + .95, .18, HAZARD);
    near.box(u, 4.42, front + .12, door + .3, .4, .3, tint(col, .75), { bottom: true });
  }
  panel(far, 0, front, w * .28, .05, .95, 2.1, tint(col, .5));
  panel(far, 0, front, w * .4, 1.1, 1.6, 1, GLASS);
  for (const s of [1, 2, 3]) panel(far, s, s === 2 ? wall / 2 + .55 : w / 2 + .05, 0, 3.3, (s === 2 ? w : wall) * .8, .9, GLASS);
  yield;
  for (let u = -w / 2 + .8; u < w / 2; u += 1.6) panel(near, 2, wall / 2 + .59, u, 0, .06, 3.2, tint(col, .86));
  // a few worn tyres in a stack beside the doors
  for (let k = 0; k < 3; k++) near.bar([w * .4, .05 + k * .27, front + .55], [w * .4, .29 + k * .27, front + .55], .48, .48, 9, [.1, .1, .11], 1);
  block(0, -.5, w, wall, h);
}

/** The wash: a portal over the lane with two upright brushes and the pipes that spray */
export function* wash({ far, near, drop, block }, { w, d }) {
  far.box(0, -drop, 0, w, drop + .1, d, tint(CONCRETE, .9));
  far.box(0, .1, 0, .3, .02, d, DARK); // the drain
  const x = w / 2 - .3;
  for (const s of [-1, 1]) {
    far.box(s * x, .1, 0, .3, 3.8, .6, [.32, .46, .6]);
    far.bar([s * (x - .62), .3, 0], [s * (x - .62), 3.4, 0], .36, .36, 8, [.22, .38, .56], 1);
    block(s * x, 0, .5, .7, 3.8);
  }
  far.box(0, 3.75, 0, w - .3, .35, .7, [.32, .46, .6], { bottom: true });
  yield;
  for (const v of [-d * .36, d * .36]) {
    for (const s of [-1, 1]) near.bar([s * (x - .05), .1, v], [s * (x - .05), 3.5, v], .035, .035, 5, STEEL);
    near.bar([-x + .05, 3.5, v], [x - .05, 3.5, v], .035, .035, 5, STEEL);
    for (const s of [-1, 1]) for (let y = .8; y < 3.4; y += .65) near.box(s * (x - .13), y, v, .12, .05, .05, DARK, { bottom: true });
  }
  for (const s of [-1, 1]) for (let y = .5; y < 3.3; y += .4) near.bar([s * (x - .62), y, 0], [s * (x - .62), y + .1, 0], .42, .42, 8, [.3, .5, .68], 2);
}

/** Lying tank on two saddles in a low wall that would hold what leaks, a pump before it */
export function* fuel({ far, near, drop, block }, { w, d }) {
  const deep = d - .9;
  walls(far, 0, -.45, w, deep, .18, drop, .7, CONCRETE);
  const r = .85;
  const long = w - 1.4;
  for (const s of [-1, 1]) far.box(s * long * .3, -drop, -.45, .3, drop + .75, r * 1.5, CONCRETE);
  far.bar([-long / 2, 1.4, -.45], [long / 2, 1.4, -.45], r, r, 12, [.84, .85, .83], 2);
  far.box(w / 2 - .8, -drop, d / 2 - .35, .7, drop + 1.35, .45, [.76, .78, .78]);
  yield;
  panel(near, 0, d / 2 - .08, w / 2 - .8, .85, .45, .3, DARK);
  near.bar([w / 2 - .4, 1.1, d / 2 - .35], [w / 2 - .4, .2, d / 2 - .25], .025, .025, 5, DARK);
  ladder(near, 0, -.45 + r + .06, .05, 2.2);
  near.bar([-long * .3, 2.2, -.45], [-long * .3, 3.1, -.45], .04, .04, 5, STEEL);
  // no fire: a red ring and bar, without words
  const L = Array.from({ length: 13 }, (_, i) => [cos(i * PI / 6) * .2, sin(i * PI / 6) * .2]);
  for (let i = 0; i < 12; i++) near.quad([-1 + L[i][0] * .7, .38 + L[i][1] * .7, d / 2 - .8], [-1 + L[i][0], .38 + L[i][1], d / 2 - .8], [-1 + L[i + 1][0], .38 + L[i + 1][1], d / 2 - .8], [-1 + L[i + 1][0] * .7, .38 + L[i + 1][1] * .7, d / 2 - .8], [.78, .12, .1]);
  block(0, -.45, w, deep, 2.2);
  block(w / 2 - .8, d / 2 - .35, .7, .45, 1.35);
}
