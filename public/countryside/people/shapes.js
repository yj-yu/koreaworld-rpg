// All shapes, outfits and poses in one small texture. As with the animals, the mesh itself has only numbered corners: one instance shows either one person
// near by or four far away, so that all of them share a single draw. Four far shapes lie side by side in the texture; the first of these places is empty, for
// the ones that nobody takes.
import { CHANNELS, KEYS } from './body.js';
import { OUTFITS, TONES, outfitNumbers } from './dress.js';
import { FIGURE_NAMES, shapeOf } from './figures.js';
import { TASK_NAMES, posesOf, solveAll } from './poses.js';

export const CORNERS = 1008; // of an instance: 336 triangles
export const FAR = 4; // far people in an instance
export const POSE = CHANNELS.length / 4; // texels of a key pose
export const LOOP = POSE * KEYS; // texels of a task
export const PER_LINE = Math.floor(CORNERS / LOOP); // tasks in a line of the texture

const made = []; // { figure, near, corners }, two for each figure
const all = 2 * FIGURE_NAMES.length;
const FAR_PAIRS = Math.ceil((1 + FIGURE_NAMES.length) / FAR);

/** Where a shape lies: [pair of lines, first texel] */
export function shapeAt(figure, near) {
  const k = FIGURE_NAMES.indexOf(figure);
  return near ? [FAR_PAIRS + k, 0] : [Math.floor((k + 1) / FAR), (k + 1) % FAR * CORNERS / FAR];
}

/** Makes the shapes and the poses bit by bit, so that the first people do not hold up a frame */
export function* prepare() {
  while (made.length < all) {
    const near = made.length % 2 === 0;
    const figure = FIGURE_NAMES[made.length >> 1];
    const corners = shapeOf(figure, near);
    if (corners.length > CORNERS / (near ? 1 : FAR)) throw new Error(`${figure}: ${corners.length / 3} triangles are too many`);
    made.push({ figure, near, corners });
    yield;
  }
  yield* solveAll();
}

export function shapes() {
  if (made.length < all) for (const _ of prepare());
  return made;
}

/** Lines of the texture: two for the shapes (place and part, then normal and colour), one for the outfits, then the tasks */
const OUTFIT_LINE = 2 * (FAR_PAIRS + FIGURE_NAMES.length);
export const LINES = { outfits: OUTFIT_LINE, tasks: OUTFIT_LINE + 1, all: OUTFIT_LINE + 1 + Math.ceil(TASK_NAMES.length / PER_LINE) };
export const placeOf = task => [task % PER_LINE * LOOP, LINES.tasks + Math.floor(task / PER_LINE)];

export function shapeTexels() {
  if (OUTFITS * TONES > CORNERS) throw new Error('too many outfits for a line');
  const data = new Float32Array(CORNERS * LINES.all * 4);
  for (const { figure, near, corners } of shapes()) {
    const [pair, from] = shapeAt(figure, near);
    corners.forEach((c, i) => {
      data.set([...c.p, c.part], (pair * 2 * CORNERS + from + i) * 4);
      data.set([...c.n, c.colour], ((pair * 2 + 1) * CORNERS + from + i) * 4);
    });
  }
  data.set(outfitNumbers(), LINES.outfits * CORNERS * 4);
  TASK_NAMES.forEach((name, k) => {
    const [x, y] = placeOf(k);
    data.set(posesOf(name).flatMap(p => CHANNELS.map(c => p[c])), (y * CORNERS + x) * 4);
  });
  return { data, width: CORNERS, height: LINES.all };
}
