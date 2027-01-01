// A tile represents a place to stand, not a measured room dimension.
// The north edge is at the top. A footprint always starts at its NW tile.
// Turning clockwise moves the usable face from south to west, north, east.
export const faces = ['↓', '←', '↑', '→'];
const dx = [0, -1, 0, 1];
const dy = [1, 0, -1, 0];
const fixed = new Set(['E', 'B', 'D']);

export function floor(rows) {
  const cells = rows.join('');
  const width = rows[0].length;
  const height = rows.length;
  if (rows.some(row => row.length !== width) || /[^EBDSW.#]/.test(cells) ||
      !width || cells.indexOf('E') < 0 || cells.indexOf('E') !== cells.lastIndexOf('E')) {
    throw new RangeError('Invalid floor plan');
  }
  const entry = cells.indexOf('E');
  const doors = [];
  const neighbors = Array.from(cells, (cell, index) => {
    if (fixed.has(cell)) doors.push(index);
    return dx.map((offset, direction) => {
      const x = index % width + offset;
      const y = Math.floor(index / width) + dy[direction];
      return x < 0 || x >= width || y < 0 || y >= height ? -1 : y * width + x;
    });
  });
  return { width, height, cells, entry, doors, neighbors };
}

export function shape(item, turn) {
  return turn % 2 ? [item.h, item.w] : [item.w, item.h];
}

export function footprint(plan, item, anchor, turn) {
  const { cells, neighbors, width, height } = plan;
  if (!Number.isInteger(anchor) || anchor < 0 || anchor >= cells.length ||
      !Number.isInteger(turn) || turn < 0 || turn >= 4) {
    return { error: 'outside', tiles: [] };
  }
  const [w, h] = shape(item, turn);
  const x = anchor % width, y = Math.floor(anchor / width);
  const tiles = [], front = [], rear = [];
  const reverse = (turn + 2) % 4;
  const error = x + w > width || y + h > height ? 'outside' : null;
  for (let j = 0; j < h && y + j < height; j++) {
    for (let i = 0; i < w && x + i < width; i++) {
      tiles.push(anchor + j * width + i);
    }
  }
  if (error) return { error, tiles };
  for (const tile of tiles) {
    if (cells[tile] === '#') return { error: 'wall', tiles };
    if (fixed.has(cells[tile])) return { error: 'door', tiles };
    const next = neighbors[tile][turn];
    if (next >= 0 && cells[next] !== '#' && !tiles.includes(next)) front.push(next);
    const behind = neighbors[tile][reverse];
    if (!tiles.includes(behind)) rear.push(behind);
  }
  if (!front.length) return { error: 'front', tiles };
  return { tiles, front, rear, anchor, turn, w, h };
}

// A breadth-first tree also gives the actual shortest route for the preview.
// Do not wrap at row boundaries or pass diagonally through touching corners.
function flood(plan, owner) {
  const previous = new Int16Array(plan.cells.length).fill(-1);
  const queue = [plan.entry];
  previous[plan.entry] = plan.entry;
  for (let i = 0; i < queue.length; i++) {
    const here = queue[i];
    for (const next of plan.neighbors[here]) {
      if (next < 0 || previous[next] !== -1 || owner[next] !== -1 ||
          plan.cells[next] === '#') continue;
      previous[next] = here;
      queue.push(next);
    }
  }
  return { previous, queue };
}

export function trace(previous, to) {
  if (!Number.isInteger(to) || to < 0 || to >= previous.length || previous[to] < 0) return [];
  const reversed = [to];
  while (previous[to] !== to) {
    to = previous[to];
    reversed.push(to);
  }
  return reversed.reverse();
}

// Board entries are [anchor, turn] or null. A move replaces the old footprint
// atomically, allowing overlapping moves of a single sofa without a pickup.
export function inspect(stage, board) {
  const { plan, items } = stage;
  const owner = new Int16Array(plan.cells.length).fill(-1);
  const parts = new Array(items.length).fill(null);
  for (let i = 0; i < items.length; i++) {
    if (board[i] == null) continue;
    const part = footprint(plan, items[i], ...board[i]);
    if (part.error) return { error: part.error, affected: i, tiles: part.tiles };
    for (const tile of part.tiles) {
      if (owner[tile] !== -1) return { error: 'overlap', affected: owner[tile], tiles: part.tiles };
      owner[tile] = i;
    }
    parts[i] = part;
  }
  const { previous, queue } = flood(plan, owner);
  for (const tile of plan.doors) {
    if (previous[tile] < 0) return { error: 'blocked', door: tile };
  }
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (!part) continue;
    const stop = queue.find(tile => part.front.includes(tile));
    if (stop === undefined) return { error: 'access', affected: i };
    part.stop = stop;
  }
  return { owner, parts, previous };
}

function distance(plan, a, b) {
  const { width } = plan;
  let best = Infinity;
  for (const x of a.tiles) {
    for (const y of b.tiles) {
      best = Math.min(best, Math.abs(x % width - y % width) +
        Math.abs(Math.floor(x / width) - Math.floor(y / width)));
    }
  }
  return best;
}

// true = complete, false = a placed item has to move, null = not unpacked yet.
export function checkWish(plan, view, rule) {
  const [kind, index, target] = rule;
  const a = view.parts[index];
  if (!a) return null;
  if (kind === 'sun') return a.tiles.some(tile => plan.cells[tile] === 'W');
  if (kind === 'power') return a.tiles.some(tile => plan.cells[tile] === 'S');
  if (kind === 'wall') return a.rear.every(tile => tile < 0 || plan.cells[tile] === '#');
  if (kind === 'door') return a.tiles.some(tile => plan.neighbors[tile].includes(plan.entry));
  if (kind === 'shade') return a.tiles.every(tile => plan.cells[tile] !== 'W');
  const b = view.parts[target];
  if (!b) return null;
  switch (kind) {
    case 'touch': return distance(plan, a, b) === 1;
    case 'apart': return distance(plan, a, b) >= 3;
    case 'across':
      if ((a.turn + 2) % 4 !== b.turn) return false;
      // Share at least one clear sight line through the usable front edges.
      return a.front.some(tile => {
        let cursor = tile;
        while (cursor >= 0 && plan.cells[cursor] !== '#') {
          if (view.owner[cursor] !== -1) return view.owner[cursor] === target;
          cursor = plan.neighbors[cursor][a.turn];
        }
        return false;
      });
    default: throw new RangeError('Unknown wish');
  }
}

export function survey(stage, board) {
  const view = inspect(stage, board);
  if (view.error) return view;
  view.checks = stage.wishes.map(rule => checkWish(stage.plan, view, rule));
  view.count = view.parts.filter(Boolean).length;
  view.complete = view.count === stage.items.length && view.checks.every(Boolean);
  return view;
}

export function candidate(stage, board, index, anchor, turn) {
  if (!Number.isInteger(index) || index < 0 || index >= stage.items.length) {
    return { error: 'unknown' };
  }
  const old = board[index];
  if (anchor === -1 && turn !== 0) return { error: 'unknown' };
  if ((anchor === -1 && !old) || (old && old[0] === anchor && old[1] === turn)) {
    return { error: 'unchanged' };
  }
  const next = board.slice();
  next[index] = anchor === -1 ? null : [anchor, turn];
  const view = survey(stage, next);
  if (view.error) {
    if (view.error === 'overlap' && view.affected === index) {
      const tiles = view.tiles;
      for (let i = 0; i < board.length; i++) {
        if (i === index || !board[i]) continue;
        if (footprint(stage.plan, stage.items[i], ...board[i]).tiles.some(t => tiles.includes(t))) {
          view.affected = i;
          break;
        }
      }
    }
    return view;
  }
  return { board: next, view };
}
