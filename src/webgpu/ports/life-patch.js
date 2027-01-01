// Cars, the avatar and street props on the node renderer. facade-patch.js runs the shipped GLSL.
// This file only rewrites the few lines that need something a node material does differently.
import { ShaderLib } from 'three/src/renderers/shaders/ShaderLib.js';
import { getDFGLUT } from 'three/src/renderers/shaders/DFGLUTData.js';
import { portEach } from './facade-patch.js';
import { drawsFlat, fitBuffers } from './life-buffers.js';

const cut = (text, from, to) => { if (!text.includes(from)) throw Error('life patch: not found ' + from.slice(0, 60)); return text.replace(from, () => to); };

// Street lamps on people and trees work in world space. The node material has that point already, with bones
// and instances applied, so the instance matrix is not bound a second time.
const LAMP = /vec4 lw=vec4\(transformed,1\.\);\s*#ifdef USE_INSTANCING\s*lw=instanceMatrix\*lw;\s*#endif\s*lw=modelMatrix\*lw;/;
const WORLD_NORMAL = `#ifdef USE_INSTANCING
mat3 lampTurn=mat3(instanceMatrix);vec3 ln=normalize(mat3(modelMatrix)*(lampTurn*(objectNormal/vec3(dot(lampTurn[0],lampTurn[0]),dot(lampTurn[1],lampTurn[1]),dot(lampTurn[2],lampTurn[2])))));
#else
vec3 ln=normalize(mat3(modelMatrix)*objectNormal);
#endif
`;
const lampInWorld = text => text.replace(LAMP, 'vec4 lw=worldPosition;').replace('vec3 ln=inverseTransformDirection(transformedNormal,viewMatrix);', () => '\n' + WORLD_NORMAL);

// WebGL reads zero from a uniform that is declared and never set. Values Three sets by itself are listed here too.
const OWN = { lightMapIntensity: m => m.lightMapIntensity, dfgLUT: () => getDFGLUT() };
function fillUniforms(shader, material, stock) {
  const known = stock.vertexShader + stock.fragmentShader, text = shader.vertexShader + shader.fragmentShader;
  for (const [, names] of text.matchAll(/\buniform\s+(?:(?:high|medium|low)p\s+)?\w+\s+([^;{}]+);/g)) {
    for (const [name] of names.matchAll(/\b[A-Za-z_]\w*/g)) {
      if (!shader.uniforms[name] && !new RegExp('uniform [^;]*\\b' + name + '\\b').test(known)) shader.uniforms[name] = { value: null };
    }
  }
  for (const name in OWN) if (new RegExp('\\b' + name + '\\b').test(text)) {
    shader.uniforms[name] = { get value() { return OWN[name](material); } };
    shader.fragmentShader = `uniform ${name === 'dfgLUT' ? 'sampler2D' : 'float'} ${name};\n` + shader.fragmentShader;
  }
}

// The runner starts the last part of a patch at the first line that names gl_FragColor. Rim light and sky fill of
// the avatar come before that, so this line brings them in.
const SUM = /vec3 outgoingLight\s*=[^;]*;/;
function keepFinish(text) {
  const [, after] = text.split(SUM);
  return after && /outgoingLight\s*[-+*]?=/.test(after.split('#include <opaque_fragment>')[0].replace(/#ifdef USE_(SHEEN|CLEARCOAT)[\s\S]*?#endif/g, ''))
    ? text.replace(SUM, m => m + '\ngl_FragColor.a=diffuseColor.a;\n') : text;
}
// WGSL and GLSL keep names with two underscores for themselves, and the runner puts a prefix and "_" in front.
const plainNames = text => text.replace(/\b_+(\w+)(?=\s*\()/g, 'u_$1');

// WebGPU passes 16 values between the stages, Three uses some of them, and a taxi alone has eleven. Small ones
// share a vec4 here. The names stay as macros, so the text of the game does not change.
const SIZE = { float: 1, vec2: 2, vec3: 3 };
function packVaryings(shader) {
  const DECLARED = /\b(flat\s+)?varying\s+(\w+)\s+([^;\[]+);/g, own = {};
  for (const [, flat, type, list] of shader.vertexShader.matchAll(DECLARED)) for (const n of list.split(',')) own[n.trim()] = { flat: !!flat, size: SIZE[type] };
  // Three's own names are read by its nodes.
  for (const n of ['vViewPosition', 'vNormal', 'vFogDepth', 'vColor', 'vWorldPosition']) delete own[n];
  if (Object.keys(own).length < 8) return;
  const bins = [];
  for (const [n, v] of Object.entries(own).filter(([, v]) => v.size).sort((a, b) => b[1].size - a[1].size)) {
    let bin = bins.find(b => b.flat === v.flat && b.used + v.size <= 4);
    if (!bin) bins.push(bin = { flat: v.flat, used: 0, names: [] });
    bin.names.push([n, 'xyzw'.slice(bin.used, bin.used += v.size)]);
  }
  const shared = bins.filter(b => b.names.length > 1), moved = new Set(shared.flatMap(b => b.names.map(([n]) => n)));
  const head = shared.map((b, i) => `${b.flat ? 'flat ' : ''}varying vec4 vPack${i};\n` + b.names.map(([n, at]) => `#define ${n} vPack${i}.${at}\n`).join('')).join('');
  for (const stage of ['vertexShader', 'fragmentShader']) shader[stage] = head + shader[stage].replace(DECLARED, (all, flat, type, list) => {
    const keep = list.split(',').map(n => n.trim()).filter(n => !moved.has(n));
    return keep.length ? `${flat || ''}varying ${type} ${keep.join()};` : '';
  });
}

// "flat varying" holds a class number, such as brake lamp or window. The runner would blend it across the triangle.
function keepFlat(node, shader) {
  const names = new Set();
  for (const [, list] of shader.vertexShader.matchAll(/\bflat\s+varying\s+\w+\s+([^;]+);/g)) for (const n of list.split(',')) names.add('kg_' + n.trim());
  if (names.size) drawsFlat(node);
  const setup = node.setupPosition;
  node.setupPosition = function (builder) {
    fitBuffers(builder.renderer);
    const make = builder.getVaryingFromNode;
    builder.getVaryingFromNode = function (from, name, ...rest) {
      const v = make.call(this, from, name, ...rest);
      if (names.has(name)) { v.interpolationType = 'flat'; if (builder.renderer.backend.isWebGPUBackend) v.interpolationSampling = 'first'; }
      return v;
    };
    return setup.call(this, builder);
  };
}

export const STOCK = { MeshStandardMaterial: ShaderLib.standard, MeshLambertMaterial: ShaderLib.lambert, MeshBasicMaterial: ShaderLib.basic, MeshToonMaterial: ShaderLib.toon, MeshPhysicalMaterial: ShaderLib.physical };
export function portLife(node, shader, material) {
  fillUniforms(shader, material, STOCK[material.type]);
  shader.vertexShader = plainNames(lampInWorld(shader.vertexShader));
  shader.fragmentShader = keepFinish(shader.fragmentShader);
  packVaryings(shader);
  // Shop signs keep night brightness in a light map slot and take its lighting out of the shader.
  if (!shader.fragmentShader.includes('#include <lights_fragment_maps>')) node.setupLightMap = () => null;
  // The basic shader writes its colour itself. No light model may run after it.
  if (material.isMeshBasicMaterial) node.lights = false;
  portEach(node, shader, material);
  keepFlat(node, shader);
}
