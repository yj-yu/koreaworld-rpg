// The material of the people: every corner is looked up by its number in the texture of shapes, posed by motion.js with the numbers of its person from the table
// and the key poses of the task, and coloured from the outfit. The small flowers of work trousers are drawn in the fragment shader.
import { CHANNELS } from './body.js';
import { TONES } from './dress.js';
import { COLUMNS, GIVEN, MOTION } from './motion.js';
import { CORNERS, LINES, LOOP, PER_LINE, PER_ROW, POSE } from './shapes.js';
import { BEATS, LAP_HEIGHTS } from './sport/play.js';

export { COLUMNS };
const OWN = GIVEN.length / 4;

const lanes = (names, texel) => names.map((n, i) => `${n} = ${texel(i >> 2)}.${'xyzw'[i & 3]};`).join(' ');
const each = (n, line) => Array.from({ length: n }, (_, i) => line(i)).join(' ');

const HEAD = `
uniform highp sampler2D uPnShapes; uniform highp sampler2D uPnTable;
uniform float uPnNow; uniform vec2 uPnMan;
attribute vec2 aSlot; // first person in the table, people in this instance
varying vec3 vPnCoat; varying vec3 vPnLit; varying vec3 vPnAt; varying float vPnLook;
${[...GIVEN, ...CHANNELS].map(n => `float ${n};`).join(' ')}
${MOTION}
#define SHAPES(x, y) texelFetch(uPnShapes, ivec2(x, y), 0)
#define PLACES(i) texelFetch(uPnTable, ivec2(${OWN} + (i), row), 0)
#define KEY(task, key) ivec2((task) % ${PER_LINE} * ${LOOP} + (key) * ${POSE}, ${LINES.tasks} + (task) / ${PER_LINE})
void person() {
  float size = ${CORNERS}. / aSlot.y; float which = floor((position.x + .5) / size); int row = int(aSlot.x + which + .5); int corner = int(position.x - which * size + .5);
  ${each(OWN, i => `vec4 t${i} = texelFetch(uPnTable, ivec2(${i}, row), 0);`)}
  ${lanes(GIVEN, i => 't' + i)}
  corner += int(aFrom + .5); int shape = int(aShape + .5);
  float at = fract(uPnNow / aCycle + aSeed) * 4.; pnTaskA = pnTaskB = aTask; pnKeyA = floor(at); pnKeyB = mod(pnKeyA + 1., 4.); pnMix = pnSmooth(fract(at));
  if (aWay < 0.) {
    pnBeat(uPnNow); int k = int(pnKey);
    if (aWay > -2.5 && aWay < -1.5) { int n = (k + 1) % ${LAP_HEIGHTS}; pnA1 = PLACES(k / 4)[k % 4]; pnB1 = PLACES(n / 4)[n % 4]; }
    else {
      vec4 a = PLACES(k), b = PLACES((k + 1) % ${BEATS}); pnA0 = a.x; pnA1 = a.y; pnA2 = a.z; pnA3 = a.w; pnB0 = b.x; pnB1 = b.y; pnB2 = b.z; pnB3 = b.w;
      if (aWay > -1.5) pnActs();
    }
  }
  ivec2 from = KEY(int(pnTaskA + .5), int(pnKeyA)), to = KEY(int(pnTaskB + .5), int(pnKeyB));
  ${each(POSE, i => `vec4 k${i} = mix(texelFetch(uPnShapes, from + ivec2(${i}, 0), 0), texelFetch(uPnShapes, to + ivec2(${i}, 0), 0), pnMix);`)}
  ${lanes(CHANNELS, i => 'k' + i)}
  vec4 p = SHAPES(corner, shape * 2), n = SHAPES(corner, shape * 2 + 1);
  pnPx = p.x; pnPy = p.y; pnPz = p.z; pnNx = n.x; pnNy = n.y; pnNz = n.z;
  pnPose(p.w, uPnNow, uPnMan.x, uPnMan.y);
  int dress = int(aDress + .5); vec4 colour = SHAPES(dress % ${PER_ROW} * ${TONES} + int(n.w + .5), ${LINES.outfits} + dress / ${PER_ROW});
  vPnCoat = colour.rgb * (.92 + .16 * fract(aSeed * 17.)); vPnAt = p.xyz; vPnLook = colour.w;
}
`;

const PAINT = `
uniform vec3 uPnFill; varying vec3 vPnCoat; varying vec3 vPnLit; varying vec3 vPnAt; varying float vPnLook;
float pnH(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }
vec3 pnPaint() {
  vec3 c = vPnCoat;
  if (vPnLook > .5 && vPnLook < 1.5) {
    vec2 q = vec2(vPnAt.x + vPnAt.z, vPnAt.y) * 24.; vec2 i = floor(q); vec2 at = fract(q) - .3 - .4 * vec2(pnH(i), pnH(i + 7.)); float fine = 1. - smoothstep(.25, .8, fwidth(q.y));
    c = mix(c, mix(vec3(.62, .34, .4), vec3(.6, .52, .3), step(.6, pnH(i + 3.))), (1. - smoothstep(.14, .24, length(at))) * fine * .7);
  }
  return c;
}
`;

/** drawn: the texture of the shapes, table: the texture of the people */
export function peopleUniforms(THREE, drawn, table) {
  return {
    uPnShapes: { value: drawn }, uPnTable: { value: table },
    uPnNow: { value: 0 }, uPnMan: { value: new THREE.Vector2(1e6, 1e6) }, uPnFill: { value: new THREE.Color(0) },
  };
}

export function peopleMaterial(THREE, uniforms) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD)
      .replace('#include <beginnormal_vertex>', 'person();\nvec3 objectNormal = vec3(pnNx, pnNy, pnNz);\nvPnLit = normalMatrix * objectNormal;')
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3(pnPx, pnPy, pnPz);');
    s.fragmentShader = PAINT + s.fragmentShader
      .replace('#include <color_fragment>', 'diffuseColor.rgb = pnPaint();')
      // hat brims, nets and arms from afar are one sheet, lit alike from both sides
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.;\nvec3 normal = normalize(vPnLit);\nvec3 nonPerturbedNormal = normal;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * (vPnLook > 1.5 ? vec3(1.) : uPnFill);');
  };
  m.customProgramCacheKey = () => 'country-people-2';
  return m;
}
