// A performer with elbows and knees as ten stiff parts of the mesh of the yard (visit/rig.js), and how a pose is written to them.
//   The first part has its middle at the hips, so that somebody who tumbles turns about them. z looks ahead, x is the left side.
//   Sizes are those of an adult of 1.72 m, drawn by eye; children are the same at 0.74.
const { cos, max, sin } = Math;
export const FIGURE = 10;
export const BODY = 0, HEAD = 1, ARM = [2, 4], FOREARM = [3, 5], THIGH = [6, 8], SHIN = [7, 9];
export const HIP = .9, THIGH_LONG = .43, SHIN_LONG = .42, SHOULDER = .5, REACH = .19, UPPER = .28, NECK = .575;
export const LEG = THIGH_LONG + SHIN_LONG;

/** yaw: heading; pitch, roll: the whole body about the hips; head: [nod, turn, tilt]; arms: [forward (minus), sideways, elbow]; legs: [forward (minus), sideways, knee] */
export const createPose = () => ({ on: false, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, size: 1, plant: true, head: [0, 0, 0], arms: [[0, 0, 0], [0, 0, 0]], legs: [[0, 0, 0], [0, 0, 0]] });

/** Stands at a place, arms down, feet on the ground: every step below starts from this */
export function at(p, x, z, yaw, y = 0) {
  p.on = p.plant = true;
  p.x = x; p.y = y; p.z = z; p.yaw = yaw;
  p.pitch = p.roll = 0;
  p.head[0] = p.head[1] = p.head[2] = 0;
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1, a = p.arms[i], l = p.legs[i];
    a[0] = -.05; a[1] = s * .1; a[2] = -.15;
    l[0] = 0; l[1] = s * .03; l[2] = 0;
  }
  return p;
}
const reach = l => THIGH_LONG * cos(l[0]) + SHIN_LONG * cos(l[0] + l[2]);
/** How far the hips sink so that the lower foot stands on the ground */
export const sink = p => LEG - max(reach(p.legs[0]), reach(p.legs[1]));

export function posePerformer(R, b, p) {
  // who stands leans from the hips: the legs stay upright under a bow
  const down = p.plant ? sink(p) : 0, bow = p.plant ? p.pitch : 0, lean = p.plant ? p.roll : 0;
  R.body(b, p.x, p.y + (HIP - down) * p.size, p.z, p.yaw, p.pitch, p.roll, p.size);
  R.joint(b + HEAD, b, 0, NECK, 0, p.head[0], p.head[2], p.head[1]);
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1, a = p.arms[i], l = p.legs[i];
    R.joint(b + ARM[i], b, s * REACH, SHOULDER, 0, a[0], a[1]);
    R.joint(b + FOREARM[i], b + ARM[i], 0, -UPPER, 0, a[2]);
    R.joint(b + THIGH[i], b, s * .09, 0, 0, l[0] - bow, l[1] - lean);
    R.joint(b + SHIN[i], b + THIGH[i], 0, -THIGH_LONG, 0, l[2]);
  }
}
/** Height of the shoulders of a pose above its ground: what somebody who is carried stands on */
export const shoulders = p => (HIP - (p.plant ? sink(p) : 0) + SHOULDER * cos(p.pitch)) * p.size + .05;

// ---- the common steps. k counts main beats
/** One step to a beat, the free knee lifted. big: 0 to 1 */
export function walk(p, k, big = .5) {
  for (let i = 0; i < 2; i++) {
    const a = (k + i) * Math.PI, l = p.legs[i];
    l[0] = -.42 * big * sin(a) - .5 * big * max(0, cos(a)) - .06;
    l[2] = .14 + 1.05 * big * max(0, cos(a));
  }
}
/** Knees give on every beat, feet stay */
export function bounce(p, k, deep = .25) {
  const d = deep * (.5 + .5 * cos(k * 2 * Math.PI));
  for (const l of p.legs) { l[0] = -d; l[2] = 2 * d; }
}
/** Sits on the ground with crossed legs */
export function seat(p) {
  p.plant = false;
  p.y -= HIP - .13;
  for (let i = 0; i < 2; i++) { const l = p.legs[i]; l[0] = -1.45; l[1] = (i ? -1 : 1) * .75; l[2] = 2.2; }
}
