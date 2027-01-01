import { location } from '../commissions.js';
import { near, range } from '../trail/survey.js';
import { editions, carve, print, solutions } from './plates.js';

function hash(text) {
  let value = 13;
  for (const c of text) value = (Math.imul(value, 31) + c.codePointAt(0)) >>> 0;
  return value;
}

export function circuit(rows, home, index) {
  if (!Number.isInteger(index) || !editions[index] || !rows.includes(home) || rows.length < 5) return null;
  const edition = editions[index];
  const seed = hash(location(home) + '/' + index);
  const candidates = rows.filter(r => r !== home).sort((a, b) =>
    range(home, a) - range(home, b) || a.x - b.x || a.z - b.z);
  const stops = [];
  // Cover the neighbourhood first, widening the search in later editions.
  for (let i = 0; i < 4; i++) {
    const width = Math.min(candidates.length, 4 - i + index * 2);
    stops.push(candidates.splice((seed >>> (i * 5)) % width, 1)[0]);
  }
  const order = [0, 1, 2, 3];
  for (let i = 3; i; i--) {
    const j = (seed >>> (i * 3)) % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  const inks = carve(edition, seed % 3 - 1, !!(seed & 8));
  const offsets = order.map((_, i) => (seed >>> (19 + i * 2)) & 3);
  const masks = order.flatMap((layer, i) => offsets.map((_, r) => inks[4 * layer + ((r + offsets[i]) % 4)]));
  const goal = print(masks, [0, 1, 2, 3].map(layer => {
    const stop = order.indexOf(layer);
    return stop * 4 + (4 - offsets[stop]) % 4;
  }));
  const trip = {
    edition, home, stops, masks, goal, index,
    colors: order.map(i => edition.tones[i]), blocks: order.map(i => edition.blocks[i]),
    stamp: [home, ...stops].map(location).join('/'),
  };
  trip.paths = solutions(masks, goal).map(moves => ({
    moves, meters: length(trip, moves, true),
  })).sort((a, b) => a.meters - b.meters);
  return trip;
}

export function length(trip, moves, back) {
  let last = trip.home, meters = 0;
  for (const id of moves) {
    const next = trip.stops[id >> 2];
    meters += range(last, next);
    last = next;
  }
  return meters + (back ? range(last, trip.home) : 0);
}

export function advice(trip, moves) {
  for (let at = moves.length; at >= 0; at--) {
    const plan = trip.paths.find(p => moves.slice(0, at).every((id, i) => p.moves[i] === id));
    if (plan) return { undo: moves.length - at, next: plan.moves[at], meters: plan.meters };
  }
}

export function empty(trip) {
  return { stamp: trip.stamp, moves: [], sealed: false, best: null };
}

export function matches(trip, moves) {
  return moves.length === 4 && trip.paths.some(p => p.moves.every((id, i) => moves[i] === id));
}

export function valid(trip, entry) {
  if (!trip || entry?.stamp !== trip.stamp || typeof entry.sealed !== 'boolean') return false;
  const { moves, best, sealed } = entry;
  if (!Array.isArray(moves) || moves.length > 4 ||
      !moves.every(n => Number.isInteger(n) && n >= 0 && n < 16) ||
      new Set(moves.map(n => n >> 2)).size !== moves.length) return false;
  if (best !== null && (!Array.isArray(best) || !matches(trip, best))) return false;
  return !sealed || !!best && matches(trip, moves) && length(trip, best, true) <= length(trip, moves, true);
}

export function apply(trip, entry, action, position) {
  if (action === 'again') return entry.sealed ? { ...entry, sealed: false, moves: [] } : null;
  if (entry.sealed) return null;
  const { moves, best } = entry;
  if (action === 'lift') return moves.length ? { ...entry, moves: moves.slice(0, -1) } : null;
  if (action === 'seal') {
    if (!near(trip.home, position) || !matches(trip, moves)) return null;
    const faster = !best || length(trip, moves, true) < length(trip, best, true);
    return { ...entry, sealed: true, best: faster ? moves : best };
  }
  if (!Number.isInteger(action) || action < 0 || action >= 16 ||
      moves.some(id => (id >> 2) === (action >> 2)) || !near(trip.stops[action >> 2], position)) return null;
  return { ...entry, moves: moves.concat(action) };
}
