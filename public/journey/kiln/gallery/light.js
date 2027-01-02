// The three ceiling lights are projected onto a seven by seven floor.
// A beam can cross another beam, but a plinth absorbs every colour.
export const size = 7;
const offsets = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const names = [
  ['첫 전시', 'First show'],
  ['두 겹의 빛', 'Double light'],
  ['별자리', 'Constellations'],
];

const rooms = [
  {
    lamps: [[-1, 1], [5, -1], [7, 5]],
    pots: [[0, 4], [1, 6], [6, 0]],
    glass: [[2, 1], [2, 4], [5, 2], [1, 2], [4, 5], [4, 0]],
  },
  {
    lamps: [[-1, 0], [-1, 2], [1, -1]],
    pots: [[6, 6], [2, 6], [2, 1]],
    glass: [[3, 0], [3, 3], [6, 3], [5, 2], [5, 5], [2, 5], [1, 4], [4, 4], [4, 1]],
  },
  {
    lamps: [[7, 1], [0, -1], [5, 7]],
    pots: [[2, 6], [6, 2], [0, 5]],
    glass: [[3, 1], [3, 4], [2, 4], [0, 3], [4, 3], [4, 2], [5, 0], [1, 0], [1, 5]],
  },
];

export const tile = ([x, y]) => y * size + x;
const outside = ([x, y]) => x < 0 || y < 0 || x >= size || y >= size;
function inward([x, y]) {
  if (x < 0) return 0;
  if (x >= size) return 2;
  return y < 0 ? 1 : 3;
}

export function ray(room, mask, lamp) {
  let [x, y] = room.lamps[lamp];
  let dir = inward([x, y]);
  const path = [[x, y]];
  const seen = new Set();
  for (;;) {
    x += offsets[dir][0];
    y += offsets[dir][1];
    const spot = [x, y];
    path.push(spot);
    if (outside(spot)) return { path, hit: -1 };
    const cell = tile(spot);
    const hit = room.targets.get(cell);
    if (hit !== undefined) return { path, hit };
    const mirror = room.mirrors.get(cell);
    if (mirror === undefined) continue;
    const state = cell * 4 + dir;
    if (seen.has(state)) return { path, hit: -1 };
    seen.add(state);
    // Backslash swaps x and y. Slash swaps and negates both.
    dir ^= mask & (1 << mirror) ? 1 : 3;
  }
}

export function expose(room, mask) {
  const beams = room.lamps.map((_, i) => ray(room, mask, i));
  const lit = room.pots.map((_, i) => beams[i].hit === i &&
    beams.every((beam, j) => j === i || beam.hit !== i));
  return { beams, lit, complete: lit.every(Boolean) };
}

function links(mode, n) {
  return Array.from({ length: n }, (_, i) => {
    const affected = [i];
    if (mode === 1 && i + 1 < n) affected.push(i + 1);
    if (mode === 2) affected.push((i + 2) % n, (i + 5) % n);
    return affected;
  });
}

function build(mode, symmetry) {
  const base = rooms[mode];
  const map = ([x, y]) => {
    if (symmetry >= 4) x = 6 - x;
    for (let i = 0; i < symmetry % 4; i++) [x, y] = [6 - y, x];
    return [x, y];
  };
  const lamps = base.lamps.map(map);
  const pots = base.pots.map(map);
  const glass = base.glass.map(map);
  const mirrors = new Map(glass.map((point, i) => [tile(point), i]));
  const targets = new Map(pots.map((point, i) => [tile(point), i]));
  const groups = links(mode, glass.length);
  const flips = groups.map(group => group.reduce((mask, i) => mask | (1 << i), 0));
  const room = { mode, lamps, pots, glass, mirrors, targets, groups, flips };
  // Every switch is its own inverse. Start at all valid arrangements
  // so that a hint never forces the visitor toward a longer solution.
  const count = 1 << glass.length;
  const cost = new Int16Array(count).fill(-1);
  const guide = new Int16Array(count).fill(-1);
  const queue = [];
  for (let mask = 0; mask < count; mask++) {
    if (!expose(room, mask).complete) continue;
    cost[mask] = 0;
    queue.push(mask);
  }
  for (const mask of queue) {
    flips.forEach((bits, switchId) => {
      const next = mask ^ bits;
      if (cost[next] >= 0) return;
      cost[next] = cost[mask] + 1;
      guide[next] = switchId;
      queue.push(next);
    });
  }
  const starts = queue.filter(m => cost[m] >= [3, 4, 4][mode] && !expose(room, m).lit.some(Boolean));
  return { ...room, starts, cost, guide };
}

const catalog = new Map();
export function exhibition(seed, mode) {
  const id = mode * 8 + seed % 8;
  if (!catalog.has(id)) catalog.set(id, build(mode, seed % 8));
  const room = catalog.get(id);
  const start = room.starts[Math.floor(seed / 8) % room.starts.length];
  return { room, start, par: room.cost[start] };
}

export function switchAt(room, mask, index) {
  if (!Number.isInteger(mask) || mask < 0 || mask >= room.cost.length ||
      !Number.isInteger(index) || index < 0 || index >= room.flips.length) return null;
  return mask ^ room.flips[index];
}
