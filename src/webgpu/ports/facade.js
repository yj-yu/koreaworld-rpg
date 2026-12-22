// Walls, glass, shop bands, signs, rooftops, archetypes and landmarks.
import { portPatched } from './facade-patch.js';

// glsl: [is(material), port(material)] for whole ShaderMaterials.
export const glsl = [];
// patched: [is(shader, material), port(nodeMaterial, shader, material)] for onBeforeCompile patches.
const has = (...text) => s => text.some(t => s.fragmentShader.includes(t));
export const patched = [
  // The whole city shares one material of each: wall with archetypes, glass, shop band, far boxes, sign letters.
  // Everything else, landmarks above all, goes through the general port at the end of ports.js.
  [has('uR01Giwa', 'uWindowRates', 'uFacadeFill', 'vSgEm'), portPatched],
];
