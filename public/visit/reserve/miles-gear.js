// What people hold and do in the MILES exercise: a practice rifle with a laser box at the muzzle and the movements with it, added to the
// lists of people/ when the exercise opens, not before. Harness and helmet are in people/costume-props.js, since a worker sews what is worn.
// The shapes are general and without any maker's or unit's mark. Sizes and colours are estimates from press photographs (추정).
import { GESTURES } from '../../people/gestures.js';
import { HELD } from '../../people/props.js';

const { sin, cos } = Math;
const PLASTIC = [.45, 0, 0], METAL = [.4, 1, 0], RUBBER = [.8, 0, 0];
export const COLOUR = ['#2f6fd0', '#c8352c'];                    // blue squad, red squad

// ---- the rifle: y up through the grip, z the way it points, the hand at the origin ----
HELD['miles-rifle'] ||= ['grip', (B, c) => {
  const black = '#1b1c1f';
  B.ink(black, RUBBER).box([0, -.030, -.012], [.030, .095, .038], .008, q => [q[0], q[1], q[2] + q[1] * .22])     // grip
    .box([0, .050, .055], [.036, .058, .200], .006).box([0, .034, -.150], [.032, .062, .230], .010, q => [q[0], q[1] + (q[2] < 0 && q[1] < 0 ? q[2] * .10 : 0), q[2]]) // receiver, stock
    .box([0, .102, .060], [.014, .012, .130], .003).box([0, .086, .002], [.014, .026, .014], .002).box([0, .086, .116], [.014, .026, .014], .002)   // carrying handle
    .tube([[0, .056, .155], [0, .056, .420]], .0225, 10);
  B.ink('#26282c', METAL).tube([[0, .058, .420], [0, .058, .660]], .0085, 8).box([0, .088, .455], [.008, .060, .016], .002);
  B.ink('#3d4a57', PLASTIC).box([0, -.052, .078], [.026, .150, .062], .005, q => [q[0], q[1], q[2] - q[1] * .16]);    // the magazine holds the computer
  B.ink('#121316', PLASTIC).box([0, .024, .560], [.042, .040, .105], .006); B.ink(c || '#d8a21c', PLASTIC).box([0, .024, .575], [.044, .042, .016], .003); // laser box, with a stripe in the squad's colour
}];

// ---- movements. arg: low 0 to 1 (down on one knee), pitch: up in radians, kick 0 to 1. The feet walk on underneath (st.doing over) ----
const both = (o, right, left) => { o.hand('R', right); o.hand('L', left); };
function down(o) {
  const k = o.arg?.low || 0; if (!k) return; const walks = o.arg?.walks;
  o.hips(0, -(walks ? .26 : .46) * k * o.leg, -.04 * k * o.scale); o.spine(.20 * k);
}
const LIST = {
  // across the body, the muzzle down to the left
  rifle_low: [(o, t) => {
    down(o); o.spine(.05); const b = .006 * sin(t * 1.7);
    both(o, { off: [-.10, -.60 + b, .34], palm: [-.9, .1, .3], fingers: [-.72, -.42, .62], pole: [.8, -.7, -.7], hand: 'shaft', via: 'grip' }, { off: [-.06, -.72 + b, .62], palm: [-.3, .9, .1], fingers: [-.8, .1, .5], pole: [.7, -1, -.2], hand: 'cup', via: 'grip' });
  }, .16, 'miles-rifle'],
  // at the shoulder, the cheek on the stock
  rifle_aim: [(o, t) => {
    const p = o.arg?.pitch || 0, c = cos(p), s = sin(p), kick = o.arg?.kick || 0, sway = .004 * sin(t * 1.9), at = (x, y, z) => [x, y * c + z * s + sway, z * c - y * s - .05 * kick];
    down(o); o.spine(.06 - .45 * p, -.30); o.head(.10 - .45 * p, .28, -.10); o.shoulders(.05);
    both(o, { off: at(-.04, .06, .58), level: true, palm: [-1, 0, 0], fingers: [0, s, c], pole: [1, -.55, -.1], hand: 'shaft', via: 'grip' }, { off: at(-.44, .12, 1.02), level: true, palm: [-.35, .94 * c, -.94 * s], fingers: [-.62, .25 * c + s * .7, .72 * c], pole: [.35, -1, .1], hand: 'cup', via: 'grip' });
    o.mood({ frown: .3 });
  }, .10, 'miles-rifle'],
  // out: the rifle hangs from one hand, the other is held up so that nobody aims at them again
  rifle_out: [(o, t) => {
    o.head(.10); o.hand('R', { off: [.10, -.86, .12], level: true, palm: [-1, 0, 0], fingers: [0, -.75, .66], pole: [.6, -.3, -1], hand: 'shaft', via: 'grip' });
    o.hand('L', { off: [.16 + .01 * sin(t * 2), .72, .10], palm: [0, .1, 1], fingers: [.05, 1, 0], pole: [1, .1, -.1], hand: 'palm' });
  }, .3, 'miles-rifle'],
};
for (const [name, [run, ease, need]] of Object.entries(LIST)) GESTURES[name] ||= { name, seconds: 0, run, ease, need };
export const MOVES = Object.keys(LIST);

/** The gear over whatever dress(look) puts on: opts for makeDouble and for the player's own body (st.costume) */
export const geared = (opts, side) => ({ ...opts, gear: { ...opts?.gear, over: [`miles-harness ${COLOUR[side]}`, `helmet-miles ${COLOUR[side]}`] } });
// Used until the clothes of the reception (uniform.js) are there: a plain work suit in olive
export const PLAIN = { outfit: { wear: ['cargo #4c5340', 'shirt #535b45'], shoes: 'ankle-boots #1a1a1c' } };
