// The people of a drying yard and their things as one mesh of which the shader shows its part each: who reaches up to the bar, who holds the next piece ready, who pushes a cart,
// a cart, crates. Lengths in metres, faces look towards +z. ESTIMATED: shapes, clothes and colours.
import { CART, CRATES, HOLDER, PUSHER, REACHER } from './yard-crew-plan.js';
import { builder } from './work-boats-shapes.js';

// what a corner does: nothing, coat of its owner, arm in that coat, in the hands, colour of the load, left leg, right leg
export const [STILL, COAT, ARM, HELD, LOAD, LEFT, RIGHT] = [0, 1, 2, 3, 4, 5, 6];
const BODY = -1; // a kind of its own, shown with every person
const PLAIN = [1, 1, 1];
const TROUSERS = [.035, .04, .055];
const BOOTS = [.02, .022, .024];
const SKIN = [.42, .24, .15];
const GLOVE = [.50, .10, .06];
const HAT = [.10, .10, .13];
const STEEL = [.30, .32, .33];
const CRATE = [.42, .30, .03];
const RUBBER = [.03, .03, .032];

/** What all three share: legs, coat, head */
function body(b) {
  for (const s of [-1, 1]) {
    b.as(s < 0 ? LEFT : RIGHT, 0, 0, () => {
      b.box(s * .1, .1, 0, .15, .72, .17, TROUSERS, { top: 1.1 });
      b.box(s * .1, .0, .03, .13, .12, .27, BOOTS);
    });
  }
  b.as(COAT, 0, 0, () => b.box(0, .78, 0, .42, .64, .26, PLAIN, { top: 1.02, bottom: true }));
  b.box(0, 1.42, .01, .18, .22, .19, SKIN);
  b.box(0, 1.56, 0, .23, .13, .25, HAT, { top: .8 });
}
/** hands: [x, y, z] of both, elbow: height of the elbows */
function arms(b, hands, elbow) {
  for (const s of [-1, 1]) {
    const [x, y, z] = hands;
    const joint = [s * (x + .14), elbow, z * .45];
    b.as(ARM, 0, 0, () => {
      b.beam([s * .23, 1.35, 0], joint, .06, [.94, .94, .94]);
      b.beam(joint, [s * x, y, z], .05, [.94, .94, .94]);
    });
    b.as(ARM, 1, 0, () => b.box(s * x, y - .03, z, .08, .1, .09, GLOVE));
  }
}
function reacher(b) {
  arms(b, [.13, 1.66, .36], 1.42);
  b.as(HELD, 0, 0, () => b.box(0, 1.16, .38, .2, .5, .08, PLAIN, { top: .6, bottom: true }));
}
function holder(b) {
  arms(b, [.2, 1.02, .34], 1.05);
  b.as(HELD, 0, 0, () => b.box(0, .9, .38, .4, .16, .24, PLAIN, { bottom: true }));
}
/** Two wheels, a flat bed with crates, a bow to push */
function cart(b) {
  b.box(0, .42, 0, 1.25, .06, .74, STEEL, { bottom: true });
  for (const s of [-1, 1]) {
    b.box(.15, .02, s * .43, .42, .44, .06, RUBBER, { top: .8 });
    b.beam([-.62, .45, s * .3], [-1.0, .98, s * .3], .02, STEEL);
  }
  b.beam([-1.0, .98, -.3], [-1.0, .98, .3], .02, STEEL);
  for (const x of [-.3, .3]) {
    b.box(x, .48, 0, .54, .32, .66, CRATE);
    b.as(LOAD, 0, 0, () => b.box(x, .78, 0, .46, .1, .58, PLAIN, { top: .8 }));
  }
}
function pusher(b) {
  // he walks along +z, the cart rolls 1.3 m before him
  arms(b, [.28, 1.0, .42], 1.08);
}
/** Three stacks of crates, the front ones full of fruit */
function crates(b) {
  for (const [x, z, n] of [[-.4, 0, 3], [.2, .06, 2], [.75, -.04, 1]]) {
    for (let k = 0; k < n; k++) b.box(x, k * .27, z, .52, .25, .38, CRATE.map(v => v * (1 - .12 * (k % 2))));
    b.as(LOAD, 0, 0, () => b.box(x, n * .27 - .02, z, .44, .07, .3, PLAIN, { top: .85 }));
  }
}

/** { P: corners, C: colours, K: [kind, what it does, 1 for a glove, 0], counts: triangles by kind } */
export function figures() {
  const out = { P: [], C: [], K: [], counts: [] };
  for (const [kind, make] of [[BODY, body], [REACHER, reacher], [HOLDER, holder], [PUSHER, pusher], [CART, cart], [CRATES, crates]]) {
    const b = builder(kind);
    make(b);
    for (const n of ['P', 'C', 'K']) for (const v of b[n]) out[n].push(v);
    out.counts.push(b.P.length / 9);
  }
  return out;
}

export const HEAD = `
attribute vec3 aYcCol; attribute vec4 aYc; // kind, what it does, glove
attribute vec4 aYcAt; // place, kind
attribute vec4 aYcIs; // turn, draw, half of the way he walks, rise of the ground
attribute vec3 aYcCoat; attribute vec3 aYcLoad; uniform float uYcTime; varying vec3 vYcCol;
`;
/** Where somebody who walks to and fro is: x along his way -1 to 1, y the way he goes, with a rest at either end */
export const WALK = `
vec2 ycWalk(float t, float way, float own) {
  float leg = 2. * way / .85 + 6., q = mod(t + own * leg * 2., leg * 2.), back = step(leg, q), f = clamp((q - back * leg - 3.) / (leg - 6.), 0., 1.);
  return vec2((back > .5 ? 1. - f : f) * 2. - 1., (back > .5 ? -1. : 1.) * (f > 0. && f < 1. ? 1. : .001));
}
`;
export const PLACE = `
vec3 transformed = position; float ycDo = aYc.y, ycT = uYcTime, ycOwn = aYcIs.y * 6.2832;
bool ycRolls = aYcAt.w > ${PUSHER - .5} && aYcAt.w < ${PUSHER + .5}; // his cart belongs to him
vYcCol = aYcCol * (ycDo > .5 && ycDo < 2.5 && aYc.z < .5 ? aYcCoat : ycDo > 2.5 && ycDo < 4.5 ? aYcLoad : vec3(1.));
if (abs(aYc.x - aYcAt.w) > .5 && !(aYc.x < -.5 && aYcAt.w < ${PUSHER}.5) && !(ycRolls && abs(aYc.x - ${CART}.) < .5)) transformed = vec3(0.);
else {
  vec3 q = transformed;
  if (aYcAt.w < .5) { // hangs one piece after the other: down for it, up to the bar
    float up = smoothstep(-.4, .5, sin(ycT * 1.15 + ycOwn)); if (ycDo > 1.5 && ycDo < 3.5) q.y -= (1. - up) * .55 * smoothstep(1.2, 1.7, q.y + (ycDo > 2.5 ? 1. : 0.));
    if (ycDo > 2.5 && ycDo < 3.5 && up > .97) q = vec3(0., 1.3, .3); // it stays on the bar
    q.z += .05 * (1. - up) * smoothstep(.8, 1.5, q.y);
  } else if (aYcAt.w < 1.5) { float bend = .5 + .5 * sin(ycT * 1.15 + ycOwn - 1.2); q.z += .10 * bend * smoothstep(.8, 1.4, q.y); if (ycDo > 1.5 && ycDo < 3.5) q.y += .10 * bend; }
  float yaw = aYcIs.x; vec3 at = aYcAt.xyz;
  if (ycRolls) {
    vec2 w = ycWalk(ycT, aYcIs.z, aYcIs.y); float go = step(.5, abs(w.y)), dir = w.y < 0. ? -1. : 1., phase = w.x * aYcIs.z;
    if (aYc.x > ${CART - .5}) q = vec3(q.z, q.y, q.x + 1.42); // the cart lies along his way, bow towards him
    if (ycDo > 4.5) q.z += sin(phase * 4.2) * .24 * go * (ycDo < 5.5 ? 1. : -1.) * smoothstep(.85, .05, q.y);
    at += vec3(cos(yaw) * w.x * aYcIs.z, w.x * aYcIs.z * aYcIs.w, -sin(yaw) * w.x * aYcIs.z); yaw += dir > 0. ? 1.5708 : -1.5708;
  }
  transformed = at + vec3(cos(yaw) * q.x + sin(yaw) * q.z, q.y, -sin(yaw) * q.x + cos(yaw) * q.z);
}
`;
