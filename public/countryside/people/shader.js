// The material of the people: every corner is looked up by its number in the texture of shapes, posed by motion.js with the numbers of its person from the table
// and the key poses of the task, and coloured from the outfit. The small flowers of work trousers are drawn in the fragment shader.
import { CHANNELS } from './body.js';
import { TONES } from './dress.js';
import { GIVEN, MOTION } from './motion.js';
import { CORNERS, LINES, LOOP, PER_LINE, POSE } from './shapes.js';

export const COLUMNS = GIVEN.length / 4; // texels of a person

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
void person() {
  float size = ${CORNERS}. / aSlot.y; float which = floor((position.x + .5) / size); int row = int(aSlot.x + which + .5); int corner = int(position.x - which * size + .5);
  ${each(COLUMNS, i => `vec4 t${i} = texelFetch(uPnTable, ivec2(${i}, row), 0);`)}
  ${lanes(GIVEN, i => 't' + i)}
  corner += int(aFrom + .5); int shape = int(aShape + .5); int task = int(aTask + .5); int left = (task % ${PER_LINE}) * ${LOOP}; int line = ${LINES.tasks} + task / ${PER_LINE};
  float at = fract(uPnNow / aCycle + aSeed) * 4.; int key = int(at); float mixed = pnSmooth(fract(at)); int from = left + key * ${POSE}; int to = left + (key + 1) % 4 * ${POSE};
  ${each(POSE, i => `vec4 k${i} = mix(SHAPES(from + ${i}, line), SHAPES(to + ${i}, line), mixed);`)}
  ${lanes(CHANNELS, i => 'k' + i)}
  vec4 p = SHAPES(corner, shape * 2), n = SHAPES(corner, shape * 2 + 1);
  pnPx = p.x; pnPy = p.y; pnPz = p.z; pnNx = n.x; pnNy = n.y; pnNz = n.z;
  pnPose(p.w, uPnNow, uPnMan.x, uPnMan.y);
  vec4 colour = SHAPES(int(aDress + .5) * ${TONES} + int(n.w + .5), ${LINES.outfits});
  vPnCoat = colour.rgb * (.92 + .16 * fract(aSeed * 17.)); vPnAt = p.xyz; vPnLook = colour.w;
}
`;

const PAINT = `
uniform vec3 uPnFill; varying vec3 vPnCoat; varying vec3 vPnLit; varying vec3 vPnAt; varying float vPnLook;
float pnH(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }
vec3 pnPaint() {
  vec3 c = vPnCoat;
  if (vPnLook > .5) {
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
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * uPnFill;');
  };
  m.customProgramCacheKey = () => 'country-people-1';
  return m;
}
