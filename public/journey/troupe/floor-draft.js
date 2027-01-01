import { galleryPlan, retrace, enterGallery, findWalk, guide, compass, stranded } from './exhibition.js';

export const paint = [...'.#@!123456789abAB^>v<'];
export const blankFloor = (width, height) => Array.from({ length: height }, (_, y) =>
  Array.from({ length: width }, (_, x) =>
    y === 0 && x === 0 ? '@' : y === height - 1 && x === width - 1 ? '!' : '.').join(''));

export function rowsOf(plan) {
  return Array.from({ length: plan.height }, (_, y) => plan.map.slice(y * plan.width, (y + 1) * plan.width));
}

export function stamp(rows, index, ink) {
  const grid = [...rows.join('')];
  if (!Number.isInteger(index) || index < 0 || index >= grid.length || !paint.includes(ink)) return rows;
  if ('@!123456789'.includes(ink)) {
    const was = grid.indexOf(ink);
    if (was >= 0) grid[was] = grid[index];
  }
  grid[index] = ink;
  return rowsOf({ height: rows.length, width: rows[0].length, map: grid.join('') });
}

const directions = '^>v<';
function turnArrow(tile, flip) {
  const n = directions.indexOf(tile);
  return n < 0 ? tile : directions[flip ? (4 - n) % 4 : (n + 1) % 4];
}

export function transformFloor(rows, flip) {
  if (flip) return rows.map(row => [...row].reverse().map(c => turnArrow(c, true)).join(''));
  return Array.from({ length: rows[0].length }, (_, x) =>
    [...rows].reverse().map(row => turnArrow(row[x], false)).join(''));
}

export function resizeFloor(rows, width, height) {
  if (![width, height].every(n => Number.isInteger(n) && n >= 2 && n <= 8)) return rows;
  return Array.from({ length: height }, (_, i) => (rows[i] || '').padEnd(width, '.').slice(0, width));
}

export function floorHistory(initial) {
  const undo = [], redo = [];
  let rows = initial.slice();
  function move(back, forward) {
    if (!back.length) return;
    forward.push(rows);
    rows = back.pop();
  }
  return {
    get rows() { return rows.slice(); },
    get canUndo() { return undo.length > 0; },
    get canRedo() { return redo.length > 0; },
    undo: () => move(undo, redo),
    redo: () => move(redo, undo),
    change(next) {
      if (rows.join('/') === next.join('/')) return;
      undo.push(rows);
      if (undo.length > 100) undo.shift();
      redo.length = 0;
      rows = next.slice();
    },
  };
}

// The two colours alternate along a complete walk. When the floor has
// an odd tile count the larger colour must contain both endpoints.
export function floorFault(rows) {
  const map = rows.join('');
  if (!map.includes('@')) return 'entrance';
  if (!map.includes('!')) return 'exit';
  for (const door of ['A', 'B']) {
    if (map.includes(door) && !map.includes(door.toLowerCase())) return 'switch';
  }
  const plan = galleryPlan(rows);
  if (!plan) return 'order';
  const colour = i => (i % plan.width + Math.floor(i / plan.width)) % 2;
  const same = plan.tiles.filter(i => colour(i) === colour(plan.start)).length;
  if (same !== Math.ceil(plan.tiles.length / 2) ||
      (colour(plan.start) === colour(plan.exit)) !== Boolean(plan.tiles.length % 2)) return 'colour';
  const start = enterGallery(plan);
  if (stranded(plan, start)) return 'stranded';
  if (!compass.some(dir => guide(plan, start, dir))) return 'blocked';
  return null;
}

// Incremental search lets the editor cancel an analysis when a tile changes.
export function survey(plan, limit = 35000) {
  let examined = 0, count = 0, best = null, longest = null, first = null;
  const queue = [enterGallery(plan)];
  const usage = Array.from(plan.map, () => new Set());
  function record(walk) {
    count++;
    first ||= walk;
    if (!best || walk.turns < best.turns) best = walk;
    if (!longest || walk.turns > longest.turns) longest = walk;
    let at = plan.start;
    for (const dir of walk.path) {
      usage[at].add(dir);
      at = plan.links[at][dir];
    }
  }
  return function advance(batch = 200) {
    const stop = Math.min(limit, examined + batch);
    while (queue.length && examined < stop) {
      const walk = queue.pop();
      examined++;
      if (walk.complete) record(walk);
      else if (!stranded(plan, walk)) {
        const next = compass.map(dir => guide(plan, walk, dir)).filter(Boolean);
        next.sort((a, b) => b.turns - a.turns);
        queue.push(...next);
      }
    }
    return {
      examined, count, best, longest, first,
      finished: !queue.length || examined >= limit, exact: !queue.length,
      forks: usage.flatMap((set, i) => set.size > 1 ? [i] : []),
    };
  };
}

// Attach the author's actual passage to the challenge. Loading never
// searches an untrusted board, it only verifies a bounded path.
export function invite(plan, path) {
  if (!retrace(plan, path)?.complete) return null;
  return ['STG1', rowsOf(plan).join('/'), path].join(':');
}

export function readInvite(raw) {
  if (typeof raw !== 'string' || raw.length > 150) return null;
  const fields = raw.trim().split(':');
  if (fields.length !== 3 || fields[0] !== 'STG1') return null;
  const plan = galleryPlan(fields[1].split('/'));
  if (!plan) return null;
  const example = retrace(plan, fields[2]);
  return example?.complete ? { plan, example } : null;
}

export function improve(plan, path) {
  const walk = retrace(plan, path);
  if (!walk?.complete) return null;
  const { winner, exhausted } = findWalk(plan, enterGallery(plan), 3000, true);
  return { walk: winner && winner.turns < walk.turns ? winner : walk, proven: exhausted };
}
