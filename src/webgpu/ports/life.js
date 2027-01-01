// Cars, lamps, avatar, trees and small street props.
import { STOCK, portLife } from './life-patch.js';

// Whole shaders of this area (headlamp cones, pools) run from their own GLSL in ports.js and water.js.
export const glsl = [];
// patched: [is(shader, material), port(nodeMaterial, shader, material)] for onBeforeCompile patches.
// Life comes last in ports.js, so this takes every patch that the other areas leave.
// Points and lines have no port here: they would stop with an error. ports.js notes them as unported.
export const patched = [[(shader, material) => material.type in STOCK, portLife]];
