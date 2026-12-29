// Every GLSL to TSL port. A port recognises its shader by a uniform or marker only that shader has.
import * as ground from './ports/ground.js';
import * as facade from './ports/facade.js';
import * as water from './ports/water.js';
import * as life from './ports/life.js';
import { NodeMaterial } from 'three/webgpu';
import { float, positionView, uniform } from 'three/tsl';
import { portEach, portPatched } from './ports/facade-patch.js';
import { portText } from './ports/water-glsl.js';
import { patchOf } from './ports/patch-source.js';

const areas = [ground, facade, water, life];
const glsl = areas.flatMap(a => a.glsl), patched = areas.flatMap(a => a.patched);
// What still has no port, by name, with the number of materials. Read it in the console as __koopUnported.
export const unported = globalThis.__koopUnported = new Map();
export const missing = key => unported.set(key, (unported.get(key) || 0) + 1);

// A whole shader no area claims runs from its own GLSL. The empty one is a clone about to be filled.
const portWhole = material => portText(material, { onError: e => { console.warn('[webgpu]', material.name, e.message); missing(material.name || Object.keys(material.uniforms).join(',')); } });
export const findPort = material => glsl.find(([is]) => is(material))?.[1] || (material.fragmentShader ? portWhole : () => {});

const EACH = new Set(['MeshStandardMaterial', 'MeshPhysicalMaterial', 'MeshLambertMaterial', 'MeshBasicMaterial']);
// The node renderer converts built-in materials and drops onBeforeCompile. Run the patch on Three's own
// source once, only to collect its uniform objects and to recognise it, then apply the port.
export function portPatch(node, material, renderer) {
  const thin = material.userData.thinLine; // public/lib/thin-line.js
  if (thin) { node.opacityNode = uniform(1).onObjectUpdate(({ renderer: r, camera }) => thin.at(r, camera)).div(positionView.z.negate().max(1e-3)).min(float(1)); return; }
  const far = material.userData.farLine; // the same file
  if (far) { node.opacityNode = float(far.metres).div(positionView.z.negate().max(1)).clamp(far.least, 1); return; }
  const shader = patchOf(material, renderer);
  if (!shader) return;
  // A patch no area claims runs from its own GLSL, with uniforms per material: landmarks and many small props.
  const port = patched.find(([is]) => is(shader, material))?.[1] || (EACH.has(material.type) && portEach);
  if (port) port(node, shader, material);
  else missing('patch ' + (material.name || Object.keys(shader.uniforms).join(',') || material.type).slice(0, 80));
}

// Three draws all shadows with one material and passes customDepthMaterial by. Things that take their shape from it alone get
// their points from its shader here: dogs, the parts of windows, the wood of street trees, the shrubs of parks and the deer of
// Seoul Forest. The others have a rule in their own port or need none.
const SHAPED = new Set(['people-dog-shadow', 'facade-relief-depth1', 'signal-pole-shadow', 'street-tree-shadow', 'park-planting-1d', 'seoulsup-deer-depth']), asked = new WeakSet();
// Three cuts a shadow with the picture of the material. The wood of a tree stands in the picture of its twigs, mostly on clear
// spots, so its branches had none. A shadow shader that reads no picture throws a whole shadow (renderer.js).
export const whole = new WeakSet();
export function portShadow({ customDepthMaterial: dark }, material, renderer) {
  if (asked.has(material)) return;
  asked.add(material);
  if (!SHAPED.has(dark.customProgramCacheKey())) return;
  const shader = patchOf(dark, renderer);
  // There is no way out of the picture for a point here, so copies without a shadow (outer layers of fur) fold into one spot.
  shader.vertexShader = shader.vertexShader.replace(/(#include <project_vertex>)\s*(if \(.+?\)) gl_Position = vec4\(2\., 2\., 2\., 1\.\);/, '$2 transformed = vec3(0.);\n$1');
  shader.casts = true;
  if (!shader.fragmentShader.includes('#include <map_fragment>')) whole.add(material);
  portPatched(new NodeMaterial(), shader, dark);
  material.castShadowPositionNode = dark.castShadowPositionNode;
  material.version++; // Three keeps what it found for the shadow of a material until this changes
}
