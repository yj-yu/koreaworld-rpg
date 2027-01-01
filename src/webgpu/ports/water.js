// Han river, lakes, streams, sky, clouds, stars, moon, weather and light in the air.
import { portLake } from './lake.js';
import { portHan } from './water-han.js';

// glsl: [is(material), port(material)] for whole ShaderMaterials. Sky, stars, moon, weather and small lights run
// from their own text through portText() in water-glsl.js, like every shader without an entry here.
export const glsl = [
  [m => 'uLakeFrame' in m.uniforms, portLake],
  [m => 'uRiverSky' in m.uniforms, portHan],
];
// patched: [is(shader, material), port(nodeMaterial, shader, material)] for onBeforeCompile patches.
export const patched = [];
