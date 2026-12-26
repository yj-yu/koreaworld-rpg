// The game around a rest area: its own road, and what may not be built over (carriageways, buildings).
import { cellOf, inPoly, segD } from '../korea-cells.mjs';

const { abs, floor, hypot, max, min } = Math;
const cells = function* (x, z, r) { for (let a = floor((x - r) / 500); a <= floor((x + r) / 500); a++) for (let b = floor((z - r) / 500); b <= floor((z + r) / 500); b++) yield cellOf(a, b); };

// What lies within reach of a point, by square cells: items [x0, z0, x1, z1, value]. Finds more than asked for, never less.
export function lookup(items, reach, size = 16) {
  const m = new Map();
  for (const [x0, z0, x1, z1, v] of items) for (let a = floor((x0 - reach) / size); a <= floor((x1 + reach) / size); a++) for (let b = floor((z0 - reach) / size); b <= floor((z1 + reach) / size); b++) { const k = a * 4194304 + b, c = m.get(k); if (c) c.push(v); else m.set(k, [v]); }
  return (x, z) => m.get(floor(x / size) * 4194304 + floor(z / size)) || [];
}
const FAR = 6; // nobody asks about a carriageway farther away than this

// Buildings and road pieces within r of a point, once, for many questions about it.
// extra: outlines [x, z, ...] of models that are in no building tile.
export function around(x, z, r, extra = []) {
  const roads = [], buildings = [], house = B => { if (hypot(B[0] - x, B[1] - z) < r + 60) { const xs = B.filter((_, i) => !(i % 2)), zs = B.filter((_, i) => i % 2); buildings.push({ P: B, x0: min(...xs), x1: max(...xs), z0: min(...zs), z1: max(...zs) }); } };
  extra.forEach(house);
  for (const c of cells(x, z, r)) {
    c.b.forEach(house);
    for (const [half, P, k, bridge] of c.r) if (k <= 6) for (let i = 2; i + 1 < P.length; i += 2) if (min(P[i], P[i - 2]) < x + r + 20 && max(P[i], P[i - 2]) > x - r - 20 && min(P[i + 1], P[i - 1]) < z + r + 20 && max(P[i + 1], P[i - 1]) > z - r - 20) roads.push([P[i - 2], P[i - 1], P[i], P[i + 1], half, k, bridge]);
  }
  const roadAt = lookup(roads.map(q => [min(q[0], q[2]) - q[4], min(q[1], q[3]) - q[4], max(q[0], q[2]) + q[4], max(q[1], q[3]) + q[4], q]), FAR), houseAt = lookup(buildings.map(b => [b.x0, b.z0, b.x1, b.z1, b]), 2);
  return {
    roads, buildings,
    // Metres to the edge of the nearest drawn carriageway (FAR at most), negative on it.
    offRoad(px, pz) { let d = FAR; for (const s of roadAt(px, pz)) d = min(d, segD(px, pz, s[0], s[1], s[2], s[3]) - s[4]); return d; },
    // On a building or within m of it, m up to 2.
    built(px, pz, m = 0) { return houseAt(px, pz).some(b => px > b.x0 - m && px < b.x1 + m && pz > b.z0 - m && pz < b.z1 + m && (inPoly(px, pz, b.P) || m > 0 && edge(px, pz, b.P) < m)); },
  };
}
const edge = (x, z, P) => { let d = Infinity; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) d = min(d, segD(x, z, P[j], P[j + 1], P[i], P[i + 1])); return d; };

// The road a site lies on: the nearest main carriageway that runs its way. { x, z, half, ux, uz } or null.
export function mainRoad(near, x, z, u, reach = 260) {
  let best = null, bd = reach;
  for (const [ax, az, bx, bz, half, k, bridge] of near.roads) {
    const dx = bx - ax, dz = bz - az, l = hypot(dx, dz); if (l < 1 || k > 2 || bridge) continue;
    const c = (dx * u[0] + dz * u[1]) / l; if (abs(c) < .75) continue;
    const t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / l / l)), px = ax + dx * t, pz = az + dz * t, d = hypot(x - px, z - pz) + k * 25;
    // A site is on the right of the traffic it serves.
    if (d < bd && (x - px) * -dz * c + (z - pz) * dx * c > 0) { bd = d; best = { x: px, z: pz, half, ux: dx / l * Math.sign(c), uz: dz / l * Math.sign(c), k }; }
  }
  return best;
}
