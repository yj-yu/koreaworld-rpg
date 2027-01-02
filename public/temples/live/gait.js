// How a monk of the mesh stands, walks and works: turns of the few stiff parts of figures.js. No allocation; monks.js says how often.
import { SEAT } from '../pieces/yard.js';
import { ARM, FORE, HIP, LEG, LOWER, SHOULDER, SIDE, TOOL, UPPER, size } from './figures.js';

const { abs, cos, exp, max, min, sin } = Math;
const [STRIDE, NARROW] = [.36, .2]; // of the legs, in trousers and under the robe
const LONG = 1.2; // from the hand to the end of a broom or shovel
const palm = { x: 0, y: 0, z: 0 }; // where the hand of the arm written last is

function legs(rig, b, step, open = 0) {
  rig.limb(b + LEG, .075 + open, HIP, 0, -step);
  rig.limb(b + LEG + 1, -.075 - open, HIP, 0, step);
}
/** e: 0 left, 1 right. up, low: how far upper arm and forearm point ahead, 0 is down; out, inward: to the side and towards the middle */
function arm(rig, b, e, up, out, low, inward) {
  const s = e ? -1 : 1;
  rig.limb(b + ARM + e, s * SIDE, SHOULDER, 0, -up, s * out);
  const x = s * (SIDE + UPPER * sin(out));
  const y = SHOULDER - UPPER * cos(out) * cos(up);
  const z = UPPER * cos(out) * sin(up);
  rig.limb(b + FORE + e, x, y, z, -low, -s * inward);
  palm.x = x - s * LOWER * sin(inward);
  palm.y = y - LOWER * cos(inward) * cos(low);
  palm.z = z + LOWER * cos(inward) * sin(low);
}
/** The body turns round its feet: how much lower the hips come when it leans, though the legs stay upright */
const sunk = lean => HIP * (1 - cos(lean));
const swing = (w, stride) => (w.going ? sin(w.step * 5.2) * stride : 0);
const bob = w => (w.going ? abs(cos(w.step * 5.2)) * .015 : 0);

/** Walks or stands with the hands folded before the belly, as in a temple. robe: short steps */
export function calm(rig, b, i, w, y, robe = true) {
  rig.body(b, w.x, y + bob(w), w.z, w.face, .03, 0, size(i));
  legs(rig, b, swing(w, robe ? NARROW : STRIDE));
  arm(rig, b, 0, .06, .06, 1.12, .62);
  arm(rig, b, 1, .1, .06, 1.2, .62);
  rig.hide(b + TOOL);
}

/** The round of the dawn. since: seconds since the last stroke */
export function knock(rig, b, i, w, y, since) {
  rig.body(b, w.x, y + bob(w), w.z, w.face, .05, 0, size(i));
  legs(rig, b, swing(w, NARROW));
  const lift = since < .1 ? 0 : .42 * (1 - exp(-(since - .1) * 7));
  arm(rig, b, 1, .2, .08, 1.45 + lift, .42);
  arm(rig, b, 0, .15, .04, 1.32, .4);
  rig.limb(b + TOOL, palm.x, palm.y + .02, palm.z + .13, .15, 0, 0);
}

/** Somebody who sweeps or pushes snow. t: seconds */
export function sweep(rig, b, i, w, y, t, snow) {
  if (w.going || !w.there) {
    // on the way to the place the broom is carried upright
    const step = swing(w, STRIDE);
    rig.body(b, w.x, y + bob(w), w.z, w.face, .03, 0, size(i));
    legs(rig, b, step);
    arm(rig, b, 0, step * .7, .05, step * .7 + .25, 0);
    arm(rig, b, 1, .1, .12, 1.25, .05);
    rig.limb(b + TOOL, palm.x, palm.y + .28, palm.z, -.04);
    return;
  }
  const beat = t * (snow ? 1.5 : 2.3) + i * 2;
  const go = sin(beat);
  const push = snow ? .35 * go : 0;
  const turn = snow ? 0 : go * .3;
  const lean = snow ? .32 : .2;
  rig.body(b, w.x + sin(w.face) * push, y - .02 + sunk(lean), w.z + cos(w.face) * push, w.face + turn, lean, 0, size(i));
  rig.limb(b + LEG, .1, HIP, 0, -.16 - lean);
  rig.limb(b + LEG + 1, -.1, HIP, 0, .2 - lean);
  // the right hand low on the shaft, the left hand high; the shaft goes down ahead until its end is on the ground
  arm(rig, b, 0, -.25, .12, 1.75, .62);
  arm(rig, b, 1, .5, .1, .8, .3);
  const high = palm.y * cos(lean) - palm.z * sin(lean);
  rig.limb(b + TOOL, palm.x, palm.y, palm.z, -Math.acos(Math.min(1, high / LONG)) - lean, -.24);
}

/** Bent over tubs or cabbages, both hands busy */
export function handwork(rig, b, i, w, y, t) {
  const beat = t * 2.1 + i * 1.7;
  const lean = .55 + .05 * sin(beat * .5);
  rig.body(b, w.x, y - .02 + sunk(lean), w.z, w.face, lean, 0, size(i));
  rig.limb(b + LEG, .1, HIP, 0, -lean - .06);
  rig.limb(b + LEG + 1, -.1, HIP, 0, .06 - lean);
  for (let e = 0; e < 2; e++) arm(rig, b, e, .7, .1, 1 + (e ? -.22 : .22) * sin(beat), .15 + .2 * max(0, sin(beat)));
  rig.hide(b + TOOL);
}

/** Visitors: they walk with swinging arms, stand, bow with the palms together, look up, take a picture, or sit on the platform */
export function visit(rig, b, i, w, y) {
  const k = w.rest > 0 ? 1 - w.rest / w.long : 0;
  const rise = sin(Math.PI * k); // into a posture and out of it
  const bow = w.gest === 'bow' ? .55 * rise : 0;
  const lean = w.gest === 'look' ? -.1 * rise : bow;
  if (w.sits) {
    rig.body(b, w.x, y + SEAT + .1 - HIP, w.z, w.face, 0, 0, size(i));
    for (let e = 0; e < 2; e++) rig.limb(b + LEG + e, e ? -.08 : .08, HIP, 0, 0);
    arm(rig, b, 0, .25, .1, 1.05, .25);
    arm(rig, b, 1, .25, .1, 1.05, .25);
    rig.hide(b + TOOL);
    return;
  }
  const step = swing(w, STRIDE);
  rig.body(b, w.x, y + bob(w) + sunk(lean), w.z, w.face, lean, 0, size(i));
  if (!lean) legs(rig, b, step);
  else { rig.limb(b + LEG, .075, HIP, 0, -lean); rig.limb(b + LEG + 1, -.075, HIP, 0, -lean); }
  const palms = w.gest === 'bow' ? min(1, rise * 2) : 0;
  const lift = w.gest === 'photo' ? min(1, rise * 2.5) : 0;
  const up = .1 + .3 * palms + .85 * lift;
  const low = .2 + 1.95 * palms + 1.9 * lift;
  arm(rig, b, 0, up - step * .7, .07, low - step * .7, .5 * palms + .4 * lift);
  arm(rig, b, 1, up + step * .7, .07, low + step * .7, .5 * palms + .4 * lift);
  if (lift > .5) rig.limb(b + TOOL, 0, palm.y + .06, palm.z + .03);
  else rig.hide(b + TOOL);
}
