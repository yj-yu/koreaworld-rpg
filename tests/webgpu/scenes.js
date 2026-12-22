import ground from './scenes/ground.js';
import facade from './scenes/facade.js';
import water from './scenes/water.js';
import life from './scenes/life.js';
export { W, H } from './kit.js';
// The realistic people live on a branch of their own until they are finished. Their scenes join with the files.
const people = (await fetch('/public/people/batch.js', { method: 'HEAD' })).ok ? (await import('./scenes/people.js')).default : {};
export const SCENES = { ...ground, ...facade, ...water, ...life, ...people };
