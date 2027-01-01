import { offset, maxStops } from './plan.js';
import { checkAbort, surveyReader } from '../trails/fetch.js';

function sameTrail(a, b) {
  return a.kind === 'trails' && b.kind === 'trails' &&
    a.key.slice(0, a.key.lastIndexOf('-')) === b.key.slice(0, b.key.lastIndexOf('-'));
}

// A block may contain a chain of ports, the farm whose delivery uses
// them, or consecutive stages of one trail. Never split an existing task.
function blocksOf(stops) {
  const blocks = [];
  for (const [i, stop] of stops.entries()) {
    const prev = stops[i-1];
    if (prev && (sameTrail(prev, stop) || (stop.kind === 'islands' &&
        (prev.kind === 'islands' || (prev.kind === 'rural' && stops[i+1]?.kind === 'islands'))))) {
      blocks.at(-1).push(stop);
    } else blocks.push([stop]);
  }
  return blocks;
}

// Compare only the gaps between stops. Travel inside a stage stays
// identical, but its exit (not the trailhead) determines the next gap.
export async function shorter(stops, rows, signal, survey = surveyReader(signal)) {
  if (stops.length < 4 || stops.length > maxStops || !stops.every(Boolean)) return null;
  const blocks = blocksOf(stops);
  if (blocks.length < 4) return null;
  const ends = new Map();
  const stages = stops.slice(0, -1).filter(s => s.kind === 'trails').map(s => {
    const row = rows.find(r => r.key === s.key);
    if (!row) throw Error('Missing stage');
    return [s, row];
  });
  for (const [stop, row] of stages.sort((a,b) => a[1].pack - b[1].pack)) {
    checkAbort(signal);
    const path = await survey(row);
    checkAbort(signal);
    ends.set(stop, path.points.at(-1));
  }
  const gap = (a, b) => offset(ends.get(a) ?? a, b)?.distance ?? Infinity;
  const costs = blocks.map((block, i) => blocks.map((next, j) => {
    const a = block.at(-1), b = next[0];
    // Reordering must not invent an island delivery, sailing or trail sequence.
    if (j !== i + 1 && (sameTrail(a,b) || (b.kind === 'islands' &&
        (a.kind === 'islands' || (a.kind === 'rural' && next.length > 1))))) return Infinity;
    return gap(a, b);
  }));
  let fixed = 0;
  for (const block of blocks) {
    for (let i = 1; i < block.length; i++) fixed += gap(block[i-1], block[i]);
  }
  const last = blocks.length - 1;
  const order = blocks.map((_, i) => i);
  const before = order.slice(1).reduce((d, i) => d + costs[i-1][i], fixed);
  let after = before, best;
  // At most six interior blocks (720 permutations). Keep ties in the
  // user's order and discard branches already longer than the best trip.
  function visit(pos, distance) {
    if (pos === last) {
      const total = distance + costs[order[pos-1]][last];
      if (total < after) {
        after = total;
        best = order.slice();
      }
      return;
    }
    for (let i = pos; i < last; i++) {
      const next = distance + costs[order[pos-1]][order[i]];
      if (next >= after) continue;
      [order[pos], order[i]] = [order[i], order[pos]];
      visit(pos + 1, next);
      [order[pos], order[i]] = [order[i], order[pos]];
    }
  }
  visit(1, fixed);
  if (!best || before - after < 100) return null;
  return { before, after, stops:best.flatMap(i => blocks[i]) };
}
