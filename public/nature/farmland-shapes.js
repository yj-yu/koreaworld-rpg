// Shapes and surfaces of the farms (farmland.js). Everything but the trees is one section pulled along a line, so a single mesh with one shader draws tunnels,
// bales, cattle sheds, ginseng shades, dikes and rows under film: the vertex shader picks the section by the kind of the piece.
// ESTIMATED: colours, ribs, wrinkles, posts, twigs. No picture is used.
import { DRYING } from './drying-paint.js';

export const POINTS = 9;

const arc = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
const { sin, cos, PI, sign, abs } = Math;

/** Sections, foot left to foot right, as shares of width and height: [across -.5 to .5, up 0 to 1]. Order: the kinds of farmland-plan.js */
export const SECTIONS = [
  // tunnel: straight sides to the shoulder, then a round roof
  [[-.5, 0], [-.49, .42], [-.41, .72], [-.24, .93], [0, 1], [.24, .93], [.41, .72], [.49, .42], [.5, 0]],
  // bale on its side: a full circle, closed at the ground
  arc(POINTS, t => [-.5 * sin(t * 2 * PI), .5 - .5 * cos(t * 2 * PI)]),
  // cattle shed: open walls, eaves, low roof with a raised ridge
  [[-.42, 0], [-.42, .62], [-.5, .6], [-.08, .92], [0, 1], [.08, .92], [.5, .6], [.42, .62], [.42, 0]],
  // shade over ginseng: one sloping sheet, low at the back
  arc(POINTS, t => [t - .5, .58 + .42 * t]),
  // dike
  [[-.5, -.4], [-.42, .3], [-.3, .85], [-.15, 1], [0, 1], [.15, 1], [.3, .85], [.42, .3], [.5, -.4]],
  // row under film
  arc(POINTS, t => [t - .5, sin(t * PI) ** .7]),
  // five tunnels in one: upright sides, a flat top whose waves are drawn by the shader
  [[-.5, 0], [-.5, .5], [-.47, .8], [-.42, .9], [0, .9], [.42, .9], [.47, .8], [.5, .5], [.5, 0]],
  // one bay of a greenhouse with several spans
  [[-.5, 0], [-.5, .4], [-.5, .74], [-.25, .88], [0, 1], [.25, .88], [.5, .74], [.5, .4], [.5, 0]],
  // a row of trees from afar: an upright sheet
  arc(POINTS, t => [.001 * (t - .5), t]),
  // salt pans: one flat bed between low dikes
  [[-.5, -1.5], [-.5, 1], [-.482, 1], [-.476, .55], [0, .55], [.476, .55], [.482, 1], [.5, 1], [.5, -1.5]],
  // salt store: boards up to the eaves, a steep roof
  [[-.46, 0], [-.46, .56], [-.5, .54], [-.25, .78], [0, 1], [.25, .78], [.5, .54], [.46, .56], [.46, 0]],
  // rack of logs: an upright sheet
  arc(POINTS, t => [.001 * (t - .5), t]),
  // net over the radish leaves: nearly flat, its hem hangs down
  [[-.5, .84], [-.5, .93], [-.3, .985], [-.12, .97], [0, 1], [.12, .97], [.3, .985], [.5, .93], [.5, .84]],
  // open roof over the persimmons
  [[-.5, .70], [-.5, .73], [-.34, .82], [-.17, .91], [0, 1], [.17, .91], [.34, .82], [.5, .73], [.5, .70]],
];

/** The strip all pieces share. position.x: along -.5 to .5, y: point of the section, z: 0 skin, -1 or 1 end wall */
export function strip() {
  const P = [];
  const I = [];
  for (const x of [-.5, .5]) for (let i = 0; i < POINTS; i++) P.push(x, i, 0);
  for (let i = 0; i < POINTS - 1; i++) I.push(i, i + 1, i + POINTS, i + 1, i + POINTS + 1, i + POINTS);
  for (const e of [-1, 1]) {
    const o = P.length / 3;
    for (let i = 0; i < POINTS; i++) P.push(e / 2, i, e);
    for (let i = 1; i < POINTS - 1; i++) I.push(o, ...(e < 0 ? [o + i + 1, o + i] : [o + i, o + i + 1]));
  }
  return { P, I };
}

/** Three upright sheets crossing in the middle: a tree of 6 triangles whose twigs and leaves are cut out by the shader */
export function cross() {
  const P = [];
  const I = [];
  for (let k = 0; k < 3; k++) {
    const a = k * PI / 3;
    const o = P.length / 3;
    for (const [u, y] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]]) P.push(cos(a) * u, y, sin(a) * u);
    I.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  return { P, I, U: Array.from({ length: 3 }, () => [-.5, 0, .5, 0, .5, 1, -.5, 1]).flat() };
}

/** For tests: the outline of a kind in metres */
export const outline = (kind, w, h) => SECTIONS[kind].map(([a, y]) => [a * w, y * h]);

const NOISE = `
float frmH(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float frmN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(frmH(i), frmH(i + vec2(1., 0.)), f.x), mix(frmH(i + vec2(0., 1.)), frmH(i + 1.), f.x), f.y); }
`;

// Twigs of a fruit tree on an upright sheet. q: metres from the trunk, metres above the ground; f: fruit. Returns the cover of wood
const TWIGS = `
float frmUp; // 1 just above a limb: young shoots stand there
float frmLimb(vec2 q, float y0, float rise, float reach, float thick) {
  float x = abs(q.x), t = x / reach, d = q.y - y0 - x * rise - x * x * .1;
  if (t > .15 && t < 1. && d > 0.) frmUp = max(frmUp, step(d, .16 + .4 * frmH(vec2(floor(q.x / .13), y0 * 9.))));
  return t < 1. ? 1. - smoothstep(thick * .5, thick, abs(d) / sqrt(1. + rise * rise) * (1. + 1.6 * t)) : 0.;
}
float frmWood(vec2 q, float tall, float f, float seed, float px) {
  q += (vec2(frmN(q * 2.1 + seed * 60.), frmN(q * 2.1 + seed * 60. + 9.)) - .5) * vec2(.10, .26); // no limb is straight
  frmUp = 0.; float side = sign(q.x + .0001), thick = max(.026, px), cut = f < .5 ? .97 : f < 1.5 ? .52 : .34;
  float w = (1. - smoothstep(.04, .06 + px, abs(q.x) + .012 * q.y)) * step(q.y, tall * cut); // a spindle keeps its leader, the others fork low
  for (int k = 0; k < 7; k++) {
    float r = frmH(vec2(float(k) + side * 3. + 11., seed * 31. + 1.)), t = (float(k) + .15 + .7 * frmH(vec2(float(k) + side * 5. + 11., seed * 77. + 1.))) / 7.;
    if (f < .5) w = max(w, frmLimb(q, tall * (.14 + .8 * t), -.05 + .55 * r, (1.1 - .8 * t) * (.6 + .5 * r), thick));
    else if (f < 1.5) w = max(w, frmLimb(q, tall * (.42 + .3 * t), .05 + .3 * r, 2.4 * (.7 + .3 * r), thick)); // pears are trained flat on wires
    else w = max(w, frmLimb(q, tall * (.18 + .24 * t), .35 + 1.5 * t + .6 * r, (2.3 - 1.6 * t) * (.65 + .5 * r), thick));
  }
  float shoot = frmUp * (1. - smoothstep(.006 + px * .25, .011 + px * .5, abs(fract(q.x / .13) - .5) * .13)) * step(.45, frmH(vec2(floor(q.x / .13), seed * 90.)));
  return max(w, shoot * .8);
}
`;
/** Vertex code that builds a piece. sections: uniform array of all outlines */
export const PIECE_HEAD = `
attribute vec4 aFrm; // length, width, height, kind
attribute vec4 aFrmB; // rise along the length, draw 0 to 1, tunnels in a bundle or fruit of a hedge, lit at night
uniform vec2 uFrmCut[${SECTIONS.length * POINTS}];
varying vec3 vFrm; varying vec4 vFrmK; varying vec3 vFrmB; varying vec2 vFrmN; varying vec3 vFrmV; // way to the eye
vec2 frmAt(float i) { return uFrmCut[int(aFrm.w + .5) * ${POINTS} + int(clamp(i, 0., ${POINTS - 1}.) + .5)] * aFrm.yz; }
`;
export const PIECE_NORMAL = `
vec2 frmA = frmAt(position.y - 1.), frmZ = frmAt(position.y + 1.), frmT = frmZ - frmA;
vec3 objectNormal = position.z == 0. ? normalize(vec3(0., frmT.x + 1e-4, -frmT.y)) : vec3(position.z, 0., 0.);
`;
export const PIECE_PLACE = `
vec2 frmP = frmAt(position.y);
vec3 transformed = vec3(position.x * aFrm.x, frmP.y + position.x * aFrmB.x, frmP.x);
if (position.z != 0. && (abs(aFrm.w - 3.) < .5 || abs(aFrm.w - 8.) < .5 || abs(aFrm.w - 12.) < .5)) transformed = vec3(0.); // sheets have no end walls
vFrm = vec3((position.x + .5) * aFrm.x, frmP.y, frmP.x); vFrmK = vec4(aFrm.w, position.z, aFrm.x, aFrm.z); vFrmB = aFrmB.yzw; vFrmN = vec2(aFrm.y, position.y);
vFrmV = cameraPosition - (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;
`;

// Salt pans. u: metres from the first evaporation pan, a: metres across, len: of the whole strip
const SALT = `
uniform float uFrmSalt; uniform vec3 uFrmSky; uniform float uFrmHung;
void frmPan(inout vec3 c, float u, float a, float wide, float len, float seed, float fine) {
  float last = len * .30, left = len - u; bool tiles = left < last;
  vec2 cell = tiles ? vec2(last / max(1., floor(last / 7.6)), wide / 3.) : vec2((len - last) / max(1., floor((len - last) / 15.)), wide / 2.);
  vec2 q = vec2(tiles ? left : u, a + wide * .5) / cell, id = floor(q), f = (fract(q) - .5) * cell; vec2 rim = cell * .5 - abs(f); float edge = min(rim.x, rim.y);
  float draw = frmH(id + seed * 70. + (tiles ? 9. : 0.)), n = frmN(vec2(u, a) * .35 + seed * 30.), g = .6 * frmN(vec2(u, a) * .9 + 7.) + .4 * mix(.5, frmN(vec2(u, a) * 4.3), fine);
  float water = tiles ? step(.30, draw) : 1.; // some tiled pans were raked dry this morning
  vec3 bed = tiles ? vec3(.045, .046, .050) : mix(vec3(.105, .090, .068), vec3(.165, .145, .112), n);
  float white = uFrmSalt * (tiles ? smoothstep(.5, .95, g * .7 + draw * .5) : 0.); bed = mix(bed, vec3(.60, .61, .62), white * .7);
  float up = clamp(normalize(vFrmV).y, 0., 1.), mirror = .06 + .82 * pow(1. - up, 4.); vec3 wet = mix(bed * .8, uFrmSky * .9, mirror * (.8 + .2 * n)); c = mix(bed, wet, water);
  // salt raked together, one heap in a dry pan
  float heap = uFrmSalt * (1. - water) * smoothstep(1.25, 1.05, length(f)) * step(seed, 2.); c = mix(c, vec3(.80, .81, .82) * (.8 + .2 * smoothstep(-1., 1., f.x)), heap);
  float wall = (1. - smoothstep(tiles ? .10 : .32, tiles ? .16 : .42, edge)) * mix(.5, 1., fine); c = mix(c, tiles ? vec3(.20, .16, .115) : vec3(.19, .165, .125), wall);
}
`;
export const PIECE_PAINT = NOISE + 'varying vec3 vFrmV;\n' + TWIGS + SALT + DRYING + `
uniform float uFrmGlow; uniform float uFrmLeaf; uniform float uFrmBloom; uniform float uFrmRipe; uniform float uFrmGreen;
varying vec3 vFrm; varying vec4 vFrmK; varying vec3 vFrmB; varying vec2 vFrmN;
float frmLit = 0.;
vec3 frmLeafCol(vec2 q, float f) { float n = frmN(q * 9.); vec3 c = mix(vec3(.03, .07, .015), vec3(.11, .19, .04), n); c = mix(c, vec3(.75, .62, .60), uFrmBloom * step(.42, frmH(floor(q * 14.)))); return mix(c, f < .5 ? vec3(.55, .05, .03) : f < 1.5 ? vec3(.62, .50, .25) : f < 2.5 ? vec3(.80, .34, .22) : vec3(.85, .25, .02), uFrmRipe * step(.93, frmH(floor(q * 8.) + 3.))); }
void frmPaint(inout vec3 c) {
  float k = vFrmK.x, u = vFrm.x, y = vFrm.y, a = vFrm.z, seed = vFrmB.x, wall = abs(vFrmK.y), px = fwidth(u) + fwidth(a), fine = 1. - smoothstep(.05, .22, px);
  if (k < .5 || (k > 5.5 && k < 6.5)) { // film over steel hoops
    float hoop = smoothstep(.055, .02, abs(fract(u / .9) - .5) * .9) * fine, side = smoothstep(1.12, 1.05, y) * smoothstep(.92, .99, y);
    c = vec3(.60, .62, .61) * (.92 + .1 * frmN(vec2(u * .35, a * .5 + seed * 40.))); c = mix(c, vec3(.22, .30, .17), .22 * uFrmGreen * smoothstep(1.4, .2, y));
    c = mix(c, vec3(.40, .42, .43), .45 * hoop + .5 * side * fine);
    if (k > 5.5) { float n = vFrmB.y, w = vFrmN.x / n, v = fract((a + vFrmN.x * .5) / w) - .5; if (wall < .5 && y > vFrmK.w * .75) c *= 1. - .62 * smoothstep(.36, .5, abs(v)); else if (wall > .5) { c *= .82 + .18 * step(abs(v), .44); if (y > vFrmK.w * (.95 - 2.1 * v * v)) discard; } }
    else if (wall > .5) { float door = step(abs(a), 1.05) * step(y, 2.05); c = mix(c * .9, vec3(.36, .39, .40), door); c = mix(c, vec3(.2, .22, .23), (smoothstep(.05, .02, abs(abs(a) - 1.05)) * step(y, 2.05) + smoothstep(.05, .02, abs(y - 2.05)) * step(abs(a), 1.05)) * fine); }
    frmLit = vFrmB.z * step(.45, frmH(vec2(floor(seed * 97.), 3.))); }
  else if (k < 1.5) { float r = frmN(vec2(u * 9., (y + a) * 14.) + seed * 50.); c = mix(vec3(.66, .68, .67), vec3(.78, .79, .77), r) * (seed > .86 ? vec3(.62, .82, .72) : vec3(1.)); c *= .86 + .14 * smoothstep(.0, .25, y); if (wall > .5) c *= .9 + .12 * sin(length(vec2(a, y - vFrmK.w * .5)) * 46.) * fine; }
  else if (k < 2.5) { // cattle shed
    float h = y / vFrmK.w; if (wall > .5) { c = h < .22 ? vec3(.36, .35, .33) : h < .6 ? vec3(.05, .045, .04) : vec3(.42, .45, .47); c = mix(c, vec3(.33, .34, .35), smoothstep(.12, .08, abs(fract(a / 4.) - .5) * 4.) * step(h, .6)); }
    else if (vFrmN.y < 1.05 || vFrmN.y > 6.95) { float post = smoothstep(.16, .11, abs(fract(u / 5.) - .5) * 5.), rail = step(.8, fract(y / .45)) * step(y, 1.5) * step(.5, y); c = y < .5 ? vec3(.38, .37, .35) : vec3(.05, .043, .036) + .05 * frmN(vec2(u, y) * 2.); c = mix(c, vec3(.40, .41, .42), max(post, rail * fine)); }
    else { vec3 roof = seed < .4 ? vec3(.15, .29, .47) : seed < .7 ? vec3(.50, .54, .56) : seed < .85 ? vec3(.20, .38, .26) : vec3(.50, .22, .15); c = roof * (.94 + .1 * step(.5, fract(u / .5)) * fine); c = mix(c, vec3(.62, .66, .64), step(abs(fract(u / 10.) - .5), .05) * step(.66, h)); c *= .8 + .3 * frmN(vec2(u * .2, a * .4) + seed * 20.); }
    frmLit = .0; }
  else if (k < 3.5) { c = mix(vec3(.070, .088, .135), vec3(.125, .152, .215), frmN(vec2(u * .6, a * 3.) + seed * 9.)); c = mix(c, vec3(.16, .13, .09), smoothstep(.07, .03, abs(fract(u / 1.8) - .5) * 1.8) * fine * .7); if (!gl_FrontFacing) c *= .6; }
  else if (k < 4.5) { float n = frmN(vec2(u * 1.7, a * 4.)); c = mix(mix(vec3(.17, .13, .07), vec3(.27, .21, .105), n), vec3(.07, .11, .03) * (.7 + .6 * n), uFrmGreen); c *= .75 + .3 * frmN(vec2(u * .23, 3.)); }
  else if (k < 5.5) { float n = frmN(vec2(u * 2.2, a * 7. + seed * 30.)); c = seed < .45 ? vec3(.022, .023, .025) + .05 * n : vec3(.34, .36, .35) * (.8 + .3 * n); float hole = smoothstep(.055, .03, length(vec2((fract(u / .22) - .5) * .22, (fract(a / .24 + .5) - .5) * .24))); c = mix(c, vec3(.07, .15, .035), max(hole * fine, (1. - fine) * .22)); }
  else if (k < 7.5) { float bar = max(smoothstep(.06, .03, abs(fract(u / 2.) - .5) * 2.), smoothstep(.07, .03, abs(y - vFrmK.w * .74))) * fine; c = mix(vec3(.45, .50, .51) * (.9 + .15 * frmN(vec2(u, a + y) * .5)), vec3(.62, .64, .65), bar); c = mix(c, vec3(.16, .26, .12), .3 * smoothstep(3., .5, y)); frmLit = vFrmB.z * .8; }
  else if (k > 11.5) frmCover(c, k, u, a, y, seed, wall, px, vFrmN.x);
  else if (k > 10.5) frmRack(c, u, y, px, seed, vFrmB.y, vFrmK.w);
  else if (k > 9.5) { // salt store of dark boards
    float h = y / vFrmK.w, board = frmH(vec2(floor(u / .28), seed * 60.)); if (wall > .5) board = frmH(vec2(floor(a / .28), seed * 60.));
    if (wall < .5 && vFrmN.y > 1.5 && vFrmN.y < 6.5) { c = seed < .5 ? vec3(.155, .125, .100) : vec3(.27, .29, .30); c *= .82 + .25 * frmN(vec2(u * .8, a * 2.)) + .06 * step(.5, fract(u / .8)); }
    else { c = vec3(.105, .078, .056) * (.7 + .6 * board) * (.85 + .3 * frmN(vec2(u + a, y * 3.))); if (wall > .5) { float door = step(abs(a), 1.3) * step(y, 2.4); c = mix(c, vec3(.03, .026, .022), door * .8); } c = mix(c, vec3(.55, .55, .54), .35 * smoothstep(.12, .0, h)); } }
  else if (k > 8.5) frmPan(c, u, a, vFrmN.x, vFrmK.z, seed, fine);
  else { float f = vFrmB.y, step_ = f < .5 ? 2. : f < 1.5 ? 5. : f < 2.5 ? 4. : 5.; float id = floor(u / step_), s = frmH(vec2(id, seed * 13.)); vec2 q = vec2((fract(u / step_) - .5) * step_, y); float wood = frmWood(q, vFrmK.w, f, s, px * .7);
    float leaf = uFrmLeaf * step(.40 + .25 * smoothstep(.2, 1., abs(q.x) / (step_ * .55)), frmN(q * 5. + s * 40.)) * step(vFrmK.w * .18, y); if (max(wood, max(leaf, uFrmBloom * step(.55, frmN(q * 6. + s * 20.)))) < .45) discard; c = leaf > .5 || (wood < .45) ? frmLeafCol(q + s * 7., f) : vec3(.115, .095, .078); }
}
`;

export const TREE_HEAD = `
attribute vec2 aFrmUv; attribute vec3 aFrm; // width, height, fruit and draw
varying vec3 vFrmT; varying vec2 vFrmF;
`;
export const TREE_PLACE = `
vec3 transformed = position * vec3(aFrm.x, aFrm.y, aFrm.x); vFrmT = vec3(aFrmUv.x * aFrm.x, aFrmUv.y * aFrm.y, aFrm.y); vFrmF = vec2(floor(aFrm.z), fract(aFrm.z));
`;
export const TREE_PAINT = NOISE + TWIGS + `
uniform float uFrmLeaf; uniform float uFrmBloom; uniform float uFrmRipe;
varying vec3 vFrmT; varying vec2 vFrmF;
vec3 frmLeafCol(vec2 q, float f) { float n = frmN(q * 9.); vec3 c = mix(vec3(.03, .07, .015), vec3(.11, .19, .04), n); c = mix(c, vec3(.75, .62, .60), uFrmBloom * step(.42, frmH(floor(q * 14.)))); return mix(c, f < .5 ? vec3(.55, .05, .03) : f < 1.5 ? vec3(.62, .50, .25) : f < 2.5 ? vec3(.80, .34, .22) : vec3(.85, .25, .02), uFrmRipe * step(.93, frmH(floor(q * 8.) + 3.))); }
void frmPaint(inout vec3 c) {
  vec2 q = vFrmT.xy; float tall = vFrmT.z, f = vFrmF.x, s = vFrmF.y, px = fwidth(q.x) + fwidth(q.y), wood = frmWood(q, tall, f, s, px * .5);
  float crown = f < .5 ? 1.15 - .85 * q.y / tall : f < 1.5 ? 2.3 * step(tall * .45, q.y) : 2.1 * smoothstep(tall * .15, tall * .5, q.y) * smoothstep(tall * 1.08, tall * .7, q.y), n = frmN(q * 6. + s * 40.) * .6 + frmN(q * 17.) * .4;
  float leaf = uFrmLeaf * step(abs(q.x) + .5 * n, crown) * step(.36, n) * step(tall * .16, q.y), flower = uFrmBloom * step(.5, n) * step(abs(q.x), crown) * step(tall * .18, q.y);
  if (max(wood, max(leaf, flower)) < .45) discard; c = max(leaf, flower) > .45 ? frmLeafCol(q + s * 7., f) : mix(vec3(.085, .072, .060), vec3(.15, .135, .118), frmN(q * vec2(30., 5.)));
}
`;
