// One small shape for all that hangs in a drying yard: a tube of three sides and four rings. The shader makes a fish or a log of it, or a card that turns to the eye with leaves or a
// string of persimmons on it. ESTIMATED: shapes and colours.
import { FRUITS, LOAD_COLOUR } from './drying-paint.js';
import { POLE } from './hanging-plan.js';

export const RINGS = 4;
/** position.x: side 0 to 2, y: ring 0 to 1 from the bar down */
export function tube() {
  const P = [];
  const I = [];
  for (let k = 0; k < RINGS; k++) for (let side = 0; side < 3; side++) P.push(side, k / (RINGS - 1), 0);
  for (let k = 0; k < RINGS - 1; k++) {
    for (let side = 0; side < 3; side++) {
      const [a, b] = [k * 3 + side, k * 3 + (side + 1) % 3];
      I.push(a, b, a + 3, b, b + 3, a + 3);
    }
  }
  return { P, I };
}

/** Half width and half depth of a fish at the four rings: snout, belly, stalk of the tail, fin; and how far down they are */
export const FISH = [[.012, .010, 0], [.040, .024, .3], [.012, .008, .84], [.034, .003, 1]];
const at = k => FISH.map(row => row[k]);
const byRing = (list, name) => `float ${name}(float r) { return r < .5 ? ${list[0].toFixed(3)} : r < 1.5 ? ${list[1].toFixed(3)} : r < 2.5 ? ${list[2].toFixed(3)} : ${list[3].toFixed(3)}; }`;

export const HEAD = `
attribute vec4 aHgAt; // place, kind
attribute vec4 aHgIs; // length, turn, two draws
uniform float uHgTime; varying vec3 vHgUv; varying vec3 vHgIs;
${byRing(at(0), 'hgWide')}
${byRing(at(1), 'hgDeep')}
${byRing(at(2), 'hgDown')}
`;
export const PLACE = `
float hgRing = floor(position.y * ${RINGS - 1}. + .5), hgKind = aHgAt.w, hgLong = aHgIs.x; vec2 hgAlong = vec2(cos(aHgIs.y), -sin(aHgIs.y)), hgOut = vec2(sin(aHgIs.y), cos(aHgIs.y));
float hgA = position.x * 2.0944, hgWind = sin(uHgTime * 1.7 + aHgAt.x * .55 + aHgAt.z * .4 + aHgIs.z * 2.) * .5 + sin(uHgTime * .63 + aHgAt.x * .2) * .5; vec3 hgP = vec3(0.);
if (hgKind > 3.5) {
  float thick = aHgIs.z < 1.5 ? .045 : .022, run = (hgRing / ${RINGS - 1}. - .5) * hgLong; // logs for fish, pipes for the rest; upright or along the rack
  if (aHgIs.w > 5.) hgP = vec3(cos(hgA) * thick, run + hgLong * .5, sin(hgA) * thick);
  else hgP = vec3(hgAlong.x * run + hgOut.x * cos(hgA) * thick, sin(hgA) * thick + run * aHgIs.w, hgAlong.y * run + hgOut.y * cos(hgA) * thick);
} else if (hgKind < 1.5) {
  float slim = hgKind < .5 ? 1. : .62, turn = aHgIs.y + 1.2 + aHgIs.z * .9; vec2 q = vec2(cos(hgA) * hgDeep(hgRing), sin(hgA) * hgWide(hgRing)) * slim; // the flat sides of the fish face each other
  hgP = vec3(q.x * cos(turn) + q.y * sin(turn), -hgDown(hgRing) * hgLong - .02, -q.x * sin(turn) + q.y * cos(turn)); hgP.xz += hgOut * hgWind * .03 * hgDown(hgRing);
} else {
  vec3 eye = cameraPosition - (modelMatrix * vec4(aHgAt.xyz, 1.)).xyz; vec2 side = normalize(vec2(eye.z, -eye.x) + 1e-4); float w = hgKind < 2.5 ? .105 : .036, e = position.x < .5 ? -1. : 1.;
  hgP = vec3(side.x * e * w, -position.y * hgLong, side.y * e * w); hgP.xz += hgOut * hgWind * (hgKind < 2.5 ? .10 : .035) * position.y;
}
vec3 transformed = aHgAt.xyz + hgP; vHgUv = vec3(position.x < .5 ? -1. : 1., position.y, hgKind); vHgIs = aHgIs.xzw;
`;
export const PAINT_HEAD = LOAD_COLOUR + `
uniform float uHgDry; uniform vec3 uHgFill; varying vec3 vHgUv; varying vec3 vHgIs; vec3 hgBall = vec3(0.);
float hgH(float a, float b) { return fract(sin(a * 12.99 + b * 78.23) * 437.58); }
vec3 hgPaint() {
  float kind = vHgUv.z, t = vHgUv.y, x = vHgUv.x, n = vHgIs.y, m = vHgIs.z;
  if (kind > ${POLE - .5}) return n < 1.5 ? vec3(.13, .105, .08) : vec3(.33, .35, .36);
  if (kind < 1.5) return dryCol(kind, n, m, t, 0.);
  if (kind < 2.5) { // two rows of long leaves on their stems, wilted and curled
    for (float row = 0.; row < 2.; row++) {
      float q = (x + 1.) * 2. + row * .5, lane = floor(q), w = fract(q) - .5, own = hgH(lane + row * 7., n * 9.), end = .70 + .30 * own, leaf = smoothstep(.16, .48, t) * (1. - smoothstep(end - .2, end, t));
      w += .16 * sin(t * 9. + own * 6.) * t; float ragged = hgH(floor(t * 34.), lane + own) * .16 + hgH(floor(t * 13.), own) * .12, edge = mix(.10, .62, leaf) - ragged * leaf;
      if (abs(x) > .25 + 1.2 * t || abs(w) > edge || t > end) continue; return dryCol(kind, own, .9 - .9 * abs(w) - .35 * row, t, 0.) * mix(.72, .95, step(abs(w), .05));
    }
    discard;
  }
  float at = t * ${FRUITS}., fruit = floor(at); vec2 q = vec2(x * .036, (fract(at) - .5) * vHgIs.x / ${FRUITS}.) / (.032 + .004 * hgH(fruit, n)); float d = dot(q, q); // peeled fruit one below the other
  if (d > 1.) { if (abs(x) > .07) discard; return vec3(.45, .40, .30); }
  hgBall = vec3(q.x, -q.y, sqrt(1. - d)); return dryCol(kind, hgH(fruit, m), .5 + .5 * hgBall.z, t, uHgDry) * .8;
}
`;
