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
//   House plinths (house-gates.js): a depth of 45.7 mm is a trowelled cement band, bare or painted, with flaked paint, newer patches and a damp foot.
//   Alley stairs (hill-stairs.js): a height of a whole number of 50 mm and 2.3 mm is a cement step, trowelled and worn at the nose; a slab
//   61.2 to 64.1 mm thick is a flight seen from afar, the last digits say how many steps to draw on it.
//   Shop backs (shop-ac.js): a depth of 343.7 mm is a galvanised sheet duct with flanged joints 0.9 m apart.
//   Covered market streets (market-arcade-look.js): a sheet 12.7 or 13.7 mm thick is a milky roof panel on steel ribs, the thicker one
//   the crown with the lamp tubes under it. Daylight comes through it.
//   Church fronts (props/church-blocks.js): a depth of 231.3 mm is a brick or stone face.
//   Service drops (drop-fittings.js): a depth of 27.3 mm is a coil of spare telephone cable tied up on the wall.
//   Pillar guards (bay-guards.js): a depth of 100.7 mm is a foam corner guard with yellow and black stripes that wind round it.
//   Civic entrances (civic-fronts.js): a depth of 61.3 mm is a glazed double door with side lights and a transom, 61.8 mm the same with
//   the hall lit after dark; 15.7 mm is the national flag (also street-flags.js), 16.2 mm a flag of one colour, 66.5 mm the triangular board of a gable.
//   Smooth paint (school-blocks.js, church-blocks.js): a box hung upside down (turned half round in the plane of the wall) is a painted part of
//   a building, without the chips and rust of street furniture. Its depth in centimetres ends in .27 on window glass (the sky or the street
//   mirrored in a dark pane), and is 7.27 on leaded coloured glass.
//   Food stalls (market-arcade-look.js): a board 20.7 mm thick is a chalk menu (made-up lines, no words), a slab 26.1 mm high a mung
//   bean pancake (round, browned rim, rounded edge), 45.1 and 40.1 mm high a heap of sliced rice rolls. Lit by the stall bulb after dark.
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
const lamps = { get value() { return globalThis.__marketLamps ?? 0; } }; // market roofs, off when the shops are shut
const night = { get value() { return city()?.relief?.night?.value ?? 0; } };
const homes = { get value() { const r = city()?.windowRates; return r ? r[0] + r[1] * .5 : 0; } };
// One number carries two, as WebGPU allows only 16 varyings: vBxK, a number of the box from 0 to 1, and vBxF, 1 on smooth paint.
const NUMBERS = 'float vBxF, vBxK;\n';
const HEAD = 'varying float vBxQ;\nvarying vec3 vBxP;\nvarying vec3 vBxS;\nvarying vec3 vBxN;\nvarying vec3 vBxV;\n';
// p: metres from the middle of the box, S its size, n the face, v toward the eye, px metres per pixel, blocks: the box as block work
const SIDE = `
uniform float uBoxNight;
uniform float uBoxLamps;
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
// p: metres from the middle of the box, S its size, k a number of its own, px metres per pixel. The lowest 0.25 m are in the ground.
const PLINTH = `
vec3 plinth(vec3 base, vec3 p, vec3 S, vec3 n, float k, float px) {
  vec2 q = vec2(p.x + k * 40., p.y + S.y * .5);
  float top = S.y - q.y, h = q.y - .25, bare = step(.25, base.g);
  float broad = sideN(q * vec2(1.1, 1.7)), mid = sideN(q * vec2(6., 4.) + 3.1), fine = mix(sideN(q * 47.), .5, smoothstep(.006, .02, px));
  vec3 cement = vec3(.37, .36, .33) * (.8 + .22 * mid + .16 * fine), c = base * (.84 + .18 * broad + .08 * mid + .1 * fine);
  // paint blistered off from the foot up, the cement shows
  float flake = broad * .3 + sideN(q * vec2(4., 5.)) * .4 + sideN(q * 19.) * .3 - mix(.54, .82, smoothstep(0., .45, h)) - .12 * (1. - k);
  c = mix(c, cement * .72, smoothstep(0., .03 + px, flake) * .85 * (1. - bare));
  // a square made good with another mix, about one in three metres and a half
  vec2 at = vec2(floor(q.x / 3.5), 1.), r = vec2(sideH(at), sideH(at + 7.)), d = vec2(.25 + .3 * r.x, .16) - abs(vec2(fract(q.x / 3.5) * 3.5 - 1. - r.y * 1.4, h - .22) + .02 * (mid - .5));
  c = mix(c, mix(base * 1.12, cement * 1.12, bare) * (.92 + .16 * fine), smoothstep(-.003 - px, .003 + px, min(d.x, d.y)) * step(r.y, .5) * .92);
  // rain runs over the edge, the street splashes the foot, moss where it stays damp
  float run = smoothstep(.5, .85, sideN(vec2(q.x * 7., k * 9.)) * .6 + sideN(vec2(q.x * 19., q.y * 1.5)) * .4) * (1. - smoothstep(.05, .5, top));
  c *= mix(vec3(1.), vec3(.6, .59, .56), run * .7);
  float wet = 1. - smoothstep(.02, .1 + .22 * sideN(vec2(q.x * 2.1, k + 4.)) + .06 * mid, h);
  c = mix(c, c * mix(vec3(.55, .54, .48), vec3(.4, .43, .29), smoothstep(.55, .8, broad)), wet * .85);
  // the trowelled edge: dust on top, a worn light rim, never quite straight
  if (n.y > .5) return mix(base, cement, .5) * .95;
  return c * (1. + .22 * (1. - smoothstep(.004, .014 + px, top)));
}
`;
// base, p metres from the middle of the box, S its size, n the face, v toward the eye, k a number of its own, px metres per pixel. Uphill is +z.
const STAIR = `
vec3 stairStep(vec3 base, vec3 p, vec3 S, vec3 n, float k, float px) {
  bool tread = n.y > .5;
  vec2 q = vec2(p.x + k * 40., tread ? p.z : p.y);
  float deep = p.z + S.z * .5, down = S.y * .5 - p.y, rim = S.x * .5 - abs(p.x);
  float broad = sideN(q * vec2(1.3, 2.1)), mid = sideN(q * vec2(7., 9.) + 3.1), fine = mix(sideN(q * 61.), .5, smoothstep(.004, .015, px));
  vec3 c = base * (.8 + .2 * broad + .14 * mid + .12 * fine);
  // made good with fresh cement here and there
  float patch1 = step(.72, k) * smoothstep(.0, .02 + px, .22 + .2 * k - abs(p.x - (k - .86) * 5.) + .05 * mid);
  c = mix(c, base * 1.22 * (.94 + .1 * fine), patch1 * .8);
  if (tread) {
    // the nose is worn pale, dirt and a little moss gather at the back and by the walls
    float back = smoothstep(.12, .0, S.z - .2 - deep) * (.5 + .5 * mid), walls = smoothstep(.3, .0, rim) * (.45 + .55 * broad);
    c *= 1. + .16 * (1. - smoothstep(.02, .05 + px, deep));
    c = mix(c, c * vec3(.5, .5, .43), max(back, walls) * .8);
    c *= mix(1.06, .92, smoothstep(.25, .7, rim) * smoothstep(.4, .7, broad));
  } else {
    float run = smoothstep(.45, .85, sideN(vec2(q.x * 9., k * 9.)) * .6 + sideN(vec2(q.x * 23., p.y * 2.)) * .4) * smoothstep(.02, .1, down);
    c *= mix(vec3(.86), vec3(.56, .54, .5), run * .75);
    c *= 1. + .25 * (1. - smoothstep(.008, .016 + px, down));
    c *= mix(1., .7, smoothstep(.08, .19, down));
  }
  return c;
}
vec3 stairSlab(vec3 base, vec3 p, vec3 S, vec3 n, vec3 v, float k, float px) {
  if (n.y < .5) return base * .7;
  float steps = floor((S.y - .0611) * 1e4 + .5), pitch = S.z / max(steps, 1.), f = fract((p.z + S.z * .5) / pitch), a = px / pitch;
  float share = .06 + .5 * smoothstep(-.05, .75, -v.z / max(length(v), .01));
  float riser = mix(1. - smoothstep(share - a, share + a, f), share, smoothstep(.35, .8, a));
  vec3 c = base * (.84 + .2 * sideN(vec2(p.x * 1.3 + k * 40., p.z * 2.)) + .12 * sideN(vec2(p.x * 7., floor((p.z + S.z * .5) / pitch) * 3.7)));
  c *= mix(1., .62, smoothstep(.35, .0, S.x * .5 - abs(p.x)) * .6);
  return c * mix(1.04, .62, riser);
}
`;
// c: the colour of the pane, p metres from the middle of the box, S its size, v toward the eye, k a number of its own, px metres per pixel
const PANE = `
vec3 windowGlass(vec3 c, vec3 p, vec3 S, vec3 v, float k, float px) {
  vec3 d = normalize(v);
  if (S.z < .08) {
    // small pieces between lead strips, seen from outside: deep and dull by day
    vec2 g = vec2(p.x / .15 + .5 * mod(floor(p.y / .2), 2.), p.y / .2), f = abs(fract(g) - .5);
    float h = sideH(floor(g) + k * 7.), lead = smoothstep(.5 - .05 - px * 4., .5, max(f.x, f.y)) * (1. - smoothstep(.02, .06, px) * .6);
    c = mix(c * (.55 + .9 * h), c.brg * (.6 + .5 * h), step(.8, h));
    c = mix(c, vec3(.02), lead);
  }
  // a net curtain behind half of the plain panes, drawn to one side
  float cx = (p.x * (k > .5 ? 1. : -1.)) / S.x + .5, net = step(.08, S.z) * step(S.y, 2.4) * step(.5, fract(k * 7.3)) * (1. - smoothstep(.36, .4, cx));
  c = mix(c, vec3(.3, .29, .265) * (.7 + .4 * sin(p.x * 70.) * (1. - smoothstep(.01, .03, px))), net * .8);
  // eye below the pane: it mirrors the sky, above it the street
  float up = smoothstep(-.12, .3, -d.y), e = 1. - clamp(d.z, 0., 1.);
  vec3 sky = mix(vec3(.13, .135, .14), mix(vec3(.4, .46, .52), vec3(.24, .36, .54), up), up) * (.86 + .28 * sideN(vec2(p.x * .7 - d.x * 5. + k * 9., p.y * .5 - d.y * 6.)));
  // the houses across the street, about 23 m off (estimate): a roof line, rows of windows, bent a little by the pane
  float far = 23. / max(d.z, .25), w = px * far / 5.;
  vec2 q = vec2(p.x - d.x * far, p.y - d.y * far) + (vec2(sideN(p.xy * 2.1 + k * 31.), sideN(p.xy * 1.7 + k * 17.)) - .5) * 1.1;
  float lot = floor(q.x / 11.), r = sideH(vec2(lot, k > .5 ? 3. : 8.)), roof = 3. + 7. * r;
  vec2 g = abs(fract(vec2(q.x / 2.6, q.y / 3.1 + .5 + .3 * r)) - .5);
  float open = (1. - smoothstep(.2, .27, g.x)) * (1. - smoothstep(.16, .23, g.y)) * (1. - smoothstep(.15, .6, w));
  vec3 house = mix(vec3(.27, .25, .22), vec3(.15, .115, .1), sideH(vec2(lot, 5.))) * (1. - .7 * open);
  sky = mix(house, sky, smoothstep(roof - .15 - w, roof + .15 + w, q.y));
  vec3 o = mix(c * .75, sky * (1. - .93 * uBoxNight), (S.z < .08 ? .1 : .2) + .7 * e * e * e);
  // the pane sits back in its frame
  vec2 h = S.xy * .5 - abs(p.xy);
  return o * mix(.45, 1., smoothstep(0., .09, S.y * .5 - p.y)) * mix(.7, 1., smoothstep(0., .05, h.x));
}
`;
export function boxSurface(m) {
  m.onBeforeCompile = sh => {
    sh.uniforms.uBoxNight = night; sh.uniforms.uBoxLamps = lamps; sh.uniforms.uBoxHomes = homes;
    sh.vertexShader = HEAD + sh.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
vBxS = vec3(1.); vBxQ = .4;
#ifdef USE_INSTANCING
vBxS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
vBxQ = .4 * fract(sin(dot(floor(instanceMatrix[3].xyz * 4.), vec3(12.9898, 39.346, 78.233))) * 43758.5453);
#endif
vBxP = position * vBxS; vBxN = normal; vBxV = vec3(0., 0., 1.);
#ifdef USE_INSTANCING
{ mat4 bx = modelMatrix * instanceMatrix; vBxV = (cameraPosition - (bx * vec4(position, 1.)).xyz) * mat3(bx) / vBxS;
  if (instanceMatrix[1].y < -.6 * vBxS.y) { vBxQ += .5; vBxP.xy *= -1.; vBxN.xy *= -1.; vBxV.xy *= -1.; } }
#endif
{ vec3 s = vBxS;
  // the normals of a face lean out to its long edges, which is the light on a tube
  if (s.x < .13 && abs(s.x - s.z) < .002 && s.y > s.x * 4. && abs(normal.y) < .5) objectNormal = vec3(position.x, 0., position.z);
  else if (s.y < .13 && abs(s.y - s.z) < .002 && s.x > s.y * 4. && abs(normal.x) < .5) objectNormal = vec3(0., position.y, position.z);
  else if (s.x < .13 && abs(s.x - s.y) < .002 && s.z > s.x * 4. && abs(normal.z) < .5) objectNormal = vec3(position.x, position.y, 0.);
  // the rounded edge of a pancake
  if (abs(s.y - .0261) < .0002 && abs(normal.y) < .5) objectNormal = vec3(position.x, position.y * .6, position.z); }`);
    sh.fragmentShader = HEAD + NUMBERS + MASONRY + SIDE + GARDEN + CIVIC + PLINTH + STAIR + PANE + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
vBxF = step(.45, vBxQ); vBxK = (vBxQ - vBxF * .5) * 2.5;
float boxLamp = max(0., diffuseColor.r - 4.) * .25;
if (boxLamp > 0.) diffuseColor.rgb = vec3(.6, .62, .6);
{ vec2 bw = vec2(abs(vBxN.x) > .5 ? vBxP.z : vBxP.x, vBxP.y + vBxS.y * .5);
  vec3 pier = masonry(diffuseColor.rgb, bw, vBxS.z > .2 && vBxS.z < .202 ? 1.91 : 99.);
  if (abs(vBxS.x - .31) < .003 && abs(vBxS.z - .31) < .003 || abs(vBxS.z - .2313) < .0002) diffuseColor.rgb = pier;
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
  if (abs(vBxS.z - .0457) < .0002) diffuseColor.rgb = plinth(diffuseColor.rgb, vBxP, vBxS, vBxN, vBxK, step1);
  if (vBxS.x > .9 && vBxS.z > .15 && vBxS.y > .14 && abs(fract(vBxS.y * 20.) - .046) < .003) diffuseColor.rgb = stairStep(diffuseColor.rgb, vBxP, vBxS, vBxN, vBxK, step1);
  if (vBxS.x > .9 && vBxS.z > .9 && vBxS.y > .06115 && vBxS.y < .06415) diffuseColor.rgb = stairSlab(diffuseColor.rgb, vBxP, vBxS, vBxN, vBxV, vBxK, max(fwidth(vBxP.z), .001));
  if (vBxS.y > .0125 && vBxS.y < .0139 && vBxS.x > 2. && abs(vBxN.y) > .5) {
    // ribs about 2 m apart with a thinner bar between, one bar along the middle of the sheet, both long edges in steel
    float bay = vBxS.x / max(1., floor(vBxS.x / 2. + .5)), x = vBxP.x + vBxS.x * .5, z = abs(vBxP.z), ax = max(fwidth(vBxP.x), .002), az = max(fwidth(vBxP.z), .002);
    float d = abs(fract(x / bay + .5) - .5) * bay, h = abs(fract(x / bay) - .5) * bay, crown = step(.0132, vBxS.y), under = step(vBxN.y, 0.);
    float steel = max(1. - smoothstep(.045, .045 + ax, d), 1. - smoothstep(.035, .035 + az, vBxS.z * .5 - z));
    steel = max(steel, .8 * max(1. - smoothstep(.014, .014 + ax, h), (1. - crown) * (1. - smoothstep(.014, .014 + az, z))));
    // dust lies in drifts, washed down between the bars
    float dust = sideN(vec2(vBxP.x * 1.7 + vBxK * 50., vBxP.z * 5.)) * .6 + sideN(vec2(vBxP.x * 9., vBxP.z * 1.3)) * .4;
    vec3 sheet = diffuseColor.rgb * mix(.8, 1.12, crown) * (.78 + .3 * dust);
    // a tube 1.2 m long under every other rib bay
    float tube = under * crown * step(fract(x / bay * .5), .5) * (1. - smoothstep(.6, .6 + ax, h)) * (1. - smoothstep(.05, .05 + az, z));
    diffuseColor.rgb = mix(sheet, vec3(.09, .1, .1), steel);
    boxLit += under * (1. - steel) * sheet * (.62 * (1. - uBoxNight) * mix(.75, 1.25, crown) + vec3(1., .86, .66) * .3 * uBoxLamps * mix(.6, 1.2, crown));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.85), tube);
    boxLit = mix(boxLit, vec3(1., .95, .85) * (.25 + 1.6 * uBoxLamps), tube);
  }
  if (abs(vBxS.x - .0207) < .0002) {
    // chalk menu: dark green board in a wooden frame, five lines of dish and price on both faces
    vec2 q = vec2(vBxP.z, vBxP.y), hs = vBxS.zy * .5;
    float fr = step(min(hs.x - abs(q.x), hs.y - abs(q.y)), .014), t = (hs.y - .03 - q.y) / .04, row = floor(t), ry = fract(t);
    float line = step(0., row) * step(row, 4.) * step(.3, ry) * step(ry, .72), xl = q.x + hs.x - .035;
    float dish = step(0., xl) * step(xl, .09 + .12 * sideH(vec2(row, vBxK * 7.))) * step(.42, sideH(floor(vec2(xl / .011, row + vBxK * 31.))));
    float price = step(hs.x - .1, q.x) * step(q.x, hs.x - .035) * step(.4, sideH(floor(vec2(q.x / .01, row * 3. + 9.))));
    float chalk = line * max(dish, price) * (.65 + .35 * sideN(q * 90.));
    vec3 bd = vec3(.03, .05, .04) * (.8 + .4 * sideN(q * 14.)) + vec3(.035) * smoothstep(.55, .9, sideN(q * 30. + 3.));
    diffuseColor.rgb = abs(vBxN.x) > .5 ? mix(mix(bd, vec3(.5, .5, .44), chalk), vec3(.17, .085, .03), fr) : vec3(.17, .085, .03);
    boxLit += diffuseColor.rgb * .45 * uBoxLamps;
  }
  if (abs(vBxS.y - .0261) < .0002) {
    // pancake: golden middle, a browned rim and a crisp dark edge; the square's corners are the darker fried edge
    float r = length(vBxP.xz) / (vBxS.x * .5), top = step(.5, vBxN.y);
    vec3 c = mix(diffuseColor.rgb * 1.5, diffuseColor.rgb * .75, smoothstep(.55, .95, r)) * (.8 + .4 * sideN(vBxP.xz * 40. + vBxK * 9.));
    c = mix(c, vec3(.06, .16, .03), step(.88, sideH(floor(vBxP.xz * 36.) + vBxK)) * step(r, .8) * top);
    diffuseColor.rgb = mix(diffuseColor.rgb * .7, mix(c, diffuseColor.rgb * .45, step(1., r)), top);
    boxLit += diffuseColor.rgb * .5 * uBoxLamps;
  }
  if (abs(vBxS.y - .0451) < .0002 || abs(vBxS.y - .0401) < .0002) {
    // rice rolls: rows of slices on top (laver ring, rice, a coloured middle), laver on the sides
    vec2 g = vBxP.xz / .036, i = floor(g), f = fract(g) - .5;
    float d = length(f), core = sideH(i + vBxK * 13.);
    vec3 mid = core < .3 ? vec3(.7, .5, .05) : core < .6 ? vec3(.5, .12, .04) : vec3(.12, .3, .05);
    vec3 slice = d > .44 ? vec3(.02, .03, .02) : d > .38 ? vec3(.03, .05, .03) : d > .17 ? vec3(.72, .7, .64) : mid;
    diffuseColor.rgb = vBxN.y > .5 ? slice : vec3(.03, .045, .03) * (.8 + .4 * sideN(vBxP.xy * 50.));
    boxLit += diffuseColor.rgb * .5 * uBoxLamps;
  }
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
  if (vBxF > .5) {
    boxWorn = 0.;
    if (abs(fract(vBxS.z * 100.) - .27) < .03 && vBxN.z > .5 && diffuseColor.r < 1.) diffuseColor.rgb = windowGlass(diffuseColor.rgb, vBxP, vBxS, vBxV, vBxK, step1);
    else if (abs(vBxN.y) < .5) {
      // clouded by the years, and rain has drawn thin grey runs down from the upper edge
      vec2 q = vec2(bw.x + vBxK * 40., bw.y); float down = vBxS.y - bw.y;
      float run = smoothstep(.52, .9, sideN(vec2(q.x * 5., vBxK * 9.)) * .55 + sideN(vec2(q.x * 21., q.y * .6)) * .45) * (1. - smoothstep(.1, .5 + 1.4 * sideN(vec2(q.x * 3., 4.)), down));
      diffuseColor.rgb *= (.93 + .1 * sideN(q * vec2(.8, 1.3))) * mix(vec3(1.), vec3(.66, .65, .62), run * .6);
    }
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
  m.customProgramCacheKey = () => 'box-surface-13';
  return m;
}
