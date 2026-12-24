// What bodies do when they meet something: another body, a wall, a button, a bar. Same recipes as gestures.js, for citizens and
// for the player. arg.k is how far a movement that somebody else times has gone, 0 to 1. Points are in the person's own space.
// public/interact/contact.js and hands.js time them. How far a body gives way is an estimate, made to look right in pictures.
import { GESTURES } from './gestures.js';
import { smooth, clamp } from './poser.js';

const { sin, cos, exp, PI, max, min, atan2, hypot, abs } = Math;
const both = f => { f('L', 1); f('R', -1); };
const AHEAD = [0, 0, 1];
// Looks at a point, and bends the back and then the knees as far as the arm on `side` needs it to get there.
function towards(o, p, k, side = o.side) {
  const head = o.joint('Head'), bent = [clamp(atan2(p[0], max(.2, p[2])) * .35, -.4, .4) * k, atan2(head[1] - p[1], max(.25, p[2]))]; o.spine(0, bent[0]);
  let lean = 0; for (let i = 0; i < 4; i++) {
    const S = o.joint(`UpperArm.${side}`), miss = hypot(S[0] - p[0], S[1] - p[1], S[2] - p[2]) - o.arm * 1.06; if (miss < .004) break;
    const low = S[1] - p[1] > .3 * o.scale, a = min(miss * (low ? 1.1 : 1.3), .95 - lean); if (a > 0) { lean += a; o.spine(a * k); } if (low) o.hips(0, -min(miss, .3) * .55 * k, -.10 * miss * k);
  }
  o.head(clamp(bent[1] * .6 - lean * .75, -.45, .6) * k, clamp(atan2(p[0], max(.2, p[2])) * .5, -.6, .6) * k);
}

const LIST = {
  // A knock against the body. arg.x, z: which way it pushes (x to the person's left, z ahead), arg.hard 0..1, arg.guard: a hand
  // comes up between the two. The chest goes first, the head comes after it, and the arms find the balance again.
  bumped: [(o, t) => {
    const a = o.arg || {}, h = a.hard ?? .4, k = (1 - exp(-t / .045)) * exp(-max(0, t - .06) / (.20 + .22 * h)), late = (1 - exp(-t / .12)) * exp(-max(0, t - .16) / .26), x = a.x || 0, z = a.z || 0;
    o.hips(-.03 * x * k * o.scale, -(.02 + .07 * h) * k * o.scale, -.04 * z * k * o.scale);
    o.spine((.16 + .50 * h) * z * k, -(.22 + .30 * h) * x * k, -(.10 + .26 * h) * x * k);
    o.head(-(.22 + .3 * h) * z * k + .16 * h * z * late, .18 * x * late, .2 * x * k);
    const fling = k * clamp(h * 1.5 - .15, 0, 1);
    if (fling > .02) both((s, q) => { const out = x * q > 0 ? .6 : 1; o.hand(s, { off: [.30 * out + .10, -.50 + .32 * h, .34 - .20 * z], palm: [-.4, -.8, .2], fingers: [.55, .1, .8], pole: [.7, -.7, -.5], hand: 'palm', k: fling }); });
    if (a.guard) o.hand(a.guard, { off: [-.16, -.26, .50], palm: AHEAD, fingers: [-.25, .9, .1], pole: [.8, -.9, -.1], hand: 'palm', k: min(1, k * 1.6) });
    o.mood({ brows: .7 * k, open: .35 * h * k, blink: .7 * k * (t < .16 ? 1 : 0) });
  }, .05],
  // Knocked off the feet. arg.k: 0 standing, 1 on the ground. arg.front: falls on hands and knees, otherwise on the seat.
  tumble: [(o, t) => {
    const a = o.arg || {}, k = smooth(clamp(a.k ?? 1, 0, 1)), S = o.scale, H = o.joint('Hips')[1], g = o.floor, up = a.rise ? 1 : 0;
    if (a.front) {
      o.hips(0, (g + .42 * S - H) * k, .10 * S * k); o.spine(1.05 * k); o.head(-.55 * k);
      both((s, q) => o.hand(s, { point: [q * .19 * S, g + .02, .62 * S], palm: [-.1, -1, 0], fingers: [-.1, -.1, 1], pole: [.9, .2, -.5], hand: 'flat', k: clamp(k * 1.5 - .3, 0, 1) }));
    } else {
      o.hips(0, (g + .115 * S - H) * k, -.40 * S * k); o.spine(-.30 * k + .85 * up * k * (1 - k) * 4); o.head(.30 * k);
      both((s, q) => o.hand(s, { point: [q * .27 * S, g + .02, -.66 * S], palm: [-.1, -1, 0], fingers: [.45, -.1, .7], pole: [.5, 0, -1], hand: 'flat', k: clamp(k * 1.5 - .4, 0, 1) }));
    }
    const ache = k * exp(-t / 1.6); o.mood({ frown: .5 * ache, blink: .8 * ache, open: .3 * ache, sad: .3 * k });
  }, .06],
  // arg.point: where the partner's hand is. Somebody is helped up, or helps.
  hand_up: [(o) => {
    const a = o.arg || {}, k = smooth(clamp(a.k ?? 1, 0, 1)); if (!a.point) return; if (!a.held) towards(o, a.point, k);
    o.hand(o.side, { point: a.point, palm: [-.9, a.held ? -.3 : .45, 0], fingers: [-.1, .1, 1], pole: [.6, -1, -.2], hand: 'shaft', via: 'grip', k });
  }, .15],
  // the short bow of the head and shoulders with which a talk begins
  greet_bow: [(o, t) => { const k = Math.max(0, Math.min(1, t / .3, (1.3 - t) / .5)), e = k * k * (3 - 2 * k); o.spine(.26 * e); o.head(.22 * e); o.hips(0, 0, -.03 * e * o.scale); }, .1],
  // Running into something that does not give way: both hands take it.
  brace: [(o, t) => {
    const h = o.arg?.hard ?? .5, k = (1 - exp(-t / .04)) * exp(-max(0, t - .22) / .16), give = exp(-t / .12);
    o.hips(0, -.05 * h * k * o.scale, -.03 * k * o.scale); o.spine(.10 * k, 0); o.head(.12 * k * h); both((s, q) => o.hand(s, { off: [-.02, .02 + q * .03, .70 - .18 * h * (1 - give)], palm: AHEAD, fingers: [-.1, 1, .05], pole: [.8, -.9, -.1], hand: 'palm', k: min(1, k * 1.8) })); o.mood({ blink: .8 * k, frown: .4 * k });
  }, .05],
  // A hand (arg.point) or both (arg.other) at a spot of the world. arg.push: presses, metres.
  use_at: [(o) => {
    const a = o.arg || {}, p = a.point; if (!p) return; const k = smooth(clamp(a.k ?? 1, 0, 1)), d = hypot(...p) || 1, push = a.push || 0; towards(o, p, k);
    o.hand(o.side, { point: [p[0], p[1], p[2] + push], palm: a.palm || [-.5, -.85, 0], fingers: a.fingers || [0, .05, 1], pole: [.6, -1, -.2], hand: a.hand || 'point', via: a.via || (a.hand ? 'grip' : 'index'), k });
    if (a.other) o.hand(o.other, { point: a.other, palm: a.palm || [-.5, -.85, 0], fingers: a.fingers || [0, .05, 1], pole: [.6, -1, -.2], hand: a.hand || 'loose', via: 'grip', k });
  }, .08],
  // Bent over a drinking tap. arg.point: the button, arg.tap: where the water comes out.
  drink_tap: [(o, t) => {
    const a = o.arg || {}, k = smooth(clamp(a.k ?? 1, 0, 1)); if (!a.point || !a.tap) return;
    for (let i = 0; i < 3; i++) { const m = o.spot('mouth'), w = .5; o.hips(0, clamp((a.tap[1] + .035 - m[1]) * .22, -.12, .02) * k * w, clamp((a.tap[2] - .03 - m[2]) * .4, -.18, .12) * k * w); o.spine(clamp((m[1] - a.tap[1] - .035) * 1.7, -.2, .75) * k * w); }
    o.head(-.10 * k); o.hand(o.side, { point: a.point, palm: [-.2, -.2, 1], fingers: [-.3, .2, 1], pole: [.8, -.6, -.4], hand: 'thumb', via: 'thumb', k }); o.hand(o.other, { at: 'knee', off: [0, .06, .03], palm: [0, -.6, -.8], fingers: [-.3, -.8, .3], pole: [1, -.2, -.2], hand: 'rest', k });
    o.mood({ round: .5 * k, open: .12 * k * (.5 + .5 * sin(t * 9)), blink: .3 * k });
  }, .1],
  // On a bar: arg.L, arg.R where the hands are, arg.k from hanging to the chin above it
  pull_up: [(o, t) => {
    const a = o.arg || {}, k = smooth(clamp(a.k ?? 0, 0, 1)); if (!a.L) return; const neck = o.joint('UpperArm.L')[1] - o.joint('Hips')[1];
    o.height(a.L[1] - o.arm * .97 - neck + o.arm * .80 * k); o.spine(-.10 * k); o.head(-.22 * k); both((s, q) => { o.knee(s, .30 + .20 * k + .04 * q, .85 + .25 * k); o.hand(s, { point: a[s], palm: [0, .1, 1], fingers: [-.05, 1, .1], pole: [1, -.6, -.1], hand: 'shaft', via: 'grip' }); }); o.mood({ frown: .7 * k, blink: .3 * k });
  }, .25],
  // Between two bars, on straight arms (k 0) and let down (k 1)
  dip: [(o) => {
    const a = o.arg || {}, k = smooth(clamp(a.k ?? 0, 0, 1)); if (!a.L) return; const neck = o.joint('UpperArm.L')[1] - o.joint('Hips')[1];
    o.height(a.L[1] + o.arm * .95 - neck - o.arm * .42 * k); o.spine(.10 + .20 * k); both((s, q) => { o.knee(s, .25 + .1 * k, 1.05 + .06 * q); o.hand(s, { point: a[s], palm: [0, -1, 0], fingers: [.05, -.1, 1], pole: [.35, .2, -1], hand: 'shaft', via: 'grip' }); }); o.mood({ frown: .6 * k });
  }, .25],
  // On a turning plate: the hips swing and the shoulders stay with the handles
  waist: [(o, t) => {
    const a = o.arg || {}; if (!a.L) return; const y = .62 * sin(t * 3.1) * (a.k ?? 1); o.tilt(0, y, 0, a.lift || 0); o.spine(.05, -y * 1.05); both(s => { o.knee(s, .10, .18); o.hand(s, { point: a[s], palm: [0, -1, 0], fingers: [0, -.1, 1], pole: [1, -.5, -.3], hand: 'shaft', via: 'grip' }); });
  }, .3],
};
for (const [name, [run, ease, need = null]] of Object.entries(LIST)) GESTURES[name] = { name, seconds: 0, run, ease, need };
export const CONTACT_MOVES = Object.keys(LIST);
