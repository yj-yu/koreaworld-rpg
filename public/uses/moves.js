// Movements of the body for what is done here, in the way of public/people/gestures.js: each reads its time from arg, so that the body and the ball keep together.
//   A kick is the one the game has (people/contact-moves.js). The rest is ours, ESTIMATED: how people throw at a basket, hold a club or a bar. Where the hands really come to
//   on the bodies of the game is measured by tests/uses-moves.mjs, and what they hold is drawn there.
import { GESTURES } from '../people/gestures.js';
import '../people/contact-moves.js';

const { cos, max, min, sin } = Math;
const ease = (t, from, to) => {
  const k = max(0, min(1, (t - from) / (to - from)));
  return k * k * (3 - 2 * k);
};
const sides = f => {
  f('L', 1);
  f('R', -1);
};

/** At a basket: arg.t up to .2 the knees bend, at .34 the ball leaves the hands over the head, then the arms come down */
function shot(o) {
  const t = o.arg?.t ?? 0;
  const up = ease(t, .2, .34);
  const low = ease(t, 0, .2) * (1 - up);
  const k = 1 - ease(t, .7, 1.1);
  o.hips(0, (-.11 * low + .02 * up * k) * o.scale, 0);
  o.spine(.1 * low - .03 * up * k);
  o.head(-.1 - .15 * up * k);
  sides(s => o.hand(s, { off: [-.09, -.06 - .12 * low + .86 * up, .5 - .16 * up], palm: [-.55, .35, .6], fingers: [-.1, 1, -.25 + .5 * up], pole: [.8, -.8, .2], hand: 'palm', via: 'palm', k }));
}
/** Where the ball is between the hands of a grown-up then: [metres up, metres ahead] */
export function inHands(t) {
  const up = ease(t, .2, .34);
  const low = ease(t, 0, .2) * (1 - up);
  return [1.42 - .2 * low + .45 * up, .33 + .03 * low - .12 * up];
}

/** Both hands on a club that hangs before the body. arg.a: how far it has swung, towards the left of the player above 0. arg.full: a full swing and not a putt */
function club(o) {
  const { a = 0, full = 0 } = o.arg || {};
  const lift = (1 - cos(a)) * (full ? .62 : .3);
  o.spine(.42 - .16 * full * Math.min(1, Math.abs(a)), a * (full ? .42 : .12));
  o.head(.30, -a * (full ? .3 : .05));
  sides((s, k) => o.hand(s, {
    off: [-.30 + k * .46 * sin(a), -.64 + lift - (k < 0 ? .05 : 0), .40], palm: [-1, 0, .1], fingers: [-.1, -.35, .9], pole: [.7, -.9, -.3], hand: 'shaft', via: 'grip',
  }));
}

/** Seated, both hands on a bar before the chest. arg.lean: to the side */
function bar(o) {
  const { lean = 0, back = .1 } = o.arg || {};
  o.spine(-back, 0, lean * .3);
  o.head(back * .8);
  sides((s, k) => o.hand(s, { off: [-.06, -.34 + k * lean * .06, .62], palm: [-.2, -1, 0], fingers: [-.2, -.2, 1], pole: [.8, -.8, -.2], hand: 'shaft', via: 'grip' }));
}

/** Seated between two chains. arg.a: angle of the swing, arg.pump: legs out in front 0 to 1 */
function chains(o) {
  const { a = 0, pump = 0 } = o.arg || {};
  o.spine(-.12 * pump - a * .15);
  o.head(.1 * pump);
  sides(s => {
    o.knee(s, .12 * pump, -1.1 * pump, 0);
    o.hand(s, { off: [.10, .06, -.46], palm: [-1, 0, 0], fingers: [0, 0, 1], pole: [.6, -1, -.3], hand: 'shaft', via: 'grip' });
  });
}

const MOVES = {
  uses_throw: [shot, .1],
  uses_kick: [o => GESTURES.kick_ball.run(o, o.arg?.t ?? 0), .05],
  uses_club: [club, .15],
  uses_bar: [bar, .2],
  uses_chains: [chains, .15],
};
for (const [name, [run, ease]] of Object.entries(MOVES)) GESTURES[name] ||= { name, seconds: 0, run, ease, need: null };
