// Put a surveyed roundabout into the roads of a 500 m tile. The national road lines run straight through its centre, so they
// are cut where they reach the circulating lane, what lies inside goes, and one closed one-way line takes its place. Every
// tile cuts its own roads by the same circle, so arms from a neighbouring tile end on the ring as well.
import { middle, width, ringLine } from './ring.js';
const { hypot, sqrt, floor, round } = Math;
const dm = v => round(v * 10) / 10, STUB = 4;

// Roads on another level keep their line: decks (1), underpasses (64) and routed interchange pieces (32 and 16 together).
export const stays = f => f < 128 && ((f & 65) !== 0 || (f & 48) === 48);

// Where the line p crosses the circle, as segment number + share, in order.
export function crossings(p, x, z, R) {
  const at = [];
  for (let i = 2; i < p.length; i += 2) {
    const ax = p[i - 2] - x, az = p[i - 1] - z, dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1];
    const A = dx * dx + dz * dz, B = ax * dx + az * dz, C = ax * ax + az * az - R * R, D = B * B - A * C;
    if (!(A > 0) || D <= 0) continue;
    for (const t of [(-B - sqrt(D)) / A, (-B + sqrt(D)) / A]) if (t >= 0 && t < 1) at.push(i / 2 - 1 + t);
  }
  return at;
}

function outside(p, x, z, R) {
  const cuts = crossings(p, x, z, R), end = p.length / 2 - 1, inside = i => hypot(p[2 * i] - x, p[2 * i + 1] - z) < R;
  if (!cuts.length) return inside(0) ? [] : [p];
  const at = s => { const i = Math.min(end - 1, floor(s)), t = s - i; return [dm(p[2 * i] + (p[2 * i + 2] - p[2 * i]) * t), dm(p[2 * i + 1] + (p[2 * i + 3] - p[2 * i + 1]) * t)]; };
  const stops = [0, ...cuts, end], out = [];
  for (let k = 1; k < stops.length; k++) {
    const a = stops[k - 1], b = stops[k]; if (b - a < 1e-9) continue;
    const m = (a + b) / 2, i = Math.min(end - 1, floor(m)), t = m - i;
    if (hypot(p[2 * i] + (p[2 * i + 2] - p[2 * i]) * t - x, p[2 * i + 1] + (p[2 * i + 3] - p[2 * i + 1]) * t - z) < R) continue;
    const q = a === 0 ? [p[0], p[1]] : at(a);
    for (let j = floor(a) + 1; j < b; j++) q.push(p[2 * j], p[2 * j + 1]);
    if (b === end) q.push(p.at(-2), p.at(-1)); else q.push(...at(b));
    let l = 0; for (let j = 2; j < q.length; j += 2) l += hypot(q[j] - q[j - 2], q[j + 1] - q[j - 1]);
    if (l >= (a === 0 && b === end ? 0 : STUB)) out.push(q);
  }
  return out;
}

// roads: [{ c, w, flags, pts }] of one tile. near: the roundabouts that can reach it, own: those whose centre lies in it.
export function putRounds(roads, near, own) {
  if (!near.length) return roads;
  let out = roads;
  for (const r of near) out = out.flatMap(o => {
    if (stays(o.flags)) return [o];
    // Paths and footways stop at the kerb, roads run on to the middle of the circulating lane.
    const cut = outside(o.pts, r.x, r.z, o.c > 5 ? r.outer + o.w / 2 : middle(r));
    return cut.length === 1 && cut[0] === o.pts ? [o] : cut.map(pts => ({ ...o, pts }));
  });
  return own.length ? out.concat(own.map(r => ({ c: r.c, w: width(r), flags: 2, pts: ringLine(r) }))) : out;
}

// Estimated crossings of the old junction lie on the ring or its island now. xw: x, z, ux, uz, half width, class for each.
export function clearCrossings(xw, near) {
  if (!near.length || !xw?.length) return xw;
  const out = [];
  for (let i = 0; i < xw.length; i += 6) {
    const x = xw[i] + 1.8 * xw[i + 2], z = xw[i + 1] + 1.8 * xw[i + 3];
    if (near.every(r => hypot(x - r.x, z - r.z) > r.outer + 2.2)) for (let k = 0; k < 6; k++) out.push(xw[i + k]);
  }
  return out.length === xw.length ? xw : out;
}
