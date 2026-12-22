// Cars, citizens, the avatar and street props on the node renderer. facade-patch.js runs the shipped GLSL.
// This file only rewrites the few lines that need something a node material does differently.
import { Fn, attribute, positionLocal, select, vec3 } from 'three/tsl';
import { ShaderLib } from 'three/src/renderers/shaders/ShaderLib.js';
import { getDFGLUT } from 'three/src/renderers/shaders/DFGLUTData.js';
import { portEach } from './facade-patch.js';
import { drawsFlat, fitBuffers } from './life-buffers.js';

const cut = (text, from, to) => { if (!text.includes(from)) throw Error('life patch: not found ' + from.slice(0, 60)); return text.replace(from, () => to); };

// Plain globals such as "float wM,wZ;" live in main() here. No function of the game reads them.
function globalsIntoMain(text) {
  const at = text.search(/void\s+main\s*\(/);
  let depth = 0, moved = '', head = '';
  for (const part of text.slice(0, at).split(/(?<=[;{}\n])/)) {
    const plain = depth === 0 && /^\s*(?:float|int|bool|vec[234])\s+\w+(?:\s*,\s*\w+)*\s*;$/.test(part);
    if (plain) moved += part; else head += part;
    depth += part.endsWith('{') ? 1 : part.endsWith('}') ? -1 : 0;
  }
  return moved ? head + text.slice(at).replace('{', () => '{' + moved) : text;
}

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

// The merged crowd holds every body in one mesh and leaves main() for the ones a walker does not use.
// A node vertex stage cannot leave early. Those triangles collapse to a point and skip the bone lookups.
function foldCrowd(text) {
  if (!/gl_Position\s*=\s*vec4\([^;]*\);\s*return;/.test(text)) return text;
  // Blinking takes its seed from the clothes of the walker. The instance number changes when the crowd is sorted.
  let t = text.replace('float(gl_InstanceID)', 'mod(abs(aLk.x)+abs(aLk.y),997.)').replace(/void\s+main\s*\(\s*\)\s*\{/, '$&bool folded=false;').replace(/gl_Position\s*=\s*vec4\([^;]*\);\s*return;/g, 'folded=true;');
  t = cut(t, 'bM(_b0,_y0,_y1,_fr,_r0,_r1,_r2);', 'if(!folded)bM(_b0,_y0,_y1,_fr,_r0,_r1,_r2);');
  t = cut(t, 'if(_w0<.999&&_b1!=_b0){vec4 _s0', 'if(!folded&&_w0<.999&&_b1!=_b0){vec4 _s0');
  t = cut(t, 'if(aFade.z>0.){', 'if(!folded&&aFade.z>0.){');
  return cut(t, '#include <project_vertex>', 'if(folded)transformed=vec3(0.);\n#include <project_vertex>');
}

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

const STOCK = { MeshStandardMaterial: ShaderLib.standard, MeshLambertMaterial: ShaderLib.lambert, MeshBasicMaterial: ShaderLib.basic, MeshToonMaterial: ShaderLib.toon, MeshPhysicalMaterial: ShaderLib.physical };
export function portLife(node, shader, material) {
  fillUniforms(shader, material, STOCK[material.type]);
  shader.vertexShader = plainNames(lampInWorld(foldCrowd(globalsIntoMain(shader.vertexShader))));
  shader.fragmentShader = keepFinish(globalsIntoMain(shader.fragmentShader));
  packVaryings(shader);
  // Shop signs keep night brightness in a light map slot and take its lighting out of the shader.
  if (!shader.fragmentShader.includes('#include <lights_fragment_maps>')) node.setupLightMap = () => null;
  // The basic shader writes its colour itself. No light model may run after it.
  if (material.isMeshBasicMaterial) node.lights = false;
  // Shadows are drawn with one material for all, so customDepthMaterial of the crowd is not used. Same rule here.
  // The shadow pass reads the material of the game, not the converted one.
  if (/attribute float aKd;/.test(shader.vertexShader)) {
    material.castShadowPositionNode = Fn(() => select(attribute('aKd', 'float').sub(attribute('aAnim', 'vec3').z).abs().greaterThan(.5), vec3(0), positionLocal))();
    material.version++;
  }
  portEach(node, shader, material);
  keepFlat(node, shader);
}
