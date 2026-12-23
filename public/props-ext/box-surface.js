// What the plain boxes of the street box pool (box-pool.js) stand for, drawn in their material: no triangles and no texture.
//   Pipes: a long box of equal thin sides (gas risers, downpipes, poles) is lit as a round tube.
//   Fans: the thin square on an air conditioner outdoor unit becomes the round fan opening behind its wire guard.
//   Side walls (sideKit in alley-life.js): the depth of a box says what it is. 131.7 mm is a small window behind its bar cage, looked
//   into through the cage; 41.7 mm a window filled in with block or render.
//   Gates: a leaf of a house gate (house-gates.js), told by its thickness, has ribs or pressed panels between plain rails.
//   Piers: a box 0.31 m square is a brick or block pier of a garden wall (house-walls.js).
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
const HEAD = 'varying vec3 vBxP;\nvarying vec3 vBxS;\nvarying vec3 vBxN;\nvarying vec3 vBxV;\n';
// p: metres from the middle of the box, S its size, n the face, v toward the eye, px metres per pixel, blocks: the box as block work
const SIDE = `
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
export function boxSurface(m) {
  m.onBeforeCompile = sh => {
    sh.vertexShader = HEAD + sh.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
vBxS = vec3(1.);
#ifdef USE_INSTANCING
vBxS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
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
    sh.fragmentShader = HEAD + MASONRY + SIDE + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 bw = vec2(abs(vBxN.x) > .5 ? vBxP.z : vBxP.x, vBxP.y + vBxS.y * .5);
  vec3 pier = masonry(diffuseColor.rgb, bw, 99.);
  if (abs(vBxS.x - .31) < .003 && abs(vBxS.z - .31) < .003) diffuseColor.rgb = pier;
  float wall = min(abs(vBxS.z - .1317), abs(vBxS.z - .0417)), step1 = max(fwidth(bw.x), fwidth(bw.y));
  if (wall < .0002) diffuseColor.rgb = sideWall(diffuseColor.rgb, pier, vBxP, vBxS, vBxN, vBxV, step1);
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
  } }`);
  };
  m.customProgramCacheKey = () => 'box-surface-3';
  return m;
}
