// Ice climbers on a frozen waterfall, those who hold their ropes, and a few who watch. Everything becomes part of the mesh of the rock, the shader hides who is not there and moves the
// climbers up and down their stretch. ESTIMATED: where they climb, shapes and clothes.
import { hash } from './kit.js';
import { builder } from './work-boats-shapes.js';
import { iceWidth } from './falls-water.js';
import { pool } from './falls-rock.js';

export const [ROCK, STAND, CLIMB] = [0, 1, 2];
export const STRETCH = 7; // metres a climber moves
const JACKETS = [[.42, .03, .02], [.02, .10, .32], [.45, .26, .02], [.03, .20, .12], [.10, .10, .12], [.36, .05, .22]];
const TROUSERS = [.03, .033, .04];
const SKIN = [.42, .24, .15];
const STEEL = [.36, .38, .40];
const ROPE = [.50, .12, .30];
const { cos, sin, atan2, min } = Math;

/** Helmet, head, body and legs of somebody who looks towards +z. arms: where both hands are, legs: how far apart */
function person(b, jacket, helmet, hands, legs = .1) {
  for (const s of [-1, 1]) {
    b.beam([s * .1, .86, 0], [s * (legs + .02), .06, .02], .075, TROUSERS);
    b.box(s * (legs + .02), 0, .05, .12, .11, .28, [.02, .02, .022]);
    const [x, y, z] = hands[(s + 1) / 2];
    b.beam([s * .22, 1.36, 0], [x, y, z], .055, jacket);
  }
  b.box(0, .8, 0, .4, .62, .25, jacket, { top: 1.04, bottom: true });
  b.box(0, 1.43, .01, .17, .17, .18, SKIN);
  b.box(0, 1.56, 0, .25, .13, .27, helmet, { top: .7 });
}
function climber(b, jacket) {
  const hands = [[-.3, 1.86, .34], [.26, 2.08, .34]];
  person(b, jacket, [.62, .60, .55], hands, .26);
  for (const [x, y, z] of hands) { // an axe in either hand
    b.beam([x, y - .1, z - .05], [x, y + .32, z], .014, STEEL);
    b.beam([x, y + .32, z - .04], [x, y + .27, z + .2], .012, STEEL);
  }
}

/** { P, C, K: [part, rank, own draw, 0] } of all people at a fall. w: wall(), ox, oz: the point all is measured from. rank: who comes first */
export function climbers(w, made, fall, H, ox, oz) {
  const out = { P: [], C: [], K: [] };
  const [dx, dz] = [w.place(1, 0)[0] - w.place(0, 0)[0], w.place(1, 0)[1] - w.place(0, 0)[1]];
  const downhill = atan2(dx, dz); // turn of somebody who looks downhill
  const place = (make, [x, y, z], yaw, part, rank, seed) => {
    const b = builder(0);
    make(b);
    const [c, s] = [cos(yaw), sin(yaw)];
    for (let k = 0; k < b.P.length; k += 3) {
      const [px, py, pz] = b.P.slice(k, k + 3);
      out.P.push(x + c * px + s * pz - ox, y + py, z - s * px + c * pz - oz);
      out.K.push(part, rank, seed, 0);
    }
    out.C.push(...b.C);
  };
  const wide = iceWidth(fall, made);
  const lanes = [-.22, .24, -.02, .40];
  const s = w.reach(0) + w.lean(1) + pool(made) * 1.2;
  lanes.forEach((lane, k) => {
    const c = lane * wide;
    const seed = hash(k, 1, 77);
    const jacket = JACKETS[k];
    const up = min(.8, 1 - (5 + STRETCH + 9 * hash(k, 2, 77)) / made.height);
    place(b => climber(b, jacket), w.at(c, up, 1.9), downhill + Math.PI, CLIMB, k, seed);
    const [bx, bz] = w.place(s + 1.5 * seed, c * .9);
    const at = [bx, H(bx, bz), bz];
    place(b => person(b, JACKETS[(k + 2) % 6], [.60, .30, .03], [[-.12, 1.05, .34], [.12, 1.18, .30]]), at, downhill + Math.PI, STAND, k, seed);
    // the rope runs from the climber's friend over the anchor at the lip
    const top = w.at(c, .015, 1.5);
    place(b => {
      const lead = w.at(c, up, 1.75);
      const local = ([x, y, z]) => [x - at[0], y - at[1], z - at[2]];
      b.beam(local([at[0], at[1] + 1.1, at[2]]), local(top), .012, ROPE);
      b.beam(local(top), local([lead[0], lead[1] + 1, lead[2]]), .012, ROPE);
    }, at, 0, STAND, k, seed);
  });
  for (let k = 0; k < 3; k++) { // friends who watch, with their rucksacks
    const [x, z] = w.place(s + 4 + 2 * hash(k, 3, 77), (k - 1) * 2.6 + 1.4);
    place(b => {
      person(b, JACKETS[(k + 4) % 6], [.12, .12, .13], [[-.26, .95, .06], [.26, .95, .06]]);
      b.box(.8, 0, -.3, .34, .5, .26, JACKETS[(k + 1) % 6], { top: .8 });
    }, [x, H(x, z), z], downhill + Math.PI + (hash(k, 4, 77) - .5), STAND, k, 0);
  }
  return out;
}

/** How many ropes are up, 0 to 4: on hard ice, by day, more at weekends */
export function ropes(share, hour, weekday, hard) {
  if (share < hard || hour < 9 || hour >= 16.5) return 0;
  return weekday === 0 || weekday === 6 ? 4 : 1;
}

export const HEAD = 'attribute vec4 aFr; attribute vec3 aFrC; uniform float uFrRopes, uFrTime; varying vec3 vFrC; varying vec4 vFrP;\n';
export const PLACE = `
vec3 transformed = position; vFrC = aFrC; vFrP = vec4(position, aFr.x);
if (aFr.x > .5 && aFr.y > uFrRopes - .5) transformed = vec3(0., -900., 0.);
else if (aFr.x > 1.5) { // a move, a rest, a move; at the end he is let down on the rope
  float q = fract(uFrTime / 150. + aFr.z), step9 = floor(q * 10.), up = q < .8 ? (step9 + smoothstep(.35, .95, fract(q * 10.))) / 8. : 1. - (q - .8) / .2; transformed.y += up * ${STRETCH.toFixed(1)};
}
`;
/** Grain, joints and streaks of the stone, 1 on people */
export const STONE = `
varying vec3 vFrC; varying vec4 vFrP; uniform vec3 uFwFill;
float frH(vec2 p) { p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.3); }
float frN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(frH(i), frH(i + vec2(1., 0.)), f.x), mix(frH(i + vec2(0., 1.)), frH(i + 1.), f.x), f.y); }
float frStone() {
  if (vFrP.w > .5) return 1.;
  vec2 q = vec2(vFrP.x * .74 + vFrP.z * .67 + 500., vFrP.y + 90.); float far = smoothstep(500., 120., length(vViewPosition));
  float joint = smoothstep(.0, .09, abs(frN(q * vec2(.42, .13)) - .5)), layer = smoothstep(.0, .07, abs(frN(q * vec2(.07, .55) + 9.) - .5)), streak = frN(q * vec2(1.4, .09) + 40.), grain = frN(q * 5.) * .5 + frN(q * 17.) * .5;
  return mix(1., (.62 + .38 * joint) * (.72 + .28 * layer) * (.72 + .56 * streak) * (.84 + .32 * grain), .35 + .65 * far);
}
`;
