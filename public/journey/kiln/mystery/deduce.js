import { cases } from './cases.js';
import { pigments, patterns } from '../ornament.js';

function permutations(values) {
  if (!values.length) return [[]];
  return values.flatMap(v => permutations(values.filter(w => v !== w)).map(tail => [v, ...tail]));
}

const spaces = new Map();
export function possibilities(size) {
  if (!spaces.has(size)) {
    const rows = permutations(Array.from({ length: size }, (_, i) => i));
    spaces.set(size, rows.flatMap(colors => rows.map(signs => [colors, signs])));
  }
  return spaces.get(size);
}

// Each value is a unique token. A pair means both tokens were found
// together. For the last case, one of two statements is true, never both.
export function matches(board, clue) {
  const { a, b, type } = clue;
  if (type === 'either') return matches(board, a) !== matches(board, b);
  const owner = ([column, value]) => column === 0 ? value : board[column - 1].indexOf(value);
  return (owner(a) === owner(b)) === (type === 'pair');
}

function randomizer(seed) {
  let state = seed % 2147483646 + 1;
  return items => {
    const result = items.slice();
    for (let i = items.length - 1; i > 0; i--) {
      state = state * 16807 % 2147483647;
      const j = state % (i + 1);
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  };
}

function pool(solution, mode, shuffle) {
  const pairs = [], exclusions = [];
  const size = solution[0].length;
  for (let left = 0; left < 2; left++) for (let right = left + 1; right < 3; right++) {
    for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) {
      const clue = { a: [left, i], b: [right, j], type: 'pair' };
      if (matches(solution, clue)) pairs.push(clue);
      else exclusions.push({ ...clue, type: 'apart' });
    }
  }
  if (mode === 0) return shuffle([...pairs, ...exclusions]);
  if (mode === 1) return shuffle(exclusions);
  const negative = shuffle(exclusions);
  const either = shuffle(pairs).map((positive, i) => {
    const [a, b] = shuffle([positive, { ...negative[i], type: 'pair' }]);
    return { a, b, type: 'either' };
  });
  return [...either, ...negative];
}

export function mystery(book, mode) {
  const story = cases[mode];
  const size = story.names.length;
  const shuffle = randomizer(book.orders[mode].seed);
  const labels = [story.names, shuffle(pigments).slice(0, size).map(p => p.name),
    shuffle(patterns).slice(0, size).map(p => p.name)];
  const ids = story.names.map((_, i) => i);
  const target = [shuffle(ids), shuffle(ids)];
  const world = possibilities(size);
  let left = world;
  const clues = [];
  const reserve = [];
  for (const clue of pool(target, mode, shuffle)) {
    const next = left.filter(board => matches(board, clue));
    if (next.length < left.length) {
      clues.push(clue);
      left = next;
    } else reserve.push(clue);
  }
  // Keep a few extra truthful leads so a different interview order can
  // solve the same case. The untouched pool always contains all exclusions.
  const leads = shuffle([...clues, ...shuffle(reserve).slice(0, 3)]);
  return { story, size, labels, leads, world };
}

export function investigate(file, heard) {
  let remaining = file.world;
  const trail = [];
  for (const id of heard) {
    const clue = file.leads[id];
    const before = remaining.length;
    remaining = remaining.filter(board => matches(board, clue));
    trail.push({ id, before, after: remaining.length });
  }
  return { remaining, trail };
}

export function recommend(file, heard) {
  const { remaining } = investigate(file, heard);
  let best = remaining.length, pick = null;
  file.leads.forEach((clue, id) => {
    if (heard.includes(id)) return;
    const count = remaining.filter(board => matches(board, clue)).length;
    if (count < best) {
      best = count;
      pick = id;
    }
  });
  return pick;
}

// Build the set of statements contradicted by each possible arrangement.
// This index is needed only after the first request for an explanation.
// One bit per clue, using multiple words when a case has over 32 leads.
const contradictions = new WeakMap();
function conflicts(file) {
  if (!contradictions.has(file)) {
    const stride = Math.ceil(file.leads.length / 32);
    const bits = new Uint32Array(file.world.length * stride);
    file.world.forEach((board, row) => {
      file.leads.forEach((clue, id) => {
        if (!matches(board, clue)) bits[row * stride + (id >>> 5)] |= 1 << (id % 32);
      });
    });
    contradictions.set(file, { stride, bits });
  }
  return contradictions.get(file);
}

// Remove a statement only when all alternative answers still conflict
// with at least one retained statement. Each one left is then essential.
export function reason(file, heard, column, person) {
  const { remaining } = investigate(file, heard);
  const value = remaining[0][column][person];
  if (remaining.some(board => board[column][person] !== value)) return null;
  const { bits, stride } = conflicts(file);
  const active = new Uint32Array(stride);
  for (const id of heard) active[id >>> 5] |= 1 << (id % 32);
  function alternative() {
    rows: for (let i = 0; i < file.world.length; i++) {
      if (file.world[i][column][person] === value) continue;
      for (let k = 0; k < stride; k++) {
        if (bits[i * stride + k] & active[k]) continue rows;
      }
      return true;
    }
    return false;
  }
  for (let i = heard.length - 1; i >= 0; i--) {
    const id = heard[i];
    const bit = 1 << (id % 32);
    active[id >>> 5] &= ~bit;
    if (alternative()) active[id >>> 5] |= bit;
  }
  const proof = heard.filter(id => active[id >>> 5] & (1 << (id % 32)));
  return { value, proof };
}
