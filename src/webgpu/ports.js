// Every GLSL to TSL port. A port recognises its shader by a uniform or marker only that shader has.
import * as ground from './ports/ground.js';
import * as facade from './ports/facade.js';
import * as water from './ports/water.js';
import * as life from './ports/life.js';
import { float, positionView, uniform } from 'three/tsl';
import { portEach } from './ports/facade-patch.js';
import { portText } from './ports/water-glsl.js';
import { ShaderLib } from 'three/src/renderers/shaders/ShaderLib.js';

const areas = [ground, facade, water, life];
const glsl = areas.flatMap(a => a.glsl), patched = areas.flatMap(a => a.patched);
// What still has no port, by name, with the number of materials. Read it in the console as __koopUnported.
export const unported = globalThis.__koopUnported = new Map();
export const missing = key => unported.set(key, (unported.get(key) || 0) + 1);

// A whole shader no area claims runs from its own GLSL. The empty one is a clone about to be filled.
const portWhole = material => portText(material, { onError: e => { console.warn('[webgpu]', material.name, e.message); missing(material.name || Object.keys(material.uniforms).join(',')); } });
export const findPort = material => glsl.find(([is]) => is(material))?.[1] || (material.fragmentShader ? portWhole : () => {});

const BASE = { MeshStandardMaterial: 'standard', MeshPhysicalMaterial: 'physical', MeshLambertMaterial: 'lambert', MeshBasicMaterial: 'basic', MeshPhongMaterial: 'phong', MeshToonMaterial: 'toon', PointsMaterial: 'points', SpriteMaterial: 'sprite', LineBasicMaterial: 'basic', MeshDepthMaterial: 'depth' };
const EACH = new Set(['MeshStandardMaterial', 'MeshPhysicalMaterial', 'MeshLambertMaterial', 'MeshBasicMaterial']);
// The node renderer converts built-in materials and drops onBeforeCompile. Run the patch on Three's own
// source once, only to collect its uniform objects and to recognise it, then apply the port.
export function portPatch(node, material, renderer) {
  const thin = material.userData.thinLine; // public/lib/thin-line.js
  if (thin) { node.opacityNode = uniform(1).onObjectUpdate(({ renderer: r, camera }) => thin.at(r, camera)).div(positionView.z.negate().max(1e-3)).min(float(1)); return; }
  const lib = ShaderLib[BASE[material.type]];
  if (!lib || !Object.hasOwn(material, 'onBeforeCompile')) return;
  const shader = { uniforms: {}, vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader, defines: material.defines || {} };
  try { material.onBeforeCompile(shader, renderer); } catch (e) { console.warn('[webgpu] patch', material.name, e); }
  // A patch no area claims runs from its own GLSL, with uniforms per material: landmarks and many small props.
  const port = patched.find(([is]) => is(shader, material))?.[1] || (EACH.has(material.type) && portEach);
  if (port) port(node, shader, material);
  else missing('patch ' + (material.name || Object.keys(shader.uniforms).join(',') || material.type).slice(0, 80));
}
