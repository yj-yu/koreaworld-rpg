import { repeats } from '../blueprint.js';

// A rod is made of three differently coloured clays. Rolling one third of
// a turn brings the next layer to the surface. A stroke rolls every rod
// under the paddle, sometimes with a counter-rotating neighbour.
export const styles = [
  ['겹물결', 'Layered tide'],
  ['대숲', 'Bamboo grove'],
  ['저녁 구름', 'Evening clouds'],
];
const count = 3 ** 8;
const powers = Array.from({ length: 8 }, (_, i) => 3 ** i);
const tables = new Map();
const valid = n => Number.isInteger(n) && n >= 0 && n < count;
const digit = (state, col) => Math.floor(state / powers[col]) % 3;

function paddles(mode) {
  const result = [];
  for (let start = 0; start < 8; start++) {
    const offer = directions => {
      if (start + directions.length > 8) return;
      for (const sign of [1, -1]) {
        result.push(directions.map((d, i) => [start + i, d * sign]));
      }
    };
    if (mode === 0 || (mode === 2 && !start)) offer([1]);
    if (mode < 2) offer([1, 1]);
    if (mode === 1) offer([1, 1, 1]);
    if (mode === 2) offer([1, -1]);
  }
  return result;
}

function build(mode) {
  const tools = paddles(mode);
  function roll(state, id) {
    if (!valid(state) || !Number.isInteger(id) || !tools[id]) return null;
    let next = state;
    for (const [col, delta] of tools[id]) {
      const old = digit(state, col);
      next += ((old + delta + 3) % 3 - old) * powers[col];
    }
    return next;
  }
  // The target is always zero offset. Every venue shares this table,
  // even though the palette, target and opening positions change.
  const distance = new Int8Array(count).fill(-1);
  const advice = new Int8Array(count).fill(-1);
  const queue = [0];
  distance[0] = 0;
  for (const state of queue) {
    for (let id = 0; id < tools.length; id++) {
      const next = roll(state, id);
      if (distance[next] !== -1) continue;
      distance[next] = distance[state] + 1;
      advice[next] = id ^ 1;
      queue.push(next);
    }
  }
  const openings = queue.filter(n => distance[n] >= 3 + mode);
  return {
    tools, roll, openings,
    steps: state => valid(state) ? distance[state] : null,
    hint: state => valid(state) && state !== 0 ? advice[state] : null,
  };
}

export function workshop(mode) {
  if (!Number.isInteger(mode) || !styles[mode]) return null;
  if (!tables.has(mode)) tables.set(mode, build(mode));
  return tables.get(mode);
}

export function clay(order) {
  const mode = order.shift;
  const table = workshop(mode);
  let seed = order.seed + 1709 * mode;
  const pick = max => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return Math.floor(seed * max / 4294967296);
  };
  const rods = powers.map(() => {
    const colors = [0, 1, 2, 3];
    return [4, 3, 2].map(n => colors.splice(pick(n), 1)[0]);
  });
  // Give the three bands different first and fifth cells so even a
  // perfectly symmetric draw can be turned into a playable guest order.
  if (rods[4].some((n, i) => n === rods[0][i])) {
    rods[4] = [rods[0][1], rods[0][2], rods[0][0]];
  }
  const opening = table.openings[pick(table.openings.length)];
  function bands(state) {
    if (!valid(state)) return null;
    return [0, 1, 2].map(row => rods.map((rod, col) => rod[(row + digit(state, col)) % 3]).join(''));
  }
  function play(moves) {
    if (!Array.isArray(moves) || moves.length > 96) return null;
    let current = opening;
    for (const id of moves) {
      if (!current) return null;
      current = table.roll(current, id);
      if (current === null) return null;
    }
    return current;
  }
  function transfer(model, state) {
    const next = bands(state);
    if (!next || next.some(repeats)) return null;
    return { ...model, bands: next };
  }
  return { ...table, opening, bands, play, transfer, goal: bands(0) };
}
