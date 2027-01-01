import { sun } from '../../sun/solar.js';
import { pieces, scenes } from './scenes.js';

export const columns = 17;
export const pitch = .5;

// The screen is east of the mounts. Viewed facing east, south is on
// the right. A ray travels opposite the sun vector until it reaches
// the screen. Both the paper grid and the screen use 50 cm squares.
export function displacement(distance, hour) {
  const { east, up, south } = sun(hour, 1);
  if (east >= 0 || !(distance > 0) || !Number.isFinite(distance)) {
    throw new RangeError('The terrace requires west light and a positive offset');
  }
  const x = distance * south / east;
  const y = distance * up / east;
  return { x, y, dx: Math.round(x / pitch) || 0, dy: Math.round(y / pitch) || 0 };
}

export function opaque(mask, i) {
  return Boolean(mask & (1n << BigInt(i)));
}

export function cast(rows, flip, hook, hour, height) {
  const [x, y, distance] = hook;
  const shift = displacement(distance, hour);
  let mask = 0n;
  rows.forEach((row, j) => {
    const level = y + shift.dy + rows.length - j - 1;
    if (level < 0 || level >= height) return;
    for (let col = 0; col < row.length; col++) {
      if (row[col] !== '#') continue;
      const cx = x + shift.dx + (flip ? 2 - col : col - 2);
      if (cx < 0 || cx >= columns) continue;
      mask |= 1n << BigInt(level * columns + cx);
    }
  });
  return mask;
}

// A signed id identifies one physical sheet. Moving it to another hook
// swaps the displaced sheet back to its former hook, keeping its face.
// A new sheet sends the displaced one to the rack. Zero clears a hook.
export function hang(board, hook, id) {
  if (!Number.isInteger(hook) || hook < 0 || hook >= board.length || !Number.isSafeInteger(id)) {
    throw new RangeError('Invalid mounting position');
  }
  const next = board.slice();
  const old = id ? board.findIndex(v => Math.abs(v) === Math.abs(id)) : -1;
  if (old >= 0) next[old] = board[hook];
  next[hook] = id;
  return next;
}

function count(mask) {
  let n = 0;
  while (mask) {
    mask &= mask - 1n;
    n++;
  }
  return n;
}

export function build(level) {
  const scene = scenes[level];
  const { hours, hooks, flip, casting } = scene;
  const height = level < 2 ? 7 : 10;
  const rack = scene.pieces.map(key => pieces[key]);
  const start = hooks.map(() => 0);
  const options = rack.flatMap((piece, i) => {
    const id = i + 1;
    const symmetric = piece.rows.every(row => row.split('').reverse().join('') === row);
    return flip && !symmetric ? [id, -id] : [id];
  });
  const projections = hooks.map(hook => {
    const masks = new Map([[0, hours.map(() => 0n)]]);
    for (const id of options) {
      const pattern = rack[Math.abs(id) - 1].rows;
      masks.set(id, hours.map(hour => cast(pattern, id < 0, hook, hour, height)));
    }
    return masks;
  });
  const valid = board => Array.isArray(board) && board.length === hooks.length &&
    hooks.every((_, i) => projections[i].has(board[i])) &&
    new Set(board.filter(Boolean).map(Math.abs)).size === board.filter(Boolean).length;
  if (!valid(casting)) throw new RangeError('Impossible reference');
  function project(board) {
    return hours.map((_, j) => board.reduce((mask, id, i) => mask | projections[i].get(id)[j], 0n));
  }
  const target = project(casting);
  function read(board) {
    const current = project(board);
    const readings = current.map((mask, i) => {
      const missing = target[i] & ~mask;
      const extra = mask & ~target[i];
      const gaps = count(missing);
      const spills = count(extra);
      return { mask, missing, extra, gaps, spills, errors: gaps + spills };
    });
    const errors = readings.reduce((sum, r) => sum + r.errors, 0);
    const filled = board.filter(Boolean).length;
    return { readings, errors, filled, solved: !errors && filled === hooks.length };
  }

  // Paper can only remove light. A single extra bit rules out an entire
  // choice at that hook. For the surviving choices, prune once the union
  // of all remaining silhouettes cannot cover the missing target bits.
  const candidates = projections.map(masks => options.filter(id => {
    const casts = masks.get(id);
    return casts.every((mask, i) => (mask & ~target[i]) === 0n);
  }));
  const possible = Array(hooks.length + 1);
  possible[hooks.length] = hours.map(() => 0n);
  for (let i = hooks.length - 1; i >= 0; i--) {
    possible[i] = possible[i + 1].map((mask, j) =>
      candidates[i].reduce((union, id) => union | projections[i].get(id)[j], mask));
  }
  const solutions = [];
  const placed = [];
  function search(i, used, current) {
    if (current.some((mask, j) => (mask | possible[i][j]) !== target[j])) return;
    if (i === hooks.length) {
      solutions.push(placed.slice());
      return;
    }
    for (const id of candidates[i]) {
      const item = 1 << Math.abs(id);
      if (used & item) continue;
      placed[i] = id;
      const shadow = projections[i].get(id);
      search(i + 1, used | item, current.map((mask, j) => mask | shadow[j]));
    }
  }
  search(0, 0, hours.map(() => 0n));
  return { scene, height, rack, start, options, projections, target, valid, project, read, solutions };
}

// Fixing a wrong hook with the correct signed sheet never dislodges
// an already-correct one. Prefer a swap that settles two at once.
export function suggest(model, board) {
  let best = null;
  for (const solution of model.solutions) {
    const difference = work => work.filter((v, i) => v !== solution[i]).length;
    for (const [hook, id] of solution.entries()) {
      if (board[hook] === id) continue;
      const next = hang(board, hook, id);
      const remaining = difference(next);
      const errors = model.read(next).errors;
      if (!best || remaining < best.remaining || (remaining === best.remaining && errors < best.errors)) {
        best = { hook, id, remaining, errors };
      }
    }
  }
  return best;
}
