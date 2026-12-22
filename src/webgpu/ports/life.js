// Cars, lamps, citizens, avatar, trees and small street props.
import { portLife } from './life-patch.js';

// Whole shaders of this area (headlamp cones, pools) run from their own GLSL in ports.js and water.js.
export const glsl = [];
// patched: [is(shader, material), port(nodeMaterial, shader, material)] for onBeforeCompile patches.
// Life comes last in ports.js, so this takes every patch that the other areas leave.
export const patched = [[() => true, portLife]];
