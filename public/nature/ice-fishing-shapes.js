// What stands on the ice and who sits there, each kind in one mesh of which the shader shows its own part: tent and hole, angler and child on a sledge.
// Lengths in metres, y 0 is the ice, faces look towards +z.
import { ANGLER, CHILD, HOLE, TENT } from './ice-fishing-plan.js';
import { builder } from './work-boats-shapes.js';

// what a corner does: nothing, takes the colour of its owner, moves with the arms
export const [STILL, OWN, ARMS] = [0, 1, 2];
const { sin, cos, PI } = Math;

const SNOW = [.72, .76, .80];
const DARK = [.022, .035, .042];
const BLACK = [.03, .03, .033];
const RED = [.42, .04, .03];
const BUCKET = [.55, .57, .55];
const TROUSERS = [.035, .04, .055];
const SKIN = [.42, .24, .15];
const WOOD = [.30, .20, .11];
const STEEL = [.32, .34, .35];
const HAT = [.12, .12, .14];

/** Pop-up tent, 1.9 m square: every wall is drawn out by a hub in its middle */
function tent(b) {
  const h = .95;
  const top = 1.75;
  const ring = [[-h, -h], [h, -h], [h, h], [-h, h]];
  b.as(OWN, 0, 0, () => {
    for (let k = 0; k < 4; k++) {
      const [a, c] = ring[k];
      const [e, f] = ring[(k + 1) % 4];
      const hub = [(a + e) / 2 * 1.2, .95, (c + f) / 2 * 1.2];
      const A = [a, 0, c];
      const B = [a * .92, top, c * .92];
      const C = [e * .92, top, f * .92];
      const D = [e, 0, f];
      b.tri(A, B, hub, [.9, .9, .9]);
      b.tri(B, C, hub, [1, 1, 1]);
      b.tri(C, D, hub, [.82, .82, .82]);
      b.tri(D, A, hub, [.66, .66, .66]);
      b.tri(B, [0, 2.05, 0], C, [1.1, 1.1, 1.1]);
    }
  });
  // door, a window at each side, snow heaped on the skirt
  b.quad([-.34, .05, 1.0], [-.3, 1.4, 1.03], [.3, 1.4, 1.03], [.34, .05, 1.0], BLACK);
  for (const s of [-1, 1]) b.quad([s * 1.1, 1.05, -.25], [s * 1.04, 1.4, -.25], [s * 1.04, 1.4, .25], [s * 1.1, 1.05, .25], BLACK);
  for (let k = 0; k < 4; k++) {
    if (k === 2) continue;
    const [a, c] = ring[k];
    const [e, f] = ring[(k + 1) % 4];
    b.quad([a * 1.3, .01, c * 1.3], [a, .16, c], [e, .16, f], [e * 1.3, .01, f * 1.3], SNOW);
  }
}
/** Hole of 15 cm with the slush scooped out of it, a bucket, a box for the tackle and the chisel */
function hole(b) {
  const n = 8;
  const at = (k, r, y) => [cos(k * 2 * PI / n) * r, y, sin(k * 2 * PI / n) * r];
  for (let k = 0; k < n; k++) {
    b.tri([0, .012, 0], at(k + 1, .075, .012), at(k, .075, .012), DARK);
    const r = .2 + .05 * (k % 3);
    b.quad(at(k, .08, .014), at(k + 1, .08, .014), at(k + 1, .15, .05), at(k, .15, .05), SNOW);
    b.quad(at(k, .15, .05), at(k + 1, .15, .05), at(k + 1, r + .06, .006), at(k, r + .04, .006), SNOW.map(v => v * .92));
  }
  b.box(.42, .01, .1, .24, .24, .24, BUCKET, { top: 1.15, lid: DARK });
  b.box(-.46, .01, .2, .2, .2, .34, RED, { lid: BLACK });
  b.beam([.3, .02, .42], [.36, 1.1, .5], .018, STEEL);
}
/** Somebody who sits, looking to +z. low: how much lower than on a chair, his hands at [x, y, z] */
function sitter(b, low, reach) {
  const hip = .42 - low;
  for (const s of [-1, 1]) {
    b.box(s * .1, hip - .08, .2, .15, .16, .42, TROUSERS);
    if (low) b.box(s * .1, .1, .52, .13, .13, .34, TROUSERS);
    else b.box(s * .1, .01, .4, .14, hip - .06, .15, TROUSERS, { top: .9 });
  }
  b.as(OWN, 0, 0, () => b.box(0, hip - .04, -.02, .42, .56, .3, [1, 1, 1], { top: .86 }));
  b.box(0, hip + .52, .01, .19, .22, .2, SKIN);
  b.box(0, hip + .66, 0, .24, .13, .25, HAT, { top: .8 });
  b.as(ARMS, 0, 0, () => {
    for (const s of [-1, 1]) {
      const [x, y, z] = reach;
      b.beam([s * .23, hip + .42, .02], [s * (x + .07), y + .04, z * .5], .062, [.92, .92, .92]);
      b.beam([s * (x + .07), y + .04, z * .5], [s * x, y, z], .05, [.92, .92, .92]);
    }
  });
}
function angler(b) {
  // folding stool
  b.box(0, .3, -.02, .36, .05, .32, TROUSERS);
  for (const s of [-1, 1]) b.beam([s * .15, .01, -.16], [-s * .15, .3, .12], .014, STEEL);
  sitter(b, 0, [.06, .66, .4]);
  // short rod and its line down into the hole
  b.as(ARMS, 1, 0, () => {
    b.beam([0, .64, .36], [0, .8, .78], .009, WOOD);
    b.beam([0, .8, .78], [0, .02, .78], .0025, SNOW);
  });
}
function child(b) {
  // board on two runners, a short stick with a spike in either hand
  b.box(0, .07, .14, .46, .035, .74, WOOD);
  for (const s of [-1, 1]) b.box(s * .17, .0, .14, .035, .075, .8, STEEL);
  sitter(b, .28, [.3, .3, .22]);
  b.as(ARMS, 1, 0, () => { for (const s of [-1, 1]) b.beam([s * .3, .34, .24], [s * .36, .01, .02], .014, WOOD); });
}

function join(list) {
  const out = { P: [], C: [], K: [], counts: [] };
  for (const [kind, draw] of list) {
    const b = builder(kind);
    draw(b);
    for (const n of ['P', 'C', 'K']) for (const v of b[n]) out[n].push(v);
    out.counts.push(b.P.length / 9);
  }
  return out;
}
/** { P: corners, C: colours, K: [kind, what it does, 1 for the rod or stick, 0], counts: triangles by kind } */
export const gear = () => join([[TENT, tent], [HOLE, hole]]);
export const folk = () => join([[ANGLER, angler], [CHILD, child]]);

export const HEAD = `
attribute vec3 aIfCol; attribute vec4 aIf; // kind, what it does, rod or stick
attribute vec4 aIfOwn; // kind, own draw, metres it rides round
attribute vec3 aIfCoat; uniform float uIfTime; varying vec3 vIfCol;
`;
/** people: whether the parts move */
export const place = people => `
vec3 transformed = position;
vIfCol = abs(aIf.y - ${OWN}.) < .5 || (abs(aIf.y - ${ARMS}.) < .5 && aIf.z < .5) ? aIfCol * aIfCoat : aIfCol;
if (abs(aIf.x - aIfOwn.x) > .5) transformed = vec3(0.);
${people ? `else {
  float own = aIfOwn.y * 6.2832, t = uIfTime;
  if (aIfOwn.x < .5) {
    // lifts the lure a little, lets it sink, now and then strikes
    float jig = aIf.y > 1.5 ? .035 * max(0., sin(t * (2.1 + aIfOwn.y) + own)) + .16 * smoothstep(.985, 1., sin(t * .37 + own * 3.)) : 0.;
    transformed.y += jig * smoothstep(.1, .5, position.z) * smoothstep(.0, .3, position.y); transformed.z += .02 * sin(t * .5 + own) * position.y;
  } else {
    // pushes himself along with both sticks, always round the party
    float v = (.9 + .5 * aIfOwn.y) / aIfOwn.z * (aIfOwn.y > .5 ? 1. : -1.), a = own * 7. + t * v, push = sin(t * 3.1 + own); transformed *= .82;
    if (aIf.y > 1.5) transformed.z += .13 * push; else if (position.y > .3) transformed.z += .06 * push * (position.y - .3);
    vec2 f = vec2(cos(a), sin(a)) * sign(v), c = vec2(sin(a), -cos(a)) * aIfOwn.z; // way he looks, place on the ring
    transformed = vec3(c.x + transformed.x * f.y + transformed.z * f.x, transformed.y, c.y - transformed.x * f.x + transformed.z * f.y);
  }
}` : ''}
`;
