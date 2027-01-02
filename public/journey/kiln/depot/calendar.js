import { alphabet, floor, walks, replay, delivered } from './floor.js';

const dayMs = 86400000;

export function koreaDay(now = Date.now()) {
  return new Date(now + 9 * 3600000).toISOString().slice(0, 10);
}

export function dayNumber(day) {
  if (typeof day !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(day)) return null;
  const stamp = Date.parse(day + 'T00:00:00Z');
  if (!Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0, 10) !== day) return null;
  return stamp / dayMs;
}

export function nearby(day, offset) {
  const n = dayNumber(day);
  if (n === null || !Number.isSafeInteger(offset) || Math.abs(offset) > 36600) return null;
  const value = new Date((n + offset) * dayMs).toISOString().slice(0, 10);
  return dayNumber(value) === null ? null : value;
}

// Version 1 schedules. Preserve both the floor plans and PRNG for old replays.
const halls = [
  [
    ['....a', '..#..', '.....', '.....', '.....'],
    ['.a....', '....#.', '.#....', '......', '......'],
    ['.....', '.#...', '....a', '...#.', '.....', '.....'],
  ],
  [
    ['.a...b', '......', '..#...', '......', '....#.', '......'],
    ['......', '.#...a', '......', '...#..', '......', '.b....'],
    ['a..#...', '.......', '.#...#.', '.......', '...#..b'],
  ],
  [
    ['.a..b.', '......', '...#..', '.#....', '......', '...c..'],
    ['a.....', '...#..', '......', '.....b', '.#....', '...c..'],
    ['a..#..c', '.......', '...#...', '.......', '..b....'],
  ],
];

function generator(seed) {
  let value = seed >>> 0;
  return n => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return Math.floor((value / 4294967296) * n);
  };
}

function mirror(rows, mode) {
  let result = rows.slice();
  if (mode & 1) result.reverse();
  if (mode & 2) result = result.map(row => [...row].reverse().join(''));
  if (mode & 4) result = [...result[0]].map((_, x) => result.map(row => row[x]).join(''));
  return result;
}

function reverse(path) {
  return [...path].reverse().map(c => alphabet[(alphabet.indexOf(c) + 2) % 4]).join('');
}

function drift(width, a, b) {
  return Math.abs(a % width - b % width) + Math.abs(Math.floor(a / width) - Math.floor(b / width));
}

function prepare(rows, size) {
  const tiles = [...rows.join('')];
  let i = 0;
  for (const symbol of '@' + 'ABC'.slice(0, size)) {
    i = tiles.indexOf('.', i);
    tiles[i++] = symbol;
  }
  return floor(rows.map((row, j) => tiles.slice(j * row.length, (j + 1) * row.length).join('')));
}

// Start with the crates on their own docks. Pull one towards the porter,
// then step back. Reversing this action is always a legal forward push.
function pulls(board, state) {
  const paths = walks(board, state);
  const options = [];
  state.boxes.forEach((cell, i) => {
    board.links[cell].forEach((near, direction) => {
      if (!paths.has(near)) return;
      const porter = board.links[near][direction];
      if (porter < 0 || state.boxes.includes(porter)) return;
      const boxes = state.boxes.slice();
      boxes[i] = near;
      const key = boxes.join(',') + '/' + porter;
      const dock = board.docks[i];
      const gain = drift(board.width, near, dock) - drift(board.width, cell, dock);
      options.push({
        key, boxes, porter, gain,
        segment: paths.get(near) + alphabet[direction],
      });
    });
  });
  return options;
}

function place(rows, boxes, porter) {
  const tiles = [...rows.join('')];
  boxes.forEach((cell, i) => { tiles[cell] = 'ABC'[i]; });
  tiles[porter] = '@';
  return floor(rows.map((row, j) => tiles.slice(j * row.length, (j + 1) * row.length).join('')));
}

function shuffle(rows, board, size, random) {
  const starts = [...board.map].flatMap((letter, i) =>
    letter === '#' || board.docks.includes(i) ? [] : [i]);
  let state = { boxes: board.docks, porter: starts[random(starts.length)] };
  const visited = new Set();
  let trail = '', best = null;
  for (let n = 0; n < 5 + size * 4; n++) {
    const options = pulls(board, state).filter(row => !visited.has(row.key));
    if (!options.length) break;
    const outward = options.filter(row => row.gain > 0);
    const pool = outward.length && random(4) !== 0 ? outward : options;
    const restart = delivered(board, state);
    state = pool[random(pool.length)];
    visited.add(state.key);
    trail = restart ? state.segment.slice(-1) : trail + state.segment;
    if (state.boxes.some(cell => board.docks.includes(cell))) continue;
    const lower = state.boxes.reduce((sum, cell, i) => sum + drift(board.width, cell, board.docks[i]), 0);
    if (best && best.lower >= lower) continue;
    const paths = [...walks(board, state)].filter(([cell]) => !board.docks.includes(cell));
    if (!paths.length) continue;
    const [start, walk] = paths[random(paths.length)];
    best = { board: place(rows, state.boxes, start), solution: reverse(trail + walk), lower };
  }
  return best;
}

export function challenge(day, tier) {
  const n = dayNumber(day);
  if (n === null || !Number.isInteger(tier) || tier < 0 || tier >= halls.length) return null;
  const random = generator(Math.imul(n, 2654435761) + 151 * tier);
  const options = halls[tier];
  const rows = mirror(options[n % options.length], random(8));
  const template = prepare(rows, tier + 1);
  let best = null;
  for (let i = 0; i < 8; i++) {
    const candidate = shuffle(rows, template, tier + 1, random);
    if (candidate && (!best || best.lower < candidate.lower)) best = candidate;
    if (best && best.lower >= [4, 8, 11][tier]) break;
  }
  if (!best) return null;
  const end = replay(best.board, best.solution);
  if (!end || !delivered(best.board, end)) return null;
  return { ...best, day, tier, target: end.pushes };
}
