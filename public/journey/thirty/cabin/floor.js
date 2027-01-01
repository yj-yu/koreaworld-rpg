export const width = 6;
export const height = 4;
export const area = width * height;
export const x = cell => cell % width;
export const y = cell => Math.floor(cell / width);
export const footprint = (cell, size) => ((1 << size) - 1) << cell;
export const gate = (door, size) => door === 'F' ? 12 : 18 - size;

export function occupied(scene, state, skip = -1) {
  let mask = 0;
  for (const cell of scene.walls) mask |= footprint(cell, 1);
  for (const group of scene.groups) {
    const cell = state.places[group.id];
    if (cell >= 0 && group.id !== skip) mask |= footprint(cell, group.size);
  }
  return mask;
}

// A group translates as a single board piece. Every intermediate
// footprint must fit the aisle. Seats and bays are end points only.
function walk(start, end, size, blocked) {
  if (footprint(start, size) & blocked || footprint(end, size) & blocked) return null;
  const previous = new Int8Array(area).fill(-1);
  const queue = [start];
  previous[start] = start;
  for (let k = 0; k < queue.length; k++) {
    const cell = queue[k];
    if (cell === end) {
      const path = [end];
      while (path[0] !== start) path.unshift(previous[path[0]]);
      return path;
    }
    for (const next of [cell - width, cell - 1, cell + 1, cell + width]) {
      if (next < 0 || next >= area || previous[next] !== -1) continue;
      if (Math.abs(x(next) - x(cell)) + Math.abs(y(next) - y(cell)) !== 1) continue;
      if (x(next) + size > width || (footprint(next, size) & blocked)) continue;
      if (next !== end && (y(next) < 1 || y(next) > 2)) continue;
      previous[next] = cell;
      queue.push(next);
    }
  }
  return null;
}

// Only the aisle and the two endpoints affect the path. Cache routes
// locally per solver or UI instance. Never keep a global cabin alive.
export function pathfinder() {
  const cache = new Map();
  const aisle = ((1 << 12) - 1) << 6;
  return function path(start, end, size, blocked) {
    const relevant = blocked & (aisle | footprint(start, size) | footprint(end, size));
    const id = [start, end, size, relevant].join();
    if (!cache.has(id)) cache.set(id, walk(start, end, size, relevant));
    return cache.get(id);
  };
}
