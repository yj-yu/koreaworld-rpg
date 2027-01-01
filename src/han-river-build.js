// Node tests, scripts and the WebGPU test scene build the river from here, as before the move.
// The game does not import this file: src/main.js loads public/app-ext/han-river.js by URL.
import make from '../public/app-ext/han-river.js';
import { hanRiverDeps } from './han-river-deps.js';
export const { buildHanRiverSystem } = make(hanRiverDeps());
