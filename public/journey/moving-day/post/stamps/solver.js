import { cells } from './boards.js';
import { faces, compass } from './cube.js';
import { complete, rollOnto } from './game.js';

const encode = state => (state.ink * cells + state.cell) * faces.length + state.pose;

function decode(id) {
  const tile = Math.floor(id / faces.length);
  return { cell: tile % cells, pose: id % faces.length, ink: Math.floor(tile / cells) };
}

// Breadth-first search over location, cube orientation and completed
// prints. A second visit to the same tile with a rotated die matters.
export function shortest(sheet, state) {
  if (complete(sheet, state)) return '';
  const count = (sheet.all + 1) * cells * faces.length;
  const queue = new Uint16Array(count);
  const parent = new Int32Array(count).fill(-1);
  const direction = new Uint8Array(count);
  const root = encode(state);
  parent[root] = root;
  queue[0] = root;
  let length = 1;
  for (let cursor = 0; cursor < length; cursor++) {
    const id = queue[cursor];
    const current = decode(id);
    for (let d = 0; d < 4; d++) {
      const next = rollOnto(sheet, current, d);
      if (!next) continue;
      const index = encode(next);
      if (parent[index] !== -1) continue;
      parent[index] = id;
      direction[index] = d;
      if (complete(sheet, next)) {
        let path = '';
        for (let key = index; key !== root; key = parent[key]) path = compass[direction[key]] + path;
        return path;
      }
      queue[length++] = index;
    }
  }
  return null;
}
