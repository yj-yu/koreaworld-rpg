// Where a sign stands: an OpenStreetMap position is moved onto the road the game draws there, or it is dropped.
// The rule, the same for shields and boards:
//   1. only game roads of the class the route can be (expressway: 0 to 2, national and provincial: 0 to 3) count,
//   2. the game road runs within 32 degrees of the travel direction, and a one-way game road runs the same way,
//   3. its centre line is nearer than max(15 m, half its width + 10 m), 40 m at most; the nearest such road wins,
//   4. the sign takes the foot point on that line, the line's direction and its half width.
// Everything here is plain arithmetic on world metres (x east, z south).
export const MAX_CLASS = { e: 2, n: 3, p: 3 };
export const REACH = 40, PARALLEL = .85, ONEWAY = 2;

export function snap(near, x, z, ux, uz, maxClass) {
  let best = null;
  for (const s of near(x, z, REACH)) {
    if (s[5] > maxClass) continue;
    const dx = s[2] - s[0], dz = s[3] - s[1], L = Math.hypot(dx, dz), cos = (dx * ux + dz * uz) / L;
    if (Math.abs(cos) < PARALLEL || (s[6] & ONEWAY && cos < 0)) continue;
    const t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (L * L))), fx = s[0] + dx * t, fz = s[1] + dz * t, d = Math.hypot(fx - x, fz - z);
    if (d > Math.min(REACH, Math.max(15, s[4] + 10)) || (best && d >= best.d)) continue;
    const k = cos < 0 ? -1 : 1;
    best = { x: fx, z: fz, ux: dx / L * k, uz: dz / L * k, hw: s[4], c: s[5], d };
  }
  return best;
}

// distance from (x, z) to the centre line of a segment
export function distance(s, x, z) {
  const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(s[0] + dx * t - x, s[1] + dz * t - z);
}

// Point and heading at distance s along a line [[x, z], ...]
export function along(P, s) {
  let i = 1;
  for (; i < P.length - 1; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (s <= l) break; s -= l; }
  const [ax, az] = P[i - 1], [bx, bz] = P[i], l = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / l, uz = (bz - az) / l;
  return [ax + ux * s, az + uz * s, ux, uz];
}
export const lengthOf = P => { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; };

// Keeps rows of one kind apart: far(x, z, ux, uz, id, gap) is true when no row with the same id and heading stands within gap.
export function spacing(cell) {
  const grid = new Map(), at = v => Math.floor(v / cell);
  return {
    far(x, z, ux, uz, id, gap) {
      for (let i = at(x - gap); i <= at(x + gap); i++) for (let j = at(z - gap); j <= at(z + gap); j++)
        for (const p of grid.get(i + ',' + j) || []) if (p[4] === id && p[2] * ux + p[3] * uz > .3 && Math.hypot(p[0] - x, p[1] - z) < gap) return false;
      return true;
    },
    add(x, z, ux, uz, id) { const k = at(x) + ',' + at(z); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push([x, z, ux, uz, id]); },
  };
}

// Route number signs: every 100 m of a numbered road is a candidate, in both directions on a two-way road.
// A candidate stays when it fits a game road and the same number does not stand within SPACE in that direction.
export const SPACE = 2000, STEP = 100;
export function placeShields(roads, near, keep) {
  const out = [], apart = spacing(SPACE);
  for (const r of roads) {
    if (!r.route) continue;
    const L = lengthOf(r.xz), max = MAX_CLASS[r.route[0]];
    if (L < 40) continue;
    for (let s = Math.min(STEP / 2, L / 2); s < L; s += STEP) {
      const [x, z, ux, uz] = along(r.xz, s);
      for (const d of r.oneway ? [1] : [1, -1]) {
        const m = snap(near, x, z, ux * d, uz * d, max);
        if (!m || !keep(m.x, m.z) || !apart.far(m.x, m.z, m.ux, m.uz, r.route, SPACE)) continue;
        apart.add(m.x, m.z, m.ux, m.uz, r.route);
        out.push({ x: m.x, z: m.z, ux: m.ux, uz: m.uz, hw: m.hw, id: r.route });
      }
    }
  }
  return out;
}
