// Where one enters a campus: the gate of the map if it has one, else the road that runs into the outline, else the place of the outline that lies at a street with open ground
// behind it. MEASURED: outline, roads, mapped gates. ESTIMATED: that the entrance is there.
import { inside, fromSegment } from '../shapes.mjs';
import { BUILT, SPORT, TAKEN } from './raster.mjs';

const IN = 8;         // metres looked at along a road on both sides of the outline
const STEP = 3;       // metres between the places of the outline that are looked at
const BESIDE = 12;    // metres from the outline to the edge of the street it is entered from
const WIDEST = 9;     // metres of a road that a gate can stand across
const STREET = { 0: 90, 1: 60, 2: 22, 3: 4, 4: 0, 5: 0, 6: 0 }; // a main road counts as so many metres of a longer way: schools are entered from side streets
export const WIDE = { school: 6, kindergarten: 3, university: 10, college: 8, hospital: 7, religious: 4.5 };

const reach = (from, x, z) => (from ? Math.hypot(from[0] - x, from[1] - z) : 0);

/** Edges of a ring with the unit vector to its inside: { a, b, long, ux, uz, nx, nz } */
export function edgesOf(ring) {
  return ring.map((b, i) => {
    const a = ring.at(i - 1);
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6;
    const [ux, uz] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
    const [mx, mz] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const side = inside(mx - uz * .3, mz + ux * .3, ring) ? 1 : -1;
    return { a, b, long, ux, uz, nx: -uz * side, nz: ux * side };
  });
}

const cross = (p, q, a, b) => {
  const [rx, rz, sx, sz] = [q[0] - p[0], q[1] - p[1], b[0] - a[0], b[1] - a[1]];
  const d = rx * sz - rz * sx;
  if (Math.abs(d) < 1e-9) return null;
  const t = ((a[0] - p[0]) * sz - (a[1] - p[1]) * sx) / d;
  const s = ((a[0] - p[0]) * rz - (a[1] - p[1]) * rx) / d;
  return t >= 0 && t <= 1 && s >= 0 && s <= 1 ? [p[0] + rx * t, p[1] + rz * t] : null;
};

/** Roads that run through the outline into the ground: { x, z, nx, nz (inwards), wide, road } */
function drives({ points }, { roads }, edges) {
  const out = [];
  for (const { P, half, c } of roads) {
    if (2 * half + .9 > WIDEST) continue;
    for (let i = 1; i < P.length; i++) {
      const [p, q] = [P[i - 1], P[i]];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (l < .1) continue;
      for (const e of edges) {
        const at = cross(p, q, e.a, e.b);
        if (!at) continue;
        const [dx, dz] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
        const side = dx * e.nx + dz * e.nz;
        if (Math.abs(side) < .72) continue;
        const [nx, nz] = side > 0 ? [dx, dz] : [-dx, -dz];
        if (!inside(at[0] + nx * IN, at[1] + nz * IN, points) || inside(at[0] - nx * IN, at[1] - nz * IN, points)) continue;
        out.push({ x: at[0], z: at[1], nx, nz, wide: Math.max(3.4, 2 * half + .9), road: c, from: 'road' });
      }
    }
  }
  return out;
}

/** Places of the outline beside a street: the same, gap: metres to its edge */
function* fronts({ kind }, { raster, roads, all }, edges, main) {
  const need = WIDE[kind] + 1.4;
  for (const e of edges) {
    if (e.long < need) continue;
    const n = Math.max(1, Math.floor((e.long - need) / STEP));
    for (let k = 0; k <= n; k++) {
      const t = need / 2 + (e.long - need) * k / n;
      const [x, z] = [e.a[0] + e.ux * t, e.a[1] + e.uz * t];
      let best = null;
      for (const { P, half, c } of roads) {
        for (let i = 1; i < P.length; i++) {
          const d = fromSegment(x, z, P[i - 1], P[i]) - half;
          if (d > BESIDE || d < -.6 || (best && d + STREET[c] >= best.cost)) continue;
          // it has to lie before the outline, not behind the corner
          const out = [x - e.nx * (d + half), z - e.nz * (d + half)];
          if (fromSegment(...out, P[i - 1], P[i]) > half + .8) continue;
          best = { cost: d + STREET[c], gap: Math.max(0, d), c };
        }
      }
      if (!best) continue;
      const yaw = Math.atan2(e.nx, e.nz);
      if (!raster.rect(x + e.nx * 6, z + e.nz * 6, yaw, need, 10, 0, c => c !== BUILT && c !== SPORT && c !== TAKEN && c > 0)) continue;
      if (all.some(b => [0, .5, 1].some(q => inside(x - e.nx * best.gap * q, z - e.nz * best.gap * q, b.P)))) continue;
      yield { x, z, nx: e.nx, nz: e.nz, wide: WIDE[kind], gap: best.gap, road: best.c, from: 'street', cost: best.cost * 1.5 + reach(main, x, z) };
    }
  }
}

/** The entrance: { x, z, nx, nz, wide, from: 'map' | 'road' | 'street', gap, road } or null. main: middle of the main building */
export function entrance(campus, seen, main) {
  const edges = edgesOf(campus.points);
  let best = null;
  const take = g => {
    if (!best || g.cost < best.cost) best = g;
  };
  for (const g of seen.gates) {
    const near = edges.map(e => ({ e, d: fromSegment(g.x, g.z, e.a, e.b) })).sort((a, b) => a.d - b.d)[0];
    if (near.d < 6) take({ x: g.x, z: g.z, nx: near.e.nx, nz: near.e.nz, wide: g.wide, from: 'map', cost: reach(main, g.x, g.z) });
  }
  if (best) return best;
  for (const g of drives(campus, seen, edges)) take({ ...g, cost: reach(main, g.x, g.z) });
  if (best) return best;
  for (const g of fronts(campus, seen, edges, main)) take(g);
  return best;
}
