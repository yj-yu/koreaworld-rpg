// Fists and the police baton: what a body does while it fights. Same recipes as gestures.js. o.side is the hand that strikes.
// Whoever times the fight (public/life/fight.js, traffic-ext/police-foot.js, npc/street-reacts.js) lands the blow LAND seconds
// after the movement begins. Timings are estimates, made to look right in pictures.
import { GESTURES } from './gestures.js';
import { smooth, clamp } from './poser.js';
import { mulQ } from './shape.js';

const { sin, cos, hypot, min } = Math;
const AHEAD = [0, 0, 1];
export const LAND = { jab: .16, cross: .22, hook: .30, baton_swing: .34 };
export const LENGTH = { jab: .40, cross: .52, hook: .70, baton_swing: .86 };
// out to 1 at `at`, a moment there, back to 0 at `end`
const strike = (t, from, at, end) => smooth(clamp((t - from) / (at - from), 0, 1)) * (1 - smooth(clamp((t - at - .05) / (end - at - .05), 0, 1)));
// both fists before the chin, the hand of `s` a little lower and further out in front
const fist = (o, s, ahead, k = 1) => o.hand(s, { off: [-.20, -.02 - .05 * ahead, .36 + .14 * ahead], palm: [-1, 0, -.35], fingers: [-.15, .8, .45], pole: [.45, -1, .05], hand: 'fist', k });
const stance = (o, t, low = 1) => { const b = sin(t * 5.2); o.hips(0, (-.055 + .008 * b) * low * o.scale, 0); o.spine(.14, (o.side === 'R' ? -1 : 1) * .16); o.head(-.02); };
// The player's own feet while they fight (arg.feet, life/fight.js): left foot ahead, right heel off the ground, wide enough to hit from. The clip underneath
// stands, so both feet go exactly where they are put. front, back: metres from the middle, heel: how far the right one comes up, turn: how far it turns in,
// lift: the left foot in the air during the step in
// the shortest turn from one direction to another
const between = (a, b) => { const k = 1 / (hypot(...a) * hypot(...b)), q = [(a[1] * b[2] - a[2] * b[1]) * k, (a[2] * b[0] - a[0] * b[2]) * k, (a[0] * b[1] - a[1] * b[0]) * k, 1 + (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) * k], l = 1 / (hypot(...q) || 1); return q.map(v => v * l); };
const ANKLE = .092; // m above the sole
const plant = (o, { front = .21, back = .21, heel = .25, turn = 0, lift = 0, rear = 0 } = {}) => {
  if (!o.arg?.feet) return; const S = o.scale;
  for (const [s, x, z, up, yaw, tip] of [['L', .12, front, lift, .12, -lift * 1.6], ['R', -.14, -back, .14 * sin(heel) + rear, -.75 + turn, heel + rear * 1.5]]) {
    // where the toes point now and where they should: set outright, since two gestures that fade into each other both do this
    const n = `Foot.${s}`, a = o.joint(n), b = o.joint(`Toe.${s}`), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], down = .28 + tip, e = [sin(yaw) * cos(down), -sin(down), cos(yaw) * cos(down)];
    o.foot(s, [x * S, (ANKLE + up) * S, z * S], mulQ(between(d, e), o.turned(n)), o.w, [sin(yaw) * .6, .1, 1]);
  }
};
// bent forward over a counter while the arm goes out. arg.lean 0 to 1
const over = (o, k) => { const l = (o.arg?.lean || 0) * k; if (l > 0) { o.hips(0, -.03 * l * o.scale, .20 * l * o.scale); o.spine(.50 * l); o.head(-.34 * l); } };
const mood = (o, k = 1) => o.mood({ frown: .7 * k, brows: -.2 * k });

const LIST = {
  // hands up. arg.k 1: behind both forearms, 0: ready to strike
  guard: [(o, t) => {
    const k = clamp(o.arg?.k ?? 0, 0, 1); stance(o, t, 1 + k); o.spine(.14 * k); o.head(.16 * k);
    if (o.arg?.feet) { const d = o.arg.dash || 0; o.hips(0, -.05 * o.scale, .10 * d * o.scale); o.spine(.26 * d, -.34); o.head(-.18 * d, .30); plant(o, { front: .21 + .22 * d, back: .21 + .30 * d, heel: .25 + .75 * d, lift: .10 * d, rear: .05 * d }); }
    fist(o, o.other, 1 - k); fist(o, o.side, 0);
    if (k > 0) for (const s of ['L', 'R']) o.hand(s, { off: [-.22, .10, .34], palm: [-.5, 0, -1], fingers: [-.05, 1, .1], pole: [.25, -1, .5], hand: 'fist', k });
    mood(o);
  }, .10],
  // a straight, quick one
  jab: [(o, t) => {
    t = o.arg?.t ?? t;
    const k = strike(t, .02, LAND.jab, LENGTH.jab), y = o.side === 'R' ? 1 : -1; stance(o, 0); o.spine(.04 * k, y * .46 * k); o.hips(0, 0, .05 * k * o.scale);
    if (o.arg?.feet) { o.hips(0, -.05 * o.scale, .09 * k * o.scale); o.spine(.10 * k, -.30 - .22 * k); o.head(0, .28 + .14 * k); plant(o, { front: .22 + .07 * k, heel: .25 + .30 * k }); }
    over(o, k); fist(o, o.other, 0); fist(o, o.side, 1); o.hand(o.side, { level: !!o.arg?.lean, off: [-.27, o.arg?.feet ? .26 : .05, .98], palm: [-.2, -1, 0], fingers: [-.05, 0, 1], pole: [1, -.4, 0], hand: 'fist', k }); mood(o);
  }, .04],
  // the strong hand, with the shoulder and the hip behind it
  cross: [(o, t) => {
    t = o.arg?.t ?? t;
    const back = strike(t, 0, .08, .20), k = strike(t, .07, LAND.cross, LENGTH.cross), y = o.side === 'R' ? 1 : -1; stance(o, 0); o.spine(.08 * k, y * (.78 * k - .22 * back)); o.head(0, -y * .38 * k); o.hips(0, -.03 * k * o.scale, .10 * k * o.scale);
    if (o.arg?.feet) { o.hips(0, -.06 * o.scale, (.12 * k - .05 * back) * o.scale); o.spine(.12 * k, -.30 * (1 - k) + .26 * k); o.head(0, .28 * (1 - k) - .22 * k); plant(o, { front: .26, heel: .25 + .55 * k, turn: .65 * k }); }
    over(o, k); fist(o, o.other, 0); fist(o, o.side, 0); o.hand(o.side, { level: !!o.arg?.lean, off: [-.34, o.arg?.feet ? .28 : .06, 1.0], palm: [-.1, -1, 0], fingers: [-.05, 0, 1], pole: [1, -.35, 0], hand: 'fist', k }); mood(o);
  }, .05],
  // swung round from outside, the elbow up
  hook: [(o, t) => {
    t = o.arg?.t ?? t;
    const back = strike(t, 0, .15, .28), k = strike(t, .14, LAND.hook, LENGTH.hook), y = o.side === 'R' ? 1 : -1; stance(o, 0); o.spine(.06 + .06 * k, y * (.98 * k - .52 * back)); o.head(0, -y * (.45 * k - .25 * back)); o.hips(0, -.05 * back * o.scale, .12 * k * o.scale);
    if (o.arg?.feet) { o.hips(0, (-.06 - .04 * back) * o.scale, .08 * k * o.scale); o.spine(.10 * k + .08 * back, .10 * back - .30 * k, .14 * k - .10 * back); o.head(0, .26 * k); plant(o, { front: .24, heel: .25 + .25 * k, turn: .2 * k }); }
    over(o, k); fist(o, o.other, 0); fist(o, o.side, 0); o.hand(o.side, { off: [.30, -.05, .20], palm: [-1, 0, 0], fingers: [0, .3, 1], pole: [1, -.3, -.6], hand: 'fist', k: back }); o.hand(o.side, { off: [-.42, o.arg?.feet ? .30 : .08, .74], palm: [-.1, -1, -.2], fingers: [-.8, 0, .6], pole: [1, .1, .1], hand: 'fist', k }); o.mood({ frown: .9, open: .35 * k });
  }, .06],
  // the baton held low, the other hand says stop
  baton_warn: [(o, t) => {
    o.spine(.05); o.hand(o.side, { off: [.22, -.62, .34], palm: [-1, 0, .1], fingers: [0, -.2, 1], pole: [.6, -.7, -1], hand: 'shaft', via: 'grip' });
    o.hand(o.other, { off: [-.02, .02 + .012 * sin(t * 2.1), .86], palm: AHEAD, fingers: [0, 1, .1], pole: [.6, -1, 0], hand: 'palm' }); mood(o, .7);
  }, .18, 'police-baton'],
  // a riot shield held before the body: arg.k 0 at rest beside the leg while walking, 1 set in the line, the feet braced
  shield_up: [(o, t) => {
    const k = clamp(o.arg?.k ?? 1, 0, 1); o.hips(0, (-.05 + .005 * sin(t * 2.3)) * k * o.scale, 0); o.spine(.07 + .05 * k, (o.side === 'R' ? 1 : -1) * .10 * k); o.head(-.04 * k);
    o.hand(o.side, { off: [-.14 * k + .02, -.40 + .10 * k, .34 + .04 * k], palm: [-1, 0, 0], fingers: [-.04, .02, 1], pole: [.7, -1, -.3], hand: 'shaft', via: 'grip' }); mood(o, .7);
  }, .20, 'riot-shield'],
  // ready beside the shoulder, the other hand out in front
  baton_ready: [(o, t) => {
    const y = o.side === 'R' ? 1 : -1; o.hips(0, (-.05 + .008 * sin(t * 4.6)) * o.scale, 0); o.spine(.12, -y * .20);
    o.hand(o.side, { off: [.24, .10, .10], palm: [-.7, 0, .6], fingers: [-.25, .35, .9], pole: [.9, -.8, -.4], hand: 'shaft', via: 'grip' });
    o.hand(o.other, { off: [-.06, -.10, .62], palm: [-.35, -.2, .9], fingers: [-.1, .9, .4], pole: [.7, -1, 0], hand: 'palm' }); mood(o);
  }, .14, 'police-baton'],
  // from the shoulder down across, at the arms and the thighs, never at the head
  baton_swing: [(o, t) => {
    const back = strike(t, 0, .16, .30), k = strike(t, .15, LAND.baton_swing, LENGTH.baton_swing), y = o.side === 'R' ? 1 : -1; o.hips(0, (-.05 - .05 * k) * o.scale, .09 * k * o.scale); o.spine(.12 + .20 * k, y * (.62 * k - .20 - .22 * back)); o.head(-.1 * k, -y * .2 * k);
    o.hand(o.side, { off: [.24, .10, .10], palm: [-.7, 0, .6], fingers: [-.25, .35, .9], pole: [.9, -.8, -.4], hand: 'shaft', via: 'grip' });
    o.hand(o.side, { off: [.30, .30, -.05], palm: [-.6, .2, .7], fingers: [-.2, .7, .5], pole: [1, -.4, -.5], hand: 'shaft', via: 'grip', k: back });
    o.hand(o.side, { off: [-.16, -.34, .80], palm: [-.55, -.75, 0], fingers: [-.6, -.25, .8], pole: [.9, -.7, -.2], hand: 'shaft', via: 'grip', k });
    o.hand(o.other, { off: [.05, -.24, .40], palm: [-.6, -.3, .5], fingers: [-.2, .6, .7], pole: [.7, -1, -.1], hand: 'loose' }); o.mood({ frown: .85, open: .25 * min(1, k * 2) });
  }, .06, 'police-baton'],
};
for (const [name, [run, ease, need = null]] of Object.entries(LIST)) GESTURES[name] = { name, seconds: LENGTH[name] || 0, run, ease, need };
export const FIGHT_MOVES = Object.keys(LIST);
