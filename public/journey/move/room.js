import { LETTERS } from './truck.js';

export const SIDE = 7;
const length = SIDE * SIDE;

// Lower-case marks are fixed services. A window or outlet must be reachable
// from the door. Neither a service nor a column can hold furniture.
const homes = [
  [
    'AAw.BBC',
    '......C',
    'D.#.EE.',
    'D.....o',
    '..FF.GG',
    'H..I...',
    'H..d.JJ',
  ],
  [
    'Aw..BB.',
    'A....CC',
    '.D.#...',
    'oD.E.FF',
    '...E...',
    'GG...HI',
    'JJ.d.HI',
  ],
  [
    'AA..wBB',
    '...C...',
    'DD.C.#E',
    '...F..E',
    'G..F.o.',
    'G.H..II',
    '..Hd.JJ',
  ],
  [
    'A.BBw.C',
    'A.....C',
    '..D.EE.',
    '#.D...o',
    'FF..G.H',
    '....G.H',
    'II.d.J.',
  ],
];

export function neighbours(cell) {
  const out = [];
  if (cell >= SIDE) out.push(cell - SIDE);
  if (cell % SIDE < SIDE - 1) out.push(cell + 1);
  if (cell + SIDE < length) out.push(cell + SIDE);
  if (cell % SIDE) out.push(cell - 1);
  return out;
}

export function parcelCells(room, id, at, vertical) {
  if (!Number.isInteger(id) || !room.sizes[id] || !Number.isInteger(at) ||
      at < 0 || at >= length || typeof vertical !== 'boolean') return null;
  if (room.sizes[id] === 1) return vertical ? null : [at];
  const last = at + (vertical ? SIDE : 1);
  if (!neighbours(at).includes(last)) return null;
  return [at, last];
}

// Breadth-first flood also records one walkable path, for the doorway
// preview. Only empty squares and service squares can be traversed.
export function walk(room, occupied) {
  const from = Array(length).fill(-1);
  const queue = [room.door];
  from[room.door] = room.door;
  for (let i = 0; i < queue.length; i++) {
    const at = queue[i];
    for (const next of neighbours(at)) {
      if (from[next] !== -1 || occupied[next] !== null || room.floor[next] === '#') continue;
      from[next] = at;
      queue.push(next);
    }
  }
  function pathTo(at) {
    if (from[at] == null || from[at] < 0) return [];
    const path = [at];
    while (at !== room.door) {
      at = from[at];
      path.push(at);
    }
    return path.reverse();
  }
  return { pathTo, from, queue };
}

export function floorState(room, items) {
  const grid = Array(length).fill(null);
  const placed = new Map();
  for (const move of items) {
    if (!Array.isArray(move) || move.length !== 3) return { error: 'pick' };
    const [id, at, vertical] = move;
    if (placed.has(id)) return { error: 'duplicate' };
    const footprint = parcelCells(room, id, at, vertical);
    if (!footprint) return { error: 'side' };
    for (const cell of footprint) {
      if (room.floor[cell] !== '.') return { error: 'reserved', cell };
      if (grid[cell] !== null) return { error: 'occupied', blocked: grid[cell] };
      grid[cell] = id;
    }
    placed.set(id, footprint);
  }
  const access = walk(room, grid);
  for (const at of [room.window, room.outlet]) {
    if (access.from[at] < 0) return { error: 'service', cell: at };
  }
  const paths = new Map();
  for (const [id, footprint] of placed) {
    const first = access.queue.find(cell => neighbours(cell).some(c => footprint.includes(c)));
    if (first == null) return { error: 'stranded', blocked: id };
    paths.set(id, access.pathTo(first));
  }
  return { grid, placed, paths, access };
}

export function rearrange(room, items, move) {
  const next = items.filter(([id]) => move[0] !== id).concat([move]);
  const state = floorState(room, next);
  return state.error ? state : { state, items: next };
}

function distance(a, b) {
  return Math.abs(a % SIDE - b % SIDE) + Math.abs(Math.floor(a / SIDE) - Math.floor(b / SIDE));
}

export function met(wish, state) {
  const item = state.placed.get(wish.id);
  if (!item) return false;
  if (wish.type === 'pair') {
    const other = state.placed.get(wish.other);
    return !!other && item.some(a => other.some(b => distance(a, b) === 1));
  }
  if (wish.type === 'wall') {
    return item.every(at => neighbours(at).length < 4);
  }
  return item.some(at => distance(at, wish.at) <= wish.range);
}

export function roomPlan(level) {
  if (!Number.isInteger(level) || level < 0 || level >= homes.length * 2) throw RangeError('home');
  const rows = homes[level % homes.length];
  const diagram = rows.map(row => level >= homes.length ? [...row].reverse().join('') : row).join('');
  const solution = [], sizes = [];
  for (const [id, letter] of [...LETTERS].entries()) {
    const at = diagram.indexOf(letter);
    const end = diagram.lastIndexOf(letter);
    if (at < 0 || (end !== at && !neighbours(at).includes(end))) throw Error('Broken furniture');
    solution.push([id, at, end === at + SIDE]);
    sizes.push(at === end ? 1 : 2);
  }
  const room = {
    sizes, solution, floor: diagram.replace(/[A-J]/g, '.'),
    door: diagram.indexOf('d'), window: diagram.indexOf('w'), outlet: diagram.indexOf('o'),
  };
  const sample = floorState(room, solution);
  if (sample.error) throw Error('Impossible room ' + JSON.stringify(sample));
  const wishes = [];
  for (const type of ['window', 'outlet', 'door']) {
    const at = room[type];
    const nearest = [...sample.placed].map(([id, cells]) => ({
      type, id, at, range: Math.min(...cells.map(cell => distance(cell, at))),
    })).filter(c => !wishes.some(w => w.id === c.id)).sort((a, b) => a.range - b.range);
    wishes.push(nearest[0]);
  }
  const spare = solution.map(([id]) => id).filter(id => !wishes.some(w => w.id === id));
  const wall = spare.find(id => met({ type: 'wall', id }, sample));
  if (wall !== undefined) wishes.push({ type: 'wall', id: wall });
  for (const id of spare) {
    const other = solution.find(([b]) => id !== b && met({ type: 'pair', id, other: b }, sample));
    if (other) {
      wishes.push({ type: 'pair', id, other: other[0] });
      break;
    }
  }
  return { ...room, wishes };
}
