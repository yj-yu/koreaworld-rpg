// What the plain boxes of the street box pool (box-pool.js) stand for, drawn in their material: no triangles and no texture.
//   Pipes: a long box of equal thin sides (gas risers, downpipes, poles) is lit as a round tube.
//   Fans: the thin square on an air conditioner outdoor unit becomes the round fan opening behind its wire guard.
//   Side walls (sideKit in alley-life.js): the depth of a box says what it is. 131.7 mm is a small window behind its bar cage, looked
//   into through the cage; 41.7 mm a window filled in with block or render.
//   Gates: a leaf of a house gate (house-gates.js), told by its thickness, has ribs or pressed panels between plain rails.
//   Lamps: a box whose red is over 4 is a lens that shines, by (red - 4) / 4 (lane-lamps.js).
//   Piers: a box 0.31 m square is a brick or block pier of a garden wall (house-walls.js).
//   Garden walls (house-walls.js): a depth of 0.2002 to 0.2096 m is brick, cement render or block with rain streaks, a damp foot, flaking
//   paint and pierced vent blocks. The depth also carries a number that tells the pieces apart.
//   Shop backs (shop-ac.js): a depth of 343.7 mm is a galvanised sheet duct with flanged joints 0.9 m apart.
//   Service drops (drop-fittings.js): a depth of 27.3 mm is a coil of spare telephone cable tied up on the wall.
//   Pillar guards (bay-guards.js): a depth of 100.7 mm is a foam corner guard with yellow and black stripes that wind round it.
//   Civic entrances (civic-fronts.js): a depth of 61.3 mm is a glazed double door with side lights and a transom, 61.8 mm the same with
//   the hall lit after dark; 15.7 mm is the national flag, 16.2 mm a flag of one colour, 66.5 mm the triangular board of a gable.
//   Doors (house-walls.js): a depth of 187.3 mm is a pair of glass door leaves: the lobby behind it, the sky in the glass, a frosted strip at eye height.
//   After dark some of the barred windows are lit: four to six tenths of the share of the front windows of the same hour (wet rooms are used for
//   minutes, kitchens longer; the shares are 추정). The light of the room stands behind the obscured glass, the bars stay dark.
// Brick 190 x 57 mm and block 390 x 190 mm faces with 10 mm joints. Tones are by eye (추정).
export const MASONRY = `
// base: the box colour (red = brick, pale = block), p: metres along the wall and up, cap: height where the upright course starts
vec3 masonry(vec3 base, vec2 p, float cap) {
  float red = step(base.b * 2., base.r), up = red * step(cap, p.y);
  vec2 b = mix(vec2(.4, .2), mix(vec2(.2, .067), vec2(.067, .2), up), red);
  vec2 q = (p - vec2(0., up * cap)) / b, w = fwidth(p);
  float row = floor(q.y);
  q.x += mod(row, 2.) * .5 * (1. - up);
  vec2 f = fract(q) * b, id = vec2(floor(q.x), row);
  float h = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453), px = max(w.x, w.y);
  float d = min(min(f.x, b.x - f.x), min(f.y, b.y - f.y));
  float joint = 1. - smoothstep(.005 - px * .5, .0055 + px * .5, d);
  // finer than two pixels: the average of brick and joint
  joint = mix(joint, mix(.075, .2, red), smoothstep(.2, .5, px / min(b.x, b.y)));
  vec3 c = base * mix(vec3(.62, .62, .6), vec3(.6, .43, .4), red) * mix(1., mix(.93, .74, red) + h * mix(.14, .5, red), 1. - smoothstep(.3, .8, px / b.y));
  return mix(c, mix(vec3(.3, .29, .27), vec3(.36, .335, .3), red), joint * .85);
}
`;
// how dark it is and the mean share of homes with a light on, as the wall windows have them (streamer.js uNight, uWindowRates)
const city = () => globalThis.__game?.streamer;
const night = { get value() { return city()?.relief?.night?.value ?? 0; } };
const homes = { get value() { const r = city()?.windowRates; return r ? r[0] + r[1] * .5 : 0; } };
const HEAD = 'varying float vBxK;\nvarying vec3 vBxP;\nvarying vec3 vBxS;\nvarying vec3 vBxN;\nvarying vec3 vBxV;\n';
// p: metres from the middle of the box, S its size, n the face, v toward the eye, px metres per pixel, blocks: the box as block work
const SIDE = `
uniform float uBoxNight;
uniform float uBoxHomes;
vec3 boxLit = vec3(0.);
float boxWorn = 1.; // 0 on glass: no rust and chipped paint (box-pool.js)
float sideH(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float sideN(vec2 p) {
  vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f);
  return mix(mix(sideH(i), sideH(i + vec2(1., 0.)), f.x), mix(sideH(i + vec2(0., 1.)), sideH(i + 1.), f.x), f.y);
}
vec3 sideWall(vec3 base, vec3 blocks, vec3 p, vec3 S, vec3 n, vec3 v, float px) {
  bool front = n.z > .5;
  float k = fract(S.x * 97.), aa = max(px, .001);
  vec2 h = S.xy * .5, q = p.xy, m = q + k * 40.;
  if (n.z < -.5) discard;
  if (S.z > .1) {
    // window: a cage of square bars 75 mm off the wall, the sash at the back of it on a concrete sill
    float sill = -h.y + .05;
    if (p.y < sill) return vec3(.33, .32, .3) * (.86 + .28 * sideN(m * 9.)) * (n.y > .5 ? 1.15 : 1.);
    float a = abs(n.x) > .5 ? p.z - S.z * .5 + .007 : q.x, edge = abs(n.x) > .5 ? abs(a) : h.x - abs(a);
    float gap = S.x / floor(S.x / .1 + .5), bar = abs(n.x) > .5 ? edge : min(edge, abs(fract((a + h.x) / gap) - .5) * -gap + gap * .5);
    float rail = min(h.y - q.y, min(abs(q.y - h.y * .55), abs(q.y - sill - .09)));
    float bars = max(1. - smoothstep(.007 - aa * .5, .007 + aa * .5, bar), 1. - smoothstep(.009 - aa * .5, .009 + aa * .5, rail));
    if (abs(n.y) > .5) bars = 1.;
    vec3 metal = base * (.8 + .3 * sideN(m * 6.));
    float deep = p.z - S.z * .5 + .071;
    vec2 g = q - v.xy / max(v.z, .02) * max(deep, 0.);
    // past the edge of the opening the wall shows through the cage
    if (abs(g.x) > h.x - .01 || g.y > h.y - .01 || g.y < sill) { if (bars < .5) discard; return metal; }
    vec2 e = vec2(h.x - .01 - abs(g.x), min(h.y - .01 - g.y, g.y - sill));
    float slide = S.x > .8 ? abs(g.x) : 1., frame = max(1. - smoothstep(.032 - aa, .032 + aa, min(e.x, e.y)), 1. - smoothstep(.016 - aa, .016 + aa, slide));
    // obscured glass, darker where the room behind is, with the shade of the head and the jambs on it
    vec3 glass = mix(vec3(.10, .125, .13), vec3(.27, .31, .31), step(.4, k)) * (.8 + .35 * sideN(g * vec2(3., 1.6) + k * 9.) + .25 * (g.y + h.y) / S.y);
    vec3 c = mix(glass, k > .62 ? vec3(.62, .62, .59) : vec3(.34, .345, .34), frame);
    c *= mix(.42, 1., smoothstep(0., .11, h.y - g.y)) * mix(.7, 1., smoothstep(0., .05, h.x - abs(g.x)));
    float on = step(vBxK, uBoxHomes * (S.x > .8 ? .65 : .4)) * smoothstep(.3, .85, uBoxNight);
    if (on > 0.) {
      // the ceiling lamp blurred by the obscured glass: bright high up, dimmer to the sides and the sill
      float t = fract(vBxK * 137.), lamp = .5 + .5 * exp(-dot((g - vec2((t - .5) * h.x, h.y * .5)) / S.xy, (g - vec2((t - .5) * h.x, h.y * .5)) / S.xy) * 3.);
      vec3 tone = t < .3 ? vec3(1., .68, .36) : t < .7 ? vec3(1., .88, .7) : vec3(.86, .94, 1.);
      boxLit = tone * lamp * (.42 + .16 * fract(t * 7.)) * (.92 + .16 * sideN(g * 24.)) * mix(1., .12, frame) * (1. - bars) * on;
    }
    return mix(c, metal, bars);
  }
  if (!front) { if (S.z < .03) discard; return base * .7; }
  float grain = sideN(m * vec2(3., 11.)) * .6 + sideN(m * 31.) * .4 * smoothstep(.03, .01, aa) + .2 * smoothstep(.01, .03, aa), tone = .74 + .46 * k;
  // filled in window: the old lintel and sill stay, a dark joint runs round the filling
  float ring = min(h.x - abs(q.x), min(h.y - .13 - q.y, q.y + h.y - .07)), old = max(step(h.y - .13, q.y), step(q.y, -h.y + .07));
  vec3 c = k < .45 ? blocks : base * tone * (.84 + .32 * grain);
  c *= mix(.45, 1., smoothstep(.006 - aa, .012 + aa, ring)) * mix(.78, 1., smoothstep(0., .1, h.y - .13 - q.y));
  return mix(c, vec3(.3, .29, .265) * (.8 + .4 * grain), old);
}
`;
// laid: the box colour as brick or block, p metres from the middle of the box, S its size, n the face, v toward the eye
const GARDEN = `
float ventHole(vec2 g) { float r = length(g); return min(min(.082 - r, r - .026), min(abs(g.x), abs(g.y)) - .011); }
vec3 gardenWall(vec3 base, vec3 laid, vec3 p, vec3 S, vec3 n, vec3 v, float px) {
  float t = (S.z - .2) * 500., kind = floor(t), k = floor(fract(t) * 100.) + (n.z < 0. ? 31. : 0.);
  float along = abs(n.x) > .5 ? p.z : p.x, y = p.y + S.y * .5, h = y - .6, top = S.y - y, render = mod(kind, 2.);
  vec2 q = vec2(along + k * 3.7, y);
  float broad = sideN(q * vec2(1.3, 1.9)), mid = sideN(q * vec2(7., 5.) + 3.1), fine = mix(sideN(q * 43.), .5, smoothstep(.006, .02, px));
  vec3 c = laid, cement = vec3(.42, .405, .37) * (.82 + .25 * mid + .15 * fine);
  if (render > .5) {
    // trowelled render, its paint gone in flakes from the foot up
    c = base * (.84 + .16 * broad + .08 * mid + .08 * fine);
    float flake = broad * .3 + sideN(q * vec2(4., 5.)) * .4 + sideN(q * 19.) * .3 - mix(.56, .84, smoothstep(0., .5, h));
    c = mix(c, cement * mix(vec3(1.), base * 1.6, .35), smoothstep(0., .03 + px, flake) * .8);
  } else if (kind < .5) {
    // salts drawn out of the brick
    c = mix(c, vec3(.52, .37, .28), smoothstep(.5, .85, broad) * smoothstep(.05, .3, h) * smoothstep(1.1, .5, h) * .4 * (.4 + mid));
  } else {
    // grey blocks: raked joints in shadow, every block its own shade
    vec2 b = vec2(.4, .2), f = vec2(p.x / b.x + .5 * mod(floor(y / b.y), 2.), y / b.y), a = fract(f) * b, d = min(a, b - a);
    c *= mix(.6, 1., smoothstep(.003 - px * .5, .008 + px * .7, min(d.x, d.y))) * (.86 + .26 * sideH(floor(f) + k));
  }
  if (kind > 2.5 && y > 1.62 && y < 2.02 && abs(n.z) > .5) {
    // two courses of pierced blocks 0.2 m square, looked through to the yard behind
    float w = S.x / floor(S.x / .2 + .5);
    vec2 cell = vec2((fract((p.x + S.x * .5) / w) - .5) * w, mod(y - 1.62, .2) - .1), e = vec2(w * .5, .1) - abs(cell);
    vec2 back = cell - v.xy * vec2(1., 1.) / max(abs(v.z), .05) * .075;
    float hole = smoothstep(-.5 * px - .001, .5 * px + .001, ventHole(cell)), through = smoothstep(-.004, .004, ventHole(back));
    vec3 face = mix(cement * 1.25, base, render * .6) * mix(.6, 1., smoothstep(.002, .006 + px, min(e.x, e.y)));
    vec3 inner = mix(face * (back.y < cell.y ? .62 : .3), vec3(.045, .048, .045), through);
    c = mix(face, inner, hole);
  }
  // black rain streaks from the joints of the coping
  float s = smoothstep(.55, .9, sideN(vec2(q.x * 2.3, k)) * .6 + sideN(vec2(q.x * 9. + y * .2, y * .7)) * .5) * (.55 + .45 * sideN(vec2(q.x * 17., y * 2.3)));
  s *= 1. - smoothstep(.1, .25 + 1.1 * sideN(vec2(q.x * 3.1, k + 9.)), top);
  c *= mix(vec3(1.), vec3(.42, .41, .39), s * .7);
  c *= mix(.72, 1., smoothstep(0., .07, top));
  // splashed, damp and green at the foot, with an uneven upper edge
  float edge = .1 + .32 * sideN(vec2(q.x * 2.1, k + 4.)) + .06 * mid, damp = 1. - smoothstep(edge * .35, edge, h);
  return mix(c, c * mix(vec3(.5, .52, .44), vec3(.4, .43, .29), smoothstep(.45, .75, broad)), damp * .85);
}
`;
// q: metres from the lower left corner of a glazed front of size S, v toward the eye. base: colour of its metal.
const CIVIC = `
vec3 doorFront(vec3 base, vec2 q, vec2 S, vec3 v, float px, float lit) {
  float aa = max(px, .001), leaf = min(.95, S.x * .26), rail = min(2.12, S.y - .3), x = abs(q.x - S.x * .5), door = step(x, leaf) * step(q.y, rail);
  // side lights of about a metre
  float side = max(S.x * .5 - leaf, .01), n = max(1., floor(side / 1.05 + .5)), sx = fract((x - leaf) / side * n) * side / n;
  float e = x < leaf ? leaf - x : min(sx, side / n - sx), d = min(min(e - .035, abs(q.y - rail) - .035), min(q.y - .05, S.y - q.y - .06));
  if (door > .5) d = min(min(d, min(x - .045, leaf - x - .075)), min(q.y - .2, rail - q.y - .09));
  float frame = 1. - smoothstep(-aa * .5, aa * .5, d), gap = door * (1. - smoothstep(.004, .004 + aa, min(x, abs(leaf - x - .037)))) * min(1., .008 / aa);
  // the hall behind the glass: pale floor, side walls, a rear wall with a notice board, strip lights on the ceiling
  vec3 w = v / max(v.z, .05);
  float deep = 4.2, tf = w.y > 0. ? q.y / w.y : 99., tc = w.y < 0. ? (q.y - S.y - .1) / w.y : 99., t = min(deep, min(tf, tc));
  vec2 h = q - w.xy * t;
  float dim = 1. - .72 * t / deep, wall = step(deep - .001, t), roof = step(tc, t + .001) * (1. - wall);
  vec3 room = mix(vec3(.17, .165, .15), vec3(.2, .2, .185), wall) * mix(1., 1.2, roof);
  vec2 b = abs(vec2(fract(h.x / 3.4) - .5, h.y - 1.55)) - vec2(.3, .42);
  room = mix(room, vec3(.1, .13, .09), wall * step(max(b.x, b.y), 0.));
  float strip = roof * step(abs(fract(h.x / 1.8) - .5), .09);
  float up = 1. - clamp(v.z / max(length(v), .001), 0., 1.), sheen = .1 + .6 * up * up;
  vec3 glass = mix(room * (.25 + .5 * dim), vec3(.2, .25, .3) * (.55 + .45 * smoothstep(.2, 2.6, q.y)), sheen);
  glass *= mix(.6, 1., smoothstep(0., .16, S.y - q.y));
  vec3 c = mix(glass, base * (.92 + .1 * smoothstep(0., .02, d + .03)), frame);
  c = mix(c, vec3(.02), gap);
  // pull handles, and the frosted band at eye height
  float pull = door * (1. - smoothstep(.014, .014 + aa, abs(x - .12))) * step(.75, q.y) * step(q.y, 1.5);
  c = mix(c, vec3(.55, .56, .57), pull * min(1., .028 / aa));
  c = mix(c, vec3(.42, .45, .46), (1. - frame) * step(abs(q.y - 1.34), .045) * .5 * (1. - pull));
  if (lit > .5) boxLit = (1. - frame) * (1. - pull) * vec3(1., .95, .84) * (room * 2.6 * dim + strip * .9) * smoothstep(.3, .85, uBoxNight);
  return c;
}
// white field, red over blue taegeuk turned to the diagonal, a trigram towards each corner; the bars in sixths of the disc
vec3 nationalFlag(vec2 p, float H) {
  p /= H; float aa = max(fwidth(p.x), .002);
  vec2 k = normalize(vec2(3., -2.)), r = vec2(dot(p, k), dot(p, vec2(-k.y, k.x)));
  float R = .25, red = smoothstep(-aa, aa, r.y);
  red = max(red * step(R * .5, length(r - vec2(R * .5, 0.))), 1. - smoothstep(R * .5 - aa, R * .5 + aa, length(r + vec2(R * .5, 0.))));
  vec3 c = mix(vec3(.86, .86, .84), mix(vec3(.02, .06, .28), vec3(.55, .02, .035), red), 1. - smoothstep(R - aa, R + aa, length(p)));
  vec2 g = normalize(vec2(3., 2.)) * vec2(p.x < 0. ? -1. : 1., p.y < 0. ? -1. : 1.), q = vec2(dot(p, g) - .4583, dot(p, vec2(-g.y, g.x)));
  float i = floor((q.x + .0833) / .0625), y = abs(q.x + .0833 - (i + .5) * .0625 + .0104) - .0208;
  // broken bars: 건 none, 곤 all, 감 the outer two, 리 the middle one
  float split = p.x < 0. ? (p.y > 0. ? 0. : 1. - step(.5, abs(i - 1.))) : (p.y < 0. ? 1. : step(.5, abs(i - 1.)));
  float bar = step(-.5, i) * step(i, 2.5) * (1. - smoothstep(-aa * .5, aa * .5, max(y, abs(q.y) - .125))) * (1. - split * (1. - smoothstep(.0104, .0104 + aa, abs(q.y))));
  return mix(c, vec3(.02), bar);
}
`;
export function boxSurface(m) {
  m.onBeforeCompile = sh => {
    sh.uniforms.uBoxNight = night; sh.uniforms.uBoxHomes = homes;
    sh.vertexShader = HEAD + sh.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
vBxS = vec3(1.); vBxK = 1.;
#ifdef USE_INSTANCING
vBxS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
vBxK = fract(sin(dot(floor(instanceMatrix[3].xyz * 4.), vec3(12.9898, 39.346, 78.233))) * 43758.5453);
#endif
vBxP = position * vBxS; vBxN = normal; vBxV = vec3(0., 0., 1.);
#ifdef USE_INSTANCING
{ mat4 bx = modelMatrix * instanceMatrix; vBxV = (cameraPosition - (bx * vec4(position, 1.)).xyz) * mat3(bx) / vBxS; }
#endif
{ vec3 s = vBxS;
  // the normals of a face lean out to its long edges, which is the light on a tube
  if (s.x < .13 && abs(s.x - s.z) < .002 && s.y > s.x * 4. && abs(normal.y) < .5) objectNormal = vec3(position.x, 0., position.z);
  else if (s.y < .13 && abs(s.y - s.z) < .002 && s.x > s.y * 4. && abs(normal.x) < .5) objectNormal = vec3(0., position.y, position.z);
  else if (s.x < .13 && abs(s.x - s.y) < .002 && s.z > s.x * 4. && abs(normal.z) < .5) objectNormal = vec3(position.x, position.y, 0.); }`);
    sh.fragmentShader = HEAD + MASONRY + SIDE + GARDEN + CIVIC + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
float boxLamp = max(0., diffuseColor.r - 4.) * .25;
if (boxLamp > 0.) diffuseColor.rgb = vec3(.6, .62, .6);
{ vec2 bw = vec2(abs(vBxN.x) > .5 ? vBxP.z : vBxP.x, vBxP.y + vBxS.y * .5);
  vec3 pier = masonry(diffuseColor.rgb, bw, vBxS.z > .2 && vBxS.z < .202 ? 1.91 : 99.);
  if (abs(vBxS.x - .31) < .003 && abs(vBxS.z - .31) < .003) diffuseColor.rgb = pier;
  float wall = min(abs(vBxS.z - .1317), abs(vBxS.z - .0417)), step1 = max(fwidth(bw.x), fwidth(bw.y));
  if (wall < .0002) diffuseColor.rgb = sideWall(diffuseColor.rgb, pier, vBxP, vBxS, vBxN, vBxV, step1);
  if (vBxS.z > .2001 && vBxS.z < .2099 && abs(vBxS.y - 2.1) < .001) diffuseColor.rgb = gardenWall(diffuseColor.rgb, pier, vBxP, vBxS, vBxN, vBxV, step1);
  float glazed = abs(vBxS.z - .06155);
  if (glazed < .0004 && vBxN.z > .5) diffuseColor.rgb = doorFront(diffuseColor.rgb, vBxP.xy + vBxS.xy * .5, vBxS.xy, vBxV, step1, step(.06155, vBxS.z));
  if (abs(vBxS.z - .01595) < .0004) {
    if (vBxS.z < .01595 && abs(vBxN.z) > .5) diffuseColor.rgb = nationalFlag(vBxP.xy, vBxS.y);
    // folds of the cloth, deeper towards the loose end
    float t = vBxP.x / vBxS.x + .5;
    diffuseColor.rgb *= .84 + .2 * sin(t * 11. + vBxP.y * 2.4 + vBxK * 6.) * (.35 + .65 * t);
  }
  if (abs(vBxS.z - .0665) < .0002 && abs(vBxP.x) / vBxS.x * 2. + vBxP.y / vBxS.y > .5) discard;
  if (abs(vBxS.z - .3437) < .0002) {
    // every section its own zinc, a shallow cross fold, the flange with its shadow, brown grease and dirt drawn down from the joint
    float up = bw.y / .9, sec = floor(up), y = fract(up) * .9, wide = abs(vBxN.x) > .5 ? vBxS.z : vBxS.x, x = bw.x + sec * 3.1 + vBxK * 40., aa = max(step1, .0015);
    float t = sideH(vec2(sec, vBxK * 91.)), fold = abs(abs(bw.x) / wide - abs(y / .9 - .5));
    vec3 c = diffuseColor.rgb * (.82 + .3 * t) * (.88 + .24 * mix(sideN(vec2(x, y) * 26.), .5, smoothstep(.01, .04, step1)));
    c *= 1. - .14 * (1. - smoothstep(.0, .02 + aa * 3., fold));
    float run = smoothstep(.45, .8, sideN(vec2(x * 15., sec + y * .8))) * smoothstep(.1, .9, y / .9) * (.35 + .65 * step(.5, t));
    c = mix(c, vec3(.12, .085, .055), run * .75);
    c = mix(c, vec3(.2, .15, .1), smoothstep(.55, .9, sideN(vec2(x, bw.y) * 2.3)) * .35);
    c *= mix(1., .4, 1. - smoothstep(.012, .012 + aa, abs(y - .85)));
    diffuseColor.rgb = mix(c, diffuseColor.rgb * 1.25, 1. - smoothstep(.014, .014 + aa, abs(y - .88)));
  }
  if (abs(vBxS.z - .1007) < .0002 && vBxS.y > 1.) {
    // x - z grows evenly round the front corners, so the stripes meet there. Scuffed at bumper height, grey with dust at the foot.
    float t = vBxP.x - vBxP.z, aa = min(.5, step1 * 4.), wear = sideN(vec2(t * 30., bw.y * 13.) + vBxK * 50.);
    float stripe = mix(smoothstep(.5 - aa, .5 + aa, abs(fract((bw.y + t) * 2.6 + vBxK) - .5) * 2.), .5, smoothstep(.2, .5, step1 * 2.6));
    vec3 c = mix(vec3(.02), diffuseColor.rgb, stripe) * (.82 + .25 * wear);
    c = mix(c, vec3(.16, .155, .14), smoothstep(.72, .9, wear) * smoothstep(.3, .1, abs(bw.y - .55)) * .6);
    diffuseColor.rgb = mix(c, vec3(.17, .16, .14), (1. - smoothstep(.0, .16 + .1 * wear, bw.y)) * .55);
  }
  if (abs(vBxS.z - .1873) < .0002 && abs(vBxN.z) > .5) {
    // a lobby 3 m deep and 2.5 m high: where the look through this point meets its floor, ceiling or back wall
    vec3 d = -vBxV; float y = bw.y, k = vBxK, t = 3. / max(abs(d.z), .05), up = y + d.y * t;
    if (up < 0.) t = -y / min(d.y, -.001); else if (up > 2.5) t = (2.5 - y) / max(d.y, .001);
    vec2 at = vec2(vBxP.x + d.x * t, abs(d.z) * t); // across, and in from the glass
    vec3 room = up < 0. ? vec3(.2, .185, .16) * (.8 + .3 * step(.5, fract(at.y / .6))) : up > 2.5 ? vec3(.4, .39, .36) : vec3(.27, .255, .225) * (.7 + .4 * step(.3, sideN(vec2(at.x * .8 + k * 9., 1.))));
    float lit = step(k, .45) * smoothstep(.3, .85, uBoxNight);
    vec3 c = room * mix(.55, .16, clamp(at.y / 3., 0., 1.));
    float f = pow(1. - clamp(abs(normalize(vBxV).z), 0., 1.), 3.);
    c = mix(c, vec3(.42, .47, .53) * (.55 + .45 * y / vBxS.y), (.13 + .6 * f) * (1. - uBoxNight * .85));
    float aa = max(step1, .001), strip = 1. - smoothstep(.05 - aa, .05 + aa, abs(y - 1.35));
    c = mix(c, vec3(.5, .52, .52), strip * .5);
    vec2 e = vBxS.xy * .5 - abs(vBxP.xy); float rim = 1. - smoothstep(.045 - aa, .045 + aa, min(min(e.x, e.y), abs(vBxP.x) + .01)); // two leaves meet in the middle
    boxWorn = rim * .4;
    diffuseColor.rgb = mix(c, vec3(.3, .305, .31), rim);
    boxLit += room * vec3(1., .93, .8) * (lit * .75 * (1. - rim));
  }
  if (abs(vBxS.z - .0273) < .0002) {
    // five or six turns that do not lie quite on each other, held by three ties
    vec2 q = vBxP.xy / vBxS.xy * 2.; float a = atan(q.y, q.x), l = length(q), aa = max(fwidth(l), .004), k = vBxK * 6.28;
    float lane = (l - .72 - .05 * sin(a * 2. + k) - .035 * sin(a * 3. - k * 2.)) / (.085 + .035 * sin(a + k)), strand = abs(fract(lane * 2.5) - .5) * 2.;
    if (vBxN.z < .5 || abs(lane) > 1. + aa * 4.) discard;
    float tie = 1. - smoothstep(.05, .05 + aa, abs(mod(a + k, 2.0944) - 1.05));
    diffuseColor.rgb *= mix(mix(1.7, .35, smoothstep(.45, .95, strand)), 1., smoothstep(.02, .1, aa));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .33, .31), tie);
  }
  float r = length(vBxP.xy), R = vBxS.x * .5, px = fwidth(r), a = atan(vBxP.y, vBxP.x);
  if (vBxS.x > .3 && abs(vBxS.x - vBxS.y) < .003 && vBxS.z < .03) {
    // three broad blades, the hub, wire rings 28 mm apart and eight spokes, the ring of the opening, the case outside it
    float blade = smoothstep(-.2, .3, sin(a * 3. + r * 9.)) * smoothstep(R * .25, R * .32, r);
    vec3 fan = mix(vec3(.018), vec3(.075, .078, .08), blade);
    float ring = 1. - smoothstep(.0014, .0014 + max(px, .0008), abs(fract(r / .028) - .5) * .028), spoke = 1. - smoothstep(.002, .002 + max(px, .0008), abs(sin(a * 4.)) * r * .25);
    float wire = mix(max(ring, spoke), .2, smoothstep(.006, .016, px));
    fan = mix(fan, vec3(.5, .5, .48), max(wire * .8, 1. - smoothstep(R * .2, R * .2 + px, r)));
    diffuseColor.rgb = mix(fan, vec3(.74, .74, .71) * mix(.62, 1., smoothstep(R * .95, R, r)), smoothstep(R * .93 - px, R * .93, r));
  }
  float leaf = vBxS.z > .2 ? vBxS.z - .25 : vBxS.z;
  if (leaf > .0515 && leaf < .0565 && vBxS.y > 1.9 && abs(vBxN.z) > .5) {
    // painted steel sheet: rails, a low and a tall field, in them ribs 90 mm apart or pressed panels
    vec2 q = vec2(vBxP.x + vBxS.x * .5, bw.y), S = vBxS.xy, w = max(fwidth(q), vec2(.0006));
    float mid = S.y * .4, up = step(mid, q.y);
    vec4 f = vec4(.055, mix(.09, mid + .035, up), S.x - .055, mix(mid - .035, S.y - .07, up));
    float shade = 1., pw = max(w.x, w.y);
    if (leaf > .054) { vec2 n = vec2(2., mix(1., 2., up)), c = (f.zw - f.xy) / n, i = floor(clamp((q - f.xy) / c, vec2(0.), n - .01)); f = vec4(f.xy + i * c + .018, f.xy + (i + 1.) * c - .018); }
    vec2 lo = q - f.xy, hi = f.zw - q;
    float d = min(min(lo.x, lo.y), min(hi.x, hi.y)), field = smoothstep(-w.x, w.x, d);
    if (leaf < .054) shade -= field * .3 * (.5 + .5 * sin(q.x / .09 * 6.2832)) * (1. - smoothstep(.02, .05, w.x));
    // pressed in: the upper edge is in shadow, the lower edge catches the light
    float e = .5 * smoothstep(0., .003, .012 + pw - abs(d - .012));
    shade += e * (hi.y < .03 + pw ? -.95 : lo.y < .03 + pw ? .6 : -.45) * (1. - smoothstep(.01, .04, pw));
    // dust and rust along the foot, paint gone dull in streaks
    float n1 = fract(sin(floor(q.x * 23. + vBxS.x * 97.) * 91.7) * 437.5);
    shade *= .9 + .14 * n1;
    diffuseColor.rgb = mix(diffuseColor.rgb * shade, vec3(.13, .075, .045), (1. - smoothstep(.02, .1 + .22 * n1, q.y)) * .7);
  } }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += boxLit + vec3(1., .94, .82) * (boxLamp * 2.);');
  };
  m.customProgramCacheKey = () => 'box-surface-9';
  return m;
}
