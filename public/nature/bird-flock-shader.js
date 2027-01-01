// One bird of a far flock is two triangles: body line and wing tips. The shader alone places thousands of them, nothing is moved by script.
//   uMode 0: teal, a raft on the water that rises into one body winding over the lake. uMode 1: lines of geese or cranes, a V each.
//   aBird: four random shares. aSlot: number of the bird. position.x -1, 0, 1 left wing tip, body, right wing tip, position.z the ends of the body.
export const LINE = 34; // birds in one V

export const HEAD = `
attribute vec4 aBird; attribute float aSlot;
uniform float uMode; uniform float uTime; uniform float uFly; uniform float uPixel; uniform float uSpan; uniform float uLines;
uniform vec3 uGo; uniform vec4 uFrom; uniform vec4 uTo; // xyz, raft: radius in uFrom.w
float bfSoft(float a, float b, float v) { float t = clamp((v - a) / (b - a), 0., 1.); return t * t * (3. - 2. * t); }
// The way of the flock over the lake, r: how far it swings out
vec3 bfWay(float t, float r) {
  return vec3(r * (.62 * sin(t * .043) + .38 * sin(t * .071 + 1.3)), 125. + 48. * sin(t * .059 + .7) + 17. * sin(t * .127), r * (.6 * cos(t * .037 + .4) + .4 * sin(t * .083)));
}
void bfTeal(out vec3 at, out vec3 ahead, out float air) {
  float a = aBird.y * 6.28318, far = sqrt(aBird.z), s = aBird.x;
  // raft: a lumpy sheet of birds that drifts a little
  float lump = .62 + .22 * sin(a * 3. + 1.) + .16 * sin(a * 7. + 2.);
  vec3 raft = vec3(cos(a) * far * lump * uFrom.w * 1.25, .16, sin(a) * far * lump * uFrom.w * .8) + vec3(sin(uTime * .05 + aBird.w * 6.), .03 * sin(uTime * 1.7 + a * 9.), cos(uTime * .04 + aBird.w * 5.));
  // body: the birds behind fly where those in front were some seconds ago, thick here and thin there
  float swing = 260. + uFrom.w * .6, long_ = 24. + 13. * sin(uTime * .061), t = uTime - s * long_, wide = 95. + 55. * sin(t * .19 + s * 6.) + 28. * sin(t * .43 + s * 11.), high = 44. + 27. * sin(t * .23 + s * 5. + 2.);
  vec3 c = bfWay(t, swing), n = bfWay(t + .4, swing) - c; ahead = normalize(n); vec3 side = normalize(vec3(-ahead.z, 0., ahead.x));
  float turn = a + s * 3.2 + t * .16, ends = pow(max(0., sin((s * .94 + .03) * 3.14159)), .45);
  vec3 body = c + side * cos(turn) * far * wide * ends + vec3(0., sin(turn) * far * high * ends, 0.) + 1.6 * sin(vec3(1.3, 1.7, 1.1) * uTime + aBird.wyz * 40.);
  air = bfSoft(0., 1., uFly * 1.7 - .7 * aBird.w); at = uFrom.xyz + mix(raft, body, air) + uGo * air;
  ahead = mix(vec3(sin(aBird.w * 6.28), 0., cos(aBird.w * 6.28)), ahead, step(.02, air));
}
void bfLine(out vec3 at, out vec3 ahead, out float air) {
  float line = floor(aSlot / ${LINE}.), slot = aSlot - line * ${LINE}., arm = mod(slot, 2.) * 2. - 1., row = ceil(slot / 2.);
  vec3 way = uTo.xyz - uFrom.xyz; way.y = 0.; float len = max(length(way), 1.), own = fract(sin(line * 12.99) * 43758.5); ahead = way / len; vec3 side = vec3(-ahead.z, 0., ahead.x);
  float p = fract(uTime * (15. + own * 2.) / len + line / uLines + own * .05);
  // one arm of the V is longer than the other, and nobody keeps an exact place
  float skew = arm > 0. ? 1. : .55 + .4 * own; row *= skew;
  at = mix(uFrom.xyz, uTo.xyz, p) + side * (own - .5) * 620. - ahead * row * 2.6 * uSpan + side * arm * row * 1.15 * uSpan + side * sin(uTime * .11 + row * .16 + own * 9.) * row * .35;
  at.y += (34. + 46. * own) * bfSoft(0., .07, p) * bfSoft(1., .9, p) + .5 * sin(uTime * .7 + slot) + 1.; air = bfSoft(0., .02, p) * bfSoft(1., .97, p);
}
`;

export const PLACE = `
vec3 transformed;
{
  vec3 at, ahead; float air, size = uSpan;
  if (uMode < .5) bfTeal(at, ahead, air); else { bfLine(at, ahead, air); size *= step(.01, air); }
  // far off a bird is a speck that faces the eye, never smaller than two pixels or so: flat and seen from the side it would fall between them
  vec3 away = at - (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz; float least = step(.0001, size) * uPixel * length(away), speck = bfSoft(.7, 1.6, least / max(size, .0001)); size = max(size, least);
  vec3 side = normalize(vec3(-ahead.z, 0., ahead.x)); float open = uMode < .5 ? bfSoft(.02, .2, air) : 1., beat = sin(uTime * (uMode < .5 ? 46. : 21.) + aBird.w * 40.);
  vec3 near = side * position.x * (.12 + .38 * open) * (1. - .12 * beat * beat) + ahead * position.z * .34 + vec3(0., abs(position.x) * .26 * beat * open, 0.);
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  transformed = at + size * mix(near, right * position.x * .5 + up * (position.z * .22 + abs(position.x) * .3 * beat * open), speck);
}
`;

/** Corners and numbers of n birds: { position, bird, slot, index } */
export function flock(n) {
  const position = new Float32Array(n * 12);
  const bird = new Uint16Array(n * 16);
  const slot = new Float32Array(n * 4);
  const index = new Uint16Array(n * 6);
  let seed = 11;
  const next = () => (seed = (seed * 16807) % 2147483647) % 65536;
  for (let k = 0; k < n; k++) {
    position.set([0, 0, 1, 0, 0, -1, -1, 0, .1, 1, 0, .1], k * 12);
    const own = [next(), next(), next(), next()];
    for (let c = 0; c < 4; c++) bird.set(own, k * 16 + c * 4);
    slot.fill(k, k * 4, k * 4 + 4);
    index.set([0, 2, 1, 0, 1, 3].map(v => v + k * 4), k * 6);
  }
  return { position, bird, slot, index };
}
