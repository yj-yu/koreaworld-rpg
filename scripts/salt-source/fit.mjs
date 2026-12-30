// Offline only. Maximise mapped overlap at fixed block count and exactly the
// same number of open WorldCover probes. The game receives the original pairs.
import { readFileSync } from 'node:fs';

const read = name => JSON.parse(readFileSync(new URL('../../data/sea/' + name, import.meta.url)));
const towns = read('salterns.json').places;
const key = b => b.i + ',' + b.j;
const probes = b => Math.round(36 * b.open);

export function readCoverage(data, cell, toXZ) {
  const origin = data.origin;
  const [x, z] = toXZ(origin.lat - 1, origin.lon + 1);
  if (cell !== data.cell || Math.abs(x - origin.kx) > 1e-5 || Math.abs(z - origin.kz) > 1e-5)
    throw new Error('Salt pond grid or projection changed. Rebuild the overlap data.');
  const coverage = new Map();
  for (const [i, j, amount] of data.cells) {
    const id = i + ',' + j;
    if (coverage.has(id) || ![i, j, amount].every(Number.isInteger) || amount < 1 || amount > 10000)
      throw new Error('Invalid salt pond coverage at ' + id);
    coverage.set(id, amount);
  }
  return coverage;
}

export function survey(cell, toXZ) {
  const coverage = readCoverage(read('osm-salt-overlap.json'), cell, toXZ);
  const circles = towns.map(town => [...toXZ(town.lat, town.lon), town.km * 1000]);
  return {
    coverage,
    // Leave disputed blocks exactly as the original ordered allocation chose
    // them. A better match for one island must not take a neighbour's quota.
    shared({ i, j }) {
      const x = (i + .5) * cell, z = (j + .5) * cell;
      let matches = 0;
      for (const [a, b, radius] of circles) {
        if (Math.hypot(x - a, z - b) <= radius && ++matches > 1) return true;
      }
      return false;
    },
  };
}

function prefer(a, b) {
  if (!b || a.score !== b.score) return !b || a.score > b.score;
  if (a.kept !== b.kept) return a.kept > b.kept;
  return a.rank < b.rank;
}

/** For a fixed number of picks from one openness class, a prefix is optimal. */
function prefixes(candidates, limit) {
  candidates.sort((a, b) => b.score - a.score || b.kept - a.kept || a.rank - b.rank);
  const options = [{ score: 0, kept: 0, rank: 0 }];
  for (const item of candidates.slice(0, limit)) {
    const last = options.at(-1);
    options.push({
      score: last.score + item.score,
      kept: last.kept + item.kept,
      rank: last.rank + item.rank,
    });
  }
  return options;
}

export function fit(candidates, baseline, { coverage, shared }) {
  if (!baseline.length) return [];
  const original = new Set(baseline.map(key));
  const fixed = baseline.filter(shared);
  const movable = baseline.length - fixed.length;
  const budget = baseline.reduce((n, b) => n + probes(b), 0)
    - fixed.reduce((n, b) => n + probes(b), 0);
  if (!movable) return baseline;
  const classes = new Map();
  let newEvidence = false;
  for (const [rank, block] of candidates.entries()) {
    if (shared(block)) continue;
    const amount = coverage.get(key(block)) || 0;
    const kept = Number(original.has(key(block)));
    // Below one 40 m land-cover cell, incidental edge contact is too weak
    // to relocate a block. Retain the original order for equal evidence.
    const score = amount * 36 >= 10000 ? amount : 0;
    if (score && !kept) newEvidence = true;
    const count = probes(block);
    if (!classes.has(count)) classes.set(count, []);
    classes.get(count).push({ block, score, rank, kept });
  }
  if (!newEvidence) return baseline;

  // One state per achievable (block count, open probes). No floating point
  // comparisons of hectares and no independence assumption between budgets.
  const id = (count, area) => count * (budget + 1) + area;
  let states = new Map([[0, { count: 0, area: 0, score: 0, kept: 0, rank: 0 }]]);
  for (const [cost, group] of classes) {
    const options = prefixes(group, movable);
    const next = new Map();
    for (const prev of states.values()) {
      for (const [take, item] of options.entries()) {
        const count = prev.count + take, area = prev.area + take * cost;
        const need = movable - count;
        if (need < 0 || area > budget) break;
        if (area + need * 18 > budget || area + need * 36 < budget) continue;
        const state = { count, area, score: prev.score + item.score, kept: prev.kept + item.kept,
          rank: prev.rank + item.rank, prev, group, take };
        const index = id(count, area);
        if (prefer(state, next.get(index))) next.set(index, state);
      }
    }
    states = next;
  }
  let state = states.get(id(movable, budget));
  if (!state) throw new Error('Lost the original salt pond budget');
  const chosen = new Set(fixed.map(key));
  for (; state.prev; state = state.prev) {
    for (const item of state.group.slice(0, state.take)) chosen.add(key(item.block));
  }
  return candidates.filter(b => chosen.has(key(b)));
}
