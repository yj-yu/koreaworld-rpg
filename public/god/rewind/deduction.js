// A reconstruction is two perfect matchings onto the same clock. Index
// 0..n-1 is a witness, n..2n-1 a destination. Values are time slots.
// No names, locations or assumptions about the simulation enter the solver.
const permutations = new Map();

function orders(n) {
  if (permutations.has(n)) return permutations.get(n);
  const rows = [];
  function take(path, remaining) {
    if (!remaining.length) {
      rows.push(path);
      return;
    }
    for (const next of remaining) take([...path, next], remaining.filter(x => x !== next));
  }
  take([], Array.from({ length: n }, (_, i) => i));
  permutations.set(n, rows);
  return rows;
}

export function possibilities(n) {
  if (!Number.isInteger(n) || n < 3 || n > 5) throw RangeError('case size');
  const rows = [];
  for (const witnesses of orders(n)) {
    for (const destinations of orders(n)) rows.push([...witnesses, ...destinations]);
  }
  return rows;
}

export function satisfies(path, clue) {
  const { op, a, b } = clue;
  switch (op) {
    case 'during': return clue.times.includes(path[a]);
    case 'at': return path[a] === b;
    case 'absent': return path[a] !== b;
    case 'before': return path[a] < path[b];
    case 'next': return path[b] - path[a] === 1;
    case 'beside': return Math.abs(path[a] - path[b]) === 1;
    case 'apart': return Math.abs(path[a] - path[b]) > 1;
    case 'visit': return path[a] === path[b];
    case 'avoid': return path[a] !== path[b];
    default: throw Error('unrecognized testimony');
  }
}

// A statement can refer to a witness, a destination or their association.
// No single clue points to the identity or destination at the incident time.
function trueClues(path) {
  const n = path.length / 2;
  const choices = [];
  for (let a = 0; a < path.length; a++) {
    for (let slot = 0; slot < n; slot++) {
      if (path[a] !== slot) choices.push({ op: 'absent', a, b: slot });
    }
    for (let b = a + 1; b < path.length; b++) {
      if (a < n && b >= n) {
        choices.push({ op: path[a] === path[b] ? 'visit' : 'avoid', a, b });
        continue;
      }
      const gap = Math.abs(path[a] - path[b]);
      choices.push({ op: gap === 1 ? 'beside' : 'apart', a, b });
      const [first, last] = path[a] < path[b] ? [a, b] : [b, a];
      choices.push({ op: 'before', a: first, b: last });
      if (gap === 1) choices.push({ op: 'next', a: first, b: last });
    }
  }
  return choices;
}

export function consistent(rows, clues) {
  return rows.filter(row => clues.every(clue => satisfies(row, clue)));
}

export function answerOf(path, slot) {
  const n = path.length / 2;
  return { person: path.indexOf(slot), place: path.indexOf(slot, n) - n };
}

export function answers(rows, slot) {
  const pairs = new Map();
  for (const row of rows) {
    const pair = answerOf(row, slot);
    const key = pair.person * 10 + pair.place;
    if (!pairs.has(key)) pairs.set(key, pair);
  }
  return [...pairs.values()];
}

// Prefer evidence that makes some progress without giving away an entire
// reconstruction. The fallback is finite: all negative time statements
// together fix every entry in both permutations.
export function makeClues(rows, truth, random, routines = []) {
  const pool = trueClues(truth);
  const picked = [];
  let left = rows;
  if (routines.length) {
    picked.push(routines[Math.floor(random() * routines.length)]);
    left = consistent(rows, picked);
  }
  while (left.length > 1) {
    const options = [];
    for (const clue of pool) {
      let count = 0;
      for (const row of left) if (satisfies(row, clue)) count++;
      if (count && count < left.length) options.push({ clue, count });
    }
    if (!options.length) throw Error('inconsistent reconstruction');
    const target = left.length * 0.34;
    options.sort((x, y) => Math.abs(x.count - target) - Math.abs(y.count - target));
    const width = Math.min(options.length, Math.max(3, Math.ceil(options.length / 3)));
    const { clue } = options[Math.floor(random() * width)];
    picked.push(clue);
    left = left.filter(row => satisfies(row, clue));
  }
  // Remove redundant clues, including ones made obsolete by later interviews.
  for (let i = picked.length - 1; i >= 0; i--) {
    const rest = picked.filter((_, j) => j !== i);
    if (consistent(rows, rest).length === 1) picked.splice(i, 1);
  }
  return picked;
}

// A contradiction is reported using a small irreducible set of observations
// and player notes. Never refer to hidden evidence when explaining a mistake.
export function conflict(rows, facts) {
  if (consistent(rows, facts).length) return [];
  const core = facts.slice();
  for (let i = core.length - 1; i >= 0; i--) {
    if (!consistent(rows, core.filter((_, j) => j !== i)).length) core.splice(i, 1);
  }
  return core;
}

export function clueValue(left, slot, clue) {
  const after = left.filter(row => satisfies(row, clue));
  return {
    pairs: answers(left, slot).length - answers(after, slot).length,
    histories: left.length - after.length,
  };
}

export function nextLead(rows, slot, clues, found) {
  const left = consistent(rows, [...found].map(id => clues[id]));
  if (answers(left, slot).length === 1) return null;
  let best = null;
  for (let id = 0; id < clues.length; id++) {
    if (found.has(id)) continue;
    const { pairs, histories } = clueValue(left, slot, clues[id]);
    if (!best || pairs > best.pairs || pairs === best.pairs && histories > best.histories) {
      best = { id, pairs, histories };
    }
  }
  return best?.id ?? null;
}

// Select only the evidence necessary to prove the answer. Other parts of
// the timeline can remain unknown. This is independent of the secret path.
export function proof(rows, slot, clues, found) {
  const ids = [...found];
  const possible = subset => answers(consistent(rows, subset.map(i => clues[i])), slot);
  if (possible(ids).length !== 1) return [];
  for (let i = ids.length - 1; i >= 0; i--) {
    if (possible(ids.filter((_, j) => j !== i)).length === 1) ids.splice(i, 1);
  }
  return ids;
}
