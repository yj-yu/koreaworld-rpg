import { width, street, bayColumns } from './levels.js';

export const cycle = 4;
export const ground = bay => street + bayColumns[bay];
export const column = cell => cell % width;
export const row = cell => Math.floor(cell / width);

export function inReach(scene, bay, cell) {
  return Math.abs(column(cell) - bayColumns[bay]) <= scene.range;
}

export function clear(scene, bay, cell, beat) {
  if (cell === ground(bay)) return true;
  if (cell < 0 || cell >= street || !inReach(scene, bay, cell) || scene.walls.includes(cell)) return false;
  return !scene.gates.some(([tile, phase]) => tile === cell && beat % cycle === phase);
}

export function windy(scene, floor, beat) {
  return scene.gusts.some(([lane, from]) => lane === floor && (beat + cycle - from) % cycle < 2);
}

function neighbors(cell) {
  const cells = [];
  if (row(cell)) cells.push(cell - width);
  if (cell < street) {
    cells.push(cell + width);
    if (column(cell)) cells.push(cell - 1);
    if (column(cell) < width - 1) cells.push(cell + 1);
  }
  // A beat spent in place can open a shutter on the next beat.
  cells.push(cell);
  return cells;
}

// Breadth-first search on (cell, beat modulo shutter period). Choosing
// a destination requires no timer, polling loop or frame-based movement.
export function route(scene, bay, start, end, clock) {
  if (!clear(scene, bay, start, clock) || !inReach(scene, bay, end)) return null;
  const key = (cell, time) => cycle * cell + time % cycle;
  const initial = key(start, clock);
  const queue = [initial];
  const via = new Map([[initial, null]]);
  for (let i = 0; i < queue.length; i++) {
    const at = queue[i];
    const cell = Math.floor(at / cycle);
    if (cell === end) {
      const path = [];
      for (let k = at; k !== initial; k = via.get(k)) path.push(Math.floor(k / cycle));
      return path.reverse();
    }
    const next = at % cycle + 1;
    for (const tile of neighbors(cell)) {
      // A gust blocks vertical crossings below the exposed floor.
      if (row(cell) !== row(tile) && windy(scene, Math.min(row(cell), row(tile)), next)) continue;
      const id = key(tile, next);
      if (via.has(id) || !clear(scene, bay, tile, next)) continue;
      via.set(id, at);
      queue.push(id);
    }
  }
  return null;
}

export function pauses(path, start) {
  let count = 0;
  for (const cell of path) {
    if (cell === start) count++;
    start = cell;
  }
  return count;
}

export function directions(start, path) {
  const arrows = new Map();
  let prev = start;
  for (const tile of path) {
    const delta = tile - prev;
    let arrow;
    if (!delta) arrow = '○';
    else if (delta === width) arrow = '↓';
    else if (delta === -width) arrow = '↑';
    else arrow = delta === 1 ? '→' : '←';
    arrows.set(prev, (arrows.get(prev) || '') + arrow);
    prev = tile;
  }
  return arrows;
}
