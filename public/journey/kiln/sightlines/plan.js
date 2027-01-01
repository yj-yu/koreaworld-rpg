// Inward rays from the top, right, bottom and left edges. A taller
// plinth hides every equally tall or shorter one directly behind it.
const indices = [0, 1, 2, 3];
export const rays = [
  ...indices.map(x => indices.map(y => 4 * y + x)),
  ...indices.map(y => indices.map(x => 4 * y + 3 - x)),
  ...indices.map(x => indices.map(y => 12 - 4 * y + x)),
  ...indices.map(y => indices.map(x => 4 * y + x)),
];

export function visible(values) {
  let high = 0;
  return values.map(value => {
    if (value <= high) return false;
    high = value;
    return true;
  });
}

function signature(row) {
  return rays.map(ray => visible(ray.map(id => row[id])).filter(Boolean).length);
}

function permutations(prefix, rest) {
  if (!rest.length) return [prefix];
  return rest.flatMap(n => permutations(prefix.concat(n), rest.filter(m => m !== n)));
}
const strips = permutations([], [1, 2, 3, 4]);
let squares;
function library() {
  if (squares) return squares;
  squares = [];
  function append(row) {
    if (row.length === 16) {
      squares.push({ row, counts: signature(row) });
      return;
    }
    for (const strip of strips) {
      if (row.every((n, i) => n !== strip[i % 4])) append(row.concat(strip));
    }
  }
  append([]);
  return squares;
}

// Some Latin squares have indistinguishable skylines. Start only from
// uniquely identifiable ones, then thin the clues while retaining uniqueness.
let unique;
export function boards() {
  if (unique) return unique;
  const buckets = new Map();
  for (const square of library()) {
    const key = square.counts.join('');
    buckets.set(key, buckets.has(key) ? null : square);
  }
  unique = [...buckets.values()].filter(Boolean);
  return unique;
}

export function layout(key, level) {
  let seed = 17;
  for (const c of key) seed = (Math.imul(seed, 31) + c.codePointAt(0)) >>> 0;
  const choices = boards();
  const chosen = choices[(seed + level) % choices.length];
  const clues = chosen.counts.slice();
  const start = Array(16).fill(0);
  if (!level) {
    for (const cell of [0, 6, 9, 15]) start[cell] = chosen.row[cell];
  }
  if (level === 2) {
    for (let i = 0; i < 16; i++) {
      const index = (seed + 7 * i) % 16;
      const redundant = !library().some(other => other !== chosen &&
        clues.every((n, j) => !n || j === index || n === other.counts[j]));
      if (redundant) clues[index] = 0;
    }
  }
  return { start, clues, solution: chosen.row };
}

export function assess(plan, row) {
  const valid = Array.isArray(row) && row.length === 16 &&
    plan.start.every((n, i) => Number.isInteger(row[i]) && row[i] >= 0 && row[i] <= 4 && (!n || row[i] === n));
  if (!valid) return null;
  const blocked = new Set();
  const options = row.map(() => new Set(indices.map(n => n + 1)));
  for (let direction = 0; direction < 8; direction++) {
    const ray = rays[direction];
    const near = plan.clues[direction], far = plan.clues[direction + 8];
    const fitting = strips.filter(strip => {
      if (!ray.every((cell, j) => !row[cell] || row[cell] === strip[j])) return false;
      if (near && visible(strip).filter(Boolean).length !== near) return false;
      return !far || visible(strip.slice().reverse()).filter(Boolean).length === far;
    });
    if (!fitting.length) blocked.add(direction);
    ray.forEach((cell, j) => {
      for (const n of options[cell]) {
        if (!fitting.some(strip => strip[j] === n)) options[cell].delete(n);
      }
    });
  }
  const wrong = row.findIndex((n, i) => n && n !== plan.solution[i]);
  const empty = row.flatMap((n, i) => n ? [] : [i]);
  const next = empty.sort((a, b) => options[a].size - options[b].size)[0];
  return {
    blocked, options, wrong, next, filled: 16 - empty.length,
    done: !empty.length && !blocked.size,
  };
}

export function session(plan, saved) {
  let row = plan.start.slice();
  const past = [], future = [];
  function set(cell, value) {
    if (!Number.isInteger(cell) || cell < 0 || cell >= 16 || plan.start[cell] ||
        !Number.isInteger(value) || value < 0 || value > 4 || row[cell] === value) return false;
    past.push(row);
    if (past.length > 96) past.shift();
    future.length = 0;
    row = row.slice();
    row[cell] = value;
    return true;
  }
  function back(redo) {
    const [from, to] = redo ? [future, past] : [past, future];
    if (!from.length) return false;
    to.push(row);
    row = from.pop();
    return true;
  }
  function seek(index) {
    if (!Number.isInteger(index) || index < 0 || index > past.length + future.length) return false;
    while (index !== past.length) back(index > past.length);
    return true;
  }
  // Keep one initial grid and two characters per change instead of serialising
  // 97 full boards. The first frame can be a mid-game grid after the undo cap.
  function save() {
    const frames = [...past, row, ...future.slice().reverse()];
    let moves = '';
    for (let i = 1; i < frames.length; i++) {
      const cell = frames[i].findIndex((value, j) => frames[i - 1][j] !== value);
      moves += cell.toString(16) + frames[i][cell];
    }
    return [frames[0].join(''), moves, past.length];
  }
  if (saved !== undefined) {
    if (!Array.isArray(saved) || saved.length !== 3) return null;
    const [first, moves, cursor] = saved;
    if (typeof first !== 'string' || !/^[0-4]{16}$/.test(first) ||
        typeof moves !== 'string' || !/^(?:[0-9a-f][0-4]){0,96}$/.test(moves)) return null;
    row = Array.from(first, Number);
    if (!assess(plan, row)) return null;
    for (let i = 0; i < moves.length; i += 2) {
      if (!set(parseInt(moves[i], 16), Number(moves[i + 1]))) return null;
    }
    if (!seek(cursor)) return null;
  }
  return {
    plan, set, back, save, seek,
    get cursor() { return past.length; },
    get length() { return past.length + future.length; },
    frame(index) {
      if (!Number.isInteger(index) || index < 0 || index > past.length + future.length) return null;
      if (index === past.length) return row.slice();
      return (index < past.length ? past[index] : future[future.length + past.length - index]).slice();
    },
    get row() { return row.slice(); },
    get undo() { return past.length > 0; },
    get redo() { return future.length > 0; },
    get state() { return assess(plan, row); },
  };
}
