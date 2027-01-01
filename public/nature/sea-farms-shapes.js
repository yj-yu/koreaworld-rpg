// Shape and paint of the sea farms. Every piece is the same little mesh of a lying sheet and six upright strips. The shader places them by kind and draws nets,
// ropes, floats, poles and cages on them, leaving out what is open water.
import { KINDS } from './sea-farms-plan.js';

export const STRIPS = 6;
/** Where the upright strips of a kind stand: [x0, z0, x1, z1] in shares of length and width */
const along = zs => zs.map(z => [-.5, z, .5, z]);
const box = [[-.5, -.5, .5, -.5], [.5, -.5, .5, .5], [.5, .5, -.5, .5], [-.5, .5, -.5, -.5]];
const none = [0, 0, 0, 0];
export const ENDS = [
  along([-.48, -.29, -.1, .1, .29, .48]), // NET
  along([-.5, -.3, -.1, .1, .3, .5]), // POLES
  along([-5 / 12, -3 / 12, -1 / 12, 1 / 12, 3 / 12, 5 / 12]), // LINES
  along([-.5, -.25, 0, .25, .5]).concat([none]), // RAFT
  [...along([-.5, 0, .5]), [-.5, -.5, -.5, .5], [0, -.5, 0, .5], [.5, -.5, .5, .5]], // CAGES
  [...box, none, none], // HUT
  [[-.5, 0, .12, 0], [.12, -.5, .5, -.34], [.5, -.34, .5, .34], [.5, .34, .12, .5], [.12, .5, .12, .08], [.12, -.08, .12, -.5]], // TRAP
  [[-.5, 0, .5, 0], [0, -.5, 0, .5], none, none, none, none], // MARK
  [[-.5, -.5, .38, -.07], [-.5, .5, .38, .07], [.38, -.07, .44, -.1], [.44, -.1, .5, 0], [.5, 0, .44, .1], [.44, .1, .38, .07]], // WEIR
];
if (ENDS.length !== KINDS) throw Error('a kind without strips');

/** x: 0 to 1 along, y: 0 the sheet or 1 to 6 a strip, z: 0 to 1 across or upwards. 14 triangles */
export function mesh() {
  const P = [];
  const I = [];
  for (let k = 0; k <= STRIPS; k++) {
    const o = P.length / 3;
    P.push(0, k, 0, 1, k, 0, 0, k, 1, 1, k, 1);
    I.push(o, o + 2, o + 1, o + 1, o + 2, o + 3);
  }
  return { P, I };
}

export const HEAD = `
attribute vec4 aSf; // length, width, height, kind
attribute vec2 aSfB; // draw 0 to 1, colour of the floats
uniform vec4 uSfEnd[${KINDS * STRIPS}]; uniform float uSfTime; uniform float uSfStand;
varying vec3 vSf; varying vec4 vSfK; varying vec3 vSfS;
`;
// vSf: metres along, metres across or above the water, 0 sheet or number of the strip. vSfS: draw, colour, height
export const PLACE = `
float sfK = aSf.w, sfTop = sfK < .5 ? .5 : sfK < 1.5 ? uSfStand : sfK < 2.5 ? .62 : sfK < 3.5 ? .5 : sfK < 4.5 ? 1.1 : sfK < 5.5 ? aSf.z : sfK < 6.5 ? .7 : aSf.z;
vec3 transformed;
if (position.y < .5) {
  float lie = sfK < .5 ? .05 : sfK < 1.5 ? max(.12, uSfStand - 1.3) : sfK < 4.5 ? .1 : sfK < 5.5 ? aSf.z : .08;
  transformed = vec3((position.x - .5) * aSf.x, lie, (position.z - .5) * aSf.y);
  if (sfK > 5.5 && sfK < 6.5) transformed.x = position.x * .38 * aSf.x + .12 * aSf.x; // only the chamber has a floor of net
  if (sfK > 6.5) transformed = vec3(0.); // no sheet
  vSf = vec3(position.x * aSf.x, position.z * aSf.y, 0.);
} else {
  vec4 e = uSfEnd[int(sfK + .5) * ${STRIPS} + int(position.y + .5) - 1]; vec2 q = mix(e.xy, e.zw, position.x) * aSf.xy;
  transformed = vec3(q.x, position.z * sfTop, q.y); vSf = vec3(length((e.zw - e.xy) * aSf.xy) * position.x, position.z * sfTop, position.y);
  if (e == vec4(0.)) transformed = vec3(0.);
}
vec2 sfAt = (modelMatrix * instanceMatrix[3]).xz + transformed.xz;
if (sfK < .5 || (sfK > 1.5 && sfK < 7.5)) transformed.y += .09 * sin(uSfTime * .9 + sfAt.x * .061 + sfAt.y * .083) + .05 * sin(uSfTime * 1.7 - sfAt.x * .13 + sfAt.y * .17);
vSfK = vec4(sfK, aSf.x, aSf.y, 0.); vSfS = vec3(aSfB, sfTop);
`;

export const PAINT = `
uniform float uSfTime; uniform float uSfNight;
varying vec3 vSf; varying vec4 vSfK; varying vec3 vSfS;
float sfLamp = 0.;
float sfH(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
/** Cover of floats of radius r every gap metres along u, at height y. px: metres a pixel spans */
float sfFloat(float u, float y, float gap, float r, float px) { float d = length(vec2((fract(u / gap) - .5) * gap, y)); return max(1. - smoothstep(r - px * .5, r + px * .5, d), .9 * clamp(2. * r / gap, 0., 1.) * smoothstep(gap * .35, gap, px) * step(abs(y), r)); }
/** Cover of a line of width w around d = 0. Far away it thins out and does not flicker */
float sfLine(float d, float w, float px) { return clamp(w / max(px, w), 0., 1.) * (1. - smoothstep(max(w, px) * .5, max(w, px), abs(d))); }
void sfPaint(inout vec3 c) {
  float k = vSfK.x, u = vSf.x, v = vSf.y, seed = vSfS.x, px = max(length(vec2(dFdx(u), dFdy(u))), length(vec2(dFdx(v), dFdy(v)))), a = 0.; bool sheet = vSf.z < .5; float dither = sfH(floor(gl_FragCoord.xy) + 3.);
  if (k < .5) { // nets 2.2 m wide lie across, 7 m apart, floats on both edges
    float id = floor(u / 7.), e = (fract(u / 7.) - .5) * 7., net = 1. - smoothstep(1.1 - px * .5, 1.1 + px * .5, abs(e)); net = mix(net, .31, smoothstep(4., 9., px));
    if (sheet) { float thick = .93, f = max(sfFloat(v, abs(e) - 1.2, 2.5, .2, px), 0.); a = max(net * thick, f); c = mix(vec3(.030, .020, .024) * (.75 + .5 * sfH(vec2(id, seed * 40.))), vec3(.70, .72, .70), f); }
    else { a = sfFloat(u - 2.3, v - .12, 7., .2, px); a = max(a, sfFloat(u + 2.3, v - .12, 7., .2, px)); c = vec3(.70, .72, .70); } }
  else if (k < 1.5) { // rows of poles, nets tied between them
    float e = (fract(v / 6.) - .5) * 6.;
    if (sheet) { a = (1. - smoothstep(1.1, 1.1 + px, abs(e))) * .75; a = mix(a, .3, smoothstep(3., 8., px)); c = vec3(.035, .026, .024); }
    else { float id = floor(u / 4.6), lean = (sfH(vec2(id, vSf.z + seed * 9.)) - .5) * .12; a = sfLine((fract(u / 4.6) - .5) * 4.6 + lean * v, .075, px) * step(v, vSfS.z * (.82 + .18 * sfH(vec2(id, vSf.z)))); c = vec3(.19, .15, .11) * (.7 + .6 * sfH(vec2(id, 2.))); c = mix(c, vec3(.05, .055, .035), step(v, .7)); } }
  else if (k < 2.5) { // floats of long lines
    float t = vSfS.y; vec3 col = t < .5 ? vec3(.72, .74, .72) : t < 1.5 ? vec3(.055, .06, .065) : t < 2.5 ? vec3(.62, .20, .045) : t < 3.5 ? vec3(.62, .64, .60) : vec3(.05, .10, .22); float gap = t < .5 ? 2.2 : t < 1.5 ? 2.6 : t < 2.5 ? 4. : 5., r = t < 1.5 ? .27 : .22;
    float w = vSfK.z / 6., rope;
    if (sheet) { float e = (fract(v / w) - .5) * w; a = sfFloat(u + floor(v / w) * 1.3, e, gap, r, px); rope = sfLine(e, .03, px) * .5; } else { a = sfFloat(u + (vSf.z - 1.) * 1.3, v - .14, gap, r, px); rope = 0.; }
    float row = sheet ? floor(v / w) : vSf.z - 1., odd = sfH(vec2(floor((u + row * 1.3) / gap), row + seed * 30.)); c = a > rope ? (odd > .93 ? vec3(.55, .16, .04) : col * (.8 + .3 * odd)) : vec3(.10, .10, .09); a = max(a, rope); }
  else if (k < 3.5) { // cages of 2.4 m in a frame of black pipe, boards between the rows
    if (sheet) { vec2 q = abs(fract(vec2(u, v) / 2.4) - .5) * 2.4; float edge = max(q.x, q.y), bar = smoothstep(1.2 - .19 - px, 1.2 - .19 + px * .3, edge); bar = mix(bar, .42, smoothstep(1.2, 3., px)); a = max(bar, .95 * step(.35, sfH(floor(vec2(u, v) / 2.4) + seed * 60.)) * step(px, 1.2)); c = mix(vec3(.030, .032, .030), mix(vec3(.045, .045, .046), vec3(.24, .22, .19), step(abs(v - vSfK.z * .5), .5)), bar); }
    else { float pipe = step(v, .26); a = pipe; c = mix(vec3(.05), vec3(.30, .31, .30), step(.80, fract(u / 2.4))); } }
  else if (k < 4.5) { // square cages with rails and nets
    if (sheet) { vec2 q = abs(fract(vec2(u, v) / 11.) - .5) * 11.; float edge = max(q.x, q.y), walk = smoothstep(4.75 - px, 4.75 + px * .5, edge); walk = mix(walk, .3, smoothstep(5., 12., px)); a = walk; c = mix(vec3(.025, .045, .048), mix(vec3(.33, .32, .29), vec3(.12, .20, .28), step(.5, seed)), walk); }
    else { float rail = max(sfLine(v - 1.02, .045, px), sfLine((fract(u / 2.75) - .5) * 2.75, .045, px)); a = max(rail, step(v, .3)); c = v < .3 ? vec3(.10, .17, .30) : mix(vec3(.05, .07, .07), vec3(.40, .41, .40), rail); } }
  else if (k < 5.5) { // hut of the keepers
    a = 1.; if (sheet) c = seed < .5 ? vec3(.08, .17, .33) : vec3(.38, .40, .40); else { float win = step(abs(fract(u / 2.4) - .5), .22) * step(abs(v - 1.55), .42); c = mix(vec3(.52, .53, .50) * (.85 + .15 * step(.5, fract(u / .3))), vec3(.04, .05, .06), win); sfLamp = win * .8 * step(.4, seed); } }
  else if (k < 6.5) { // floats of the leader and the chamber
    if (sheet) { discard; } else { float big = sfFloat(u, v - .2, 14., .42, px); a = max(big, max(sfFloat(u, v - .12, 2., .15, px), sfLine(v - .06, .04, px))); c = big > .4 ? vec3(.66, .22, .04) : vec3(.62, .55, .12); } }
  else if (k > 7.5) { // oak poles, a screen of split bamboo between them up to the high water line
    float trap = step(2.5, vSf.z), id = floor(u / 1.1), tall = vSfS.z * mix(.62, 1., trap) * (.86 + .14 * sfH(vec2(id, vSf.z))), pole = sfLine((fract(u / 1.1) - .5) * 1.1, .17, px) * step(v, tall), slat = step(.32, fract(u / .11)), screen = step(v, tall * .72) * mix(.75, mix(slat, .7, smoothstep(.04, .12, px)), .9), rope = sfLine(v - tall * .8, .07, px);
    a = max(pole, max(screen, rope)); c = mix(vec3(.23, .19, .13) * (.75 + .4 * sfH(vec2(floor(u / .11), 4.))), vec3(.135, .105, .078), max(pole, rope)); c *= mix(.35, 1., smoothstep(.2, 1.5, v)); }
  else { float x = u - .7; float body = step(abs(x), .32 * (1. - .4 * v / vSfS.z)) * step(v, .75), pole = sfLine(x, .06, px), head = 1. - smoothstep(.15, .15 + px, length(vec2(x, v - vSfS.z + .2))); a = max(body, max(pole, head)); c = vec3(.62, .43, .02); sfLamp = head * step(fract(uSfTime / 4. + seed), .13) * 4.; }
  if (a < mix(.5, .06 + .88 * dither, .92)) discard;
}
`;
