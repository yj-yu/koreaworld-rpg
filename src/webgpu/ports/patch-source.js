// The GLSL a game patch leaves behind, on Three's own source of the same material, with the uniform objects it uses.
import { ShaderLib } from 'three/src/renderers/shaders/ShaderLib.js';

const BASE = { MeshStandardMaterial: 'standard', MeshPhysicalMaterial: 'physical', MeshLambertMaterial: 'lambert', MeshBasicMaterial: 'basic', MeshPhongMaterial: 'phong', MeshToonMaterial: 'toon', PointsMaterial: 'points', SpriteMaterial: 'sprite', LineBasicMaterial: 'basic', MeshDepthMaterial: 'depth' };
export function patchOf(material, renderer) {
  const lib = ShaderLib[BASE[material.type]];
  if (!lib || !Object.hasOwn(material, 'onBeforeCompile')) return null;
  const shader = { uniforms: {}, vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader, defines: material.defines || {} };
  try { material.onBeforeCompile(shader, renderer); } catch (e) { console.warn('[webgpu] patch', material.name, e); }
  return shader;
}
