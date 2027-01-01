// Each RGB channel travels independently. Light adds at a paper lantern.
// Exact matches matter, including a sleeping window which requires no light.
export const colors = { z: 0, r: 1, g: 2, y: 3, b: 4, m: 5, c: 6, w: 7 };
export const names = [
  ['어둠', 'Dark'], ['빨강', 'Red'], ['초록', 'Green'], ['노랑', 'Yellow'],
  ['파랑', 'Blue'], ['자홍', 'Magenta'], ['청록', 'Cyan'], ['하양', 'White']
];
export const tints = ['#253044', '#ff777c', '#80e3a3', '#ffda75',
  '#79aaff', '#f18ced', '#6cedf5', '#f3f7fb'];
export const rgb = ['○', 'R', 'G', 'RG', 'B', 'RB', 'GB', 'RGB'];
export const arrows = ['↑', '→', '↓', '←'];
export const variants = {
  '/': ['/', '\\'], '\\': ['/', '\\'],
  p: ['p', 'q'], q: ['p', 'q'],
  L: ['L', 'J'], J: ['L', 'J'],
  1: ['1', '2', '3'], 2: ['1', '2', '3'], 3: ['1', '2', '3']
};

export function panel(rows, directions) {
  const cells = rows.join('');
  const width = rows[0]?.length;
  const height = rows.length;
  if (!width || rows.some(row => row.length !== width)) throw new Error('Invalid lantern panel');
  const lamps = [], targets = [], controls = [];
  const neighbors = Array.from(cells, (kind, tile) => {
    if ('RGBW'.includes(kind)) {
      const dir = directions[lamps.length];
      if (!Number.isInteger(dir) || dir < 0 || dir > 3) throw new Error('Invalid lamp direction');
      lamps.push({ tile, dir, mask: colors[kind.toLowerCase()] });
    } else if (kind in colors) {
      targets.push({ tile, mask: colors[kind] });
    } else if (kind in variants) controls.push(tile);
    else if (kind !== '.' && kind !== '#') throw new Error('Unknown panel tile');
    return [
      tile >= width ? tile - width : -1,
      tile % width < width - 1 ? tile + 1 : -1,
      tile + width < cells.length ? tile + width : -1,
      tile % width ? tile - 1 : -1
    ];
  });
  if (!targets.some(goal => goal.mask) || !controls.length || !lamps.length ||
      lamps.length !== directions.length) throw new Error('Incomplete lantern panel');
  return { width, height, cells, controls, lamps, targets, neighbors };
}

export function rotate(board, tile) {
  const options = variants[board[tile]];
  if (!options) return board;
  const next = options[(options.indexOf(board[tile]) + 1) % options.length];
  return board.slice(0, tile) + next + board.slice(tile + 1);
}

// Incoming directions are clockwise from north. A prism sends green
// straight, and the other two colors to opposite sides. A half mirror
// transmits one ray as it reflects another.
export function outgoing(kind, dir, bit) {
  if (kind === '.') return [dir];
  if (kind === '/') return [dir ^ 1];
  if (kind === '\\') return [dir ^ 3];
  if (kind === 'p') return [dir, dir ^ 1];
  if (kind === 'q') return [dir, dir ^ 3];
  if (kind === 'L' || kind === 'J') {
    if (bit === 2) return [dir];
    const left = (bit === 1) === (kind === 'L');
    return [(dir + (left ? 3 : 1)) % 4];
  }
  if (kind === '1' || kind === '2' || kind === '3') {
    return bit === (1 << (Number(kind) - 1)) ? [dir] : [];
  }
  return [];
}

export function trace(plan, board, draw = true) {
  const seen = new Uint8Array(board.length * 4);
  const light = new Uint8Array(board.length);
  const edges = new Map();
  const queue = [];
  for (const { tile, dir, mask } of plan.lamps) {
    for (const bit of [1, 2, 4]) {
      if (mask & bit) queue.push([tile, dir, bit]);
    }
  }
  // A mirror loop terminates when this directed edge has carried this
  // channel before. Different colors and returning rays still propagate.
  for (let head = 0; head < queue.length; head++) {
    const [from, dir, bit] = queue[head];
    const key = 4 * from + dir;
    if (seen[key] & bit) continue;
    seen[key] |= bit;
    const tile = plan.neighbors[from][dir];
    if (tile < 0) continue;
    if (draw) {
      const first = Math.min(tile, from), last = Math.max(tile, from);
      const edge = first * board.length + last;
      if (!edges.has(edge)) edges.set(edge, { from: first, to: last, mask: 0 });
      edges.get(edge).mask |= bit;
    }
    light[tile] |= bit;
    for (const next of outgoing(board[tile], dir, bit)) queue.push([tile, next, bit]);
  }
  const matches = plan.targets.map(({ tile, mask }) => light[tile] === mask);
  return { light, edges: [...edges.values()], matches, complete: matches.every(Boolean) };
}

const solved = new WeakMap();

// Ignore unlit controls until a ray enters their tile. No setting of an
// unlit mirror can alter the current illumination. Store only visited
// controls, allowing a later hint to preserve any irrelevant positions.
export function designs(plan) {
  if (solved.has(plan)) return solved.get(plan);
  const solutions = [];
  const fixed = new Map();
  function visit(board) {
    const view = trace(plan, board, false);
    const next = plan.controls.find(tile => view.light[tile] && !fixed.has(tile));
    if (next === undefined) {
      if (view.complete) solutions.push([...fixed]);
      return;
    }
    for (const angle of variants[board[next]]) {
      fixed.set(next, angle);
      visit(board.slice(0, next) + angle + board.slice(next + 1));
    }
    fixed.delete(next);
  }
  visit(plan.cells);
  solved.set(plan, solutions);
  return solutions;
}

export function advice(plan, board) {
  let best = null;
  for (const edits of designs(plan)) {
    const turns = [];
    for (const [tile, kind] of edits) {
      const options = variants[kind];
      const amount = (options.indexOf(kind) - options.indexOf(board[tile]) + options.length) % options.length;
      for (let i = 0; i < amount; i++) turns.push(tile);
    }
    if (!best || turns.length < best.length) best = turns;
  }
  return best;
}
