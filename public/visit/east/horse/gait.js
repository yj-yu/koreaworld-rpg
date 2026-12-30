// How a horse moves its four legs: the gaits by their footfalls, the choice of gait by speed, the stride, and what the body and head do
// with it. No page and no drawing here: the test (tests/visit-east-horse.mjs) runs these rules alone.
//
// PORTED from "Somewhere, For You" by Ibrahim Sultan, https://github.com/xIBBAx/somewhere-for-you, commit e592c98a9d08, MIT licence
// (the full notice: NOTICE of this repository). Taken from src/game/horses/HorseAnimator.ts: the footfall offsets and duty factors of
// walk, trot, canter and gallop, the choice of gait with hysteresis, the stride frequency, the blending of neighbouring gaits, the sweep
// and lift of a hoof, the bob, pitch and roll of the body and the nod of the head; from src/game/horses/horseMotion.ts: the turn a horse
// can make at a speed. Rewritten in plain JavaScript without its rig, its models and its other layers (grazing, lying, jumping, wings).
const { PI, abs, sin, cos, min, max, exp, sqrt, floor, round, sign } = Math, TAU = 2 * PI;

// At which fraction of a stride each hoof strikes, in the order fore left, fore right, hind left, hind right, and the part of a stride
// that a hoof stands (duty). Canter and gallop are written for the left lead; the right lead swaps the sides.
export const WALK = { off: [.25, .75, 0, .5], duty: .64 };          // four beats: hind left, fore left, hind right, fore right
export const TROT = { off: [.5, 0, 0, .5], duty: .42 };             // two beats, the diagonal pairs together
export const CANTER = { off: [.52, .3, .28, 0], duty: .4 };         // three beats: hind right, hind left with fore right, fore left, then in the air
export const GALLOP = { off: [.52, .42, .1, 0], duty: .28 };        // four beats: the pair of the canter comes apart
export const GAITS = [WALK, TROT, CANTER, GALLOP];
const FREQ = [.92, 1.42, 1.72, 2.3];                                // strides a second of a horse of 1.6 m at the speed of each gait

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrap = x => x - floor(x), damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** between two places on the circle of a stride */
const blend = (a, b, t) => { let d = b - a; d -= round(d); return wrap(a + d * t); };

/** The most a horse turns in a second at a speed (radians): about 1.7 at a walk, 0.75 at a gallop, less where it stands and steps round */
export function turnAt(speed, agility = 1) { const v = abs(speed); return agility * min(1.75, 3 / (1 + .15 * v)) * (.55 + .45 * min(1, v / 1.5)); }

/** speeds: [walk, trot, canter, gallop] in m/s of this horse; H: its height at the withers in metres */
export function createGait(speeds, H, phase = 0) {
  const w = [1, 0, 0, 0], g = { phase, w, gait: 0, move: 0, freq: .9, lead: 1, long: 0, duty: WALK.duty, v: 0, back: false, turn: 0, falls: 0,
    /** speed: m/s ahead (less than 0 backs up); turn: radians a second. Sets g.falls to the hooves that struck in this step */
    step(dt, speed, turn = 0, lead = g.lead) {
      dt = min(dt, .1); const v = abs(speed), sp = speeds; g.v = v; g.back = speed < 0; g.turn = turn; g.falls = 0;
      // turning where it stands is walking too: the forehand goes about a metre for every radian
      const stepV = max(v, abs(turn) * 1.1 * sqrt(H / 1.6)), moving = stepV > .08; g.move = damp(g.move, moving ? 1 : 0, moving ? 6 : 4, dt);
      // the next gait begins a little over the middle between two speeds and ends a little under it
      let t = g.gait; const up = i => (sp[i - 1] + sp[i]) / 2 * (i === 3 ? 1.03 : 1.04), down = i => (sp[i - 1] + sp[i]) / 2 * (i === 3 ? .94 : .92);
      while (t < 3 && v > up(t + 1)) t++; while (t > 0 && v < down(t)) t--; if (speed < 0) t = 0; g.gait = t;
      let sum = 0; for (let i = 0; i < 4; i++) { w[i] = damp(w[i], i === t ? 1 : 0, 7, dt); sum += w[i]; } for (let i = 0; i < 4; i++) w[i] /= sum;
      // the lead changes only while all four are off the ground
      if (sign(lead) !== sign(g.lead) && (g.phase > .85 || w[2] + w[3] < .2)) g.lead = sign(lead) || 1;
      // within a gait a horse lengthens the stride more than it quickens it; a bigger horse strides a little slower
      let f = 0; for (let i = 0; i < 4; i++) f += w[i] * FREQ[i] * (max(.2, stepV) / max(.2, sp[i])) ** .3; f *= sqrt(1.6 / H);
      g.freq = damp(g.freq, max(.55, f), 5, dt); const before = g.phase; g.phase = wrap(g.phase + g.freq * dt * g.move);
      g.long = v / max(.3, g.freq); g.duty = w[0] * WALK.duty + w[1] * TROT.duty + w[2] * CANTER.duty + w[3] * GALLOP.duty;
      if (g.move > .3) for (let i = 0; i < 4; i++) { const o = g.offset(i), a = wrap(before - o), b = wrap(g.phase - o); if (b < a && g.phase !== before) g.falls++; }
      return g;
    },
    /** where in the stride leg i (0 fore left, 1 fore right, 2 hind left, 3 hind right) strikes */
    offset(i) { const m = g.lead > 0 ? i : i ^ 1; let o = WALK.off[i]; o = blend(o, TROT.off[i], w[1] / max(1e-3, w[0] + w[1])); o = blend(o, CANTER.off[m], w[2] / max(1e-3, w[0] + w[1] + w[2])); return blend(o, GALLOP.off[m], w[3]); },
    /** Leg i now. stance: the hoof stands; u: 0 to 1 through the stance or the swing; dz: metres the hoof is ahead of where it rests;
        lift: metres over the ground; side: metres a standing hoof gives way sideways as the body turns over it (zr: where it rests along the body) */
    leg(i, zr = 0, out = {}) {
      const front = i < 2, lp = wrap(g.phase - g.offset(i)), duty = g.duty, stance = lp < duty, u = stance ? lp / duty : (lp - duty) / (1 - duty);
      // a hoof cannot stand further out than the limb reaches: beyond that the stance gets shorter
      const reach = (front ? .95 : .8) * H * (.55 + .45 * min(1, g.v / 6)), sweep = min(g.long * duty, reach) * (g.back ? -1 : 1); let dz, lift = 0;
      if (stance) dz = (.5 - u) * sweep;
      else { const e = u * u * (3 - 2 * u); dz = (-.5 + e) * sweep; lift = sin(PI * u ** (front ? .8 : 1)) * (.07 + .08 * w[1] + .12 * w[2] + .16 * w[3]) * (front ? 1.2 : .9) * min(1, g.v * 1.5); }
      out.stance = stance; out.u = u; out.dz = dz * g.move; out.lift = lift * g.move; out.side = stance ? g.turn * zr * (u - .5) * (duty / max(.3, g.freq)) * g.move : 0; return out;
    },
    /** What the body does: bob (metres up), pitch (radians, nose up), roll (radians, to the left), nod of the head and bend of the spine (radians) */
    body(out = {}) {
      const ph = g.phase * TAU, k = H / 1.6, m = g.move;
      out.bob = (w[0] * cos(ph * 2) * .008 + w[1] * cos(ph * 2) * .026 * k + w[2] * sin(ph - .6) * .03 + w[3] * sin(ph - 1.2) * .045) * m;          // walk and trot twice a stride, canter rocks once
      out.pitch = (w[2] * sin(ph + .4) * .05 + w[3] * sin(ph + .9) * .07) * m; out.roll = w[0] * sin(ph) * .02 * m - g.turn * clamp(g.v, 0, 14) * .006;
      // the head nods twice in a stride of the walk, stays at the trot, and goes once with canter and gallop; the neck comes down with speed
      out.nod = (sin(ph * 2 - .4) * .06 * w[0] + sin(ph - 1) * (.07 * w[2] + .11 * w[3])) * m; out.low = (w[3] * .32 + w[2] * .14 + w[1] * .06) * m; out.bend = clamp(g.turn * .06, -.12, .12);
      return out;
    },
  };
  return g;
}
export { smooth, damp, clamp };
