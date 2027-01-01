// The vertex shader of the birds and the small texture it reads: one row of numbers for every flock. The way of a flock is in motion.js; here are the steps and pecks
// on the ground, the beat of the wings, the bank in a turn and the dark waves that run through a cloud of teal when many birds tilt at once.
import { MOTION_GLSL } from './motion.js';

export const ROWS = 24;
export const COLUMNS = 9;

const pack = ([r, g, b]) => {
  const byte = v => Math.round(255 * v ** 2.2);
  return byte(r) + 256 * byte(g) + 65536 * byte(b);
};

/** Writes a flock into row i. f: the flight of motion.js, swims: whether it floats at the first and the second place, step: metres it walks when feeding, 0: at rest */
export function writeRow(data, i, kind, f, { back, swims, step }) {
  const c = kind.colours.map(pack);
  data.set([
    f.x, f.y, f.z, f.angle,
    f.length, f.rise, f.v, f.h,
    f.circle, f.hold, f.calm, f.climb,
    f.blend, f.bend, f.end, back ? 1 : 0,
    kind.trunk, kind.half, kind.neck, kind.leg,
    kind.chord, kind.hz, kind.amp, kind.glide,
    step, swims[0] ? 1 : 0, swims[1] ? 1 : 0, kind.family ? 1 : 0,
    c[0], c[1], c[2], c[3],
    c[4], c[5], pack(kind.crown || kind.colours[2]), 0,
  ], i * COLUMNS * 4);
}

export const HEAD = `
uniform highp sampler2D uFlock; uniform float uTau[${ROWS}]; uniform float uClock; uniform float uPixel;
attribute vec3 aPart; attribute vec3 aFar; attribute vec4 aAir0; attribute vec4 aAir1; attribute vec4 aGround0; attribute vec4 aGround1; attribute vec2 aFlock;
varying vec3 vFeather; varying vec3 vLit; varying float vWing;
vec3 birdP; vec3 birdN;
float fX; float fY; float fZ; float fAngle; float fLength; float fRise; float fV; float fH; float fCircle; float fHold; float fCalm; float fClimb; float fBlend; float fBend; float fEnd;
${MOTION_GLSL}
vec3 feather(float v) { return vec3(mod(v, 256.), mod(floor(v / 256.), 256.), floor(v / 65536.)) / 255.; }
void bird() {
  int row = int(aFlock.x + .5); bool near = aFlock.y > .5; bool second = !near && aPart.z > .5;
  vec3 q = near ? position : aFar; int part = int((near ? aPart.x : aPart.y) + .5);
  vec4 air = second ? aAir1 : aAir0; vec4 ground = second ? aGround1 : aGround0;
#define COL(i) texelFetch(uFlock, ivec2(i, row), 0)
  vec4 a = COL(0), b = COL(1), c = COL(2), d = COL(3), body = COL(4), wing = COL(5), way = COL(6), paint = COL(7), paint2 = COL(8);
  birdN = vec3(0., 1., 0.); vFeather = vec3(0.); vWing = 0.;
  if (air.w < 0.) { birdP = vec3(a.x, a.y - 50., a.z); return; } // the place of a second bird that there is not
  fX = a.x; fY = a.y; fZ = a.z; fAngle = a.w; fLength = b.x; fRise = b.y; fV = b.z; fH = b.w; fCircle = c.x; fHold = c.y; fCalm = c.z; fClimb = c.w; fBlend = d.x; fBend = d.y; fEnd = d.z;
  bool back = d.w > .5; float t = uTau[row];
  moBird(air.x, air.y, air.z, air.w, ground.x, ground.y, back ? ground.w : ground.z, back ? ground.z : ground.w, t);
  float trunk = body.x, halfSpan = body.y, neck = body.z, leg = body.w, seed = fract(sin(dot(ground.xy, vec2(12.9898, 78.233))) * 43758.5453);
  bool swims = (t - air.w < fEnd / 2. ? way.y : way.z) > .5; float rest = 1. - moA, open = smoothstep(0., .3, moA);

  // on the ground: slow loops of a step or two, head down most of the time; on the water only a drift
  float s1 = uClock * .13 + seed * 40., s2 = uClock * .083 + seed * 71., feeds = step(.001, way.x) * rest * (swims ? 0. : 1.);
  float peck = feeds * smoothstep(-.3, .2, sin(uClock * .6 + seed * 50.));
  vec2 loop = way.x * rest * vec2(sin(s1), cos(s2)); float yaw0 = way.x > 0. ? atan(.13 * cos(s1), -.083 * sin(s2)) : seed * 6.28;
  float turn = mod(moW - yaw0 + 9.42477796, 6.28318531) - 3.14159265, yaw = yaw0 + turn * smoothstep(0., .25, moA);

  // measures: feet or water line at 0
  float high = swims ? .04 * trunk + (leg + .1 * trunk) * open : leg + .06 * trunk;
  float beat = uClock * 6.28318531 * wing.y * (.93 + .14 * seed) + seed * 40., still = wing.w > 0. ? smoothstep(1. - 2. * wing.w, 1.15 - 2. * wing.w, sin(uClock * .35 + seed * 9.)) : 0.;
  float amp = wing.z * (1. - still), wave = 0., bank = 0.;
  if (fCircle > 0.) { // birds tilt one after the other: a dark band wanders through the cloud
    wave = pow(max(0., sin(.045 * air.x + .03 * air.z + .9 * t)), 4.) * moA;
    bank = moA * (fV * fV / (9.81 * fCircle) * (1. - smoothstep(0., 1., (t - fHold) / fCalm)) + .8 * wave);
  }
  vec3 p, n; vec3 colour;
  if (part == 0) {
    p = q * trunk; if (q.z < -.5) p.z -= leg * .7 * way.w * open; // the legs of a crane trail behind its tail
    n = normalize(vec3(q.x * 3., q.y * 2. + .08, q.z * .6)); colour = mix(feather(paint.y), feather(paint.x), smoothstep(-.05, .1, q.y));
    if (q.z < -.5) colour = mix(colour, feather(paint2.x), way.w * (1. - open)); // and a standing one drops dark plumes over it
  } else if (part == 1 || part == 4) {
    float up = neck > trunk * .6 ? 1.3 : 1.05, down = -asin(clamp(high / neck, 0., .9)), tilt = mix(mix(up, down, peck), .05, open);
    float along = part == 4 ? 1. : q.z; p = vec3(0., .04, .36) * trunk + vec3(0., sin(tilt), cos(tilt)) * neck * along;
    p += part == 4 ? q * mix(trunk, .5, .4) : vec3(q.xy, 0.) * trunk * (1. - q.z);
    n = normalize(vec3(q.x * 5., .8, .2)); colour = feather(part == 1 || q.y < .06 && q.z < .2 ? paint.z : q.z > .2 ? paint2.y : paint2.z);
  } else {
    float lift = amp * sin(beat) + .08, bend = .35 * amp * sin(beat - 1.);
    p = vec3(q.x * (.1 * trunk + halfSpan * q.y * (1. - .25 * lift * lift)), .07 * trunk + halfSpan * (q.y * lift + q.y * q.y * bend), .1 * trunk + q.z * wing.x);
    vec3 shut; n = vec3(0., 1., 0.); vWing = open;
    if (part == 2) { shut = q.y > .1 ? vec3(q.x * .05, .06, -.64) : q.z > 0. ? vec3(q.x * .12, .12, .22) : vec3(q.x * .18, -.02, -.1); shut *= trunk; colour = mix(feather(paint.w), feather(paint2.x), q.y > .1 ? (near ? 1. - open : .7) : 0.); }
    else { // the outer wing is a leg on the ground and hidden on the water
      shut = vec3(q.x * .07 * trunk, -.02 * trunk, .05 * trunk + (q.y > .9 ? .02 : q.y > .1 ? .05 : -.03) * trunk); if (q.y > .9 && !swims) shut.y = -high;
      colour = mix(feather(paint2.y), q.y > .9 ? feather(paint2.x) : feather(paint.w), open);
    }
    p = mix(shut, p, open);
  }
  // from far away a bird is never smaller than some two pixels, up to six times its size
  vec3 at = vec3(moX + loop.x, moY, moZ + loop.y); vec3 eye = cameraPosition - modelMatrix[3].xyz;
  float size = clamp(distance(eye, at) * uPixel * 2.2 / mix(trunk + neck, 2. * halfSpan, open), 1., 6.);
  float cb = cos(bank), sb = sin(bank); p.xy = vec2(p.x * cb - p.y * sb, p.x * sb + p.y * cb); n.xy = vec2(n.x * cb - n.y * sb, n.x * sb + n.y * cb); p.y += high;
  float cy = cos(yaw), sy = sin(yaw); birdP = at + size * vec3(cy * p.x + sy * p.z, p.y, cy * p.z - sy * p.x); birdN = vec3(cy * n.x + sy * n.z, n.y, cy * n.z - sy * n.x);
  vFeather = colour * (1. - .45 * wave);
}
`;

/** Lambert material whose corners come from bird() */
export function birdMaterial(THREE, uniforms) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD)
      .replace('#include <beginnormal_vertex>', 'bird();\nvec3 objectNormal = birdN;\nvLit = normalMatrix * birdN;')
      .replace('#include <begin_vertex>', 'vec3 transformed = birdP;');
    s.fragmentShader = 'uniform vec3 uFill;\nvarying vec3 vFeather; varying vec3 vLit; varying float vWing;\n' + s.fragmentShader
      .replace('#include <color_fragment>', 'diffuseColor.rgb = vFeather * (gl_FrontFacing ? 1. : 1. - .4 * vWing);')
      // both sides of a wing are lit as the bird is, from above
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.;\nvec3 normal = normalize(vLit);\nvec3 nonPerturbedNormal = normal;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * uFill;');
  };
  m.customProgramCacheKey = () => 'country-birds-1';
  return m;
}
