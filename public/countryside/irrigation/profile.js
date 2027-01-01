// The line of the rim of a canal over uneven ground: water runs down it and the ground nowhere comes through its floor. Pure.
const REACH = 6;       // metres between two nodes
const LEVEL = 10;      // metres of a level piece between two drops
const STEEP = .012;    // metres per metre: steeper canals go down in drops
const UNEVEN = .6;     // metres between the highest and the lowest ground that one rim can pass over

/** Highest and lowest ground from a to b under a canal of this half width. ground(t, v): height at t along and v across */
function under(ground, a, b, half) {
  let hi = -Infinity;
  let lo = Infinity;
  const n = Math.max(1, Math.ceil(b - a));
  for (let k = 0; k <= n; k++) {
    for (const v of [-half, 0, half]) {
      const y = ground(a + (b - a) * k / n, v);
      hi = Math.max(hi, y);
      lo = Math.min(lo, y);
    }
  }
  return { hi, lo };
}

/**
 * Pieces of the canal from t = from to t = to: { down: 1 or -1 (which way the water runs), pieces: [{ a, b, ya, yb (rim at both ends), lo (lowest ground) }] }.
 * Pieces that do not meet at one height have a drop between them. null where the ground is too uneven
 */
export function profile(ground, from, to, { half, rim }) {
  const fall = (ground(from, 0) - ground(to, 0)) / (to - from);
  const down = fall < 0 ? -1 : 1;
  const steps = Math.abs(fall) > STEEP;
  const n = Math.max(1, Math.round((to - from) / (steps ? LEVEL : REACH)));
  const spans = Array.from({ length: n }, (_, k) => {
    const a = from + (to - from) * k / n;
    const b = from + (to - from) * (k + 1) / n;
    return { a, b, ...under(ground, a, b, half) };
  });
  // from the lower end up: no piece may lie lower than the one it feeds
  const order = down > 0 ? spans.map((_, k) => n - 1 - k) : spans.map((_, k) => k);
  let least = -Infinity;
  for (const k of order) least = spans[k].top = Math.max(least, spans[k].hi + rim);
  const pieces = spans.map((s, k) => {
    if (steps) return { a: s.a, b: s.b, ya: s.top, yb: s.top, lo: s.lo };
    const ya = Math.max(s.top, spans[k - 1]?.top ?? -Infinity);
    const yb = Math.max(s.top, spans[k + 1]?.top ?? -Infinity);
    return { a: s.a, b: s.b, ya, yb, lo: s.lo };
  });
  if (pieces.some(p => Math.max(p.ya, p.yb) - p.lo > rim + UNEVEN)) return null;
  return { down, pieces };
}

/** Height of the rim at t */
export function rimAt(pieces, t) {
  const p = pieces.find(q => t <= q.b) || pieces.at(-1);
  return p.ya + (p.yb - p.ya) * Math.max(0, Math.min(1, (t - p.a) / (p.b - p.a)));
}
