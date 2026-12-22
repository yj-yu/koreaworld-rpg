import ground from './scenes/ground.js';
import facade from './scenes/facade.js';
import water from './scenes/water.js';
import life from './scenes/life.js';
export { W, H } from './kit.js';
export const SCENES = { ...ground, ...facade, ...water, ...life };
