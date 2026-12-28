// Which two mouths are the ends of one tunnel. A railway bends little: of all mouths that face each other the nearest
// one on the gentlest line is taken, and only when each is the other's first choice. Leftovers stay as they are.
const { hypot, abs, asin, min, max, PI } = Math;
export const LONGEST = 22000, SHORTEST = 60, TIGHTEST = 260; // metres; the longest regional bore is Daegwallyeong, 21.7 km
const WIDEST = 40 * PI / 180;

const turn = (ux, uz, dx, dz) => asin(max(-1, min(1, ux * dz - uz * dx)));
// surveyed: the map already says that these two belong together, so short and strongly bent ones count as well
export function judge(a, b, surveyed = false) {
  const dx = b.x - a.x, dz = b.z - a.z, gap = hypot(dx, dz);
  if (gap < (surveyed ? 20 : SHORTEST) || gap > LONGEST) return null;
  const ex = dx / gap, ez = dz / gap;
  if (a.ux * ex + a.uz * ez < .7 || -(b.ux * ex + b.uz * ez) < .7) return null;
  const p = abs(turn(a.ux, a.uz, ex, ez)), q = abs(turn(b.ux, b.uz, -ex, -ez)), bend = max(p, q);
  if (!surveyed && (bend > WIDEST || bend > .035 && gap / (2 * Math.sin(bend)) < TIGHTEST)) return null;
  return { gap, bend, cost: gap * (1 + 9 * (p + q)) + (abs(a.ends.length - b.ends.length) ? 40 : 0) };
}
const cross = (p, q, r, s) => {
  const d = (a, b, c) => (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
  return d(p, q, r) * d(p, q, s) < 0 && d(r, s, p) * d(r, s, q) < 0;
};

// fixed: pairs [a, b] that a survey already settled
export function pairMouths(mouths, fixed = []) {
  const taken = new Set(fixed.flat()), pairs = fixed.map(([a, b]) => ({ a, b, gap: hypot(b.x - a.x, b.z - a.z), ...judge(a, b, true), surveyed: true }));
  const free = mouths.filter(m => !taken.has(m)).sort((a, b) => a.x - b.x), found = [];
  for (let i = 0; i < free.length; i++) for (let j = i + 1; j < free.length && free[j].x - free[i].x <= LONGEST; j++) {
    const v = judge(free[i], free[j]);
    if (v) found.push({ a: free[i], b: free[j], ...v });
  }
  const first = new Map(), second = new Map();
  for (const f of found) for (const m of [f.a, f.b]) {
    if (!(first.get(m)?.cost <= f.cost)) { second.set(m, first.get(m)); first.set(m, f); } else if (!(second.get(m)?.cost <= f.cost)) second.set(m, f);
  }
  found.sort((p, q) => p.cost - q.cost);
  for (const f of found) {
    if (first.get(f.a) !== f || first.get(f.b) !== f) continue;
    // two lines may cross deep in a hill, but never where they start or end side by side
    if (pairs.some(p => min(hypot(p.a.x - f.a.x, p.a.z - f.a.z), hypot(p.b.x - f.a.x, p.b.z - f.a.z)) < 120 && cross(p.a, p.b, f.a, f.b))) continue;
    f.clear = min(...[f.a, f.b].map(m => (second.get(m)?.cost ?? Infinity) / f.cost)); // how much better than the next choice
    pairs.push(f);
  }
  return pairs;
}
