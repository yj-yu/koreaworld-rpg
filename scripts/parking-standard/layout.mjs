// Where the cars of a real lot stand. ESTIMATED: the source gives one point and a bay count per lot, no outline and no bay positions.
// The bake lays stalls out on free ground around the point and keeps at most CAP per lot (the parked vehicle pool shows a few dozen
// cars around the player, so a 900 bay lot needs no more), never more than the bay count the source states.
//   on street lots (노상): parallel bays along the nearest road within 40 m, on the lot's side, beyond the pavement like the regional
//     roadside cars (scripts/bake-regional-parking.mjs: the traffic AI uses the whole carriageway and does not avoid parked cars)
//   other lots (노외, 부설): rows of 2.5 x 5 m bays either side of a 6 m aisle, lined up with the nearest road within 80 m, nearest
//     bays first, inside the estimated footprint
// A stall is dropped when its body (0.3 m spare) touches a building, any road with its pavement, a railway, a Seoul chunk cell
// (Seoul keeps its own parking data) or a stall laid out before it.
import { hash, inPoly, segD, cellOf, nearRail, seoulChunk } from '../lib/korea-cells.mjs';
import { WORKER_TABLES } from '../../src/worker-tables.js';
import { footprint } from '../../public/traffic-ext/parking-lots-core.js';

export const CAP = 32, LEN = 4.7, WID = 1.9;
const PITCH = 6, BAY = 2.5, DEPTH = 5, AISLE = 6;
// car kinds 0..6 of the parked pool (runtime PK_K), the same mix the regional roadside cars use (an estimate of the fleet)
const MODEL = [0.26, 0.40, 0.56, 0.66, 0.80, 0.88, 1];
// pavement width by road class (chunk worker PROFILE[5]); none from class 5 down
const SW = WORKER_TABLES[17][5], swOf = c => (c <= 4 ? SW[c] || 0 : 0);
const snap = v => Math.round(v / 0.15) * 0.15, yawByte = a => Math.round(((a / (2 * Math.PI)) % 1 + 1) % 1 * 256) & 255;

// buildings and road segments that reach the square of half side R around x, z
function around(x, z, R) {
  const b = [], r = [];
  // one cell more each way: a cell's roads and buildings reach past its edge
  for (let tx = Math.floor((x - R) / 500) - 1; tx <= Math.floor((x + R) / 500) + 1; tx++) for (let tz = Math.floor((z - R) / 500) - 1; tz <= Math.floor((z + R) / 500) + 1; tz++) {
    const c = cellOf(tx, tz);
    for (const B of c.b) { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < B.length; i += 2) { x0 = Math.min(x0, B[i]); x1 = Math.max(x1, B[i]); z0 = Math.min(z0, B[i + 1]); z1 = Math.max(z1, B[i + 1]); } if (x1 > x - R && x0 < x + R && z1 > z - R && z0 < z + R) b.push([B, x0 - 1, x1 + 1, z0 - 1, z1 + 1]); }
    for (const [hw, P, rc, br] of c.r) for (let i = 0; i + 3 < P.length; i += 2) if (Math.max(P[i], P[i + 2]) > x - R - 20 && Math.min(P[i], P[i + 2]) < x + R + 20 && Math.max(P[i + 1], P[i + 3]) > z - R - 20 && Math.min(P[i + 1], P[i + 3]) < z + R + 20) r.push([P[i], P[i + 1], P[i + 2], P[i + 3], hw, rc, br]);
  }
  return { b, r };
}
// the body of a car at cx, cz facing (gx, gz): centre, corners and mid points, with 0.3 m spare
const body = (cx, cz, gx, gz) => { const pts = [[cx, cz]]; for (const a of [LEN / 2 + 0.3, LEN / 4, 0, -LEN / 4, -LEN / 2 - 0.3]) for (const w of [WID / 2 + 0.3, 0, -WID / 2 - 0.3]) pts.push([cx + gx * a - gz * w, cz + gz * a + gx * w]); return pts; };
const blocked = (pts, A) =>
  A.b.some(([B, x0, x1, z0, z1]) => pts.some(([x, z]) => x > x0 && x < x1 && z > z0 && z < z1 && inPoly(x, z, B))) ||
  A.r.some(([ax, az, bx, bz, hw, rc]) => { const lim = hw + (swOf(rc) ? swOf(rc) + 0.2 : 0.3); return pts.some(([x, z]) => segD(x, z, ax, az, bx, bz) < lim); }) ||
  nearRail(pts, 3.5) || seoulChunk(Math.floor(pts[0][0] / 500), Math.floor(pts[0][1] / 500));
// nearest road segment (not a bridge, a street: class 2 to 6) within R: foot point, unit direction, half width, class, distance
function road(A, x, z, R) {
  let best = null;
  for (const [ax, az, bx, bz, hw, rc, br] of A.r) {
    if (br || rc < 2 || rc > 6) continue;
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz); if (L < 1) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (L * L))), fx = ax + dx * t, fz = az + dz * t, d = Math.hypot(fx - x, fz - z);
    if (d < R && (!best || d < best.d)) best = { fx, fz, ux: dx / L, uz: dz / L, hw, rc, d };
  }
  return best;
}

/**
 * Stalls of one lot: [[x, z, yaw byte, kind]] in world metres (0.15 m grid), nearest the lot's point first.
 * taken: a Map shared by the whole bake, so stalls of neighbouring lots never overlap.
 */
export function layoutLot(lot, taken) {
  const want = Math.min(lot.spots, CAP), R = footprint(lot) + 10, out = [];
  // on street bays run R m either way from a foot point up to 40 m off, so they need the obstacles of a wider square
  const A = around(lot.x, lot.z, R + (lot.type === 'onstreet' ? 55 : 10));
  // a car counts as three discs of 0.85 m along its body: two cars overlap when any two discs come within 1.7 m
  const cellKey = (x, z) => Math.floor(x / 2.2) + ',' + Math.floor(z / 2.2);
  const free = (x, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of taken.get((Math.floor(x / 2.2) + a) + ',' + (Math.floor(z / 2.2) + b)) || []) if (Math.hypot(q[0] - x, q[1] - z) < 1.7) return false; return true; };
  const put = (x, z, yaw) => {
    const cx = snap(x), cz = snap(z), yb = yawByte(yaw), qa = yb * Math.PI / 128, gx = Math.sin(qa), gz = Math.cos(qa);
    if (![0, 1.6, -1.6].every(s => free(cx + gx * s, cz + gz * s)) || blocked(body(cx, cz, gx, gz), A)) return;
    for (const s of [0, 1.6, -1.6]) { const k = cellKey(cx + gx * s, cz + gz * s); (taken.get(k) || taken.set(k, []).get(k)).push([cx + gx * s, cz + gz * s]); }
    out.push([cx, cz, yb, MODEL.findIndex(v => hash(Math.round(cx), Math.round(cz)) < v)]);
  };
  const rd = road(A, lot.x, lot.z, lot.type === 'onstreet' ? 40 : 80);
  if (lot.type === 'onstreet') {
    if (!rd) return out;
    // the lot's side of the road; a point on the carriageway picks a side by a stable hash, and the far side fills up after it
    const s0 = (lot.x - rd.fx) * -rd.uz + (lot.z - rd.fz) * rd.ux, side = Math.abs(s0) > 0.5 ? Math.sign(s0) : hash(Math.round(lot.x), Math.round(lot.z)) < 0.5 ? 1 : -1;
    // road side of the body (0.3 m spare) just clear of the pavement edge + 0.2 m, or of the carriageway + 0.3 m where there is none
    const off = rd.hw + (swOf(rd.rc) ? swOf(rd.rc) + 0.55 : 0.65) + WID / 2;
    for (const sd of [side, -side]) for (let k = 0; k * PITCH < R && out.length < want; k++) for (const s of k ? [k, -k] : [0]) {
      if (out.length >= want) break;
      // right hand traffic: the kerb is on the car's right, so the car faces along the road on side 1 and against it on side -1
      put(rd.fx + rd.ux * s * PITCH - rd.uz * sd * off, rd.fz + rd.uz * s * PITCH + rd.ux * sd * off, Math.atan2(rd.ux, rd.uz) + (sd < 0 ? Math.PI : 0));
    }
    return out;
  }
  const ux = rd ? rd.ux : 1, uz = rd ? rd.uz : 0, cand = [], MOD = DEPTH * 2 + AISLE;
  for (let j = -Math.ceil(R / MOD); j <= Math.ceil(R / MOD); j++) for (const half of [-1, 1]) for (let i = -Math.ceil(R / BAY); i <= Math.ceil(R / BAY); i++) {
    const u = i * BAY, v = j * MOD + half * (AISLE + DEPTH) / 2, d = Math.hypot(u, v);
    // nose towards the aisle
    if (d <= R) cand.push([d, lot.x + ux * u - uz * v, lot.z + uz * u + ux * v, Math.atan2(-uz, ux) + (half > 0 ? Math.PI : 0)]);
  }
  cand.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  for (const [, x, z, yaw] of cand) { if (out.length >= want) break; put(x, z, yaw); }
  return out;
}
