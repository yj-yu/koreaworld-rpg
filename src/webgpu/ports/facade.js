// Walls, glass, shop bands, signs, rooftops, archetypes and landmarks.
import { portPatched } from './facade-patch.js';

// glsl: [is(material), port(material)] for whole ShaderMaterials.
export const glsl = [];
// patched: [is(shader, material), port(nodeMaterial, shader, material)] for onBeforeCompile patches.
const has = (...text) => s => text.some(t => s.fragmentShader.includes(t));
export const patched = [
  // The whole city shares one material of each: wall with archetypes, glass, shop band, far boxes, sign letters.
  // Everything else, landmarks above all, goes through the general port at the end of ports.js. A name that landmarks use
  // as well, such as uFacadeFill, must not stand here: their windows would light up in another pattern.
  [has('uR01Giwa', 'uWindowRates', 'vSgEm'), portPatched],
];
