// Does a surveyed roundabout fit the roads the game has at that place? Every road that reaches the circle becomes an arm. The
// road tiles are older than some roundabouts, and a new estate may have none of its streets yet.
import { crossings, stays } from '../../../public/structs/roundabouts/cut.js';
import { middle } from '../../../public/structs/roundabouts/ring.js';
import { cellMap } from '../regional-decks/road-net.mjs';
const { hypot, atan2, PI, floor, ceil, max, min } = Math, TURN = 2 * PI;

export function roadsNear(packs, reach = 90) {
  const at = cellMap(reach);
  for (const [k, { roads }] of packs) for (const r of roads) {
    if (r.pts.length < 4 || r.c > 5) continue;
    const seen = new Set(), one = { ...r, tile: k };
    for (let i = 2; i < r.pts.length; i += 2) {
      const [ax, az, bx, bz] = r.pts.slice(i - 2, i + 2), n = max(1, ceil(hypot(bx - ax, bz - az) / reach));
      for (let j = 0; j <= n; j++) { const x = ax + (bx - ax) * j / n, z = az + (bz - az) * j / n, c = floor(x / reach) + ',' + floor(z / reach); if (!seen.has(c)) { seen.add(c); at.add(x, z, one); } }
    }
  }
  return at;
}

const point = (p, s) => { const i = min(p.length / 2 - 2, floor(s)), t = s - i; return [p[2 * i] + (p[2 * i + 2] - p[2 * i]) * t, p[2 * i + 1] + (p[2 * i + 3] - p[2 * i + 1]) * t]; };

// Does a line come nearer than R, or for a deck, end inside?
const within = (p, r, R, end) => {
  if (end) return [[p[0], p[1]], [p.at(-2), p.at(-1)]].some(([x, z]) => hypot(x - r.x, z - r.z) < R);
  return hypot(p[0] - r.x, p[1] - r.z) < R || crossings(p, r.x, r.z, R).length > 0;
};

// { arms: angles, c: strongest class, start, why }: why names the reason a roundabout stays out.
export function fitRound(r, near, home) {
  const R = middle(r), seen = new Set(), arms = [];
  let c = 9, ring = 0;
  for (const o of near) {
    const p = o.pts; if (seen.has(o)) continue; seen.add(o);
    // A viaduct passes over the island. Underpasses and routed ramps are drawn on the ground and would run through it.
    if (stays(o.fl)) { if (o.fl & 1 ? within(p, r, R, true) : within(p, r, R + o.w10 / 20)) return { why: 'level' }; continue; }
    for (const s of crossings(p, r.x, r.z, R)) {
      const [x, z] = point(p, s), a = atan2(z - r.z, x - r.x), k = min(p.length / 2 - 2, floor(s)), dx = p[2 * k + 2] - p[2 * k], dz = p[2 * k + 3] - p[2 * k + 1];
      // A road that only grazes the circle runs beside the roundabout.
      if (Math.abs((x - r.x) * dx + (z - r.z) * dz) < .42 * R * hypot(dx, dz)) { ring++; continue; }
      arms.push({ a, c: o.c }); if (o.c >= 1) c = min(c, o.c);
    }
  }
  arms.sort((p, q) => p.a - q.a);
  // Two carriageways of one road are one arm.
  const apart = arms.filter((p, i) => { const q = arms[(i || arms.length) - 1], d = i ? p.a - q.a : p.a - q.a + TURN; return arms.length < 2 || d * R > 9; });
  if (!home) return { why: 'no road tile' };
  if (apart.length < 2) return { why: arms.length || ring ? 'one arm' : 'no road' };
  if (apart.length === 2) { const d = Math.abs(((apart[1].a - apart[0].a) % TURN + TURN) % TURN - PI); if (d > 1.2) return { why: 'grazed' }; }
  let gap = 0, start = 0;
  arms.forEach((p, i) => { const q = arms[(i + 1) % arms.length], d = i + 1 < arms.length ? q.a - p.a : q.a - p.a + TURN; if (d > gap) { gap = d; start = p.a + d / 2; } });
  return { arms: apart.length, c: min(4, max(1, c)), start: ((start % TURN) + TURN) % TURN };
}
