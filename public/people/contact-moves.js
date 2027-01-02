// What bodies do when they meet something: another body, a wall, a button, a bar. Same recipes as gestures.js, for citizens and
// for the player. arg.k is how far a movement that somebody else times has gone, 0 to 1. Points are in the person's own space.
// public/interact/contact.js and hands.js time them. How far a body gives way is an estimate, made to look right in pictures.
import { GESTURES } from './gestures.js';
import { smooth, clamp } from './poser.js';
import './fight-moves.js';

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

const PLAIN = GESTURES.pick_up.run;
const LIST = {
  // A knock against the body. arg.x, z: which way it pushes (x to the person's left, z ahead), arg.hard 0..1, arg.guard: a hand
  // comes up between the two. The chest goes first, the head comes after it, and the arms find the balance again.
  bumped: [(o, t) => {
    const a = o.arg || {}, h = a.hard ?? .4, k = (1 - exp(-t / .045)) * exp(-max(0, t - .06) / (.20 + .22 * h)), late = (1 - exp(-t / .12)) * exp(-max(0, t - .16) / .26), x = a.x || 0, z = a.z || 0;
    o.hips(-.03 * x * k * o.scale, -(.02 + .07 * h) * k * o.scale, -.04 * z * k * o.scale);
    o.spine((.16 + .50 * h) * z * k, -(.22 + .30 * h) * x * k, -(.10 + .26 * h) * x * k);
    o.head(-(.22 + .3 * h) * z * k + .16 * h * z * late, .18 * x * late, .2 * x * k);
    const fling = k * clamp(h * 1.5 - .15, 0, 1);
    if (fling > .02) both((s, q) => {
      if (a.none || a.one && s !== o.side) return;
      const out = x * q > 0 ? .6 : 1; o.hand(s, { off: [.30 * out + .10, -.50 + .32 * h, .34 - .20 * z], palm: [-.4, -.8, .2], fingers: [.55, .1, .8], pole: [.7, -.7, -.5], hand: 'palm', k: fling });
    });
    if (a.guard) o.hand(a.guard, { off: [-.16, -.26, .50], palm: AHEAD, fingers: [-.25, .9, .1], pole: [.8, -.9, -.1], hand: 'palm', k: min(1, k * 1.6) });
    o.mood({ brows: .7 * k, open: .35 * h * k, blink: .7 * k * (t < .16 ? 1 : 0) });
  }, .05],
  // Knocked off the feet. arg.k: 0 standing, 1 on the ground. arg.front: falls on hands and knees, otherwise on the seat.
  tumble: [(o, t) => {
    const a = o.arg || {}, k = smooth(clamp(a.k ?? 1, 0, 1)), S = o.scale, H = o.joint('Hips')[1], g = o.floor, up = a.rise ? 1 : 0;
    const r = a.offer, reach = r?.k > 0 ? smooth(min(1, r.k)) : 0;
    const X = reach && r.x / .46, Z = reach && r.z / .46;
    const angle = reach && atan2(abs(X), Z);
    const twist = reach && (r.side === 'L' ? reach : -reach) * min(.72, angle);
    const slide = (.5 + .5 * k) * reach;
    // Guide each palm to one target. Blending two independently
    // solved arms can send the elbow across the chest.
    const floor = smooth(k) * (1 - reach);
    const support = (s, q) => {
      const h = reach && r.side === s ? reach : 0;
      const weight = min(1, floor * (1 + 2.5 * reach) + 3.5 * h);
      if (!weight) return;
      const shoulder = o.joint('UpperArm.' + s), free = 1 - floor - h;
      const bump = h * (1 - h);
      const turn = h * min(2.5, angle), left = sin(turn), ahead = cos(turn);
      const x = free * (shoulder[0] + q * .07 * S) + floor * q * (a.front ? .22 : .275) * S + (h ? h * r.x / r.width : 0) + .34 * q * bump * S;
      const y = free * (shoulder[1] - .91 * o.arm) + floor * (g - .003 * S) + (h ? h * r.y / r.height : 0) + .12 * bump * S;
      const z = free * (shoulder[2] + .08 * S) + floor * (a.front ? .84 : -.45) * S + (h ? h * r.z / r.width : 0);
      // Transport an outward elbow from an arm hanging down to the
      // line of the reach. A fixed pole can line up with the hand
      // when it passes under the shoulder, flipping the elbow.
      const dx = x - shoulder[0], dy = y - shoulder[1], dz = z - shoulder[2];
      const span = max(.03, hypot(dx, dy, dz) - dy);
      const arc = .34 + turn * .77;
      const out = q * cos(arc), back = -sin(arc);
      const bend = (out * dx + back * dz) / span;
      const pole = o.along('Chest', [out - bend * dx, span * bend, back - bend * dz], -1);
      pole[0] *= q;
      o.hand(s, { point: [x, y, z], palm: [(-.85 + .75 * floor) * ahead, -.3 - .7 * floor, .85 * left],
        fingers: [.37 * floor + left, -.79 * free + .18 * floor + .25 * h, ahead * (1 - .52 * free)],
        pole, via: 'grip', hand: h > .5 ? 'shaft' : 'flat', k: weight });
    };
    const feet = ['L', 'R'].map(s => [o.joint('Foot.' + s).slice(), o.turned('Foot.' + s)]);
    // When the knees come down, pivot at the toes instead of
    // folding the shins over flat shoes. The offsets are estimates.
    const curl = a.front ? .82 * floor : 0;
    const h = sin(curl / 2), c = cos(curl / 2);
    const lift = 2 * h * (.178 * c - .086 * h) * S;
    const roll = 2 * h * (.178 * h + .086 * c) * S;
    // Bring the pelvis over the feet when reaching forwards, or the
    // knees will be pushed through the ground before the hand arrives.
    if (a.front) {
      const z = o.joint('Hips')[2];
      o.tilt((1.45 * (1 - reach) + .25 * Z * reach) * k);
      o.hips(.08 * X * slide * S, (g + (.414 + .06 * Z * reach) * S - H) * k + H - o.joint('Hips')[1], (.17 - .12 * reach + .084 * Z * reach) * S * k + .9 * roll + z - o.joint('Hips')[2], false);
      o.spine(.19 * k + .25 * max(0, Z) * reach, twist); o.head(-.42 * k + .32 * reach);
    } else {
      o.hips(.08 * X * slide * S, (g + (.074 + (.16 + .09 * max(0, Z)) * reach) * S - H) * k, (-.42 + .39 * reach + .03 * Z * reach) * S * k, false);
      o.spine((-.62 * k + .85 * up * k * (1 - k) * 4) * (1 - reach) + .66 * max(0, Z) * reach, twist); o.head(.30 * k - .23 * reach);
    }
    both((s, q) => {
      const [p, rot] = feet[q > 0 ? 0 : 1];
      if (curl) {
        p[1] += lift; p[2] += roll;
        const [x, y, z, w] = rot;
        rot[0] = c * x + h * w; rot[1] = c * y - h * z;
        rot[2] = c * z + h * y; rot[3] = c * w - h * x;
      }
      o.foot(s, p, rot, 1, a.front ? [q * .13, 0, 1] : [q * .16, 1, .7]);
      support(s, q);
    });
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
  // Down to something on the ground: one knee deep, the back bent, one hand (arg.two: both) on it. arg.k: 1 is down there.
  pick_up: [(o, t) => {
    const a = o.arg || {}, p = a.point; if (!p) return PLAIN(o, t); /* nothing in particular: the plain one of gestures.js */ const k = smooth(clamp(a.k ?? 1, 0, 1)), r = a.wide || .04; if (a.got) LIST[a.hold || 'carry_thing'][0](o); towards(o, [p[0], p[1] + r, p[2]], k);
    if (a.two) both((s, q) => o.hand(s, { point: [p[0] + q * r, p[1], p[2]], palm: [-1, -.1, 0], fingers: [0, -.6, .8], pole: [.9, -.6, -.3], hand: 'palm', via: 'palm', k }));
    else { o.hand(o.side, { point: [p[0], p[1] + r, p[2]], palm: [-.2, -1, 0], fingers: [-.1, -.4, .9], pole: [.7, -.8, -.3], hand: 'cup', via: 'grip', k }); o.hand(o.other, { at: 'knee', off: [0, .06, .03], palm: [0, -.8, -.6], fingers: [-.2, -.7, .5], pole: [1, -.2, -.2], hand: 'rest', k }); }
  }, .1],
  // Something small in the hand, or a ball (arg.two) before the belly
  carry_thing: [(o) => {
    const a = o.arg || {}; if (a.two) both((s, q) => o.hand(s, { off: [-.10 + (.09 - (a.wide || .1)) * -.4, -.44, .34], palm: [-1, .15, 0], fingers: [-.1, -.1, 1], pole: [.8, -.8, -.5], hand: 'palm', via: 'palm' }));
    else o.hand(o.side, { off: [.02, -.42, .30], palm: [-.95, 0, -.1], fingers: [-.15, .05, 1], pole: [.5, -1, -.5], hand: 'cup', via: 'grip' });
  }, .2],
  // A box on both hands before the belly, the back leaning away from its weight. arg.wide: half its width, arg.deep: its depth
  carry_box: [(o) => {
    const a = o.arg || {}, S = o.scale, H = o.joint('Hips'); o.spine(-.07); const y = H[1] + .05 * S, z = H[2] + .15 * S + (a.deep || .38) / 2, x = min(a.wide || .25, .30 * S) - .03;
    both((s, q) => o.hand(s, { point: [q * x, y, z], palm: [-.45, .9, 0], fingers: [-.25, .05, 1], pole: [.75, -.7, -.6], hand: 'palm', via: 'palm' }));
  }, .2],
  // A bag by its handles, the arm hanging with the weight
  carry_bag: [(o) => { o.hand(o.side, { off: [.10, -.96, .06], palm: [-1, 0, 0], fingers: [0, -1, .15], pole: [.3, -.2, -1], hand: 'shaft', via: 'grip', k: .92 }); }, .2],
  // A kick with the instep, .26 s after it begins: the leg goes back, through and up, the other arm swings against it
  kick_ball: [(o, t) => {
    const hard = o.arg?.hard ?? .6, e = (a, b) => smooth(clamp((t - a) / (b - a), 0, 1)), back = e(0, .15) * (1 - e(.15, .25)), go = e(.15, .27), up = e(.25, .40), end = 1 - e(.44, .72), k = o.side === 'R' ? 1 : -1;
    o.hips(0, -.035 * e(0, .15) * end * o.scale, 0); o.spine((.06 * back + .10 * go) * hard * end, k * (.25 * back - .30 * go) * hard * end); o.head(.22 * (1 - up) * end);
    o.knee(o.side, (-(.35 + .45 * hard) * back + .30 * go + (.25 + .70 * hard) * up) * end, ((.9 + .5 * hard) * back + .18 * go * (1 - up)) * end);
    o.hand(o.other, { off: [.35, -.50 + .1 * go, -.25 + .65 * go], palm: [-.5, -.8, 0], fingers: [.2, -.1, 1], pole: [.8, -.6, -.6], hand: 'loose', k: .8 * hard * e(0, .15) * end });
    o.hand(o.side, { off: [.40, -.50, .30 - .60 * go], palm: [-.5, -.8, 0], fingers: [.3, -.3, .9], pole: [.8, -.6, -.6], hand: 'loose', k: .7 * hard * e(0, .15) * end });
  }, .06],
  // Thrown: back, then forward and up, let go at .34 s. arg.two: pushed from the chest over the head, off the toes
  toss: [(o, t) => {
    const a = o.arg || {}, back = smooth(clamp(t / .2, 0, 1)) * (1 - smooth(clamp((t - .2) / .14, 0, 1))), go = smooth(clamp((t - .2) / .16, 0, 1)) * (1 - smooth(clamp((t - .5) / .35, 0, 1)));
    if (a.two) { o.hips(0, (-.12 * back + .03 * go) * o.scale, 0); o.spine(.12 * back - .06 * go); o.head(-.16 * (back + go)); both(s => o.hand(s, { off: [-.08, -.16 * back + .44 * go - .10, .34 + .16 * go], palm: [-.7, .2, .7 * go], fingers: [-.1, 1, .3], pole: [.9, -.8, 0], hand: 'palm', via: 'palm', k: max(back, go, t < .5 ? 1 : 0) })); return; }
    const swing = o.side === 'R' ? 1 : -1; o.spine(-.10 * back + .24 * go, -swing * (.38 * back - .30 * go)); o.head(-.05 * back, swing * .3 * back);          // over the shoulder: the elbow leads, the hand comes after it
    o.hand(o.side, { off: [.42 * back - .10 * go, .30 * back + .34 * go, -.12 * back + .88 * go], palm: [-.2, .3 * back - .7 * go, .9], fingers: [-.1, .9 - .5 * go, -.3 * back + .8 * go], pole: [.9, -.35, -.5 * back], hand: go > .5 ? 'palm' : 'cup', via: 'grip', k: max(back, go, t < .5 ? 1 : 0) });
  }, .05],
  // On a slanting bench, the shins under its bar. arg.k: 0 beside it, 1 on it. arg.up: 0 lying back, 1 up. arg.point: where the seat
  // goes, arg.bar: under the bar, between the ankles. arg.rise: how steep the boards are, radians
  sit_up: [(o) => {
    const a = o.arg || {}, k = clamp(a.k ?? 1, 0, 1), up = smooth(clamp(a.up ?? 1, 0, 1)), on = smooth(clamp(k * 1.7, 0, 1)), in_ = smooth(clamp(k * 1.7 - .7, 0, 1)), S = o.scale; if (!a.point || !a.bar) return;
    const feet = ['L', 'R'].map(s => o.joint(`Foot.${s}`).slice()), flat = ['L', 'R'].map(s => o.turned(`Foot.${s}`)), H = o.joint('Hips'), lie = PI / 2 + (a.rise ?? .28), back = (.12 + (lie - .12) * (1 - up)) * in_, curl = 4 * up * (1 - up);
    o.hips((a.point[0] - H[0]) * on, (a.point[1] + (.115 + .02 * (1 - up)) * S - H[1]) * on, (a.point[2] - H[2]) * on, false); const h = o.joint('Hips').slice(); o.tilt(-back); const g = o.joint('Hips'); o.hips(h[0] - g[0], h[1] - g[1], h[2] - g[2], false);
    o.spine(.55 * up * in_ + .5 * curl * in_); o.head((.10 + .3 * curl) * in_);
    both((s, q) => { const f = feet[q > 0 ? 0 : 1], w = smooth(clamp(k * 1.5 - .2 - (q > 0 ? .3 : 0), 0, 1)), y = 4 * w * (1 - w) * .16; o.foot(s, [f[0] + (a.bar[0] + q * .10 * S - f[0]) * w, f[1] + (a.bar[1] - f[1]) * w + y, f[2] + (a.bar[2] - f[2]) * w], flat[q > 0 ? 0 : 1], undefined, [q * .15, 1, .35]); });
    both(s => o.hand(s, { off: [-.02, .30, .06], palm: [-.7, 0, -.4], fingers: [-.5, .5, -.6], pole: [1, .1, .5], hand: 'flat', k: in_ })); o.mood({ frown: .7 * curl * in_, open: .25 * up * in_, blink: .4 * curl * in_ });
  }, .12],
  // Bent over a drinking tap. arg.point: the button, arg.tap: where the water comes out.
  drink_tap: [(o, t) => {
    const a = o.arg || {}, k = smooth(clamp(a.k ?? 1, 0, 1)); if (!a.point || !a.tap) return;
    for (let i = 0; i < 3; i++) { const m = o.spot('mouth'), w = .5; o.hips(0, clamp((a.tap[1] + .035 - m[1]) * .22, -.12, .02) * k * w, clamp((a.tap[2] - .03 - m[2]) * .4, -.18, .12) * k * w); o.spine(clamp((m[1] - a.tap[1] - .035) * 1.7, -.2, .75) * k * w); }
    o.head(-.10 * k); o.hand(o.side, { point: a.point, palm: [-.2, -.2, 1], fingers: [-.3, .2, 1], pole: [.8, -.6, -.4], hand: 'thumb', via: 'thumb', k }); o.hand(o.other, { at: 'knee', off: [0, .06, .03], palm: [0, -.6, -.8], fingers: [-.3, -.8, .3], pole: [1, -.2, -.2], hand: 'rest', k });
    o.mood({ round: .5 * k, open: .12 * k * (.5 + .5 * sin(t * 9)), blink: .3 * k });
  }, .1],
  // Over a wall or a railing: arg.u from 0 to 1 is the way, arg.over how much of it is above the thing. arg.hand and arg.other: spots on
  // its top, arg.rim: its height. The hand on arg side carries the body, the legs go over it on the other side, the outer one first.
  vault: [(o) => {
    const a = o.arg || {}, u = a.u || 0, q = o.side === 'L' ? 1 : -1, w = smooth(clamp((a.over || 0) * 1.25 - .12, 0, 1)), rim = a.rim?.[1]; if (rim == null) return;
    const grip = smooth(u / .14) * (1 - smooth((u - .60) / .16)), down = smooth((u - .80) / .1) * (1 - smooth((u - .92) / .08)), up = smooth(u / .12) * (1 - smooth((u - .12) / .14));
    if (up + down > .01) o.hips(0, -(.09 * up + .13 * down) * o.scale, 0);
    o.tilt(.14 * w, 0, -.46 * q * w); o.spine(.34 * w + .16 * up + .20 * down, -.18 * q * w, .20 * q * w); o.head(-.30 * w, .1 * q * w, .20 * q * w);
    if (w > .01) for (const s of 'LR') { const outer = (s === 'L' ? 1 : -1) !== q, z = -.34 + 1.0 * clamp((u - .16) / .66, 0, 1) + (outer ? .14 : -.08); o.foot(s, [-q * (outer ? .50 : .32) * o.scale, rim + (outer ? .20 : .13) * o.scale, z * o.scale], null, w, [-q * .55, .7, .6]); }
    if (grip > .01) o.hand(o.side, { point: a.hand, palm: [0, -1, 0], fingers: [.35, 0, 1], pole: [.8, .1, -.6], hand: 'palm', k: grip });
    const free = a.two ? smooth(u / .16) * (1 - smooth((u - .34) / .14)) : 0; if (free > .01) o.hand(o.other, { point: a.other, palm: [0, -1, 0], fingers: [.2, 0, 1], pole: [.8, .1, -.6], hand: 'palm', k: free });
    const fly = w * (1 - free); if (fly > .01) o.hand(o.other, { off: [.62, -.12, .25], palm: [0, -1, .2], fingers: [.8, .1, .5], pole: [.4, -.9, -.4], hand: 'palm', k: fly * .85 }); o.mood({ frown: .35 * w });
  }, .06],
  // Up onto something and to stand there: arg.u from 0 to 1. Both hands on it, a push, the far foot up beside them, then the near one,
  // and up on the legs. arg.hand, arg.other: spots for the hands, arg.step, arg.trail: for the feet, lead0, trail0: where they stood,
  // near: the ground right beside it, where the near foot goes first.
  climb_on: [(o) => {
    const a = o.arg || {}, u = a.u || 0, S = o.scale; if (!a.rim) return; const q = o.side === 'L' ? 1 : -1, high = a.high || 0, ankle = .09 * S;
    const lead = smooth((u - .24) / .28), trail = smooth((u - .50 + .07 * high) / .29), close = smooth((u - .03) / .20), free = 1 - (a.low || 0), grip = free * smooth(u / .16) * (1 - smooth((u - .56) / .16)), bent = (.35 + .65 * free) * smooth(u / .18) * (1 - smooth((u - .62) / .34)), dip = smooth(u / .13) * (1 - smooth((u - .15) / .12));
    o.hips(0, -(.07 * dip + .20 * smooth((u - .48) / .12) * (1 - smooth((u - .66) / .3))) * S, -.05 * bent * S); o.spine((.42 + .30 * high) * bent, -.10 * q * bent * (1 - trail), 0); o.head(-(.30 + .18 * high) * bent);
    const step = (s, from, to, k, lift) => { if (!from || !to) return; const w = 4 * k * (1 - k); o.foot(s, [from[0] + (to[0] - from[0]) * k + (s === 'L' ? 1 : -1) * .07 * w * S, from[1] + (to[1] - from[1]) * smooth(k * 1.35) + ankle + lift * w, from[2] + (to[2] - from[2]) * smooth(k * 1.6 - .6)], null, 1 - smooth((u - .92) / .08), [(s === 'L' ? 1 : -1) * .35, .15, 1]); };
    step(o.other, a.lead0, a.step, lead, .10 * S); if (trail > 0 || !a.near) step(o.side, a.near || a.trail0, a.trail, trail, .10 * S); else step(o.side, a.trail0, a.near, close, .05);
    if (grip > .01) { o.hand(o.side, { point: a.hand, palm: [0, -1, 0], fingers: [.25, 0, 1], pole: [.8, .1, -.6], hand: 'palm', k: grip }); o.hand(o.other, { point: a.other, palm: [0, -1, 0], fingers: [.25, 0, 1], pole: [.8, .1, -.6], hand: 'palm', k: grip * (.25 + .75 * smooth(high * 3)) * (1 - .8 * smooth((u - .3) / .1)) }); }
    const wide = smooth((u - .60) / .15) * (1 - smooth((u - .86) / .14)); if (wide > .01) both(s => o.hand(s, { off: [.40, -.42, .20], palm: [0, -1, .1], fingers: [.7, -.2, .6], pole: [.6, -.7, -.5], hand: 'palm', k: wide * (.35 + .35 * free) })); o.mood({ frown: .4 * bent });
  }, .06],
  // Standing on something that moves under the feet, a car roof: knees soft, feet apart, arms out. arg.k: how much, arg.ahead, arg.left:
  // how hard it pulls the person that way in m/s2; the body leans into it.
  balance: [(o, t) => {
    const a = o.arg || {}, k = clamp(a.k ?? 1, 0, 1), S = o.scale, f = clamp((a.ahead || 0) / 9.8, -.45, .45), l = clamp((a.left || 0) / 9.8, -.45, .45), sway = (.018 * sin(t * 2.3) + .012 * sin(t * 5.1 + 1)) * k, ankle = .09 * S;
    // arg.walk: along the top of a wall. The legs walk by themselves, the arms and the back keep the balance
    if (a.walk) { o.spine(.05 * k, 0, -sway * 5); o.head(.22 * k); both((s, q) => o.hand(s, { off: [.46 + .05 * sin(t * 1.9 + q), -.24 + .10 * sin(t * 1.5 + q * 1.3), .10], palm: [0, -1, .1], fingers: [.85, -.1, .45], pole: [.5, -.8, -.5], hand: 'palm', k: .95 * k })); return; }
    o.hips((.10 * l + sway) * S, -(.09 * k + .12 * hypot(f, l)) * S, (.10 * f - .03 * k) * S); o.spine(.16 * k + .55 * f, 0, -(.45 * l + sway * 1.5)); o.head(-.12 * k - .35 * f, 0, .3 * l);
    both((s, q) => { o.foot(s, [q * (.09 + .11 * k) * S, ankle, (q > 0 ? .13 : -.13) * k * S], null, k, [q * .45, .1, 1]); o.hand(s, { off: [.40 + .10 * sin(t * 2.3 + q), -.34 + .25 * hypot(f, l) + .05 * sin(t * 3.1 + q * 2), .16 - .25 * f], palm: [0, -1, .1], fingers: [.75, -.1, .55], pole: [.5, -.8, -.5], hand: 'palm', k: .85 * k }); });
  }, .25],
  // On a bar: arg.L, arg.R where the hands are, arg.k from hanging to the chin above it
  pull_up: [(o, t) => {
    const a = o.arg || {}, k = smooth(clamp(a.k ?? 0, 0, 1)); if (!a.L) return; const neck = o.joint('UpperArm.L')[1] - o.joint('Hips')[1];
    o.height(a.L[1] - o.arm * .97 - neck + o.arm * .80 * k); o.spine(-.10 * k); o.head(-.22 * k); both((s, q) => { o.knee(s, .30 + .20 * k + .04 * q, .85 + .25 * k); o.hand(s, { point: a[s], palm: [0, .1, 1], fingers: [-.05, 1, .1], pole: [1, -.6, -.1], hand: 'shaft', via: 'grip' }); }); o.mood({ frown: .7 * k, blink: .3 * k });
  }, .25],
  // Seated under the closed shoulder bars of a ride
  // One hand on the rail at their side, on a stair: arg.point is the top of the bar there, arg.rise how steep it runs the way they go.
  // The palm lies on it and the fingers go round its far side. With arg.both they stand at it and look over: both hands on the bar, a little weight on the arms.
  hold_rail: [(o, t) => {
    const a = o.arg || {}, r = a.rise || 0; if (a.both) {
      if (!a.L || !a.R) return; o.spine(.07 + .012 * sin(t * .9)); o.head(.04); both(s => o.hand(s, { point: a[s], palm: [0, -1, .12], fingers: [-.22, -.12, 1], pole: [.9, -.7, -.5], hand: 'shaft', via: 'grip' })); return;
    }
    if (!a.point) return; o.spine(r < 0 ? .03 : .05); o.hand(o.side, { point: a.point, palm: [.12, -1, r * .9], fingers: [.55, r * .8 - .1, .85], pole: [.55, -.6, -1], hand: 'shaft', via: 'grip' });
  }, .22],
  hold_bars: [(o) => { o.spine(-.14); o.head(.05); both((s, q) => { const S = o.joint('UpperArm.' + s); o.hand(s, { point: [.2 * q, S[1] - .13, .37], palm: [-.35, -.1, 1], fingers: [-.5, .8, .3], pole: [.9, -1, -.2], hand: 'shaft', via: 'grip' }); }); }, .3],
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
