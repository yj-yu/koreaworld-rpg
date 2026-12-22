// Han river, lakes, streams, sky, clouds, stars and moon.
import { portLake } from './lake.js';

// glsl: [is(material), port(material)] for whole ShaderMaterials.
export const glsl = [
  [m => 'uLakeFrame' in m.uniforms, portLake],
];
// patched: [is(shader, material), port(nodeMaterial, shader, material)] for onBeforeCompile patches.
export const patched = [];
