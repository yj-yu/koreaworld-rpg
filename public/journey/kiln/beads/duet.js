import { count, limit } from './course.js';
import { carve } from './glaze.js';

// Actions 0..3 tilt the whole stand. A finger on the left (4..7) or
// right (8..11) bead frees its partner for one tilt at triple cost.
// Independent play always fits: each leg takes at most 47 tilts.
export const budget = 3 * limit;
const pack = (a, b) => a * count + b;
const unpack = id => [Math.floor(id / count), id % count];
const cost = key => key < 4 ? 1 : 3;
const integer = (v, n) => Number.isInteger(v) && v >= 0 && v < n;

export function duet(game, first, second, mirror) {
  if (!integer(first, game.legs.length) || !integer(second, game.legs.length) ||
      first === second || typeof mirror !== 'boolean') return null;
  const phases = [first, second];
  const [left, right] = phases.map(i => game.legs[i]);
  const start = pack(left.start, right.start);
  const goal = pack(left.target, right.target);
  function step(id, key) {
    const [a, b] = unpack(id);
    const d = key % 4;
    const u = a === left.target ? a : left.stops[a][d];
    const v = b === right.target ? b : right.stops[b][mirror ? (4 - d) % 4 : d];
    // Holding a stationary bead would only waste points.
    if (key >= 4 && (u === a || v === b)) return id;
    if (key < 4) return pack(u, v);
    return key < 8 ? pack(a, v) : pack(u, b);
  }
  function trace(moves) {
    if (!Array.isArray(moves) || moves.length > budget) return null;
    let id = start, spent = 0;
    const frames = [{ id, spent, cells: unpack(id) }];
    for (const key of moves) {
      if (!integer(key, 12)) return null;
      const next = step(id, key);
      spent += cost(key);
      if (id === next || spent > budget) return null;
      id = next;
      frames.push({ id, spent, cells: unpack(id) });
    }
    return { frames, ...frames.at(-1), done: id === goal };
  }

  // Reverse shortest paths on the product of the two stopping graphs.
  // Integer cost buckets avoid a heap. Build only for an active board,
  // so loading the archive only replays the recorded moves.
  let distance;
  function solve() {
    if (distance) return;
    const incoming = Array.from({ length: count * count }, () => []);
    for (let i = 0; i < incoming.length; i++) {
      for (let k = 0; k < 12; k++) {
        const end = step(i, k);
        if (end !== i) incoming[end].push(12 * i + k);
      }
    }
    distance = new Int16Array(incoming.length).fill(budget + 1);
    distance[goal] = 0;
    const buckets = Array.from({ length: budget + 1 }, () => []);
    buckets[0].push(goal);
    buckets.forEach((bucket, d) => {
      for (const id of bucket) {
        if (distance[id] !== d) continue;
        for (const edge of incoming[id]) {
          const next = d + cost(edge % 12);
          const prev = Math.floor(edge / 12);
          if (next >= distance[prev]) continue;
          distance[prev] = next;
          buckets[next].push(prev);
        }
      }
    });
  }
  function hint(moves) {
    const state = trace(moves);
    if (!state || state.done) return null;
    solve();
    for (let i = moves.length; i >= 0; i--) {
      const { id, spent } = state.frames[i];
      const left = distance[id];
      if (left + spent > budget) continue;
      for (let key = 0; key < 12; key++) {
        if (distance[step(id, key)] + cost(key) === left) return { key, left, undo: moves.length - i };
      }
    }
  }
  // Turn both tracks back into one ceramic pattern, skipping stationary
  // frames. Each side uses its actual travel direction on mirrored boards.
  function print(moves) {
    const state = trace(moves);
    if (!state?.done) return null;
    const tracks = [];
    for (const [side, phase] of phases.entries()) {
      moves.forEach((key, i) => {
        const cell = state.frames[i].cells[side];
        if (cell === state.frames[i + 1].cells[side]) return;
        const d = key % 4;
        tracks.push({ cell, phase, end: state.frames[i + 1].cells[side], dir: side && mirror ? (4 - d) % 4 : d });
      });
    }
    return carve(game, tracks);
  }
  return { phases, mirror, trace, hint, print, get par() { solve(); return distance[start]; } };
}
