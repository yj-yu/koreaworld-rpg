// Terrain, plaza, roads, pavements and painted markings.
import { portStandard } from './patched-standard.js';

// glsl: [is(material), port(material)] for whole ShaderMaterials.
export const glsl = [];
// patched: [is(shader, material), port(nodeMaterial, shader, material)] for onBeforeCompile patches.
export const patched = [
  // Roads, kerbs, pavements and markings share one mesh. Its vertex colours carry packed lane data.
  [s => s.fragmentShader.includes('rdDash('), portStandard],
  // Terrain, the far ground sheets and the station plaza.
  [s => s.fragmentShader.includes('vTrW') && s.fragmentShader.includes('uHo['), portStandard],
];
