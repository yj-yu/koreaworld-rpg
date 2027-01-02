import { coordinate } from './sites.js';

// A symbolic reconstruction puzzle, not a claim about real conservation.
// Each shard can face either way. Reading a flipped edge reverses the two
// marks, as the mark nearer the rim is now nearer the centre.
const swap = edge => edge % 4 * 4 + Math.floor(edge / 4);
export const motifs = ['○', '△', '□', '◇'];
export const mark = edge => motifs[Math.floor(edge / 4)] + motifs[edge % 4];

export function edges(shard, flipped) {
  return flipped ? [swap(shard.right), swap(shard.left)] : [shard.left, shard.right];
}

export function fragments(place, depth) {
  const layer = place.layers[depth];
  if (!layer || !Number.isInteger(depth)) return null;
  const coordinates = [];
  for (let i = 0; i < layer.size ** 2; i++) {
    if (layer.buried & (1 << i)) coordinates.push(i);
  }
  const n = coordinates.length;
  let value = (place.ground.seed * 41 + 127 * place.variant + layer.buried + depth) >>> 0;
  function draw(size) {
    value = (Math.imul(22695477, value) + 1) >>> 0;
    return Math.floor(value / 4294967296 * size);
  }
  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = draw(i + 1);
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
  // Distinct directed joins, with some reversals available on large rims.
  const marks = shuffle(Array.from({ length: 16 }, (_, i) => i));
  const ring = [0, ...shuffle(coordinates.slice(1).map((_, i) => i + 1))];
  const shards = Array(n);
  for (const [i, id] of ring.entries()) {
    const pair = { left: marks[(i + n - 1) % n], right: marks[i] };
    const [left, right] = edges(pair, id !== 0 && draw(2) === 1);
    const cell = coordinates[id];
    shards[id] = { id, cell, label: coordinate(layer.size, cell), left, right };
  }
  return {
    index: place.index, variant: place.variant, depth,
    name: place.ground.finds[depth], shards, size: n,
  };
}

// A socket stores a signed one-based shard number. Zero is an open gap.
// The first shard is anchored at the top of the plate.
export function blank(puzzle) {
  return Array.from({ length: puzzle.size }, (_, i) => i === 0 ? 1 : 0);
}

export function legal(puzzle, layout) {
  if (!Array.isArray(layout) || layout.length !== puzzle.size || layout[0] !== 1) return false;
  const used = new Set();
  for (const x of layout) {
    if (!Number.isInteger(x) || Math.abs(x) > puzzle.size) return false;
    if (!x) continue;
    if (used.has(Math.abs(x))) return false;
    used.add(Math.abs(x));
  }
  return true;
}

export function oriented(puzzle, value) {
  const shard = puzzle.shards[Math.abs(value) - 1];
  if (!shard) return null;
  const [left, right] = edges(shard, value < 0);
  return { shard, left, right };
}

export function inspect(puzzle, layout) {
  if (!legal(puzzle, layout)) return null;
  const parts = layout.map(value => oriented(puzzle, value));
  const seams = parts.map((part, i) => {
    const j = (i + 1) % parts.length;
    const next = parts[j];
    const open = !part || !next;
    return {
      i, j, open, from: part?.right, to: next?.left,
      joined: !open && part.right === next.left,
    };
  });
  const matches = seams.filter(row => row.joined).length;
  const broken = seams.filter(row => !row.open && !row.joined);
  const spare = puzzle.shards.filter(item => !layout.some(n => Math.abs(n) === item.id + 1));
  return { parts, seams, broken, matches, spare, complete: matches === puzzle.size };
}

export function propose(puzzle, layout, socket, value) {
  if (!legal(puzzle, layout) || !Number.isInteger(socket) || socket < 1 || socket >= puzzle.size) return null;
  if (!Number.isInteger(value) || Math.abs(value) > puzzle.size || Math.abs(value) === 1) return null;
  const next = layout.slice();
  const source = value ? layout.findIndex(n => Math.abs(n) === Math.abs(value)) : -1;
  if (source >= 0) next[source] = layout[socket];
  next[socket] = value;
  return next;
}

export function fits(puzzle, layout, socket) {
  if (!legal(puzzle, layout) || !Number.isInteger(socket) || socket <= 0 || socket >= puzzle.size) return [];
  const left = oriented(puzzle, layout[socket - 1]);
  const right = oriented(puzzle, layout[(socket + 1) % puzzle.size]);
  const choices = [];
  for (let n = 2; n <= puzzle.size; n++) {
    if (layout.some((value, i) => Math.abs(value) === n && i !== socket)) continue;
    for (const value of [n, -n]) {
      const piece = oriented(puzzle, value);
      if (left && left.right !== piece.left) continue;
      if (right && right.left !== piece.right) continue;
      if (value < 0 && piece.left === puzzle.shards[n - 1].left && piece.right === puzzle.shards[n - 1].right) continue;
      choices.push(value);
    }
  }
  return choices;
}

// Enumerate by actual edge compatibility, with no access to the shuffled
// construction order. Equivalent orientations of symmetric shards count once.
export function solutions(puzzle, layout = blank(puzzle)) {
  const report = inspect(puzzle, layout);
  if (!report || report.broken.length) return [];
  const results = [];
  function extend(row) {
    const i = row.indexOf(0);
    if (i < 0) {
      if (inspect(puzzle, row).complete) results.push(row.slice());
      return;
    }
    for (const n of fits(puzzle, row, i)) {
      row[i] = n;
      extend(row);
      row[i] = 0;
    }
  }
  extend(layout.slice());
  return results;
}

function equivalent(puzzle, a, b) {
  if (a === b) return true;
  if (!a || a !== -b) return false;
  const one = oriented(puzzle, a);
  const other = oriented(puzzle, b);
  return one.left === other.left && one.right === other.right;
}

export function diagnose(puzzle, layout) {
  const report = inspect(puzzle, layout);
  if (!report) return null;
  const answers = solutions(puzzle);
  const ranked = answers.map(answer => {
    const wrong = [], gaps = [];
    for (const [i, n] of layout.entries()) {
      if (!n) gaps.push(i);
      else if (!equivalent(puzzle, n, answer[i])) wrong.push(i);
    }
    return { answer, wrong, gaps };
  }).sort((a, b) => a.wrong.length - b.wrong.length);
  const best = ranked[0];
  if (!best) return null;
  const remaining = ranked.filter(item => !item.wrong.length);
  const fixed = best.gaps.filter(i => remaining.length &&
    remaining.every(item => equivalent(puzzle, item.answer[i], best.answer[i])));
  const socket = best.wrong[0] ?? fixed[0] ?? best.gaps[0] ?? null;
  return {
    remaining: remaining.length, total: answers.length, fixed,
    wrong: best.wrong, socket, value: socket === null ? null : best.answer[socket],
  };
}
