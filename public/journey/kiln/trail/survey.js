import { location } from '../commissions.js';

// Distances here use the game's flat x/z map. A printed range ring is
// rounded up just like the readings in the table, including at its boundary.
export const range = (a, b) => Math.ceil(Math.hypot(a.x - b.x, a.z - b.z));
export const near = (row, player) => !!player && Number.isFinite(player.x) &&
  Number.isFinite(player.z) && Math.hypot(row.x - player.x, row.z - player.z) <= 90;

export function count(mask) {
  let total = 0;
  for (let n = mask; n; n &= n - 1) total++;
  return total;
}

function nearest(rows, origin, excluded) {
  return rows.filter(row => !excluded.has(row)).sort((a, b) =>
    range(a, origin) - range(b, origin) || a.x - b.x || a.z - b.z);
}

// A beacon asks whether the hidden venue lies inside its range. Choose
// a threshold near the median without splitting equal distances. Supply
// a shorter ring when ties would otherwise leave two venues inseparable.
export function instruments(pins) {
  const rings = [];
  const entries = pins.map(row => {
    const distances = pins.map(pin => range(row, pin));
    const levels = [...new Set(distances)].sort((a, b) => a - b);
    const choices = levels.slice(0, -1).map((low, i) => {
      const radius = Math.floor((low + levels[i + 1]) / 2);
      const mask = distances.reduce((n, d, k) => d <= radius ? n | (1 << k) : n, 0);
      return { row, distances, radius, mask };
    });
    choices.sort((a, b) => Math.abs(2 * count(a.mask) - pins.length) -
      Math.abs(2 * count(b.mask) - pins.length) || a.radius - b.radius);
    return choices;
  });
  function add(ring) {
    if (!rings.some(other => other.mask === ring.mask)) rings.push(ring);
  }
  for (const choices of entries) if (choices.length) add(choices[0]);
  for (let i = 0; i < pins.length; i++) for (let j = i + 1; j < pins.length; j++) {
    const separates = ({ mask }) => !!(mask & (1 << i)) !== !!(mask & (1 << j));
    if (rings.some(separates)) continue;
    const extra = entries.flat().find(separates);
    if (!extra) throw Error('Coincident survey markers');
    add(extra);
  }
  return rings;
}

// The hint only sees the set still under consideration. It minimizes
// the worst remaining number of questions, without peeking at the answer.
export function strategy(rings) {
  const memo = new Map();
  function solve(mask) {
    if (count(mask) <= 1) return { steps: 0, index: -1 };
    if (memo.has(mask)) return memo.get(mask);
    let best = { steps: Infinity, index: -1 };
    for (const [index, ring] of rings.entries()) {
      const yes = mask & ring.mask, no = mask & ~ring.mask;
      if (!yes || !no) continue;
      const steps = 1 + Math.max(solve(yes).steps, solve(no).steps);
      if (steps < best.steps) best = { steps, index };
    }
    memo.set(mask, best);
    return best;
  }
  return solve;
}

function leg(origin, pins, target) {
  const rings = instruments(pins);
  const full = (1 << pins.length) - 1;
  const solve = strategy(rings);
  function read(notes) {
    if (!Array.isArray(notes) || notes.length >= pins.length) return null;
    let mask = full;
    const log = [];
    for (const id of notes) {
      if (!Number.isInteger(id) || !rings[id]) return null;
      const ring = rings[id];
      const inside = !!(ring.mask & (1 << target));
      const next = mask & (inside ? ring.mask : ~ring.mask);
      if (next === mask) return null;
      log.push({ id, inside, before: mask, after: next });
      mask = next;
    }
    return { mask, log, solved: count(mask) === 1, hint: solve(mask) };
  }
  return { origin, pins, rings, target, read, budget: solve(full).steps };
}

export function expedition(rows, home) {
  if (rows.length < 5 || !rows.includes(home)) return null;
  const used = new Set([home]);
  let from = home;
  const legs = [];
  for (let i = 0; i < 3; i++) {
    const pool = nearest(rows, from, used);
    // Previous stops can still be reference points in a small province.
    const pins = nearest(rows, from, new Set([from])).slice(0, 4 + i * 2);
    const candidates = pool.filter(row => pins.includes(row));
    const seed = Math.round(from.x) * 37 + Math.round(from.z) * 71 + 11 * i;
    const destination = candidates[Math.abs(seed) % candidates.length];
    legs.push(leg(from, pins, pins.indexOf(destination)));
    used.add(destination);
    from = destination;
  }
  const stamp = legs.map(step => [location(step.origin), step.target,
    ...step.pins.map(location), ...step.rings.map(r => r.mask)].join('/')).join('|');
  return { home, legs, stamp };
}
