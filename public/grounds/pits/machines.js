// The machines of quarries and landfills: wheel loader, tipping lorry and the compactor with its steel wheels. +z is the way they drive. They stand on the slope
// of the ground. General forms, no maker. ESTIMATED: sizes of the usual machines (loader of 3 m3, lorry of 25 t, compactor of 25 t) and colours.
import { hash, tint } from '../../nature/kit.js';
import { DARK, GLASS, STEEL, prism, rim, sideField, wheel } from '../../countryside/town/forms.js';

const YELLOW = [.78, .6, .2]; // dusty
const CAB = [[.75, .76, .74], [.3, .42, .52], [.62, .36, .24], [.42, .5, .42]];
const BODY = [[.5, .52, .52], [.55, .46, .32], [.42, .46, .48]];
const MUD = [.36, .31, .25];
const STONE = [.55, .54, .51];
const SHOVEL = [.36, .34, .3];

/** Draws with both sculptors tilted to the ground under the rectangle w by d of a hand (countryside/works/ground.js) */
export function* onSlope(h, env, w, d, draw) {
  const y = (u, v) => env.H(...h.f.at(u, v)) - h.y;
  const [a, b, c, e] = [y(-w / 2, 0), y(w / 2, 0), y(0, -d / 2), y(0, d / 2)];
  const foot = ([u, v, q]) => [u, v + (a + b + c + e) / 4 + (b - a) / w * u + (e - c) / d * q, q];
  const pens = [h.far, h.near];
  const own = pens.map(S => S.tri);
  pens.forEach((S, i) => { S.tri = (p, q, r, colour, n) => own[i](foot(p), foot(q), foot(r), colour, n); });
  yield* draw();
  pens.forEach((S, i) => { S.tri = own[i]; });
}

/** Closed cab with glass all round: from z0 to z1, foot y, half width */
function cab(h, z0, z1, y, high, half, colour) {
  const { far, near } = h;
  prism(far, [[z0, y], [z1, y], [z1 - .1, y + high], [z0 + .1, y + high]], -half, half, colour);
  const g = y + high * .42;
  near.quad([-half * .86, g, z1 + .02], [half * .86, g, z1 + .02], [half * .86, y + high * .92, z1 - .05], [-half * .86, y + high * .92, z1 - .05], GLASS);
  for (const e of [-1, 1]) sideField(near, e * (half + .04), g, (z0 + z1) / 2, (z1 - z0) * .72, high * .48, GLASS);
}

/** The arms of a loader are hinged there, its bucket at their end: [x, y, z] */
export const LOADER = { arms: [0, 1.75, 1], bucket: [0, .55, 3.25] };

export function* loader(h) {
  truck(h.far, h.near);
  yield;
  arms(h.far, h.near);
  scoop(h.far, h.near);
  for (const z of [-2.8, -1, 1, 3.2]) h.solid(0, z, 1.3, z < 2 ? 3 : 1.2);
}

/** All of it but arms and bucket */
export function truck(far, near) {
  const h = { far, near };
  prism(far, [[-3.7, 1], [-1, .8], [-1, 2.3], [-3.5, 2.1]], -1.1, 1.1, YELLOW);      // engine
  far.box(0, .8, .7, 1.3, 1, 3.2, tint(YELLOW, .85), { bottom: true });              // front frame, behind it the joint it turns on
  cab(h, -1.1, .5, 1.9, 1.5, .75, tint(YELLOW, 1.05));
  for (const x of [-1.15, 1.15]) for (const z of [-2.2, 1.35]) {
    wheel(far, x, z, .82, .62, 10);
    rim(near, x, z, .82, .62, .5, YELLOW);
  }
  near.bar([.7, 2.2, -2.6], [.7, 3, -2.6], .07, .07, 5, DARK, 1);
  for (const x of [-.8, .8]) near.box(x, 2.12, -3.55, .3, .16, .1, [.6, .1, .08], { bottom: true }).box(x * .8, 3.4, .42, .22, .14, .1, [.9, .9, .84], { bottom: true });
  for (let k = 0; k < 4; k++) near.box(-1.2, .6 + k * .33, -.75, .4, .05, .3, DARK, { bottom: true });
}

export function arms(far, near) {
  for (const e of [-1, 1]) far.bar([e * .5, 1.75, 1], [e * .5, .55, 3.25], .13, .13, 4, tint(YELLOW, .9));
  near.bar([0, 1.9, 1], [0, .95, 3.2], .08, .08, 5, STEEL);
}

export function scoop(far, near) {
  prism(far, [[3.3, .06], [4.3, .06], [4.3, .14], [3.3, .2]], -1.5, 1.5, SHOVEL);
  prism(far, [[3.15, .06], [3.3, .06], [3.3, 1.15], [3.15, 1.25]], -1.5, 1.5, SHOVEL);
  for (const x of [-1.46, 1.46]) prism(far, [[3.2, .1], [4.2, .1], [3.3, 1.15], [3.2, 1.15]], x - .04, x + .04, SHOVEL);
  for (let k = 0; k < 7; k++) near.box((k - 3) * .45, .08, 4.32, .14, .06, .2, STEEL, { bottom: true });
}

export function* dumper(h) {
  const { far, near, look, seed } = h;
  const colour = CAB[(look >> 1) % CAB.length];
  const body = BODY[look % BODY.length];
  cab(h, 2.35, 4.2, 1, 2, 1.2, colour);
  far.box(0, .75, -.9, .9, .35, 6.4, DARK, { bottom: true });
  yield;
  // tipping body with sloping tail
  prism(far, [[-4.25, 1.55], [2, 1.15], [2, 2.75], [-3.9, 2.6]], -1.22, 1.22, body);
  if (look & 1) far.rock(0, 2.6, -.9, 1.1, .5, 2.5, STONE, { seed, rough: .25, sunk: .4, sides: 8, rows: 2 });
  else far.box(0, 2.62, -.9, 2.1, .02, 5.4, tint(body, .5));                          // the dark inside
  for (const e of [-1, 1]) for (let k = 0; k < 6; k++) near.box(e * 1.25, 1.3, -3.4 + k, .08, 1.35, .12, tint(body, .8), { bottom: true });
  for (const z of [3.2, -1.9, -3.2]) for (const x of [-1, 1]) {
    wheel(far, x, z, .52, z > 0 ? .3 : .5, 8);
    rim(near, x, z, .52, z > 0 ? .3 : .5, .5, [.6, .6, .58]);
  }
  yield;
  near.box(0, .5, 4.24, 2.3, .4, .12, tint(colour, .6), { bottom: true });
  for (const x of [-.9, .9]) near.box(x, .72, 4.32, .36, .2, .06, [.9, .9, .84], { bottom: true }).box(x, 1, -4.2, .3, .16, .06, [.6, .1, .08], { bottom: true });
  for (const x of [-1.4, 1.4]) near.box(x, 1.9, 4.1, .12, .5, .1, DARK, { bottom: true });
  for (const e of [-1, 1]) near.box(e * 1.24, 1, -.2, .05, .14, 3.6, tint(MUD, 1 + .2 * hash(seed, 3)), { bottom: true });
  for (const z of [-3.4, -1.5, .4, 2.3, 3.4]) h.solid(0, z, 1.15, 2.7);
}

export function* compactor(h) {
  const { far, near } = h;
  prism(far, [[-3.3, 1.3], [.2, 1.1], [.2, 2.5], [-3.1, 2.4]], -1.05, 1.05, YELLOW);
  far.box(0, 1, 1.3, 1.5, .9, 2, tint(YELLOW, .85), { bottom: true });
  cab(h, -.7, .9, 2.3, 1.5, .75, tint(YELLOW, 1.05));
  yield;
  // steel wheels with teeth
  for (const x of [-1.25, 1.25]) for (const z of [-2, 1.4]) {
    far.bar([x - .5, .85, z], [x + .5, .85, z], .72, .72, 10, tint(STEEL, .7), 2);
    for (let k = 0; k < 10; k++) for (const o of [-.28, .28]) {
      const a = (k + (o > 0) / 2) / 10 * 2 * Math.PI;
      near.box(x + o, .85 + .76 * Math.sin(a) - .08, z + .76 * Math.cos(a), .16, .16, .16, tint(STEEL, .6));
    }
    yield;
  }
  // blade with a grid on top, so that nothing falls over it
  prism(far, [[3, .1], [3.25, .1], [3.4, 1.1], [3.15, 1.1]], -1.85, 1.85, tint(YELLOW, .8));
  for (let k = 0; k <= 8; k++) near.bar([(k - 4) * .44, 1.1, 3.28], [(k - 4) * .44, 1.75, 3.3], .03, .03, 3, DARK);
  near.bar([-1.8, 1.75, 3.3], [1.8, 1.75, 3.3], .04, .04, 3, DARK);
  for (const e of [-1, 1]) far.bar([e * .7, 1.2, 1.6], [e * .8, .6, 3.1], .1, .1, 4, tint(YELLOW, .7));
  for (const z of [-2.2, 0, 1.6, 3]) h.solid(0, z, 1.4, z < 2 ? 3 : 1.6);
}
