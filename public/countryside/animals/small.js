// Hens, the rooster and the cat, and the things that belong to the animals: fences, feed and the coop.
// ESTIMATED: all measures, by the usual size: hen .35 m high, rooster .5 m, sitting cat .42 m, cattle fence of steel pipe 1.3 m, board fence 1.1 m,
//   coop 1.2 by .9 m on legs.
import { COAT, DARK, EXTRA, FIXED, HEAD, LEG_FL, LEG_FR, NECK, TAIL, UNDER, model } from './loft.js';

const DOWN = -Math.PI / 2;

/** k: size against a hen, tail: height of the tail over the back, comb: metres */
function fowl(k, tail, comb, legs = true) {
  const m = model();
  const at = (x, y, z) => [x * k, y * k, z * k];
  const ring = (z, y, w, h, a, more) => ({ z: z * k, y: y * k, w: w * k, h: h * k, a, ...more });
  m.tube(6, [
    ring(-.15, .235, .03, .03, 0), ring(-.03, .19, .078, .08, 0, { low: UNDER }), ring(.075, .205, .06, .07, .5, { low: UNDER }),
    ring(.13, .29, .028, .035, 1.2, { part: HEAD, c: UNDER })], [true, false]);
  m.tube(4, [ring(.11, .315, .022, .028, 0, { part: HEAD, c: UNDER }), ring(.16, .315, .016, .018, 0, { part: HEAD, c: UNDER })]);
  m.flat([at(-.01, .315, .16), at(.01, .315, .16), at(0, .3, .195)], HEAD, EXTRA);
  m.flat([at(0, .33, .1), at(0, .33, .165), at(0, .34 + comb, .13)], HEAD, DARK, [1, .4, 0]);
  m.pair([at(.012, .23, -.1), at(.004, .2, -.15), at(.004, .24 + tail, -.2 - tail * .5), at(.006, .25 + tail * .8, -.12)], TAIL, tail > .1 ? TAILS : COAT);
  if (legs) {
    for (const [s, part] of [[1, LEG_FL], [-1, LEG_FR]]) {
      m.flat([at(s * .035, .14, .025), at(s * .035, .14, -.025), at(s * .035, 0, -.012), at(s * .035, 0, .012)], part, EXTRA, [s, .4, 0]);
      m.flat([at(s * .035 - .015, 0, -.02), at(s * .035 + .015, 0, -.02), at(s * .035, .004, .045)], part, EXTRA);
    }
  }
  return m.done();
}
// the black sickle feathers of a rooster have the colour of no other part, so they use the fifth place of a coat
export const TAILS = 4;

export const hen = () => fowl(1.02, .05, .02);
export const rooster = () => fowl(1.25, .17, .05);

/** From far away: a body, a neck and a tail in one, standing on two strokes */
export function farFowl(k, tail) {
  const m = model();
  const at = (x, y, z) => [x * k, y * k, z * k];
  m.tube(4, [{ y: .22 * k, z: -.13 * k, w: .045 * k, h: .045 * k }, { y: .2 * k, z: .08 * k, w: .06 * k, h: .08 * k }], [true, true]);
  m.pair([at(.03, .24, .09), at(.03, .2, .13), at(0, .35, .13)], HEAD, UNDER);
  m.flat([at(0, .33, .1), at(0, .3, .19), at(0, .38, .13)], HEAD, DARK, [1, .4, 0]);
  m.flat([at(0, .23, -.1), at(0, .19, -.13), at(0, .25 + tail, -.2)], TAIL, tail > .1 ? TAILS : COAT, [1, .4, 0]);
  for (const [s, part] of [[1, LEG_FL], [-1, LEG_FR]]) m.flat([at(s * .035, .14, .02), at(s * .035, .14, -.02), at(s * .035, 0, .01)], part, EXTRA, [s, .4, 0]);
  return m.done();
}

/** Sitting upright with the tail laid round its feet */
export function cat() {
  const m = model();
  m.tube(6, [
    { y: .012, z: -.1, w: .06, h: .05, a: 1.6 }, { y: .1, z: -.07, w: .085, h: .1, a: 1.45, low: UNDER },
    { y: .22, z: -.005, w: .06, h: .07, a: 1.25, low: UNDER }, { y: .3, z: .03, w: .04, h: .045, a: 1.2, part: NECK }], [false, false]);
  m.tube(4, [
    { y: .335, z: -.005, w: .04, h: .035, part: HEAD }, { y: .34, z: .045, w: .05, h: .042, part: HEAD, low: UNDER },
    { y: .328, z: .092, w: .022, h: .018, part: HEAD, c: UNDER }]);
  m.pair([[.012, .372, .03], [.048, .365, .03], [.038, .42, .025]], HEAD, COAT, [.2, .3, 1]);
  for (const s of [1, -1]) {
    m.tube(3, [{ x: s * .03, y: .19, z: .04, w: .024, h: .03, a: DOWN }, { x: s * .03, y: 0, z: .065, w: .018, h: .026, a: DOWN, c: UNDER }], [false, false]);
  }
  m.tube(3, [
    { y: .02, z: -.13, x: .02, w: .02, h: .02, a: 0, part: TAIL }, { y: .02, z: -.06, x: .11, w: .02, h: .02, a: 0, part: TAIL },
    { y: .02, z: .07, x: .1, w: .012, h: .012, a: 0, part: TAIL, c: DARK }], [false, true]);
  return m.done();
}
export function farCat() {
  const m = model();
  m.tube(4, [{ y: .0, z: -.04, w: .075, h: .1, a: 1.5 }, { y: .29, z: .025, w: .04, h: .045, a: 1.2 }], [false, false]);
  m.tube(4, [{ y: .335, z: 0, w: .045, h: .04, part: HEAD }, { y: .33, z: .09, w: .025, h: .02, part: HEAD, c: UNDER }]);
  m.pair([[.012, .372, .03], [.048, .365, .03], [.038, .42, .025]], HEAD, COAT, [.2, .3, 1]);
  return m.done();
}

export const PANEL = 3; // metres of fence in one piece, from its middle

/** Fence from -PANEL / 2 to PANEL / 2 along x: one post and its bars */
function fence(bars, post, thick) {
  const m = model();
  const h = PANEL / 2;
  m.box([-h - post, -.3, -post], [-h + post, bars.at(-1) + .08, post], COAT);
  for (const y of bars) {
    const t = thick / 2;
    // front, back and top are enough for a bar
    m.flat([[-h, y - t, .02], [h, y - t, .02], [h, y + t, .02], [-h, y + t, .02]], FIXED, UNDER, [0, .3, 1]);
    m.flat([[h, y - t, -.02], [-h, y - t, -.02], [-h, y + t, -.02], [h, y + t, -.02]], FIXED, UNDER, [0, .3, -1]);
    m.flat([[-h, y + t, .02], [h, y + t, .02], [h, y + t, -.02], [-h, y + t, -.02]], FIXED, UNDER);
  }
  return m.done();
}
export const pipes = () => fence([.45, .85, 1.25], .04, .06);
export const boards = () => fence([.4, .72, 1.04], .06, .12);

/** Cut straw and silage in front of the rails, 3 m of it */
export function feed() {
  const m = model();
  const line = [[-1.5, .02], [-.6, .16], [.4, .12], [1.5, .02]];
  for (let i = 1; i < line.length; i++) {
    const [[a, p], [b, q]] = [line[i - 1], line[i]];
    m.flat([[a, 0, .3], [b, 0, .3], [b, q, 0], [a, p, 0]], FIXED, COAT, [0, .8, .6]);
    m.flat([[b, 0, -.3], [a, 0, -.3], [a, p, 0], [b, q, 0]], FIXED, UNDER, [0, .8, -.6]);
  }
  return m.done();
}

/** Coop: a wooden box with a wire front on four legs, a ramp and a sloping roof of sheet metal */
export function coop() {
  const m = model();
  for (const x of [-.56, .5]) for (const z of [-.4, .34]) m.box([x, -.15, z], [x + .06, .35, z + .06], UNDER);
  m.box([-.58, .32, -.42], [.58, .95, .42], COAT);
  m.flat([[-.5, .4, .425], [.2, .4, .425], [.2, .88, .425], [-.5, .88, .425]], FIXED, DARK, [0, .2, 1]);
  m.flat([[.28, .38, .425], [.5, .38, .425], [.5, .72, .425], [.28, .72, .425]], FIXED, DARK, [0, .2, 1]);
  for (const x of [-.27, -.03]) m.flat([[x - .015, .4, .432], [x + .015, .4, .432], [x + .015, .88, .432], [x - .015, .88, .432]], FIXED, UNDER, [0, .2, 1]);
  m.flat([[.3, .36, .43], [.48, .36, .43], [.48, .0, .95], [.3, .0, .95]], FIXED, UNDER);
  const roof = [[-.7, 1.02, .58], [.7, 1.02, .58], [.7, 1.2, -.55], [-.7, 1.2, -.55]];
  m.flat(roof, FIXED, EXTRA, [0, 1, .16]);
  m.flat(roof.map(([x, y, z]) => [x, y - .03, z]).reverse(), FIXED, DARK, [0, -1, 0]);
  for (const s of [-1, 1]) m.flat([[s * .58, .95, .42], [s * .58, .95, -.42], [s * .58, 1.17, -.42], [s * .58, 1.03, .42]], FIXED, COAT, [s, 0, 0]);
  m.flat([[-.58, .95, .42], [.58, .95, .42], [.58, 1.03, .42], [-.58, 1.03, .42]], FIXED, COAT, [0, 0, 1]);
  m.flat([[.58, .95, -.42], [-.58, .95, -.42], [-.58, 1.17, -.42], [.58, 1.17, -.42]], FIXED, COAT, [0, 0, -1]);
  return m.done();
}
export function farCoop() {
  const m = model();
  m.box([-.58, .3, -.42], [.58, 1.02, .42], COAT);
  m.flat([[-.5, .4, .43], [.5, .4, .43], [.5, .88, .43], [-.5, .88, .43]], FIXED, DARK, [0, .2, 1]);
  m.flat([[-.7, 1.02, .58], [.7, 1.02, .58], [.7, 1.2, -.55], [-.7, 1.2, -.55]], FIXED, EXTRA, [0, 1, .16]);
  for (const x of [-.53, .53]) for (const z of [-.37, .37]) m.flat([[x - .04, -.1, z], [x + .04, -.1, z], [x + .04, .32, z], [x - .04, .32, z]], FIXED, UNDER, [0, .2, Math.sign(z)]);
  return m.done();
}
