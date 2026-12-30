import ground from './scenes/ground.js';
import facade from './scenes/facade.js';
import water from './scenes/water.js';
import life from './scenes/life.js';
import props from './scenes/props.js';
import precip from './scenes/precip.js';
import lamps from './scenes/lamps.js';
import stream from './scenes/stream.js';
import lanterns from './scenes/lanterns.js';
import groundsMotion from './scenes/grounds-motion.js';
import sea from './scenes/sea.js';
export { W, H } from './kit.js';
// The realistic people live on a branch of their own until they are finished. Their scenes join with the files.
const people = (await fetch('/public/people/batch.js', { method: 'HEAD' })).ok ? (await import('./scenes/people.js')).default : {};
export const SCENES = { ...ground, ...facade, ...water, ...life, ...props, ...precip, ...lamps, ...stream, ...lanterns, ...groundsMotion, ...sea, ...people };
