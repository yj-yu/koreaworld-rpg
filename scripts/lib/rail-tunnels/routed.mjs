// From the mouths that a passenger line connects (routes.mjs) to pairs that can be trusted.
const { hypot } = Math;
const SHORTEST = 60, LONGEST = 22000; // Geumjeong and Daegwallyeong, the longest outside Seoul, are just below
const YARD = 1000, BESIDE = 38, STEP = 25, LEAVE = 80, OPEN = .1;

const pointAt = ({ P, D }, s, i) => { const t = (s - D[i - 1]) / (D[i] - D[i - 1] || 1); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; };

// Places every STEP metres of a route between two metre counts.
export function* along(route, from, to) {
  let i = 1;
  for (let s = from; s <= to; s += STEP) { while (i < route.D.length - 1 && route.D[i] < s) i++; yield pointAt(route, s, i); }
}

// taken: mouths a survey settled. yard: mouths in a yard. onGround(x, z, r): a drawn track is near. inSeoul(x, z): the
// national tracks have nothing there, so a line that crosses the city looks like one long tunnel.
export function settleRoutes(found, { R }, { taken, yard, onGround, inSeoul }) {
  const best = new Map();
  for (const f of found) {
    const length = f.to - f.from;
    if (length < SHORTEST || length > LONGEST || taken.has(f.a) || taken.has(f.b)) continue;
    if (length < YARD && (yard.has(f.a) || yard.has(f.b))) continue;
    let all = 0, open = 0, city = false;
    for (const [x, z] of along(R[f.r], f.from, f.to)) if (inSeoul(x, z)) { city = true; break; }
    if (city) continue;
    // a drawn track beside the line means it runs in the open there, and only this copy of it has a gap
    for (const [x, z] of along(R[f.r], f.from + LEAVE, f.to - LEAVE)) { all++; if (onGround(x, z, BESIDE)) open++; }
    if (open > OPEN * all) continue;
    for (const m of [f.a, f.b]) if (!best.has(m) || best.get(m).to - best.get(m).from > length + 1) best.set(m, f);
  }
  const out = [], done = new Set();
  for (const f of new Set(best.values())) {
    // both mouths must want each other, on whichever of the parallel routes
    const g = best.get(f.a), h = best.get(f.b), same = q => q.a === f.a && q.b === f.b || q.a === f.b && q.b === f.a;
    if (!same(g) || !same(h) || done.has(f.a) || done.has(f.b)) continue;
    done.add(f.a); done.add(f.b);
    out.push({ ...f, gap: hypot(f.a.x - f.b.x, f.a.z - f.b.z) });
  }
  return out;
}
