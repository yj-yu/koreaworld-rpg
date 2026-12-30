// The material of the animals: every corner is looked up by its number in the texture of shapes, posed by motion.js with the numbers of its animal from the
// table, and coloured from its coat. Patches of dairy cows and the locks of wool are drawn in the fragment shader, fixed to the body.
import { TONES } from './coats.js';
import { PELTS } from './safari/pelts.js';
import { GIVEN, KNOWN, MOTION } from './motion.js';
import { CORNERS, NUMBERS, shapes } from './shapes.js';

export const COLUMNS = 5; // texels of an animal

const lanes = (names, texel) => names.map((n, i) => `${n} = ${texel(i >> 2)}.${'xyzw'[i & 3]};`).join(' ');

const head = () => `
uniform highp sampler2D uAnShapes; uniform highp sampler2D uAnTable;
uniform float uAnNow; uniform vec2 uAnMan;
attribute vec2 aSlot; // first animal in the table, animals in this instance
varying vec3 vAnCoat; varying vec3 vAnLit; varying vec3 vAnAt; varying vec2 vAnLook;
${[...GIVEN, ...KNOWN].map(n => `float ${n};`).join(' ')}
${MOTION}
void animal() {
  float size = ${CORNERS}. / aSlot.y; float which = floor((position.x + .5) / size); int row = int(aSlot.x + which + .5); int corner = int(position.x - which * size + .5);
#define ROW(i) texelFetch(uAnTable, ivec2(i, row), 0)
#define KNOWN(i, line) texelFetch(uAnShapes, ivec2(i, ${shapes().rows.length * 2} + line), 0)
  vec4 t0 = ROW(0), t1 = ROW(1), t2 = ROW(2), t3 = ROW(3), t4 = ROW(4);
  ${lanes(GIVEN, i => 't' + i)}
  int shape = int(t4.y + .5); int kind = max(0, (shape - 1) / 2) * ${NUMBERS}; int coat = int(t4.z + .5) * ${TONES};
  vec4 k0 = KNOWN(kind, 0), k1 = KNOWN(kind + 1, 0), k2 = KNOWN(kind + 2, 0), k3 = KNOWN(kind + 3, 0), k4 = KNOWN(kind + 4, 0);
  ${lanes(KNOWN, i => 'k' + i)}
  vec4 p = texelFetch(uAnShapes, ivec2(corner, shape * 2), 0), n = texelFetch(uAnShapes, ivec2(corner, shape * 2 + 1), 0);
  anPx = p.x; anPy = p.y; anPz = p.z; anNx = n.x; anNy = n.y; anNz = n.z;
  anPose(p.w, uAnNow, uAnMan.x, uAnMan.y);
  vec4 colour = KNOWN(coat + int(n.w + .5), 1);
  vAnCoat = colour.rgb * (.94 + .12 * fract(aSeed * 17.)); vAnAt = p.xyz; vAnLook = vec2(KNOWN(coat, 1).w, aSeed);
}
`;

const PAINT = `
uniform vec3 uAnFill; varying vec3 vAnCoat; varying vec3 vAnLit; varying vec3 vAnAt; varying vec2 vAnLook;
float anH(vec3 p) { p = fract(p * vec3(.1031, .1130, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float anN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.); return mix(mix(mix(anH(i), anH(i + e.yxx), f.x), mix(anH(i + e.xyx), anH(i + e.yyx), f.x), f.y), mix(mix(anH(i + e.xxy), anH(i + e.yxy), f.x), mix(anH(i + e.xyy), anH(i + 1.), f.x), f.y), f.z); }
${PELTS}
vec3 anPaint() {
  float fine = 1. - smoothstep(.02, .08, fwidth(vAnAt.y) + fwidth(vAnAt.z)); vec3 c = vAnCoat;
  if (vAnLook.x > 2.5) c = anPelt(c, vAnAt, vAnLook, fine);
  else if (vAnLook.x > 1.5) c *= .8 + .4 * mix(.5, anN(vAnAt * 26. + vAnLook.y * 40.), fine);
  else if (vAnLook.x > .5) c = mix(vec3(.018, .017, .017), c, smoothstep(.46, .5, anN(vAnAt * vec3(2.6, 3., 2.9) + vAnLook.y * 60. + 5.)));
  else c *= .92 + .16 * mix(.5, anN(vAnAt * vec3(22., 9., 22.) + vAnLook.y * 30.), fine);
  return c;
}
`;

/** drawn: the texture of the shapes, table: the texture of the animals */
export function animalUniforms(THREE, drawn, table) {
  return {
    uAnShapes: { value: drawn }, uAnTable: { value: table },
    uAnNow: { value: 0 }, uAnMan: { value: new THREE.Vector2(1e6, 1e6) }, uAnFill: { value: new THREE.Color(0) },
  };
}

export function animalMaterial(THREE, uniforms) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + head())
      .replace('#include <beginnormal_vertex>', 'animal();\nvec3 objectNormal = vec3(anNx, anNy, anNz);\nvAnLit = normalMatrix * objectNormal;')
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3(anPx, anPy, anPz);');
    s.fragmentShader = PAINT + s.fragmentShader
      .replace('#include <color_fragment>', 'diffuseColor.rgb = anPaint();')
      // ears, tails and rails are one sheet, lit alike from both sides
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.;\nvec3 normal = normalize(vAnLit);\nvec3 nonPerturbedNormal = normal;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * uAnFill;');
  };
  m.customProgramCacheKey = () => 'country-animals-2';
  return m;
}
