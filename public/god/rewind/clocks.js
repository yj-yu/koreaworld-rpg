import { consistent, possibilities, satisfies } from './deduction.js';

// Reconstruct a possible history from the player's own testimony. A case
// can be solved while some hours are still unknown. Never use the hidden
// itinerary to select which of those hours to put on a clock.
function recordings(n, incident, facts, round) {
  const paths = consistent(possibilities(n), facts);
  if (!paths.length) return null;
  const path = paths[round % paths.length];
  const person = path.indexOf(incident);
  const site = path.indexOf(incident, n);
  if (paths.some(row => row[person] !== incident || row[site] !== incident)) return null;

  // Split two adjacent people across different clocks. Do the same for
  // two adjacent sites, starting at a *different* hour. Shifting these
  // clocks by +1 and -1 swaps both pairs. Thus fitting one person and
  // one place per hour alone is insufficient; testimony must break the tie.
  const phase = round % 360 + 7 * person + 11 * site;
  const step = incident === 0 ? 1 : incident === n - 1 || phase % 2 ? -1 : 1;
  const other = [];
  for (let t = 0; t < n; t++) {
    if (t !== incident && t + step >= 0 && t + step < n) other.push(t);
  }
  const start = other[phase % other.length];
  const first = phase % 3;
  const second = (first + 1 + (phase % 2)) % 3;
  const third = 3 - first - second;
  const clocks = [[], [], []];
  const source = [];
  // The first adjustment can also move by step, and the second by
  // -step, without exceeding either dial's two-hour limit.
  const corrections = [];
  corrections[first] = step * [-2, -1, 1][phase % 3];
  corrections[second] = -step * [1, -2, -1][Math.floor(phase / 3) % 3];
  corrections[third] = [-1, 2, -2, 1][phase % 4];
  path.forEach((time, a) => {
    const origin = a < n ? incident : start;
    const clock = time === origin ? first : time === origin + step ? second : third;
    source.push(clock);
    clocks[clock].push({ a, slot: time - corrections[clock] });
  });
  // The incident person and site are on different clocks. Every history
  // matching the evidence fixes both. The remaining clock is then fixed
  // because the sum of the hours of all people cannot change.
  return { clocks, source, corrections };
}

export function clocks(state, round = 0) {
  if (!state.solved || !Number.isSafeInteger(round) || round < 0) return null;
  const { n, slot } = state;
  if (!Number.isInteger(slot) || slot < 0 || slot >= n) return null;
  const ids = [...state.found];
  const facts = ids.map(id => state.clues[id]);
  const puzzle = recordings(n, slot, facts, round);
  if (!puzzle) return null;
  const { clocks, source } = puzzle;
  const corrections = [0, 0, 0];
  let attempts = 0;
  let assisted = false;
  let feedback = null;
  let path;

  function read() {
    return structuredClone({
      round, clocks, ids, corrections, attempts, assisted, feedback,
      done: !!path, ...(path && { path }),
    });
  }

  function set(clock, correction) {
    if (path || !Number.isInteger(clock) || clock < 0 || clock >= clocks.length ||
        !Number.isInteger(correction) || Math.abs(correction) > 2) return false;
    corrections[clock] = correction;
    feedback = null;
    return true;
  }

  function reset() {
    if (path) return false;
    corrections.fill(0);
    feedback = null;
    return true;
  }

  function inspect() {
    const row = [];
    const used = [new Map(), new Map()];
    for (const [clock, records] of clocks.entries()) {
      for (const { a, slot: reading } of records) {
        const time = reading + corrections[clock];
        if (time < 0 || time >= n) return { kind: 'range', clocks: [clock], a, slot: time };
        const hours = used[a < n ? 0 : 1];
        if (hours.has(time)) {
          const b = hours.get(time);
          return { kind: 'duplicate', clocks: [clock, source[b]], a, b, slot: time };
        }
        hours.set(time, a);
        row[a] = time;
      }
    }
    for (const [i, clue] of facts.entries()) {
      if (satisfies(row, clue)) continue;
      const involved = [source[clue.a]];
      if (!['at', 'absent', 'during'].includes(clue.op) && source[clue.a] !== source[clue.b]) {
        involved.push(source[clue.b]);
      }
      return { kind: 'testimony', clocks: involved, clue: ids[i] };
    }
    return { kind: 'accepted', clocks: [], path: row };
  }

  function check() {
    if (path) return false;
    const result = inspect();
    attempts++;
    if (result.kind === 'accepted') {
      path = result.path;
      feedback = { kind: 'accepted', clocks: [] };
    } else feedback = result;
    return true;
  }

  function hint() {
    if (path) return false;
    // Focus on one of the records the player can see in the conflict.
    // A hint never turns a dial or submits an answer on the player's behalf.
    const clock = inspect().clocks.find(i => corrections[i] !== puzzle.corrections[i]) ?? 0;
    assisted = true;
    feedback = { kind: 'hint', clocks: [clock], correction: puzzle.corrections[clock] };
    return true;
  }

  return { read, set, check, hint, reset };
}
