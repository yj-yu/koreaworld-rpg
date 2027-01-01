import { commissions } from '../commissions.js';
import { repeats, heights } from '../blueprint.js';
import { patterns } from '../ornament.js';

// The first three marks on a pot are a flower, a diamond and a wave.
// Here they also direct a thread up, across or down through the bands.
export const steps = [null, 1, 0, -1];
export function trace(bands) {
  const path = [];
  let row = 1;
  for (let col = 0; col < 8; col++) {
    const mark = Number(bands[row][col]);
    if (mark === 0) return { path, col, row, stop: 'gap' };
    const next = row + steps[mark];
    if (next < 0 || next > 2) return { path, col, row, stop: 'edge' };
    path.push({ row, col, mark, next });
    row = next;
  }
  return { path, col: 8, row, stop: row === 1 ? 'joined' : 'miss' };
}

function shift(band, n) {
  return band.slice(n) + band.slice(0, n);
}

function rotate(bands, turns) {
  return bands.map((band, i) => shift(band, turns[i]));
}

const index = ([a, b, c]) => 64 * a + 8 * b + c;
const decode = id => [id >> 6, (id >> 3) & 7, id & 7];
const valid = (n, limit) => Number.isInteger(n) && n >= 0 && n < limit;
function turn(state, action) {
  const next = state.slice();
  const row = action >> 1;
  next[row] = (next[row] + (action % 2 ? 1 : 7)) % 8;
  return next;
}

// The first and last stitches meet at the seam. Each of the three
// excursions returns to the middle. Decorations off the path are taken
// from the visited studios, then the whole band is rolled out of place.
function weave(stops, stage) {
  const source = stops.map((row, i) => commissions(row)[i]);
  const origin = source[0];
  const seed = source.reduce((n, order) => (n * 31 + order.seed) % 1000003, 11);
  const strips = Array.from({ length: 3 }, (_, i) => {
    const order = source[i] ?? origin;
    return [...shift(patterns[order.sign].bands[i], (order.seed >> 2) % 8)];
  });
  const first = seed % 2 ? 1 : -1;
  const heights = [1, 1 + first, 1, 1 - first, 1, 1, 1 + (seed % 3 - 1), 1, 1];
  for (const [col, row] of heights.slice(0, 8).entries()) {
    strips[row][col] = String(2 + row - heights[col + 1]);
  }
  return strips.map((strip, i) => {
    if (repeats(strip.join(''))) {
      const spare = strip.findIndex((_, col) => heights[col] !== i);
      strip[spare] = String((Number(strip[spare]) + 1) % 4);
    }
    const offset = 1 + ((seed >> (3 * i)) + stage) % 7;
    return shift(strip.join(''), offset);
  });
}

// Reverse multi-source search. Some layouts admit several closed loops.
// A hint leads to the nearest one even after wandering away from a route.
function solve(bands) {
  const costs = new Int16Array(512).fill(-1);
  const queue = [];
  for (let id = 0; id < costs.length; id++) {
    if (trace(rotate(bands, decode(id))).stop !== 'joined') continue;
    costs[id] = 0;
    queue.push(id);
  }
  const solutions = queue.length;
  for (const id of queue) {
    const state = decode(id);
    for (let action = 0; action < 6; action++) {
      const neighbour = index(turn(state, action));
      if (costs[neighbour] < 0) {
        costs[neighbour] = costs[id] + 1;
        queue.push(neighbour);
      }
    }
  }
  return { costs, solutions };
}

export function souvenir(route, stage) {
  if (!valid(stage, route.legs.length)) return null;
  const stops = route.legs.slice(0, stage + 1).map(leg => leg.pins[leg.target]);
  const sources = commissions(route.home);
  const glaze = commissions(stops.at(-1))[stage].glaze;
  const strips = weave(stops, stage);
  const { costs, solutions } = solve(strips);
  // Do not open on an already finished loop or a one-turn tutorial by accident.
  const desired = 3 + 2 * stage;
  let start = 0;
  for (let id = 0; id < costs.length; id++) {
    if (Math.abs(costs[id] - desired) < Math.abs(costs[start] - desired)) start = id;
  }
  function inspect(line, profile = stage) {
    if (typeof line !== 'string' || line.length > 96 || !/^[0-5]*$/.test(line) || !valid(profile, 3)) return null;
    let state = decode(start);
    for (const action of line) {
      if (!costs[index(state)]) return null;
      state = turn(state, Number(action));
    }
    const remaining = costs[index(state)];
    const bands = rotate(strips, state);
    const { shape, height } = sources[profile].form;
    const size = heights.reduce((best, h, i) => Math.abs(h - height) < Math.abs(heights[best] - height) ? i : best, 0);
    const model = { shape: shape.slice(), size, paint: glaze, shift: stage, bands };
    const hint = [0, 1, 2, 3, 4, 5].find(id => costs[index(turn(state, id))] === remaining - 1);
    return { model, thread: trace(bands), remaining, hint };
  }
  return { stops, stage, sources, inspect, solutions, par: costs[start] };
}
