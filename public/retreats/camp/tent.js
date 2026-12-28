// The tents of Korean camp sites in generic form: dome, large family tent with a living room, bell tent, and a car with a tent under its open tail gate.
// ESTIMATED: sizes, taken from what is usual: dome 2.4 m, family tent 3 by 5.4 m and 2 m high, bell tent 4 m wide; colours are earth tones as most are sold.
import { hash, tint } from '../../nature/kit.js';
import { sheet } from '../../countryside/hill/frame.js';

const { PI, cos, sin } = Math;
export const CLOTH = [[.72, .66, .52], [.45, .47, .36], [.62, .5, .36], [.35, .4, .42], [.78, .74, .66], [.3, .34, .28]];
const POLE = [.2, .2, .21];
const ROPE = [.86, .8, .58];
const GLOW = .5;

/** A cloth seen from both sides */
function both(S, a, b, c, d, colour) {
  S.quad(a, b, c, d, colour).quad(d, c, b, a, tint(colour, .72));
}
const rope = (S, from, to) => S.bar(from, to, .008, .008, 3, ROPE);

/** Dome over two crossed poles, porch towards +z */
function dome(far, near, colour) {
  const [half, high, n] = [1.25, 1.35, 10];
  const rows = [0, .3, .6, .85, 1].map(t => Array.from({ length: n }, (_, i) => {
    const a = (i + .5) / n * 2 * PI;
    const k = t < 1 ? cos(t * PI / 2) : 0;
    return [sin(a) * half * k, .02 + high * sin(t * PI / 2), cos(a) * half * 1.15 * k];
  }));
  sheet(far, rows, (i, j) => tint(colour, .9 + .06 * i + (j % 2 ? .06 : 0)), { closed: true });
  for (const e of [-1, 1]) both(far, [e * .85, .02, 1.15], [0, .02, 2.1], [0, 1.02, 1.1], [e * .3, 1.15, .95], tint(colour, .85));
  near.quad([-.42, .06, 1.33], [.42, .06, 1.33], [.34, .95, 1.06], [-.34, .95, 1.06], tint(colour, .5));
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) rope(near, [x * .8, .7, z * .9], [x * 1.6, 0, z * 1.75]);
}

/** Family tent: a tunnel of four arches with a window and an open front, bedroom at the back */
function family(far, near, colour) {
  const [half, high, long] = [1.5, 2.05, 5.2];
  const arch = z => [[-half, 0, z], [-half * .97, 1.15, z], [-half * .62, 1.82, z], [0, high, z], [half * .62, 1.82, z], [half * .97, 1.15, z], [half, 0, z]];
  const rows = [0, 1, 2, 3].map(i => arch(long / 2 - i * long / 3));
  sheet(far, rows, (i, j) => tint(colour, (j === 0 || j === 5 ? .9 : 1.05) * (i === 1 ? 1 : .97)));
  const end = (z, turn, c) => {
    const P = arch(z);
    const mid = [0, .9, z];
    for (let i = 0; i + 1 < P.length; i++) turn ? far.tri(mid, P[i], P[i + 1], c) : far.tri(mid, P[i + 1], P[i], c);
    far.tri(...(turn ? [mid, P[6], P[0]] : [mid, P[0], P[6]]), c);
  };
  end(-long / 2, true, tint(colour, .8));
  end(long / 2 - .02, false, tint(colour, .88));
  // rolled up door with a dark living room behind it, and its awning
  near.quad([-.75, .03, long / 2 + .01], [.75, .03, long / 2 + .01], [.62, 1.65, long / 2 + .01], [-.62, 1.65, long / 2 + .01], [.16, .14, .12]);
  both(far, [-.95, 1.72, long / 2 + 1.7], [.95, 1.72, long / 2 + 1.7], [.7, 1.78, long / 2], [-.7, 1.78, long / 2], tint(colour, 1.08));
  for (const e of [-1, 1]) {
    near.bar([e * .92, 0, long / 2 + 1.68], [e * .92, 1.74, long / 2 + 1.68], .016, .016, 4, POLE);
    rope(near, [e * .92, 1.72, long / 2 + 1.7], [e * 1.5, 0, long / 2 + 2.5]);
    near.quad(...(e > 0 ? [[half + .01, .75, .7], [half + .01, .75, -.7], [half - .1, 1.35, -.7], [half - .1, 1.35, .7]] : [[-half - .01, .75, -.7], [-half - .01, .75, .7], [-half + .1, 1.35, .7], [-half + .1, 1.35, -.7]]), [.2, .22, .22]);
    for (const z of [-long / 2, 0]) rope(near, [e * half * .97, 1.15, z], [e * 2.5, 0, z - .2]);
  }
}

/** Bell tent over one pole: low upright wall, high cone */
function bell(far, near, colour) {
  const [r, n] = [2, 12];
  const ring = (k, y) => Array.from({ length: n }, (_, i) => [sin(i / n * 2 * PI) * k, y, cos(i / n * 2 * PI) * k]);
  sheet(far, [ring(r, 0), ring(r * .98, .6), ring(.55, 2), ring(0, 2.75)], (i, j) => tint(colour, i ? (j % 2 ? 1.06 : 1) : .86), { closed: true });
  near.tri([-.6, .03, r * .99], [.6, .03, r * .99], [0, 1.6, r * .57], [.2, .17, .14]);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * 2 * PI + .26;
    rope(near, [sin(a) * r * .97, .62, cos(a) * r * .97], [sin(a) * 2.8, 0, cos(a) * 2.8]);
  }
}

/** Tent joined to the back of a car: the box of cloth behind the tail gate. The car is the caller's */
function tail(far, near, colour) {
  const [w, long] = [1.05, 2.1];
  const [low, high] = [1.85, 1.95];
  far.quad([-w, high, -.6], [-w, low, long], [w, low, long], [w, high, -.6], tint(colour, 1.1));
  both(far, [w, 0, long], [w, 0, -.4], [w, high, -.6], [w, low, long], colour);
  both(far, [-w, 0, -.4], [-w, 0, long], [-w, low, long], [-w, high, -.6], colour);
  both(far, [-w, .02, long], [-.6, .02, long], [-.55, low, long], [-w, low, long], tint(colour, .9));
  both(far, [.6, .02, long], [w, .02, long], [w, low, long], [.55, low, long], tint(colour, .9));
  near.quad([-.6, .02, .3], [.6, .02, .3], [.6, 1.7, .3], [-.6, 1.7, .3], [.15, .14, .13]);
  for (const e of [-1, 1]) rope(near, [e * w, low, long], [e * 1.8, 0, long + .9]);
}

export const TENTS = { dome, family, bell, tail };
/** Radius of the ground each takes, and where its flue leaves the roof: [x, y, z] */
export const SIZE = { dome: { r: 1.9, flue: null }, family: { r: 3, flue: [.95, 1.75, .9] }, bell: { r: 2.2, flue: [.7, 1.85, .7] }, tail: { r: 2.2, flue: null } };

/** Survey of 2022: tents 55 %, campers and caravans 34 %, cars 17 % of the guests, more than one answer allowed */
export function kindOf(seed, winter) {
  const q = hash(seed, 7, 411);
  if (winter) return q < .7 ? 'family' : 'bell'; // rooms with a stove
  return q < .3 ? 'dome' : q < .67 ? 'family' : q < .82 ? 'bell' : 'tail';
}

/** Draws a tent at the current frame. lit: a lamp shines through the cloth */
export function tent(far, near, kind, seed, lit) {
  const colour = CLOTH[Math.floor(hash(seed, 8, 411) * CLOTH.length)];
  if (lit) far.mark(0, GLOW);
  TENTS[kind](far, near, colour);
  far.mark();
}
