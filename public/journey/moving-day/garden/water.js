// Port bits are north, east, south, west in clockwise order.
// Water passes only between matching ports. Pots consume, never relay.
export const pipes = {
  '│': 5, '─': 10,
  '└': 3, '┌': 6, '┐': 12, '┘': 9,
  '├': 7, '┬': 14, '┤': 13, '┴': 11,
  '┼': 15
};
export const glyph = Object.fromEntries(Object.entries(pipes).map(([symbol, mask]) => [mask, symbol]));
const ports = [1, 2, 4, 8];
const opposite = [4, 8, 1, 2];

export function rotate(mask) {
  return ((mask << 1) | (mask >> 3)) & 15;
}

function orientations(start) {
  const options = [start];
  for (let m = rotate(start); m !== start; m = rotate(m)) options.push(m);
  return options;
}

export function terrace(rows) {
  const cells = rows.join('');
  const width = rows[0]?.length;
  if (!width || rows.some(row => row.length !== width) ||
      cells.indexOf('*') < 0 || cells.indexOf('*') !== cells.lastIndexOf('*')) {
    throw new Error('Malformed terrace');
  }
  const source = cells.indexOf('*');
  const initial = [], pots = [], editable = [], options = [];
  const neighbors = Array.from(cells, (kind, i) => {
    const crop = kind.charCodeAt(0) - 65;
    if (crop >= 0 && crop < 6) {
      if (pots[crop] !== undefined) throw new Error('Duplicate pot');
      pots[crop] = i;
    } else if (!pipes[kind] && kind !== '.' && kind !== '*') {
      throw new Error('Unknown tile');
    }
    const start = pipes[kind] ?? (kind === '.' ? 0 : 15);
    initial.push(start);
    options.push(orientations(start));
    if (options[i].length > 1) editable.push(i);
    return [
      i >= width ? i - width : -1,
      i % width < width - 1 ? i + 1 : -1,
      i + width < cells.length ? i + width : -1,
      i % width ? i - 1 : -1
    ];
  });
  if (!pots.length || [...pots].includes(undefined)) throw new Error('Missing pot');
  const potBits = initial.map((_, i) => pots.includes(i) ? 1 << pots.indexOf(i) : 0);
  return { cells, width, source, initial, pots, potBits, editable, neighbors, options };
}

export function flow(plan, board, fixed = null) {
  const distance = new Int16Array(board.length).fill(-1);
  distance[plan.source] = 0;
  const queue = [plan.source];
  let wet = 0;
  let fringe = -1;
  for (let pos = 0; pos < queue.length; pos++) {
    const current = queue[pos];
    for (let d = 0; d < 4; d++) {
      const tile = plan.neighbors[current][d];
      if (tile < 0 || distance[tile] !== -1 || !(board[current] & ports[d])) continue;
      if (fixed && plan.options[tile].length > 1 && !fixed.has(tile)) {
        if (fringe < 0) fringe = tile;
        continue;
      }
      if (!(board[tile] & opposite[d])) continue;
      distance[tile] = distance[current] + 1;
      if (plan.potBits[tile]) wet |= plan.potBits[tile];
      else queue.push(tile);
    }
  }
  return { wet, distance, fringe };
}

export function turnCount(plan, before, after) {
  return plan.editable.reduce((count, tile) => {
    const choices = plan.options[tile];
    const n = choices.length;
    return count + (choices.indexOf(after[tile]) - choices.indexOf(before[tile]) + n) % n;
  }, 0);
}

// Branch only where the current flow actually reaches a movable connector.
// A closed port must also be tried: a dry pot may need another orientation.
// A mask records all equivalent solutions so advice can prefer fewer turns.
export function routings(plan) {
  const board = plan.initial.slice();
  const fixed = new Set();
  const byMask = new Map();
  function branch() {
    const { fringe: next, wet } = flow(plan, board, fixed);
    if (next < 0) {
      if (!byMask.has(wet)) byMask.set(wet, []);
      // Store one hex digit per control instead of retaining a pair of
      // indices per turn. Zero denotes a dry, unconstrained channel.
      byMask.get(wet).push(plan.editable.map(i => fixed.has(i) ? board[i].toString(16) : '0').join(''));
      return;
    }
    fixed.add(next);
    for (const mask of plan.options[next]) {
      board[next] = mask;
      branch();
    }
    board[next] = plan.initial[next];
    fixed.delete(next);
  }
  branch();
  return byMask;
}

export function nearest(plan, board, alternatives) {
  let best = null;
  let cost = Infinity;
  const prices = plan.editable.map(tile => {
    const masks = plan.options[tile];
    const start = masks.indexOf(board[tile]);
    const turns = new Uint8Array(16);
    masks.forEach((mask, i) => { turns[mask] = (i - start + masks.length) % masks.length; });
    return turns;
  });
  for (const edits of alternatives) {
    let turns = 0;
    for (let j = 0; j < edits.length && turns < cost; j++) {
      turns += prices[j][parseInt(edits[j], 16)];
    }
    if (turns < cost) {
      cost = turns;
      best = board.slice();
      plan.editable.forEach((tile, j) => {
        if (edits[j] !== '0') best[tile] = parseInt(edits[j], 16);
      });
      if (cost === 0) break;
    }
  }
  return { cost, board: best };
}
