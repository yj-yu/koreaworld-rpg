// Everything people do with their body besides walking, standing and sitting, as short recipes over poser.js.
// One recipe serves everybody: hands are sent to spots of the body and of the clothes ('mouth', 'pocket', '~forearm') or into
// the air around the shoulder in arm lengths. x points away from the middle on the side of that hand, y up, z ahead.
import { smooth } from './poser.js';
import { POUCH } from './lap.js';

const { sin, cos, PI, min, max, abs } = Math, TURN = 2 * PI;

// Relative to the grip, in metres. Shares use a world-space lean
// turned into the walker's axes. Folding first tilts, then lowers.
const upright = { dx: 0, dy: 1, dz: 0, assist: 0, shift: 0, other: 0 };
export function umbrellaGrip(x, side, t, mix, helper, tilt, pitch) {
  const sharing = mix >= 0;
  if (!t && !tilt && !pitch && !helper) return upright;
  const r = sharing ? 1 / Math.hypot(tilt, 1, pitch) : cos(tilt);
  const dx = sharing ? tilt * r : -sin(tilt), dy = sharing ? r : r * cos(pitch), dz = sharing ? pitch * r : r * sin(pitch);
  // Start raising the second arm before the handle crosses the chest.
  // At the centre both hands have full weight, including on the way back.
  const lead = side * helper < 0 ? mix : 1 - mix;
  const assist = !helper ? 0 : !sharing ? smooth(t / .55) : lead <= 0 ? 0 : Math.sqrt(lead / (lead + 17 * x * x));
  const shift = sharing ? .045 * side * helper * assist : 0;
  const other = sharing ? -shift : .22 - .13 * smooth((t - .15) / 1.1);
  return { dx, dy, dz, assist, shift, other };
}
function holdShaft(o) {
  const { point, axis, unit, vertical = unit } = o.arg;
  const { dx, dy, dz, assist, shift, other } = axis;
  // Keep the wrist below the grip even on a stooped shoulder.
  const grasp = (side, offset, k) => o.hand(side, {
    point: offset ? [point[0] + dx * offset * unit, point[1] + dy * offset * vertical, point[2] + dz * offset * unit] : point,
    palm: [-1, side === 'L' ? dx : -dx, -.1], fingers: [-.1, 1.1 - dz, 1],
    pole: [.5, -1, -.35], hand: 'shaft', via: 'grip', level: true, k,
  });
  grasp(o.side, shift, 1);
  if (assist) grasp(o.other, other, assist);
}

const pulse = (t, at, len) => { const x = (t - at) / len; return x <= 0 || x >= 1 ? 0 : sin(PI * x) ** 2; };          // one soft push
const hold = (t, from, to, ease = .35) => smooth((t - from) / ease) * smooth((to - t) / ease);
const IN = [-1, 0, 0], OUT = [1, 0, 0], DOWN = [0, -1, 0], UP = [0, 1, 0], AHEAD = [0, 0, 1], BACK = [0, 0, -1];
const point = (o, s, k = 1) => o.hand(s, { off: [.06, -.03, .98], palm: [-.35, -.95, 0], fingers: [.02, .02, 1], pole: [.6, -1, -.1], hand: 'point', k });
const both = (o, f) => { f('L', 1); f('R', -1); };

// where a hose runs in the space of whoever holds it: the pistol grip, the mouth of the nozzle, the hose under the arm, and the hands of the second
export const HOSE = { grip: [-.15, .98, .34], tip: [-.10, 1.06, .74], tail: [-.20, .93, -.10], hold: [-.12, .92, .30] };
// [seconds (0: until told to stop), recipe, extra]. `need`: what is in the hand. `ease`: seconds in and out.
const TRANSFER = .68;
const LIST = {
  // ---- little things people do while they stand
  phone: [5.2, (o, t) => { const s = o.side, flick = pulse(t % 1.6, .3, .5); o.hand(s, { off: [-.26, -.27, .56], palm: [-.12, .62, -.78], fingers: [-.30, .74, .60], pole: [.35, -1, -.2], hand: 'phone' }); o.hand(o.other, { off: [-.30, -.36 + flick * .02, .50], palm: [-.3, .2, -.9], fingers: [-.55, .75, .35], pole: [.45, -1, -.2], hand: 'loose', k: .0 }); o.head(.36, s === 'R' ? -.06 : .06); }, { need: 'phone' }],
  text: [0, (o, t) => { both(o, (s, k) => (!o.arg?.one || s === o.side) && o.hand(s, { off: [-.335, -.30 + .006 * sin(t * 9 + k), .53], palm: [-.55, .45, -.70], fingers: [-.18, .80, .55], pole: [.5, -1, -.25], hand: 'phone' })); o.head(.38); }, { need: 'phone' }],
  call: [0, (o, t) => { o.hand(o.side, { at: 'ear', off: [.012, -.058, .014], palm: [-1, .05, .05], fingers: [-.12, .86, -.12], pole: [.55, -1, .25], hand: 'phone', via: 'palm' }); o.head(.04 + .02 * sin(t * .7), 0, o.side === 'R' ? .05 : -.05); o.mood({ talk: .8 }); }, { need: 'phone' }],
  photo: [4.5, (o, t) => { both(o, (s, k) => (!o.arg?.one || s === o.side) && o.hand(s, { off: [-.24, -.02, .70], palm: [-.75, .1, -.55], fingers: [.05, .9, .35], pole: [.5, -1, -.1], hand: 'phone' })); o.head(.02); }, { need: 'phone' }],
  selfie: [4.5, o => {
    // Centre a shared picture between the two faces. The idle stance
    // puts the right shoulder a little farther from the mark.
    const pair = o.arg?.pair, right = o.side === 'R', turn = pair ? .3 : .18;
    o.hand(o.side, { off: [pair ? (right ? .37 : .17) : .02, .22, .88], palm: [pair ? (right ? .07 : 0) : -.35, .1, -.9], fingers: [-.35, .85, .2], pole: [.5, -1, 0], hand: 'phone' });
    o.hand(o.other, { at: 'cheek', off: [.10, .02, .06], palm: AHEAD, fingers: [.1, 1, 0], pole: [.6, -1, 0], hand: 'v', via: 'palm' });
    o.head(-.05, right ? -turn : turn, .08); o.mood({ smile: .55 });
  }, { need: 'phone' }],
  shade: [3.1, (o, t, u) => { const y = .28 * sin(TURN * u); o.spine(-.04, .5 * y); o.head(-.12, y); o.hand(o.side, { at: 'brow', off: [.030, .030, .045], palm: [-.05, -1, -.12], fingers: [-1, .10, .28], pole: [.9, -.35, .15], hand: 'flat', via: 'middle' }); }],
  sleeve: [2.6, (o, t) => { const pull = .5 - .5 * cos(t * 7); o.hand(o.other, { off: [-.10, -.42, .50], palm: [-.55, -.7, .1], fingers: [-.45, .1, 1], pole: [.5, -1, -.4], hand: 'loose' }); o.hand(o.side, { at: '~forearm', off: [.0, .025, -.02 + .05 * pull], palm: [-.25, -1, 0], fingers: [-1, -.15, .45], pole: [.6, -1, -.2], hand: 'pinch', via: 'index' }); o.spine(.05); o.head(.38, o.side === 'R' ? .16 : -.16); }],
  breathe: [3.5, (o, t, u) => { const k = sin(PI * u) ** 2; o.spine(-.09 * k); o.shoulders(.10 * k); o.head(-.08 * k); o.mood({ blink: .7 * k }); }],
  watch: [2.6, (o) => { o.hand(o.side, { off: [-.44, -.33, .42], palm: [-.05, -.80, -.45], fingers: [-1, .12, .12], pole: [.7, -.8, .05], hand: 'loose', via: 'wrist' }); o.spine(.04); o.head(.42, o.side === 'R' ? .10 : -.10); }],
  scratch: [2.8, (o, t) => { const k = sin(t * 15) * hold(t, .5, 2.3); o.hand(o.side, { at: 'scalp', off: [.004 + .008 * k, .002, -.004 + .012 * k], palm: [-.85, -.45, .1], fingers: [-.55, .55, -.55], pole: [1, -.15, .1], hand: 'loose', via: 'middle' }); o.head(.10, o.side === 'R' ? .08 : -.08, o.side === 'R' ? .07 : -.07); }],
  stretch: [3.8, (o, t, u) => { const k = sin(PI * min(1, u * 1.1)) ** .8; o.spine(-.16 * k, 0, .05 * sin(t * 1.7)); o.head(-.12); both(o, s => o.hand(s, { off: [-.24, .98, .02], palm: [-.2, .95, .1], fingers: [-1, .15, 0], pole: [1, .1, -.2], hand: 'loose', via: 'wrist', level: true })); o.mood({ blink: .8 * k }); }],
  look: [4.4, (o, t, u) => { const y = .85 * (hold(t, .2, 1.9, .5) - hold(t, 2.2, 4.1, .5)); o.spine(0, y * .25); o.head(0, y * .75); }],
  neck: [3.4, (o, t, u) => { const k = o.side === 'R' ? 1 : -1; o.hand(o.side, { at: 'nape', off: [.018, .0 + .012 * sin(t * 6), -.004], palm: [-.25, .1, 1], fingers: [-.80, .1, -.35], pole: [.8, -.15, .6], hand: 'loose', via: 'palm' }); o.head(.18 + .05 * sin(t * 2), 0, .13 * k * sin(t * 1.8)); }],
  rub: [3.4, (o, t) => { both(o, (s, k) => o.hand(s, { off: [-.345, -.36, .46 + .035 * k * sin(t * 13)], palm: [-1, .02 * k, 0], fingers: [0, .42, .90], pole: [.7, -.9, -.2], hand: 'flat' })); o.spine(.06); o.shoulders(.05); o.head(.12); }],
  warm: [3.6, (o, t) => { const b = hold(t, .7, 2.9); both(o, (s, k) => o.hand(s, { at: 'mouth', off: [.030, -.045, .055], palm: [-1, .05, -.45], fingers: [-.22, .92, .10], pole: [.7, -1, .1], hand: 'cup', via: 'palm' })); o.spine(.08); o.shoulders(.08); o.head(.14); o.mood({ round: .55 * b }); }],
  // measured on recorded yawns (scripts/motion/README.md): the head turns away from the hand, goes back for the breath and sinks forward after it
  yawn: [5.0, (o, t) => { const k = hold(t, .9, 3.6, .9), up = hold(t, 0, 4.7, 1.05), z = o.side === 'R' ? 1 : -1, back = hold(t, .3, 2.7, .9), sink = hold(t, 2.5, 4.9, 1.1); o.spine(-.08 * back + .07 * sink, .10 * z * up); o.shoulders(.05 * k); o.head(-.12 * back + .20 * sink, .24 * z * up, .05 * z * k); o.hand(o.side, { at: 'mouth', off: [.004, -.036, .024], palm: [-.15, -.05, -1], fingers: [-.92, .34, -.05], pole: [.75, -1, .2], hand: 'flat', via: 'palm', k: up }); o.mood({ open: .95 * k, blink: .85 * k, brows: .4 * k }); }],
  cough: [2.2, (o, t) => { const c = pulse(t, .45, .22) + pulse(t, .78, .22) + pulse(t, 1.25, .24) * .8; o.spine(.10 + .10 * c); o.shoulders(.05 * c); o.head(.10 + .10 * c); o.hand(o.side, { at: 'mouth', off: [.004, -.005, .035], palm: [-.35, -.25, -1], fingers: [-.85, .35, -.25], pole: [.7, -1, .1], hand: 'fist', via: 'grip' }); o.mood({ open: .45 * c, blink: .5 + .4 * c }); }],
  hips: [4.2, (o, t) => { both(o, s => o.hand(s, { at: 'side', off: [.004, -.02, .015], palm: [-.80, -.45, -.1], fingers: [-.25, -.45, .85], pole: [1, .05, -.45], hand: 'loose', via: 'palm', follow: 1 })); o.spine(-.04, .05 * sin(t * .9)); }],
  cold_step: [3.6, (o,t) => {
    o.spine(.08); o.shoulders(.07);
    both(o,(side,k)=>{
      const lift = Math.max(0,k*sin(8*t))**2;
      const foot = o.joint('Foot.'+side);
      o.foot(side,[foot[0],foot[1]+.05*lift*o.scale,foot[2]],null,o.w,[k*.08,.42,1]);
      o.hand(side,{at:'pocket',off:[0,-.03,.015],hand:'rest',palm:[-1,0,0],fingers:[0,-1,0],pole:[.8,-.1,-1]});
    });
  }],
  bounce: [3.2, (o, t) => { const k = .5 - .5 * cos(t * 11); o.hips(0, -.030 * k * o.scale, 0); o.shoulders(.09); o.spine(.05); both(o, s => o.hand(s, { off: [-.30, -.45, .36], palm: [-1, 0, -.3], fingers: [-.4, .1, .9], pole: [.5, -1, -.3], hand: 'loose', k: .9 })); }],
  shrug: [1.7, (o, t) => { const k = hold(t, .15, 1.35, .3); o.shoulders(.26 * k); o.head(.04, 0, .10); both(o, s => o.hand(s, { off: [.22, -.52, .42], palm: [.15, 1, .1], fingers: [.75, -.05, .75], pole: [.15, -1, -.5], hand: 'palm', k })); o.mood({ brows: .6 * k, sad: .15 * k }); }],
  tie_shoe: [4.6, (o, t) => { crouch(o, .95, 1.0); both(o, (s, k) => o.hand(s, { point: tie(o, k, t), palm: [-.6, -.6, -.3], fingers: [-.4, -.8, .4], pole: [.8, -.3, -.4], hand: 'pinch', via: 'index' })); o.head(.25); }, { ease: .6 }],
  smile_hair: [2.4, (o, t) => { o.hand(o.side, { at: 'ear', off: [.012, .035 - .05 * smooth((t - .6) / .9), .035 - .05 * smooth((t - .6) / .9)], palm: [-1, 0, -.1], fingers: [-.2, .55, -.8], pole: [.9, -.8, .3], hand: 'loose', via: 'index' }); o.head(.06, 0, .07); }],

  // Pack the lower ball first and rise to pat the head. Leave the other
  // arm alone when it is holding an umbrella or a child's hand.
  pack_snow: [0, (o, t) => {
    const a=o.arg||{}, y=a.height??.32, pat=.5+.5*cos(t*5.4);
    const low=1-smooth((y-.18)/.65);
    crouch(o,.32+.48*low+.06*pat,.36+.42*low+.08*pat);
    o.head(.12); o.shoulders(.10);
    both(o,(s,k)=>{
      if(a.one&&s!==o.side)return;
      const z=min(.85,(a.distance??.75)-.16+.06*pat);
      o.hand(s,{point:[k*.13,y+.09*(1-pat),z],palm:[-.4,-.8,.3],fingers:[-.1,-.3,.9],pole:[.85,-.6,-.25],hand:'cup'});
    });
  }, { ease:.32 }],
  // ---- on snow (visit/east/ski). arg: lean of a turn in radians, tuck, plough, air and down from 0 to 1
  ski: [0, (o) => { const a = o.arg || {}, t = a.tuck || 0, d = a.down || 0, up = a.air || 0; crouch(o, .2 + .42 * t + .55 * d - .08 * up, .3 + .5 * t - .25 * d); o.tilt(0, 0, (a.lean || 0) * .75); both(o, s => o.hand(s, { off: [.10 + .2 * up, -.64 + .16 * t, .40 - .14 * t], palm: [-1, 0, 0], fingers: [0, -.15, 1], pole: [.8, -.7, -.4], hand: 'shaft', via: 'grip', level: true })); }, { ease: .3 }],
  snowboard: [0, (o) => { const a = o.arg || {}, d = a.down || 0, up = a.air || 0, turn = 1.25 - .9 * (a.plough || 0); crouch(o, .24 + .2 * (a.tuck || 0) + .5 * d - .08 * up, .16); o.tilt(0, -turn, 0); o.spine(.06, .35 * turn, (a.lean || 0) * .6); o.head(0, .5 * turn); both(o, (s, k) => { o.knee(s, .1, .16, .2); o.hand(s, { off: [.34 + .14 * up, -.72 + .2 * up, .12 * k], palm: [0, -1, 0], fingers: [.8, -.2, .3], pole: [.6, -.4, -1], hand: 'loose' }); }); }, { ease: .3 }],

  // ---- frightened, and looking after somebody. arg.one: only the hand on `side`, arg.none: neither, when they hold something
  cover_head: [0, (o, t) => { const y = .008 * sin(t * 17); o.arg?.sit ? crouch(o, onSeat(o) ? 0 : 1, .30) : crouch(o, o.arg?.one || o.arg?.none ? .12 : .80, .72); o.shoulders(.22); o.head(.42); if (!o.arg?.none) both(o, (s, k) => (!o.arg?.one || s === o.side) && o.hand(s, { at: 'nape', off: [.030 + (k > 0 ? 0 : .012), .055 + y + (k > 0 ? .012 : 0), .010], palm: [-.35, -.35, .85], fingers: [-.85, .35, -.30], pole: [.75, -.25, .85], hand: 'flat', via: 'palm' })); o.mood({ blink: .75, sad: .5, open: .15 }); }, { ease: .2 }],
  // both palms out to people who fight, pressing down a little: leave off. arg.one: the other hand is full
  calm_down: [0, (o, t) => { const k = .5 + .5 * sin(t * 5.2); o.spine(.07); o.head(.03); if (!o.arg?.none) both(o, (s, z) => (!o.arg?.one || s === o.side) && o.hand(s, { off: [.05, -.10 - .07 * k, .74 + .03 * z * sin(t * 2.6)], palm: [-.1, -.35, .9], fingers: [0, .95, .3], pole: [.7, -1, 0] })); }],
  // Come down to the child's eye level. One palm stays open short of
  // the child and the other hand rests on the bent knee.
  reassure: [0, (o, t) => {
    const up = smooth((t - .35) / .55), lift = .035 * up * sin(t * 3.1);
    crouch(o, .81, .20); o.head(-.07 + .05 * sin(t * 3));
    o.hand(o.side, { off: [-.12, -.28 + .12 * up + lift, .38 + .11 * up], palm: [-.35, .85, .3], fingers: [-.45, .1, .85], pole: [.8, -.6, -.35], hand: 'loose' });
    o.hand(o.other, { at: 'knee', off: [-.06, .05, .10], palm: [-.25, -.9, -.1], fingers: [-.3, -.3, .9], pole: [1, -.55, -.25], hand: 'loose' });
    o.mood({ sad: .2, brows: .35, talk: .42 });
  }, { ease: .55 }],
  by_fallen: [0, (o, t) => {
    // Keep a cane or bag clear of the ground. Lean in to speak and
    // lower an open palm only if there is a free hand.
    if (o.arg?.one || o.arg?.none) {
      o.spine(.28); o.head(.33 + .05 * sin(t * 1.4), .10 * sin(t * .8));
      if (o.arg.one) o.hand(o.side, { off: [-.04, -.48 + .04 * sin(t * 3), .59], palm: [0, -.93, .36], fingers: [-.22, -.4, .88], pole: [.8, -.4, -.4], hand: 'flat' });
      o.mood({ sad: .35, brows: .4, talk: .5 });
      return;
    }
    crouch(o, 1.0, .62); o.head(.12 + .05 * sin(t * 1.4), .10 * sin(t * .8)); const pat = .02 * max(0, sin(t * 5)) * max(0, sin(t * .9)); o.hand(o.side, { off: [-.22, -.62 + pat, .74], palm: [0, -1, .1], fingers: [-.25, -.35, .9], pole: [.8, -.4, -.4], hand: 'flat' }); o.hand(o.other, { off: [-.08, -.66, .52], palm: [-.2, -1, 0], fingers: [-.2, -.35, .9], pole: [.9, -.3, -.4], hand: 'loose' }); o.mood({ sad: .35, brows: .4, talk: .5 }); }, { ease: .5 }],

  // ---- getting into and out of a car, timed by whoever moves the body. arg.k: 1 on the seat, 0 on their feet beside it.
  // The feet stay where they are; the back folds and the head tucks on the way under the roof
  car_seat: [0, (o) => { const k = max(0, min(1, o.arg?.k ?? 1)), fold = sin(PI * min(1, k * 1.15) ** .9); o.hips(0, -.44 * k * o.leg, -(.34 * k + .10 * fold) * o.scale); o.spine(.62 * fold - .10 * k * k); o.head(.12 * fold); const low = smooth(k * 4); o.hand('R', { at: 'knee', off: [.0, .03, -.05], palm: [0, -1, 0], fingers: [-.2, -.2, 1], pole: [1, -.5, -.3], hand: 'rest', k: low }); o.hand('L', { off: [.10, -.30, .52], palm: [-.4, -.5, -.5], fingers: [-.2, .2, .9], pole: [.8, -.7, -.3], hand: 'loose', k: low }); }, { ease: .12 }],

  // ---- with others
  // measured on recorded waves: the arm takes half a second, the swings are quick and die away, and the back leans away from the arm
  wave: [2.4, (o, t) => { const up = hold(t, 0, 2.35, .5), k = sin(t * 14.5) * (.35 + .65 * smooth((1.9 - t) / 1.3)), z = o.side === 'R' ? 1 : -1; o.spine(-.02 * up, .06 * z * up, -.07 * z * up); o.hand(o.side, { off: [.34 + .04 * k, .34, .44], palm: [-.05, .02, 1], fingers: [-.04 + .36 * k, 1, .06], pole: [.75, -1, -.05], hand: 'palm', k: up }); o.head(-.03, 0, .07 * z * up); o.mood({ smile: .45 }); }],
  wave_small: [1.9, (o, t) => { const k = sin(t * 12); o.hand(o.side, { off: [.10, .02, .46], palm: [0, .05, 1], fingers: [.05 + .30 * k, 1, .05], pole: [.6, -1, -.15], hand: 'palm' }); o.mood({ smile: .35 }); }],
  beckon: [2.2, (o, t) => { const k = .5 - .5 * cos(t * 11); o.hand(o.side, { off: [.10, .04, .80], palm: [-.05, -1, -.2 - .4 * k], fingers: [-.05, -.10 - .9 * k, 1], pole: [.8, -.8, 0], hand: k > .5 ? 'loose' : 'flat', via: 'wrist' }); o.mood({ smile: .3 }); }],
  nod: [1.5, (o, t) => { o.head(.24 * pulse(t, .05, .55) + .18 * pulse(t, .6, .55)); }],
  shake_head: [1.6, (o, t, u) => { o.head(.03, .28 * sin(t * 9) * hold(t, 0, 1.6, .25)); }],
  bow: [2.0, (o, t) => { const k = hold(t, .0, 1.9, .6); o.spine(.42 * k); o.hips(0, 0, -.05 * k * o.scale); o.head(.16 * k); both(o, s => o.hand(s, { off: [.04, -1.10, .10], palm: [-1, 0, 0], fingers: [0, -1, .1], pole: [.4, -.4, -1], hand: 'loose', k: .7 * k, level: true })); }],
  bow_deep: [3.0, (o, t) => { const k = hold(t, .0, 2.9, .8); o.spine(.95 * k); o.hips(0, 0, -.13 * k * o.scale); o.head(.12 * k); both(o, s => o.hand(s, { at: 'lap', off: [.045, .01, .015], palm: [-.35, -.1, -1], fingers: [-.65, -.75, .05], pole: [1, -.5, -.3], hand: 'flat' })); }],
  polite: [0, (o, t) => { both(o, (s, k) => o.hand(s, { at: 'lap', off: [.02, .055 + (k > 0 ? .008 : 0), k > 0 ? .052 : .022], palm: [-.15, .15, -1], fingers: [-.80, -.55, -.05], pole: [1, -.8, -.4], hand: 'rest', via: 'palm' })); }],
  cuffed: [0, (o, t) => { o.shoulders(.03); o.spine(.05); o.head(.16 + .02 * sin(t * .8)); both(o, (s, k) => o.hand(s, { at: 'lap', off: [.030, .115 + k * .012, .085], palm: [-1, -.12, -.15], fingers: [-.12, -.62, .75], pole: [1, -.7, -.45], hand: 'loose', via: 'wrist' })); o.mood({ sad: .35 }); }],          // handcuffed in front of the body
  cuffed_back: [0, (o, t) => { o.shoulders(-.02); o.spine(.10); o.head(.20 + .02 * sin(t * .8)); behind(o); o.mood({ sad: .35 }); }],
  listen: [3.6, (o, t) => { o.head(.06 + .05 * pulse(t, .6, .6) + .05 * pulse(t, 2.1, .6), 0, o.side === 'R' ? .09 : -.09); o.spine(.03); }],
  laugh: [2.6, (o, t) => { const k = hold(t, .0, 2.4, .4), j = sin(t * 21) * k; o.spine(.10 * k + .018 * j); o.shoulders(.05 * k + .02 * j); o.head(-.05 * k + .02 * j); o.hand(o.side, { at: 'mouth', off: [.004, -.02, .035], palm: [-.2, 0, -1], fingers: [-.70, .75, -.05], pole: [.7, -1, .1], hand: 'flat', via: 'palm', k: o.arg?.open ? 0 : k }); o.mood({ smile: .85 * k, open: .30 * k, blink: .25 * k }); }],
  talk_hand: [2.8, (o, t) => { const a = sin(t * 3.1), b = sin(t * 4.7 + 1); o.hand(o.side, { off: [.04 + .06 * a, -.42 + .05 * b, .48], palm: [-.45 + .3 * a, .75, -.1], fingers: [-.10, .30, 1], pole: [.4, -1, -.35], hand: 'loose' }); o.head(.03 * b, .04 * a); o.mood({ talk: 1 }); }],
  talk_both: [3.2, (o, t) => { both(o, (s, k) => o.hand(s, { off: [.02 + .07 * sin(t * 2.6 + k * .4), -.44 + .05 * sin(t * 3.9 + k), .46], palm: [-.7, .55, 0], fingers: [-.05, .25, 1], pole: [.4, -1, -.35], hand: 'loose' })); o.mood({ talk: 1 }); }],
  think: [4.0, (o, t) => { o.hand(o.other, { at: 'belly', off: [.02, .05, .03], palm: [-.1, .1, -1], fingers: [-1, .05, .05], pole: [.8, -1, -.2], hand: 'loose' }); o.hand(o.side, { at: 'chin', off: [.012, -.018, .012], palm: [-.45, .35, -.8], fingers: [-.25, .92, -.12], pole: [.40, -1, .75], hand: 'point', via: 'index' }); o.head(.05, 0, .05); }],
  // measured on recorded clapping: three and a half claps a second, one hand beats across the palm of the other
  clap: [2.8, (o, t) => { const k = .5 + .5 * cos(t * 22), far = k * (.88 + .12 * sin(t * 5.3)), y = -.20 + .02 * sin(t * 2.3), l = o.joint('UpperArm.L'), r = o.joint('UpperArm.R'), mid = Math.hypot(l[0] - r[0], l[1] - r[1], l[2] - r[2]) / 2 / o.arm; both(o, s => { const lead = s === o.side, z = lead ? 1 : -1; o.hand(s, { off: [-mid + (lead ? .17 : .09) * far, y + .03 * z * far, .50], palm: [-.9, -.42 * z, .12 * z], fingers: lead ? [-.42 + .16 * k, .68, .60] : [-.20, .36, .92], pole: [.6, -1, -.1], hand: 'flat' }); }); o.head(.02 * sin(t * 3.1), .03 * sin(t * 2.1)); o.mood({ smile: .5 }); }],
  cheer: [2.4, (o, t) => { const k = .5 + .5 * sin(t * 12); both(o, s => o.hand(s, { off: [.18, .86 + .10 * k, .14], palm: [-.4, 0, 1], fingers: [.05, 1, 0], pole: [1, -.3, -.1], hand: 'fist' })); o.hips(0, -.02 * (1 - k) * o.scale, 0); o.mood({ smile: .8, open: .3 }); }],
  v_sign: [2.6, (o) => { o.hand(o.side, { at: 'cheek', off: [.13, -.005, .05], palm: [0, .05, 1], fingers: [.10, 1, 0], pole: [.6, -1, .1], hand: 'v' }); o.head(0, 0, o.side === 'R' ? -.09 : .09); o.mood({ smile: .5 }); }],
  thumb_up: [2.0, (o, t) => { o.hand(o.side, { off: [-.06, -.16 + .03 * pulse(t, .45, .5), .56], palm: [-1, 0, .1], fingers: [-.25, .05, 1], pole: [.6, -1, -.2], hand: 'thumb' }); o.head(.10 * pulse(t, .4, .6)); o.mood({ smile: .5 }); }],
  big_heart: [2.8, (o, t) => { const k = hold(t, 0, 2.6, .5); both(o, (s, z) => o.hand(s, { at: 'crown', off: [.012, .105, .02], palm: [-.10, -1, .05], fingers: [-.72, -.62, 0], pole: [1, .25, .05], hand: 'flat', via: 'middle' })); o.spine(-.03, 0, .05 * sin(t * 3.2) * k); o.mood({ smile: .7 }); }],          // both arms over the head
  // crying: both fists at the wet eyes, the shoulders jerk with each sob
  tears: [2.8, (o, t) => { const k = hold(t, 0, 2.7, .35), c = pulse(t, .6, .25) + pulse(t, 1.2, .25) + pulse(t, 1.9, .3); o.spine(.10 * k + .05 * c); o.shoulders(.05 * k + .06 * c); o.head(.26 * k - .05 * c); both(o, s => o.hand(s, { at: 'brow', off: [.026, -.040 + .010 * sin(t * 7 + (s === 'L' ? 1.6 : 0)), .034], palm: [-.35, .10, -1], fingers: [-.55, .75, -.2], pole: [.8, -1, .1], hand: 'fist', via: 'grip' })); o.mood({ brows: .7 * k, blink: .85 * k, open: .25 * k + .25 * c }); }],
  surprise: [2.2, (o, t) => { const k = hold(t, 0, 2.0, .2); o.spine(-.08 * k); o.shoulders(.10 * k); o.head(-.06 * k); both(o, s => o.hand(s, { at: 'cheek', off: [.030, -.020, .020], palm: [-1, .05, -.35], fingers: [-.10, 1, -.05], pole: [.7, -1, .1], hand: 'flat', via: 'palm' })); o.mood({ brows: .9 * k, open: .45 * k, round: .3 * k }); }, { ease: .16 }],
  dance: [4.8, (o, t) => { const b = t * 2 * PI * 1.05, sway = sin(b), dip = .5 - .5 * cos(b * 2); o.hips(.055 * sway * o.scale, -.05 * dip * o.scale, 0); o.spine(.03, .16 * sway, -.09 * sway); o.head(.05 * dip, -.10 * sway, .07 * sway); both(o, (s, k) => { const u = .5 + .5 * k * sway; o.hand(s, { off: [.10 + .10 * u, -.42 + .62 * u, .42 - .12 * u], palm: [-.5, 0, 1 * u - .3], fingers: [-.1, .4 + .6 * u, .8 - .6 * u], pole: [.9, -.8, -.2], hand: 'loose' }); }); o.mood({ smile: .7 }); }, { ease: .4 }],
  point: [2.2, o => point(o, o.side)],
  map_point: [0, (o, t) => {
    t = o.arg?.age ?? t;
    const up = hold(t, 1.2, 8.1, .55);
    o.hand(o.side, { off: [.19, -.27 - up * .18, .56 - up * .09], palm: [.23, .62, -.78], fingers: [-.31, .74, .60], pole: [.35, -1, -.2], hand: 'phone' });
    point(o, o.other, hold(t, 1.95, 4.15, .45));
    o.head(.36 * (1 - up), (o.side === 'L' ? .54 : -.54) * (1 - up));
  }, { need: 'phone' }],
  give: [1.9, (o) => { o.hand(o.side, { off: [-.16, -.22, .78], palm: [-.25, .95, 0], fingers: [-.05, .10, 1], pole: [.4, -1, -.3], hand: 'loose' }); o.hand(o.other, { at: '~forearm', off: [.02, -.035, .0], palm: [-.3, 1, .1], fingers: [-1, .1, .35], pole: [.6, -1, -.2], hand: 'flat' }); o.spine(.12); o.head(.05); o.mood({ smile: .25 }); }],
  take: [1.9, (o) => { both(o, s => o.hand(s, { off: [-.23, -.24, .74], palm: [-.35, .92, -.1], fingers: [-.12, .15, 1], pole: [.45, -1, -.3], hand: 'cup' })); o.spine(.12); o.head(.08); o.mood({ smile: .25 }); }],
  high_five: [1.3, (o, t) => { o.hand(o.side, { off: [-.05, .42 + .06 * pulse(t, .5, .3), .62 + .10 * pulse(t, .5, .3)], palm: AHEAD, fingers: [0, 1, 0], pole: [.7, -1, 0], hand: 'palm' }); o.mood({ smile: .6 }); }],
  hug: [2.6, (o) => { both(o, (s, k) => o.hand(s, { off: [-.34, k > 0 ? .02 : -.22, .60], palm: [-.45, 0, -1], fingers: [-.9, .15, -.1], pole: [1, -.35, .1], hand: 'loose' })); o.spine(.07); o.head(.05, .18); o.mood({ smile: .4, blink: .5 }); }],
  high_hand: [0, (o) => { o.hand(o.side, { off: [.20, 1.02, .12], palm: IN, fingers: [0, 1, .1], pole: [1, -.2, -.1], hand: 'loose' }); }],          // a child's hand in a grown-up's
  low_hand: [0, (o) => { o.hand(o.side, { off: [.24, -1.08, .08], palm: [-.6, 0, -.8], fingers: [.1, -1, .1], pole: [.6, -.3, -1], hand: 'cup' }); }],          // and the other way round
  touch: [0, (o) => { if (o.arg?.point) o.hand(o.side, { point: o.arg.point, palm: o.arg.palm || AHEAD, fingers: o.arg.fingers || [0, .6, .8], pole: [.6, -1, -.2], hand: o.arg.hand || 'loose', via: o.arg.via || 'palm' }); }],          // any spot of the world, given in the person's own space

  // ---- things: reach, carry, hold
  reach: [1.3, (o) => { o.spine(.08); o.hand(o.side, { off: [-.06, -.28, .86], palm: [-.9, 0, .1], fingers: [-.05, .10, 1], pole: [.6, -1, -.2], hand: 'shaft' }); }],
  open_door: [1.6, (o, t) => { const k = smooth((t - .5) / .7); o.spine(.04 * (1 - k), (o.side === 'R' ? -1 : 1) * .12 * k); o.hand(o.side, { off: [-.02 + .20 * k, -.32, .84 - .34 * k], palm: [-1, 0, .1], fingers: [-.05, .10, 1], pole: [.6, -1, -.2], hand: 'shaft', via: 'grip' }); }],
  press: [1.3, (o, t) => { o.hand(o.side, { off: [.0, -.12, .84 + .08 * pulse(t, .5, .4)], palm: [-.5, -.85, 0], fingers: [0, .05, 1], pole: [.6, -1, -.2], hand: 'point' }); o.head(.05); }],
  knock: [1.8, (o, t) => { const k = pulse(t, .45, .22) + pulse(t, .75, .22) + pulse(t, 1.05, .22); o.hand(o.side, { off: [-.05, .06, .62 + .07 * k], palm: [-.35, -.1, -.9], fingers: [-.25, .95, .2 + .3 * k], pole: [.7, -1, 0], hand: 'fist' }); }],
  pick_up: [2.4, (o, t) => { const k = hold(t, 0, 2.3, .8); crouch(o, .92 * k, .95 * k); o.hand(o.side, { point: down(o), palm: [-.4, -.8, 0], fingers: [-.1, -.9, .5], pole: [.8, -.2, -.6], hand: t > 1.1 ? 'pinch' : 'loose', via: 'index', k }); }, { ease: .25 }],
  // One hand in the pocket on its side, under the cloth. arg: how far out that is (lap.js). The hand goes along with the thigh.
  pocket: [0, (o) => {
    const s = o.side, k = s === 'L' ? 1 : -1, z = o.scale, far = o.arg || [.10 * z, .10 * z, .10 * z], hip = o.joint(`UpperLeg.${s}`), put = (j, deep) => { const t = far[j] - deep * z, p = o.along(`UpperLeg.${s}`, [POUCH.dir[0] * k * t, POUCH.y[j] * z, POUCH.dir[2] * t], .75); return [hip[0] + p[0], hip[1] + p[1], hip[2] + p[2]]; };
    const palm = put(1, .050), tips = put(2, .046), top = put(0, .030), into = o.along(`UpperLeg.${s}`, [-POUCH.dir[0] * k, 0, -POUCH.dir[2]], .75);
    o.hand(s, { point: palm, palm: [into[0] * k, into[1], into[2]], fingers: [(tips[0] - top[0]) * k, tips[1] - top[1], tips[2] - top[2]], pole: [.75, -.1, -1], hand: 'rest', via: 'palm' });
  }],
  // An arm that swings free beside a wide coat. The recordings know a bare body, so the hand of every second step went into the cloth
  // and was gone. The coat is taken as an oval as wide as it was measured (lap.js) and .24 m deep to the front and back (estimate).
  beside: [0, (o) => {
    const s = o.side, k = s === 'L' ? 1 : -1, z = o.scale, a = o.joint(`UpperArm.${s}`), h = o.joint(`UpperLeg.${s}`), w = o.joint(`Wrist.${s}`), fall = a[1] - w[1], row = (h[1] - w[1]) / z / .08; if (!o.arg || fall < .25 * z || row < -2) return;
    let wide = 0; for (let j = max(0, Math.floor(row)); j <= row + 2; j++) wide = max(wide, o.arg[j] || 0); if (!wide) return;
    const across = k * h[0] + wide, oval = Math.sqrt(max(0, 1 - ((w[2] - h[2]) / (.24 * z)) ** 2)), deep = across * oval + .030 * z - k * w[0]; if (deep > 0) o.aside(s, min(.45, deep / fall));
  }],
  // arg.beside: how far the clothes stand out beside the hip (lap.js). Hand and bag hang next to a flared coat, not in it; the cloth
  // gives way by 2 cm. The recorded arm keeps a quarter of its say, so the goal lies as much farther out.
  bag: [0, (o) => {
    const s = o.side, k = s === 'L' ? 1 : -1, z = o.scale, rows = o.arg?.beside; let out = .10;
    if (rows) { const a = o.joint(`UpperArm.${s}`), h = o.joint(`UpperLeg.${s}`), w = o.joint(`Wrist.${s}`)[0] * k, clear = h[0] * k + max(0, ...rows.slice(1)) + .045 * z; out = min(.55, max(out, ((clear - .25 * w) / .75 - a[0] * k) / o.arm)); }
    o.hand(s, { off: [out, -1.14, .03], palm: [-1, 0, .1], fingers: [.02, -1, .05], pole: [.5, -.3, -1], hand: 'bag', k: .75 });
  }, { need: 'handbag' }],
  tote: [0, (o) => { o.hand(o.side, { at: 'strap', off: [.0, -.06, .035], palm: [-.35, .1, -1], fingers: [-.75, .6, -.1], pole: [.6, -1, -.1], hand: 'loose', via: 'grip' }); }, { need: 'tote' }],
  hug_bag: [0, (o) => { both(o, (s, k) => o.hand(s, { at: 'belly', off: [k > 0 ? .02 : .0, k > 0 ? .02 : -.06, .16], palm: [-.2, 0, -1], fingers: [-1, .1, -.1], pole: [.9, -.9, -.2], hand: 'loose' })); }, { need: 'paper-bag' }],
  umbrella: [0, (o, t) => { if (o.arg?.axis) return holdShaft(o); o.hand(o.side, { off: [-.10, -.26 + .004 * sin(t * 2), .42], palm: [-1, 0, -.10], fingers: [-.10, .06, 1], pole: [.45, -1, -.35], hand: 'shaft', via: 'grip', level: true }); }, { need: 'umbrella' }],
  umbrella_share: [0, (o) => { if (o.arg?.axis) return holdShaft(o); const a = o.arg; o.hand(o.side, { ...(a?.point ? { point: a.point } : { off: [.16, -.20, .42] }), palm: a?.palm || [-1, 0, -.10], fingers: a?.fingers || [-.05, .06, 1], pole: [.5, -1, -.35], hand: 'shaft', via: 'grip', level: true }); }, { need: 'umbrella' }],          // arg: where the handle is, and how the shaft leans
  umbrella_fold: [2.8, (o, t) => { const k = smooth((t - .5) / 1.2); if (o.arg?.axis) { holdShaft(o); o.head(.22 * k); return; } o.hand(o.side, { off: [-.18, -.45, .46], palm: [-1, 0, 0], fingers: [0, -.05, 1], pole: [.5, -1, -.3], hand: 'shaft', via: 'grip', level: true }); o.hand(o.other, { off: [-.42, -.02 - .33 * k, .50], palm: [-1, 0, -.1], fingers: [-.1, .1, 1], pole: [.6, -1, -.2], hand: 'shaft', via: 'grip', level: true }); o.head(.22 * k); }, { need: 'umbrella' }],
  rain_shield: [0, (o) => { o.spine(.10); o.head(.12); o.hand(o.side, { at: 'crown', off: [.02, .035, .10], palm: [-.1, -1, .12], fingers: [-.75, .12, .75], pole: [1, -.2, .2], hand: 'flat' }); }],
  bag_shield: [0, (o) => { o.spine(.10); o.head(.10); both(o, s => o.hand(s, { at: 'crown', off: [.15, .06, .03], palm: [-1, .3, 0], fingers: [-.1, .55, .8], pole: [1, -.4, .2], hand: 'cup' })); }, { need: 'bag-roof' }],
  visor: [0, (o) => { o.hand(o.side, { at: 'brow', off: [.020, .040, .055], palm: [-.05, -1, -.2], fingers: [-1, .12, .30], pole: [.9, -.45, .15], hand: 'flat', via: 'middle' }); o.mood({ blink: .22 }); }],
  cane: [0, (o) => { if (o.arg?.led) return o.fingers(o.side, 'shaft'); o.hand(o.side, { off: [.16, -.70, .34], palm: [-.35, -.9, 0], fingers: [0, -.45, .9], pole: [.4, -.4, -1], hand: 'shaft', via: 'grip', level: true }); }, { need: 'cane' }],
  stroller: [0, (o) => { both(o, s => o.hand(s, { off: [-.12, -.66, .56], palm: [0, -1, .15], fingers: [-.08, -.25, 1], pole: [.6, -1, -.6], hand: 'shaft', via: 'grip', level: true })); o.spine(.05); }, { need: 'stroller' }],
  trolley: [0, (o) => { o.hand(o.side, { off: [.16, -1.00, -.42], palm: [-.7, .1, -.6], fingers: [-.1, -.9, -.45], pole: [.4, -.2, -1], hand: 'shaft', via: 'grip', level: true }); }, { need: 'trolley' }],
  cup: [0, (o, t) => { o.hand(o.side, { off: [-.06, -.48, .50], palm: [-1, .05, 0], fingers: [-.18, .10, 1], pole: [.45, -1, -.35], hand: 'cup', via: 'grip', level: true }); }, { need: 'cup' }],
  sip: [4.2, (o, t) => { const k = hold(t, .5, 3.1, .75); if (k < 1) LIST.cup[1](o, t); o.hand(o.side, { at: 'mouth', off: [.012, -.055, .065], palm: [-1, .10, -.10], fingers: [-.55, .30 + .15 * k, .35], pole: [.75, -1, .1], hand: 'cup', via: 'grip', k }); o.head(-.10 * hold(t, 1.2, 2.8, .4)); o.mood({ round: .30 * k }); }, { need: 'cup' }],
  smoke: [6.5, (o, t) => { const k = hold(t, .4, 2.6, .8), out = hold(t, 3.0, 4.6, .4); o.hand(o.side, { off: [-.02, -.70, .42], palm: [-.8, .2, -.3], fingers: [-.15, -.35, 1], pole: [.4, -.8, -.6], hand: 'cigarette' }); o.hand(o.side, { at: 'mouth', off: [.012, -.004, .022], palm: [-.35, 0, -1], fingers: [-.60, .80, -.12], pole: [.7, -1, .15], hand: 'cigarette', via: 'index', k }); o.head(-.06 * out, .12 * out); o.mood({ round: .35 * k + .45 * out }); }, { need: 'cigarette' }],
  book: [0, (o, t) => { const page = pulse(t % 9, 6, 1.4); both(o, (s, k) => o.hand(s, { off: [-.20 - (s === o.side ? .16 * page : 0), -.38 + .05 * (s === o.side ? page : 0), .52], palm: [-.45, .72, -.5], fingers: [-.25, .35, .85], pole: [.45, -1, -.3], hand: 'cup' })); o.head(.38, .05 * sin(t * .9)); }, { need: 'book' }],
  eat: [4.4, (o, t) => { const k = hold(t, 1.0, 2.7, .7); const y = o.seat?.table ? o.seat.table + .05 : null, S = o.spot('mouth'); if (y != null) { o.hand(o.side, { point: [(o.side === 'L' ? 1 : -1) * .10 * o.scale, y, S[2] + .22 * o.scale], palm: [-.6, -.5, -.4], fingers: [-.4, -.45, .8], pole: [.9, -.7, -.2], hand: 'pinch', via: 'index' }); o.hand(o.other, { point: [(o.side === 'L' ? -1 : 1) * .17 * o.scale, y - .025, S[2] + .16 * o.scale], palm: [-.4, -.9, 0], fingers: [-.5, 0, .9], pole: [.9, -.7, -.3], hand: 'loose' }); } else o.hand(o.side, { off: [-.22, -.42, .50], palm: [-.6, .2, -.6], fingers: [-.4, .2, .9], pole: [.5, -1, -.2], hand: 'pinch', via: 'index' });
    o.spine(.10 + .05 * k); o.head(.20 - .12 * k); o.hand(o.side, { at: 'mouth', off: [.055, -.030, .075], palm: [-.55, .15, -.75], fingers: [-.80, .35, -.35], pole: [.9, -.8, .1], hand: 'pinch', via: 'index', k }); o.mood({ open: .55 * hold(t, 1.5, 2.2, .25), round: .12 * hold(t, 2.4, 4.2, .3) * (1 + sin(t * 11)) }); }, { need: 'spoon' }],
  snack: [4.6, (o, t) => {
    // Solve a single path for the grip. Blending two bent elbows instead
    // can take the tip past the lips as the wrist comes back down.
    const k = hold(t, .8, 2.6, .64), side = o.side, sign = side === 'L' ? 1 : -1;
    const shoulder = o.joint(`UpperArm.${side}`), mouth = o.spot('mouth');
    const low = o.along('Chest', [-sign*.12*o.arm, -.34*o.arm, .48*o.arm]);
    // The last piece ends 16 cm from the grip. Allow for the scale of
    // the held mesh, including outfits that scale the body separately.
    const d = o.arg?.span ?? (1 + o.scale) * .5;
    const high = o.along('Head', [sign*.074*d, -.066*d, .128*d]);
    if (o.arg?.width) { high[0] /= o.arg.width; high[2] /= o.arg.width; }
    const point = low.map((v, i) => (shoulder[i] + v) * (1-k) + (mouth[i] + high[i]) * k);
    point[2] += .21 * d * k * (1-k);
    o.hand(side, { point, palm: [-.8+.2*k, .1*k, -.4-.3*k], fingers: [-.3-.4*k, .35+.2*k, .85-1.1*k],
      pole: [.5+.3*k, -1, -.25+.35*k], hand: 'pinch', via: 'pinch' });
    o.mood({ open: .5 * hold(t, 1.4, 1.95, .2), round: .12 * hold(t, 2.3, 4.4, .3) * (1 + sin(t * 11)) });
  }, { need: 'skewer' }],

  // ---- at work
  baton: [0, (o, t) => { const k = sin(t * 3.4); o.hand(o.side, { off: [.02 + .36 * k, -.04 + .10 * abs(k), .74], palm: [-.9, -.2, 0], fingers: [.35 * k, .25, 1], pole: [.6, -1, -.2], hand: 'shaft', via: 'grip' }); o.hand(o.other, { off: [.12, -.62, .32], palm: [-1, 0, 0], fingers: [0, -.5, .8], pole: [.4, -.5, -1], hand: 'loose', k: .6 }); }, { need: 'baton' }],
  baton_stop: [0, (o, t) => { o.hand(o.side, { off: [.10, .62, .42], palm: [-.6, 0, .6], fingers: [-.4, .5, .9], pole: [.9, -.6, 0], hand: 'shaft', via: 'grip' }); o.hand(o.other, { off: [.02, .02, .84], palm: AHEAD, fingers: [0, 1, .1], pole: [.6, -1, 0], hand: 'palm' }); }, { need: 'baton' }],
  broom: [0, (o, t) => { const k = sin(t * 2.6); o.spine(.16, (o.side === 'R' ? 1 : -1) * .16 * k); o.hand(o.side, { off: [-.26 + .10 * k, -.60, .46], palm: [-.9, -.3, -.2], fingers: [-.1, -.30, 1], pole: [.7, -.8, -.5], hand: 'shaft', via: 'grip' }); o.hand(o.other, { off: [-.30 - .05 * k, -.16, .42], palm: [-.6, -.6, -.4], fingers: [-.5, .25, .8], pole: [.8, -.9, -.1], hand: 'shaft', via: 'grip' }); o.head(.18); }, { need: 'broom' }],
  guitar: [0, (o, t) => { const k = sin(t * 13) * (.6 + .4 * sin(t * 1.9)); o.hand(o.side, { at: 'belly', off: [.075, .015 + .055 * k, .125], palm: [-.05, -.1, -1], fingers: [-.90, -.35 - .25 * k, .1], pole: [1, -.55, .05], hand: 'loose' }); o.hand(o.other, { off: [.24 + .05 * sin(t * .8), -.26, .42], palm: [-.1, .55, -.75], fingers: [-.75, .60, -.15], pole: [.35, -1, .1], hand: 'cup', via: 'grip' }); o.head(.16, (o.side === 'R' ? 1 : -1) * .18); o.spine(.03 * sin(t * 1.9)); }, { need: 'guitar' }],
  rod: [0, (o, t) => { o.hand(o.side, { off: [-.14, -.52, .42], palm: [-1, 0, 0], fingers: [-.05, -.1, 1], pole: [.5, -.9, -.5], hand: 'shaft', via: 'grip' }); o.hand(o.other, { off: [-.36, -.34, .64], palm: [-.9, .2, 0], fingers: [-.2, .1, 1], pole: [.5, -1, -.2], hand: 'shaft', via: 'grip' }); }, { need: 'fishing-rod' }],
  leash: [0, (o, t) => { o.hand(o.side, { off: [.05, -.72, .36], palm: [-1, 0, 0], fingers: [0, -.35, 1], pole: [.4, -.6, -1], hand: 'fist', k: .85 }); }, { need: 'leash' }],
  // arg.hub: the middle of a real steering wheel, seen from the person (metres of their own size), rim: its radius and lean: how far it is
  // tipped back from upright. Without one the wheel is thought where the arms are comfortable. arg.turn: radians, to the right
  steer: [0, (o) => { const { turn = 0, hub, rim = .19, lean } = o.arg || {}, high = hub ? cos(lean ?? .45) : .9, deep = hub ? sin(lean ?? .45) : .4, r = hub ? rim : rim * o.scale;
    both(o, (s, k) => { const x = PI / 2 - k * 1.15 + turn * .8, S = hub ? null : o.joint(`UpperArm.${s}`), c = hub || [0, S[1] - .30 * o.arm, S[2] + .74 * o.arm]; o.hand(s, { point: [c[0] + cos(x) * r, c[1] + sin(x) * r * high, c[2] + sin(x) * r * deep], palm: [-.55, -.45, .5], fingers: [-.25, .72, .65], pole: [.7, -1, -.1], hand: 'shaft', via: 'grip' }); }); }],
  // ---- things that are drawn by somebody else, and work (doing.js). arg.p: where the hand closes, in the person's own space
  hold_at: [0, (o) => { const g = o.arg, [palm, fingers, hand, via, pole] = GRASP[g?.how] || GRASP.handle; if (!g?.p) return; if (g.lean) { o.spine(g.lean); o.head(g.lean * .6); } o.hand(o.side, { point: g.p, palm, fingers, pole, hand, via, k: g.k ?? 1 }); }, { ease: .3 }],
  spoon: [0, (o) => { // from the bowl to the lips. dir: from the hand to the tip while the spoon lies on the table
    const g = o.arg; if (!g?.tip) return; const k = o.side === 'L' ? 1 : -1, z = o.scale, up = smooth(g.lift || 0), w = smooth(g.weight ?? 1);
    // At the small home table the seated clip already leans over the bowl.
    // Sit up with the spoon and aim at the lips after the head has moved.
    if (g.home) { o.spine(-(.09 + .10 * up) * w); o.head((.31 - .13 * up) * w); }
    const m = o.spot('mouth');
    if (!g.home) { o.spine(.16 * up ** 3 + .05 * w); o.head((.26 - .20 * up) * w); }
    const tip = g.tip.map((x, i) => x + (m[i] + [0, -.004, .012][i] * z - x) * up); tip[1] += .03 * sin(PI * up);
    const d = [-k * (.62 + .1 * up), -.52 + .52 * up, .42 - 1.0 * up], l = Math.hypot(...d), a = d.map(x => x / l), grip = tip.map((x, i) => x - a[i] * .135); o.hand(o.side, { point: grip, palm: [-.55 + .2 * up, -.72 + .5 * up, -.30 - .4 * up], fingers: [-.70, -.30 + .5 * up, .62 - .75 * up], pole: [.55, -1, -.1], hand: 'pinch', via: 'index', k: w });
    // Lay the fingertips on the worktop. A low plate and a full soup
    // bowl have different rim heights on the same table.
    const table = g.table ?? o.seat?.table ?? g.tip[1] - .065;
    o.hand(o.other, { point: [-k * .17 * z, table + .014 * z, g.tip[2] - .12 * z], palm: [0, -1, 0], fingers: [-.29, .012, 1], pole: [.6, -1, -.3], hand: 'flat', via: 'palm', k: w });
    g.grip = grip; g.axis = a; o.mood({ open: .5 * smooth((up - .72) / .2), round: .10 * (1 - up) });
  }, { ease: .2 }],
  drink: [0, (o) => { // a cup without a handle, taken from the table to the lips and back
    const g = o.arg; if (!g?.p) return; const z = o.scale, up = smooth(g.lift || 0), m = o.spot('mouth'), at_ = g.p.map((x, i) => x + (m[i] + [0, -.030, .056][i] * z - x) * up); g.at = at_; g.tilt = .55 * smooth((up - .8) / .2);
    o.head(-.10 * smooth((up - .8) / .2)); o.hand(o.side, { point: at_, palm: [-1, .02, -.12], fingers: [-.42, .10 + .15 * up, .85 - .35 * up], pole: [.8, -1, -.1], hand: 'cup', via: 'grip', k: g.near ?? 1 }); o.mood({ round: .30 * smooth((up - .7) / .3) });
  }, { ease: .25 }],
  carry_tray: [0, (o) => { both(o, s => o.hand(s, { off: [-.06, -.50, .56], palm: [-.35, .92, 0], fingers: [-.15, .10, 1], pole: [.7, -1, -.4], hand: 'loose', level: true })); o.spine(-.03); }, { need: 'tray' }],
  prep: [0, (o, t) => { const y = (o.arg?.height || .92) + .06, z = o.joint('Chest')[2] + .36 * o.scale, busy = smooth(sin(t * .7) * 2 + 1), cut = abs(sin(t * 6)) * busy; o.spine(.13); o.head(.32); o.hand(o.side, { point: [(o.side === 'L' ? 1 : -1) * .07 * o.scale, y + .05 + .035 * cut, z + .02 * sin(t * .9)], palm: [-1, -.25, 0], fingers: [-.30, -.35, .9], pole: [1, -.7, -.4], hand: 'fist', via: 'grip' });
    o.hand(o.other, { point: [(o.side === 'L' ? -1 : 1) * .10 * o.scale, y + .015, z + .03], palm: [-.2, -1, 0], fingers: [-.65, -.25, .7], pole: [1, -.6, -.3], hand: 'loose' }); }],
  // behind and in front of a counter (interact/shop-people.js). arg.height: the top it is done on
  wipe: [0, (o, t) => { const k = o.side === 'L' ? 1 : -1, z = o.joint('Chest')[2], y = (o.arg?.height || 1.05) + .035, a = t * 3.1; o.spine(.24); o.head(.22, k * .10 * sin(a * .5)); o.hand(o.side, { point: [k * (.05 + .13 * sin(a * .5)) * o.scale, y, z + (.42 + .055 * cos(a)) * o.scale], palm: [0, -1, 0], fingers: [-.25, 0, 1], pole: [.9, -.6, -.3], hand: 'flat', via: 'palm' }); o.hand(o.other, { point: [-k * .21 * o.scale, y, z + .33 * o.scale], palm: [0, -1, 0], fingers: [-.4, 0, 1], pole: [1, -.6, -.4], hand: 'rest', via: 'palm' }); }, { need: 'cloth' }],
  shelve: [0, (o, t) => { const a = t * 1.9; o.spine(.05 + .03 * sin(a)); o.head(.04 * sin(a * .5)); both(o, (s, k) => { const u = sin(a + (k > 0 ? 0 : PI)); o.hand(s, { off: [-.10, -.16 + .24 * u, .66 + .14 * u], palm: [-1, 0, 0], fingers: [-.1, .2, 1], pole: [.6, -1, -.2], hand: 'cup' }); }); }],
  scooter: [0, (o) => { both(o, s => o.hand(s, { off: [.06, -.50, .66], palm: [-.05, -1, .2], fingers: [-.1, -.15, 1], pole: [.8, -.7, -.4], hand: 'shaft', via: 'grip', level: true })); o.spine(.03); }],
  cycle: [0, (o, t) => { const a = o.arg?.angle ?? t * 5, h = o.arg?.saddle || .95 * o.scale, Lg = o.leg; o.height(h + o.leg * .02 + .06 * o.scale); o.spine(.55); o.head(-.34);          // angle of the crank
    const z0 = o.joint('Hips')[2] + .20 * Lg; both(o, (s, k) => { const x = a + (k > 0 ? 0 : PI), r = .20 * Lg, y = h - Lg * .72; o.foot(s, [k * .10 * o.scale, y + r * cos(x) + .10, z0 + r * sin(x) - .10], null, o.w, [k * .06, .4, 1]); o.hand(s, { off: [.04, -.52, .74], palm: [-.15, -.95, .3], fingers: [-.1, -.25, 1], pole: [.8, -.8, -.2], hand: 'shaft', via: 'grip', level: true }); }); }],
  // astride a horse (visit/east/horse/). arg.saddle: the top of the saddle over the feet's ground, arg.lean: forward with the speed
  horse: [0, (o) => { const a = o.arg || {}, h = a.saddle || 1.19, Lg = o.leg, v = a.lean || 0; o.height(h + Lg * .02 + .06 * o.scale); o.spine(.05 + v); o.head(-.03 - v * .6); const z0 = o.joint('Hips')[2];
    both(o, (s, k) => { o.foot(s, [k * .31 * o.scale, h - Lg * .68, z0 + .04 * Lg], null, o.w, [k * .8, .35, 1]); o.hand(s, { off: [-.13, -.58, .4], palm: [-.3, -.9, .1], fingers: [-.2, -.3, 1], pole: [.8, -.8, -.3], hand: 'shaft', via: 'grip' }); }); }, { ease: .3 }],

  // ---- first aid (traffic-ext/ambulance.js). arg.p: the middle of what both hands are on, in the person's own space
  tend: [0, (o, t) => { // down beside somebody who lies on the ground: hands on the chest, now and then a press or a look at the face
    const p = o.arg?.p; if (!p) return; const z = o.scale, look = pulse(t % 5, 3.2, 1.5), press = o.arg.press ? .5 + .5 * cos(t * 11) : pulse(t % 2.4, .5, .9) * .5;
    kneel(o, .42); o.spine(.72); o.head(.12 - .10 * look, .35 * look * (o.side === 'R' ? 1 : -1));
    both(o, (s, k) => o.hand(s, { point: [p[0] + k * (o.arg.press ? .015 : .085) * z, p[1] + (.045 - .040 * press) * z + (o.arg.press && k > 0 ? .03 : 0), p[2] + (k > 0 ? .02 : -.02)], palm: [-.1, -1, 0], fingers: [-.35, -.15, 1], pole: [1, -.1, -.5], hand: 'flat', via: 'palm' }));
  }, { ease: .55 }],
  // chest compressions on somebody or on a training doll: arms straight, the shoulders over the hands, the weight of the back does it.
  // arg.p: the middle of the chest. arg.k: how far it is pressed now, 0 to 1 (5.5 cm). Without k the person keeps a steady beat of 110 a minute
  compress: [0, (o, t) => {
    const z = o.scale, p = o.arg?.p || [0, .22, .42 * z], k = o.arg?.k ?? (.5 - .5 * cos(t * TURN * 110 / 60)), y = p[1] - .055 * k;
    kneel(o, .22); o.spine(1.24 + .16 * k); o.head(-.22);
    both(o, (s, m) => o.hand(s, { point: [p[0] + m * .012 * z, y + (m > 0 ? .055 : .025) * z, p[2] + (m > 0 ? .01 : -.01)], palm: [0, -1, 0], fingers: [-.55, -.05, .85], pole: [1, 0, -.15], hand: 'flat', via: 'palm' }));
  }, { ease: .45 }],
  push_bed: [0, (o) => { // both hands on a bar: a stretcher, up or folded low. arg.wide: half the distance between the hands
    const p = o.arg?.p; if (!p) return; const z = o.scale, low = smooth((.80 * z - p[1]) / (.55 * z)), w = o.arg.wide ?? .19;
    if (low > .01) crouch(o, .80 * low, .16 + .62 * low); else o.spine(.12);
    both(o, (s, k) => o.hand(s, { point: [p[0] + k * w, p[1], p[2]], palm: [-.1, -1, .15], fingers: [-.08, -.25, 1], pole: [.7, -1, -.6], hand: 'shaft', via: 'grip', level: true }));
  }, { ease: .3 }],
  on_stretcher: [0, (o, t) => {
    // Already on the back. Bring the arms alongside while the crew
    // lifts the stretcher, without playing the get-up or rolling twice.
    const b = smooth(t / TRANSFER), breath = .01 * b * sin(t * 1.5);
    o.tilt(-1.5 - .02 * b); o.height(o.floor + (.13 - .005 * b) * o.scale);
    o.knee('L', .19 - .16 * b, .30 - .25 * b, .04 - .01 * b);
    o.knee('R', .08 - .05 * b, .12 - .07 * b, .05 - .02 * b);
    const h = o.floor + .069 * o.scale - min(o.joint('Foot.L')[1], o.joint('Foot.R')[1]);
    if (h > 0) o.hips(0, h, 0, false);
    if (b < 1) fallenArms(o, 1);
    both(o, side => o.hand(side, { off: [.03, -1.04, .10 + breath], palm: [-1, 0, .1],
      fingers: [0, -1, .1], pole: [.6, 0, -1], hand: 'loose', k: b }));
    o.mood({ blink: 1, open: .15 - .05 * b });
  }, { ease: .15 }],
  // a charged fire hose under the right arm. The points are in metres, so traffic-ext/fire-crew.js draws hose and nozzle through the same ones (HOSE)
  hose: [0, (o, t) => { const h = HOSE, up = o.arg?.pitch || 0, j = .004 * sin(t * 23) + .003 * sin(t * 31); o.hips(0, -.07 * o.scale, .03 * o.scale); o.spine(.17); o.head(.02 - .4 * up);
    o.hand('R', { point: [h.grip[0], h.grip[1] + j, h.grip[2]], palm: [-.9, .25, 0], fingers: [-.1, .30, 1], pole: [.45, -.6, -1], hand: 'shaft', via: 'grip' }); o.hand('L', { point: [h.tip[0] + .02, h.tip[1] - .035 + j, h.tip[2] - .10], palm: [-.55, .80, 0], fingers: [-.75, .25, .55], pole: [.7, -1, -.1], hand: 'cup', via: 'grip' }); o.mood({ frown: .3 }); }, { ease: .3 }],
  // the second on the hose carries its weight a step behind
  hose_back: [0, (o, t) => { const h = HOSE, j = .003 * sin(t * 21); o.hips(0, -.06 * o.scale, 0); o.spine(.20); both(o, (s, k) => o.hand(s, { point: [h.hold[0] + k * .035, h.hold[1] + j, h.hold[2] + k * .13], palm: [-.45, k > 0 ? .85 : .5, 0], fingers: [-.5, .3, .8], pole: [.6, -.8, -.6], hand: 'shaft', via: 'grip' })); o.mood({ frown: .25 }); }, { ease: .3 }],
  valve: [0, (o, t) => { const a = t * 2.6; o.spine(.07); o.head(.06); o.hand('R', { off: [-.10 + .06 * sin(a), -.10 + .06 * Math.cos(a), .74], palm: [-.25, -.1, 1], fingers: [-.2, .9, .3], pole: [.6, -1, -.2], hand: 'loose' }); o.hand('L', { off: [.02, -.26, .70], palm: [-.2, -.1, 1], fingers: [0, .9, .3], pole: [.6, -1, -.2], hand: 'loose' }); }, { ease: .3 }],

  // ---- sitting
  cross_leg: [0, (o) => { const s = o.side, k = s === 'L' ? 1 : -1, p = o.spot(`knee.${o.other}`), z = o.scale; o.foot(s, [p[0] - k * .055 * z, p[1] - .235 * z, p[2] + .075 * z], null, o.w, [k * .25, 1, .55]); if (!o.arg?.free) both(o, (h, m) => o.hand(h, { at: `knee.${s}`, off: [h === s ? .02 : -.02, .024 + (h === s ? 0 : .022), -.05], palm: [-.1, -1, .15], fingers: [-.75, -.15, .6], pole: [1, -.7, -.4], hand: 'rest', follow: .5 })); }, { ease: .6 }],
  lean_knees: [0, (o) => {
    o.spine(.62); o.head(-.34);
    if (!o.arg?.none) both(o, (s, k) => (!o.arg?.one || s === o.side) && o.hand(s, { at: 'knee', off: [-.115, .035 + (k > 0 ? .012 : 0), .10], palm: [-1, -.2, -.1], fingers: [-.45, -.45, .8], pole: [1, -.6, 0], hand: 'loose' })); }, { ease: .6 }],
  hands_lap: [0, (o) => { both(o, s => o.hand(s, { at: 'thigh', off: [-.015, .022, -.02], palm: [-.1, -1, 0], fingers: [-.35, -.1, 1], pole: [1, -.6, -.5], hand: 'rest' })); }],
  table: [0, (o) => { const y = (o.seat?.table || o.arg?.height || .72) + .02, z = o.joint('Chest')[2] + .36 * o.scale; o.spine(.10); both(o, (s, k) => o.hand(s, { point: [k * .13 * o.scale, y, z + (k > 0 ? .02 : 0)], palm: [-.15, -1, 0], fingers: [-.75, 0, .7], pole: [1, -.5, -.3], hand: 'rest' })); }],
  type: [0, (o, t) => { const y = (o.seat?.table || o.arg?.height || .72) + .045, z = o.joint('Chest')[2] + .42 * o.scale; o.spine(.06); o.head(.10); both(o, (s, k) => o.hand(s, { point: [k * .09 * o.scale, y + .006 * sin(t * 17 + k * 2), z], palm: [-.1, -1, -.05], fingers: [-.15, -.05, 1], pole: [1, -.8, -.4], hand: 'loose' })); }],
  counter: [0, (o) => { const y = (o.arg?.height || 1.0) + .02, z = o.joint('Chest')[2] + .34 * o.scale; o.spine(.30); o.head(-.16); both(o, (s, k) => o.hand(s, { point: [k * .10 * o.scale, y + (k > 0 ? .02 : 0), z], palm: [0, -1, 0], fingers: [-.95, 0, .3], pole: [1, -.5, .1], hand: 'loose' })); }],

  // ---- quick and rough
  punch: [.75, (o, t) => { const k = pulse(t, .10, .42), y = o.side === 'R' ? 1 : -1; o.spine(.10, y * (.50 * k - .12)); o.hips(0, -.05 * o.scale, .06 * k * o.scale); o.hand(o.other, { at: 'chin', off: [.09, -.03, .12], palm: [-1, 0, -.4], fingers: [-.2, .85, .3], pole: [.5, -1, .1], hand: 'fist' }); o.hand(o.side, { at: 'chin', off: [.10, -.04, .10], palm: [-1, 0, -.4], fingers: [-.2, .85, .3], pole: [.5, -1, 0], hand: 'fist' }); o.hand(o.side, { off: [-.30, .06, .98], palm: [-.2, -1, 0], fingers: [-.05, 0, 1], pole: [1, -.4, 0], hand: 'fist', k }); o.mood({ frown: .6 }); }, { ease: .1 }],
  // Ready on the balls of the feet, hands free even if the underlying
  // idle recording has them clasped behind the back.
  football_ready: [0, (o, t) => {
    const keeper = o.arg?.keeper, shift = .04 * sin(2.6 * t);
    crouch(o, keeper ? .19 : .05, keeper ? .29 : .13);
    both(o, (s, k) => o.hand(s, {
      off: keeper ? [.26, -.63, .52] : [.085, -.88, .21 + k * (.065 + shift)],
      palm: [-1, 0, keeper ? .65 : 0], fingers: [0, -1, .46], pole: [.65, -.3, -.9], hand: 'loose',
    }));
  }, { ease: .15 }],
  throw_in: [0, o => {
    o.spine(-.12);
    both(o, s => o.hand(s, { off: [-.09, .86, .24], palm: [-1, 0, 0], fingers: [0, .3, 1], pole: [1, .4, -.3], hand: 'loose' }));
  }],
  save: [.65, (o, t) => {
    const k = pulse(t, .06, .52);
    crouch(o, .34 * (1 - k), .2);
    both(o, s => o.hand(s, { off: [.22, .3 * k, .64], palm: [-.3, 0, 1], fingers: [0, 1, 0], pole: [.8, -.55, -.3], hand: 'flat' }));
  }, { ease: .07 }],
  kick: [.9, (o, t) => { const k = pulse(t, .12, .55); o.spine(-.16 * k); o.knee(o.side, 1.25 * k, .5 * k - .45 * pulse(t, .28, .3)); both(o, s => o.hand(s, { off: [.12, -.42, .30], palm: [-1, 0, 0], fingers: [0, .4, .9], pole: [.7, -1, -.4], hand: 'fist' })); }, { ease: .1 }],
  hit: [.65, (o, t) => { const k = pulse(t, 0, .6); o.spine(-.30 * k, .22 * k * (o.side === 'R' ? 1 : -1)); o.head(-.22 * k, .2 * k); o.hips(0, -.05 * k * o.scale, -.09 * k * o.scale); both(o, s => o.hand(s, { off: [.30, -.40, .46], palm: [-.6, 0, .6], fingers: [.2, .5, .8], pole: [.8, -1, -.2], hand: 'loose', k })); o.mood({ sad: .6 * k, open: .4 * k, blink: .6 * k }); }, { ease: .05 }],
  restrain: [0, (o, t) => { // holds somebody by the upper arms. arg.p: the middle of their chest
    const p = o.arg?.p; if (!p) return; const z = o.scale, tug = .018 * sin(t * 5.3) + .010 * sin(t * 8.9); o.spine(.16); o.head(-.10); o.hips(0, -.045 * z, -.05 * z);
    both(o, (s, k) => o.hand(s, { point: [p[0] + k * .23 * z + tug, p[1] + (s === o.side ? .02 : -.10) * z, p[2] - .03 * z], palm: [-.92, -.1, -.35], fingers: [-.25, .15, 1], pole: [.75, -1, -.2], hand: 'cup', via: 'grip' })); o.mood({ frown: .45 });
  }, { ease: .22 }],
  struggle: [0, (o, t) => { // somebody tries to tear loose from the hands on their upper arms. arg.k: how hard
    const k = o.arg?.k ?? .7, a = sin(t * 7.1) * k, b = sin(t * 11.3 + 1) * k; o.hips(.035 * a * o.scale, -.09 * o.scale, -.06 * k * o.scale); o.spine(.16 + .05 * b, .42 * a, .10 * b); o.shoulders(.08); o.head(.05, -.30 * a);
    both(o, (s, z) => o.hand(s, { off: [.10 + .16 * z * a, -.34 + .16 * b * z, .52 + .10 * a * z], palm: [-.8, 0, .5], fingers: [-.15, .75, .6], pole: [.9, -.8, -.4], hand: 'fist' })); o.mood({ frown: .7, open: .3 * k });
  }, { ease: .18 }],
  pinned: [0, (o, t) => { // brought to the knees and then flat on the front. arg.k: 0 standing, 1 lying. arg.c: hands from the ground to the back. arg.jolt: a taser
    const k = o.arg?.k ?? 1, c = smooth(o.arg?.c ?? 0), lo = smooth(k * 2), flat = smooth(k * 2 - 1), z = o.scale, H = o.joint('Hips')[1], j = (o.arg?.jolt || 0) * .012 * sin(t * 47), a = o.joint('UpperLeg.L'), b = o.joint('LowerLeg.L'), thigh = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), low = o.floor + .055 * z + thigh * cos(.12) + H - a[1];
    o.tilt(1.53 * flat, 0, 0, 0); o.height((H + (low - H) * lo) * (1 - flat) + (o.floor + .135 * z) * flat); for (const s of ['L', 'R']) o.knee(s, .12 * lo * (1 - flat) - .02 * flat, (.12 + PI / 2) * lo * (1 - flat) + .07 * flat + j, .08 * flat);
    o.spine(.25 * lo * (1 - flat) - .04 * flat); o.head(-.22 * flat + .2 * lo * (1 - flat), .85 * flat); both(o, s => o.hand(s, { off: [.36, .30 * flat - .35 * (1 - flat), .22 + .25 * (1 - flat)], palm: [0, -.1, 1], fingers: [-.15, 1, .1], pole: [1, -.4, -.3], hand: 'flat', k: (1 - c) * min(1, k * 2) })); if (c > 0) behind(o, c); o.mood({ frown: .5, blink: .35, sad: .3 });
  }, { ease: .15, out: .5 }],
  lead_by_arm: [0, (o) => { // walks somebody along by the upper arm. arg.p: that arm
    const p = o.arg?.p; if (!p) return; o.hand(o.side, { point: p, palm: [-.55, -.1, .8], fingers: [-.75, .1, -.5], pole: [.7, -1, -.4], hand: 'cup', via: 'grip' });
  }, { ease: .3 }],
  aim: [0, (o, t) => { // both hands on a pistol grip at eye height, arms almost straight
    o.spine(.10); o.head(.05); o.shoulders(.04); o.hips(0, -.035 * o.scale, 0); const sway = .004 * sin(t * 1.9);
    o.hand(o.side, { off: [-.29, .17 + sway, .92], palm: [-1, 0, -.04], fingers: [0, -.10, 1], pole: [.55, -1, 0], hand: 'shaft', via: 'grip' }); o.hand(o.other, { off: [-.26, .11 + sway, .87], palm: [-.85, .35, -.05], fingers: [-.25, -.05, 1], pole: [.6, -1, 0], hand: 'cup', via: 'grip' }); o.mood({ frown: .35 });
  }, { ease: .18, need: 'stun-gun' }],
  jump: [0, (o) => { const v = o.arg?.v ?? 1, k = smooth((v + 1) / 2), y = o.scale; o.knee('L', .30 + .55 * k, .55 + .50 * k); o.knee('R', .05 + .25 * k, .45 + .30 * k); o.spine(.10); both(o, (s, z) => o.hand(s, { off: [.34, -.35 + .45 * k, .30 * z * .6 + .12], palm: [-.8, -.4, 0], fingers: [.3, -.1 + .5 * k, .7], pole: [.6, -.6, -1], hand: 'loose', k: .85 })); }, { ease: .1 }],
  fall: [0, (o, t) => { const a = t * 7; o.knee('L', .55 + .12 * sin(a), .75); o.knee('R', .25 + .12 * cos(a), .85); o.spine(.12); both(o, (s, k) => o.hand(s, { off: [.62, .18 + .12 * sin(a + k), .18 + .10 * cos(a + k)], palm: [0, -1, .2], fingers: [.9, .15, .2], pole: [.3, -.8, -.7], hand: 'palm' })); o.mood({ open: .35, brows: .6 }); }, { ease: .25 }],
  land: [.55, (o, t) => { const k = pulse(t, -.10, .62) * (o.arg?.force ?? 1); o.hips(0, -.20 * k * o.scale, -.05 * k * o.scale); o.spine(.38 * k); o.head(-.18 * k); both(o, s => o.hand(s, { off: [.42, -.55, .28], palm: [0, -1, 0], fingers: [.5, -.2, .8], pole: [.7, -.4, -1], hand: 'palm', k: .8 * k })); }, { ease: .05 }],
  // Off a scooter and on again. arg.k: 1 in the saddle, 0 standing beside it. arg.x, z: the middle of the scooter from here (left, ahead), arg.s: 1
  // for its left side. The near foot goes to the ground first, then the body rises, and the other foot follows over the floor of the scooter.
  saddle: [0, (o) => { const a = o.arg || {}, k = max(0, min(1, a.k ?? 1)), S = a.s || 1, X = a.x || 0, Z = a.z || 0, G = o.floor, near = S > 0 ? 'L' : 'R', far = S > 0 ? 'R' : 'L', sit = smooth((k - .30) / .45), q = ['L', 'R'].map(s => o.turned(`Foot.${s}`)), stand = ['L', 'R'].map(s => o.joint(`Foot.${s}`).slice()), H = o.joint('UpperLeg.L');
    o.hips(0, (G + .862 - H[1]) * sit, (Z - .12 - H[2]) * sit, false); o.spine(.16 * sit + .5 * k * (1 - k)); o.head(-.10 * sit);
    const step = (s, u, out) => { const i = s === 'L' ? 0 : 1, side = s === 'L' ? 1 : -1, b = stand[i], peg = [X + side * .19, G + .393 + b[1] - G, Z + .30]; o.foot(s, [b[0] + (peg[0] - b[0]) * u + out * 4 * u * (1 - u), b[1] + (peg[1] - b[1]) * u + .12 * 4 * u * (1 - u), b[2] + (peg[2] - b[2]) * u], q[i], undefined, [side * .15, .2, 1]); };
    step(near, smooth((k - .72) / .28), S * .05); step(far, smooth((k - .08) / .5), 0);
    both(o, (s, c) => o.hand(s, { point: [X + c * .275, G + 1.022, Z + .358], palm: [0, -1, .15], fingers: [-.1, -.1, 1], pole: [.8, -.8, -.4], hand: 'shaft', via: 'grip', k: smooth((k - .35) / .3) })); }, { ease: .08 }],
  // arg.k: how far down somebody else says the fall is. On the way up they sit first, the hands behind them, and then stand (getUp).
  knocked_down: [0, (o, t) => {
    const w = o.w, off = o.off || 0, k = o.arg?.k ?? smooth(t / .75), flat = 1 - smooth((off - .04) / .41), legs = off && getUp(o, off, flat);
    o.w = w * flat;
    if (o.w < .002) return legs && legs(w);
    o.tilt(-1.5 * k); o.height((o.floor + .13 * o.scale) * k + o.joint('Hips')[1] * (1 - k));
    o.knee('L', .19 * k, .30 * k, .04); o.knee('R', .08 * k, .12 * k, .05);
    // Follow the lower heel through the fall, then let the planted feet
    // take over before the back rises. Clear a little room for the shoe.
    if (off < .1) {
      const h = o.floor + (.069 + .02 * sin(PI * k)) * o.scale - min(o.joint('Foot.L')[1], o.joint('Foot.R')[1]);
      if (h > 0) o.hips(0, h * (1 - smooth(off / .1)), 0, false);
    }
    if (!off) fallenArms(o, k);
    o.mood({ blink: k, open: .15 * k }); if (legs) legs(w);
  }, { ease: .1, out: .9 }],
  dragged: [0, (o, t) => { o.tilt(-.45, 0, 0, -.18 * o.scale); o.spine(.35); both(o, s => { o.hand(s, { off: [.28, .30 + .06 * sin(t * 8), .52], palm: [-.4, 0, .8], fingers: [.1, .9, .4], pole: [.8, -1, 0], hand: 'palm' }); o.knee(s, .5 + .2 * sin(t * 8 + (s === 'L' ? 0 : PI)), .6); }); o.mood({ open: .5, brows: .8, sad: .4 }); }],

  // ---- water and air
  tread: [0, (o, t) => { o.spine(.10); o.head(-.12); both(o, (s, k) => { const a = t * 3.2 + (k > 0 ? 0 : PI); o.knee(s, .75 + .30 * sin(a), 1.05 + .35 * cos(a), .16); o.hand(s, { off: [.55 + .20 * sin(t * 3.2), -.34, .42 + .14 * cos(t * 3.2)], palm: [-.3 * cos(t * 3.2), -1, .1], fingers: [.8, -.05, .6], pole: [.4, -1, -.5], hand: 'flat' }); }); }],
  breaststroke: [0, (o, t) => { const c = (t * .75) % 1, pull = smooth(c / .35) * (1 - smooth((c - .42) / .28)), glide = 1 - pull; prone(o, 1.32 - .22 * pull); o.head(-.55 - .35 * pull); both(o, s => { const leg = pulse(c, .38, .40); o.knee(s, .95 * leg + .05, 1.75 * leg + .08, .45 * pulse(c, .50, .30) + .05); o.hand(s, { off: [-.22 + .62 * pull, .80 - .62 * pull + .10, .20 * pull + .10], palm: [.25 * pull, -.4 * pull, 1], fingers: [.45 * pull, 1, .1], pole: [1, .1, -.3], hand: 'flat' }); }); }],
  crawl: [0, (o, t) => { const a = t * 4.4; prone(o, 1.45, .32 * sin(a)); o.head(-.32, .75 * max(0, sin(a - .5)) ** 2); both(o, (s, k) => { const x = a + (k > 0 ? 0 : PI), kick = .22 * sin(t * 15 + (k > 0 ? 0 : PI)); o.knee(s, kick, .12 + .16 * max(0, -kick * 4), .02); o.hand(s, { off: [.10 + .10 * max(0, -sin(x)), .86 * cos(x), .55 * sin(x)], palm: [-.1, -.35 * sin(x), 1 - .4 * max(0, -sin(x))], fingers: [-.05, cos(x) > -.2 ? 1 : -1, .55 * sin(x)], pole: [1, .15, sin(x) < 0 ? -1 : -.2], hand: 'flat' }); }); }],
  fly: [0, (o, t) => { prone(o, o.arg?.pitch ?? 1.35, 0); o.head(-.75); both(o, s => { o.knee(s, -.04, .10, .03); o.hand(s, { off: [.14, -1.12, -.02], palm: [-1, 0, 0], fingers: [.02, -1, 0], pole: [.5, 0, -1], hand: 'flat' }); }); }, { ease: .5 }],
  hover: [0, (o, t) => { both(o, (s, k) => { o.knee(s, .16 + .10 * (k > 0 ? 1 : 0), .30 + .15 * (k > 0 ? 1 : 0)); o.hand(s, { off: [.36, -.82, .10], palm: [-.1, -1, 0], fingers: [.75, -.25, .5], pole: [.6, 0, -1], hand: 'palm' }); }); }, { ease: .5 }],
  parachute: [0, (o, t) => { const k = .03 * sin(t * 1.3); o.head(.10); both(o, s => { o.knee(s, .32 + k, .40 - k, .07); o.hand(s, { off: [.06, .98, .16], palm: [0, 0, 1], fingers: [-.25, 1, .15], pole: [1, -.5, -.1], hand: 'shaft', via: 'grip' }); }); }, { ease: .5 }],
};
// helpers for the recipes above
const GRASP = { // palm, fingers, shape of the hand, what touches, elbow
  pole: [[-1, 0, -.10], [-.10, .06, 1], 'shaft', 'grip', [.45, -1, -.35]], handle: [[-1, 0, .1], [.02, -1, .05], 'bag', 'grip', [.5, -.3, -1]], hand: [[-.6, 0, -.8], [.1, -1, .1], 'cup', 'palm', [.6, -.3, -1]],
  cup: [[-1, .05, 0], [-.18, .10, 1], 'cup', 'grip', [.45, -1, -.35]], reach: [[-.75, -.45, 0], [-.05, .08, 1], 'cup', 'palm', [.6, -1, -.2]], card: [[-.55, -.75, -.1], [-.08, -.05, 1], 'pinch', 'index', [.7, -1, -.2]],
  cigarette: [[-.45, .1, -.8], [-.45, .75, .25], 'cigarette', 'index', [.6, -1, -.1]],
};
// both wrists crossed behind the waist, as handcuffs hold them
function behind(o, k = 1) { both(o, (s, z) => o.hand(s, { off: [-.31, -.70 + z * .025, -.33], palm: [.15, 0, -1], fingers: [-.80, -.55, -.10], pole: [1, -.1, -.9], hand: 'loose', via: 'wrist', k })); }
// a sitting clip has the hips on the seat already; bodies put on a seat by their own scene start from a standing one
const onSeat = o => o.joint('Hips')[1] - o.floor < .8 * o.leg;
function crouch(o, down_, lean) { o.hips(0, -down_ * .62 * o.leg, -.10 * down_ * o.scale); o.spine(lean); o.head(-.25 * lean); }
// both knees on the ground, thighs leaning back by `sit`, shins flat behind
function kneel(o, sit = .4) { const h = o.joint('Hips')[1], a = o.joint('UpperLeg.L'), b = o.joint('LowerLeg.L'), len = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); o.height(o.floor + .055 * o.scale + len * cos(sit) + h - a[1]); for (const s of ['L', 'R']) o.knee(s, sit, sit + PI / 2, .10); }
function fallenArms(o, k) {
  both(o, s => o.hand(s, { off: [.63, -.55, -.16], palm: [.41, .29, .89], fingers: [.7, -.65, 0], pole: [1, 0, -.27], hand: 'loose', k }));
}
// From lying on the back to standing. off: 0 to 1, flat: how much of the lying is left. The back comes up while the legs still lie, then the
// feet slide in along the ground, and only when they stand under the knees does the body rise over them. Returns what sets the legs, last of all.
function getUp(o, off, flat) {
  const S = o.scale, k = 1 - smooth((off - .41) / .59), H = o.joint('Hips')[1], pull = smooth((off - .08) / .42);
  const stand = SIDES.map(s => [o.joint(`Foot.${s}`).slice(), o.turned(`Foot.${s}`)]);
  // Roll forward onto the hands just before the hips leave the ground.
  const rock = smooth((off - .32) / .68);
  o.hips(0, (o.floor + .065 * S - H) * k, -.34 * S * k * (1 - flat), false);
  o.spine((-.64 * k + 3.1 * rock * (1 - rock)) * (1 - flat)); o.head(.30 * k * (1 - flat));
  return w => {
    o.w = w;
    // Turn the open palms down and plant them behind the hips. Interpolate
    // from the fallen reach in the new chest frame so neither arm snaps.
    const b = smooth((off - .035) / .37), t = 1 - b, angle = PI * (.15 * t + b);
    // As the torso moves over the feet, let the hands leave before
    // either elbow has to straighten all the way.
    const lift = smooth((off - .35) / .16), press = smooth((.8 - off) / .4);
    if (press) both(o, (s, q) => {
      const p = o.joint(`UpperArm.${s}`), d = o.along('Chest', [q * .63, -.55, -.16]);
      const ground = o.floor + .002 * S, behind = -.31 * S;
      const x = t * (p[0] + o.arm * d[0]) + b * q * .265 * S;
      const y = t * (p[1] + o.arm * d[1]) + b * (ground + lift * max(0, p[1] - .875 * o.arm - ground)) + .16 * S * b * t;
      const z = t * (p[2] + o.arm * d[2]) + b * (behind + lift * max(0, p[2] - .086 * o.arm - behind));
      o.hand(s, { point: [x, y, z], palm: [.9 * sin(angle) - .1 * b, cos(angle), -.23 * t], fingers: [.7 - .26 * b, -.05 + .29 * b * (1 - lift) - .4 * (1 - k), .69],
        pole: [1 - 1.06 * b, 0, -.27 * t - b], hand: 'flat', k: press });
    });
    const e = w * smooth(off / .08), up = 1.46 * (1 - smooth((off - .18) / .27)) / 2, c = cos(up), n = -sin(up); // toes up while the heels lie on the ground
    SIDES.forEach((s, i) => { const hip = o.joint(`UpperLeg.${s}`), [p, [x, y, z, r]] = stand[i], q = i ? -1 : 1, u = i ? smooth((off - .12) / .42) : pull, out = hip[2] + .965 * o.leg;
      o.foot(s, [hip[0] + q * .04 * S + (p[0] - hip[0] - q * .04 * S) * u, p[1] + .03 * S * (1 - u) * u * 4, out + (p[2] - out) * u], [c * x + n * r, c * y - n * z, c * z + n * y, c * r - n * x], e, [q * .12, 1, .5]); }); };
}
const SIDES = ['L', 'R'];
function prone(o, pitch, roll = 0) { o.tilt(pitch, 0, roll, 0); }
const down = o => { const f = o.joint('Foot.R'), g = o.joint('Foot.L'), k = o.side === 'L' ? 1 : -1; return [k * .16 * o.scale, o.floor + .05, max(f[2], g[2]) + .28 * o.scale]; };
const tie = (o, k, t) => { const f = o.joint(`Foot.${o.side}`); return [f[0] + k * (.022 + .018 * abs(sin(t * 5))), f[1] + .055 * o.scale, f[2] + .085 * o.scale]; };

export const GESTURES = Object.fromEntries(Object.entries(LIST).map(([name, [seconds, run, extra = {}]]) => [name, { name, seconds, run, ease: extra.ease ?? .35, out: extra.out, need: extra.need || null }]));
export const gesture = name => GESTURES[name] || null;

// Which of today's movements became what: clips of motion.bin, or a gesture. tests/people-gestures.mjs keeps this complete.
export const FROM = {
  clip: { idle: 'stand', walk: 'walkClip()', run: 'jog, run, sprint', interact: 'reach', death: 'knocked_down', punchL: 'punch', punchR: 'punch', hit: 'hit', wave: 'wave', jump: 'jump', fall: 'fall', land: 'land', kick: 'kick', knocked: 'knocked_down', dragged: 'dragged' },
  idle: { cold_step: 'cold_step', phone: 'phone', shade: 'shade', sleeve: 'sleeve', breathe: 'breathe', watch: 'watch', scratch: 'scratch', stretch: 'stretch', look: 'look', neck: 'neck', rub: 'rub', warm: 'warm', yawn: 'yawn', cough: 'cough', hips: 'hips', bounce: 'bounce', shrug: 'shrug' },
};

// Keeps the gestures of one person: starts and ends them softly. step() returns what poser.apply() wants.
// Clips of people with their hands in the pockets. The recording only knows hands near the hips.
export const inPockets = clip => clip === 'pocket' || clip === 'standPocket';

export function createActor() {
  const on = [];
  return {
    // mute(key): gestures laid aside for as long as somebody else leads this body (npc/anybody.js). They come back afterwards.
    mute: null,
    end(key) { for (const a of on) if (a.key === key) a.ending = true; },
    // needs(): the props to hold, for createProps().attach(person).hold(). options: { side: 'L' | 'R', arg, weight, seconds }. Starting the same gesture again keeps it going; with a `key` of its own it can run twice, one in each hand. need, colour, fold, wide, to: what is held instead of the usual thing, and how.
    start(name, options = {}) {
      const g = GESTURES[name]; if (!g) return null;
      let a = on.find(x => x.g === g && !x.ending && x.key === options.key);
      if (a) return Object.assign(a, options);
      const bed = name === 'on_stretcher';
      let t = 0, k = 0, lower;
      if (bed || name === 'knocked_down') {
        // The two clips both turn the whole body onto its back. A
        // change of support replaces the old one, even during its fade.
        const i = on.findIndex(x => x.key === options.key && (x.g.name === 'knocked_down' || x.g.name === 'on_stretcher'));
        if (i >= 0) {
          const prev = on.splice(i, 1)[0];
          const carried = prev.g.name === 'on_stretcher' ? min(TRANSFER, prev.t) : max(0, (prev.lower || 0) - prev.t);
          k = 1; t = bed ? carried : .75;
          if (!bed && carried) lower = t + carried;
        } else if (bed) { k = 1; t = 1; }
      }
      on.push(a = { g, t, k, side: 'R', weight: 1, ...options });
      if (lower) a.lower = lower;
      return a;
    },
    stop(name) { for (const a of on) if (!name || a.g.name === name) a.ending = true; },
    playing: name => on.some(a => a.g.name === name && !a.ending),
    active: () => on.map(a => ({ name: a.g.name, side: a.side, arg: a.arg, ending: a.ending, t: a.t, need: a.need })),
    needs() { return on.filter(a => (a.need || a.g.need) && !a.released && !this.mute?.(a.key)).map(a => ({ name: a.need || a.g.need, side: a.side, colour: a.colour, fold: a.fold, wide: a.wide, to: a.to })); },
    // Baked poses only need the gesture clock, not a list of joint overrides.
    get busy() { return on.length > 0; },
    advance(dt) {
      for (let i = on.length - 1; i >= 0; i--) { const a = on[i], len = a.seconds ?? a.g.seconds; a.t += dt; if (len && a.t > len - a.g.ease) a.ending = true; a.k = Math.max(0, Math.min(1, a.k + (a.ending || this.mute?.(a.key) ? -dt / (a.out ?? a.g.out ?? a.g.ease) : dt / a.g.ease))); if (a.ending && !a.k) on.splice(i, 1); }
    },
    step(dt) {
      this.advance(dt);
      // A ride can fit the same gesture to its moving equipment while the local feature is active.
      return on.map(a => {
        // Lower the arms from their actual position if a lift is called off.
        const lower = a.lower > a.t && !a.ending;
        return { name: a.g.name, run: lower ? GESTURES.on_stretcher.run : typeof a.arg?.poseRide === 'function' ? a.arg.poseRide : a.g.run,
          t: lower ? a.lower - a.t : a.t, u: a.g.seconds ? min(1, a.t / a.g.seconds) : 0,
          w: (a.ending && a.g.out ? 1 : smooth(a.k)) * a.weight, off: a.ending && a.g.out ? 1 - a.k : 0, side: a.side, arg: a.arg };
      });
    },
  };
}
// One gesture at one moment, for pictures and tests.
export const at = (name, t, options = {}) => ({ ...GESTURES[name], t, u: GESTURES[name].seconds ? t / GESTURES[name].seconds : 0, w: 1, side: 'R', ...options });
