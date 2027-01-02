// Seven bands share 42 measures of clay. The figures are game units.
// Index zero is the foot. A stroke moves one measure over one boundary.
export const bands = 7;
export const cylinder = () => Array(bands).fill(6);
export const valid = shape => Array.isArray(shape) && shape.length === bands &&
  shape.every(n => Number.isInteger(n) && n >= 2 && n <= 10) &&
  shape.reduce((n, r) => n + r, 0) === 42;

export function stroke(shape, from, to) {
  if (![from, to].every(i => Number.isInteger(i) && i >= 0 && i < bands)) return null;
  if (Math.abs(from - to) !== 1 || shape[from] <= 2 || shape[to] >= 10) return null;
  const next = shape.slice();
  next[from]--;
  next[to]++;
  return next;
}

// Net volume that must cross each boundary, signed towards the lip.
// Opposing crossings cancel. A minimum series never uses both directions
// on the same boundary. A full receiver must pass clay further first.
export function balance(shape, target) {
  let seen = 0;
  return target.slice(0, -1).map((n, i) => {
    seen += shape[i] - n;
    return seen;
  });
}

export function distance(shape, target) {
  return balance(shape, target).reduce((sum, n) => sum + Math.abs(n), 0);
}

export function suggestion(shape, target) {
  const net = balance(shape, target);
  for (const [i, amount] of net.entries()) {
    if (!amount) continue;
    const from = amount > 0 ? i : i + 1;
    const to = amount > 0 ? i + 1 : i;
    if (stroke(shape, from, to)) return { from, to };
  }
  return null;
}

export function throwClay(moves) {
  if (!Array.isArray(moves) || moves.length > 96) return null;
  let shape = cylinder();
  for (const move of moves) {
    if (!Array.isArray(move) || move.length !== 2) return null;
    shape = stroke(shape, move[0], move[1]);
    if (!shape) return null;
  }
  return shape;
}

export function radiusAt(shape, height) {
  const t = Math.max(0, Math.min(1, height)) * (bands - 1);
  const i = Math.min(bands - 2, Math.floor(t));
  const f = t - i;
  const a = shape[Math.max(0, i - 1)], b = shape[i];
  const c = shape[i + 1], d = shape[Math.min(bands - 1, i + 2)];
  // Limit tangents at extrema so a narrow neck never folds in on itself.
  const tangent = (u, v) => u * v <= 0 ? 0 : 2 * u * v / (u + v);
  const left = tangent(b - a, c - b);
  const right = tangent(c - b, d - c);
  return b + (c - b) * f * f * (3 - 2 * f) +
    f * (1 - f) * ((1 - f) * left - f * right);
}
