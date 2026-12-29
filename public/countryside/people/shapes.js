// All shapes, outfits and poses in one small texture. As with the animals, the mesh itself has only numbered corners: one instance shows either one person
// near by or four far away, so that all of them share a single draw. Four far shapes lie side by side in the texture; the first of these places is empty, for
// the ones that nobody takes.
import { CHANNELS, KEYS } from './body.js';
import { OUTFITS, TONES, outfitNumbers } from './dress.js';
import { FIGURES, FIGURE_NAMES, shapeOf } from './figures.js';
import { TASK_NAMES, posesOf, solveAll } from './poses.js';

export const CORNERS = 1008; // of an instance: 336 triangles
export const FAR = 4; // far people in an instance
export const POSE = CHANNELS.length / 4; // texels of a key pose
export const LOOP = POSE * KEYS; // texels of a task
export const PER_LINE = Math.floor(CORNERS / LOOP); // tasks in a line of the texture

const rows = []; // occupied texels only, bodies can be shared by workers with different tools
const all = 2 * FIGURE_NAMES.length;
const FAR_PAIRS = Math.ceil((1 + FIGURE_NAMES.length) / FAR);

/** Where a shape lies: [pair of lines, first texel] */
export function shapeAt(figure, near) {
  const k = FIGURE_NAMES.indexOf(figure);
  return near ? [FAR_PAIRS + k, 0] : [Math.floor((k + 1) / FAR), (k + 1) % FAR * CORNERS / FAR];
}

// Pack one figure during its preparation slice. The original positions
// and normals are ordinary JS arrays and must not stay live between visits.
function pack(corners) {
  const positions = new Float32Array(corners.length * 4);
  const normals = new Float32Array(positions.length);
  for (let i = 0; i < corners.length; i++) {
    const c = corners[i], offset = i * 4;
    positions[offset] = c.p[0];
    positions[offset + 1] = c.p[1];
    positions[offset + 2] = c.p[2];
    positions[offset + 3] = c.part;
    normals[offset] = c.n[0];
    normals[offset + 1] = c.n[1];
    normals[offset + 2] = c.n[2];
    normals[offset + 3] = c.colour;
  }
  return { positions, normals };
}

// Standard limbs depend on the cut of the clothes. Custom builders can
// read the entire description, so keep those figures together.
function row(figure, near, bodies) {
  const f = FIGURES[figure];
  const [pair, from] = shapeAt(figure, near);
  const start = (pair * 2 * CORNERS + from) * 4;
  let body, extra;
  if (f.bare || f.legs || f.arms || typeof f.head !== 'string') {
    body = pack(shapeOf(f, near));
  } else {
    const { head, loose, slim, vest, tool, thing } = f;
    const key = [head, !!loose, !!slim, !!vest, near].join(',');
    body = bodies.get(key);
    if (!body) {
      body = pack(shapeOf({ head, loose, slim, vest }, near));
      bodies.set(key, body);
    }
    if (tool || thing) extra = pack(shapeOf({ bare: true, tool, thing }, near));
  }
  const count = (body.positions.length + (extra?.positions.length || 0)) / 4;
  if (count > CORNERS / (near ? 1 : FAR)) throw new Error(`${figure}: ${count / 3} triangles are too many`);
  return { start, body, extra };
}

/** Makes the shapes and the poses bit by bit, so that the first people do not hold up a frame */
export function* prepare() {
  const bodies = new Map();
  while (rows.length < all) {
    rows.push(row(FIGURE_NAMES[rows.length >> 1], rows.length % 2 === 0, bodies));
    yield;
  }
  yield* solveAll();
}

/** Inspection tools use the original double-precision corners, independent of the display texture. */
export function shapes() {
  return FIGURE_NAMES.flatMap(figure => [true, false].map(near => ({ figure, near, corners: shapeOf(figure, near) })));
}

/** Lines of the texture: two for the shapes (place and part, then normal and colour), those of the outfits, which fill a line to its end, then the tasks */
export const PER_ROW = CORNERS / TONES; // outfits in a line
const OUTFIT_LINE = 2 * (FAR_PAIRS + FIGURE_NAMES.length);
const TASK_LINE = OUTFIT_LINE + Math.ceil(OUTFITS / PER_ROW);
export const LINES = { outfits: OUTFIT_LINE, tasks: TASK_LINE, all: TASK_LINE + Math.ceil(TASK_NAMES.length / PER_LINE) };
export const placeOf = task => [task % PER_LINE * LOOP, LINES.tasks + Math.floor(task / PER_LINE)];

export function shapeTexels() {
  const data = new Float32Array(CORNERS * LINES.all * 4);
  if (rows.length < all) for (const _ of prepare());
  for (const { start, body, extra } of rows) {
    data.set(body.positions, start);
    data.set(body.normals, start + CORNERS * 4);
    if (extra) {
      const offset = start + body.positions.length;
      data.set(extra.positions, offset);
      data.set(extra.normals, offset + CORNERS * 4);
    }
  }
  data.set(outfitNumbers(), LINES.outfits * CORNERS * 4);
  TASK_NAMES.forEach((name, k) => {
    const [x, y] = placeOf(k);
    data.set(posesOf(name).flatMap(p => CHANNELS.map(c => p[c])), (y * CORNERS + x) * 4);
  });
  return { data, width: CORNERS, height: LINES.all };
}
