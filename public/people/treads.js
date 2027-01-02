// Where the single steps of a stair lie. Stairs of footbridges and hill walks are walked as a smooth slope, half a step off the
// treads that are drawn. Here the feet of the player find the treads: hill walks leave them in __koopTreads while they are built, those of
// footbridges follow from the lines in data/road-structures.bin, one every 30 cm as public/structs/road-structs.js draws them. Numbers: middle, direction (unit), half length, half width, height.
import { get } from './fetch.js';
import { decodeRoadStructures } from '../lib/road-structures.js';
import { addWalk } from '../lib/handrails.js';
const MOST = 6000, SIZE = 2, PART = 64, { floor, abs, hypot } = Math;
export const rows = [], waiting = globalThis.__koopTreads ||= []; const cells = new Map(), key = (i, j) => i * 73856093 ^ j * 19349663; let next = 0, total = 0;
const each = (r, f) => { const R = hypot(r[4], r[5]); for (let i = floor((r[0] - R) / SIZE); i <= floor((r[0] + R) / SIZE); i++) for (let j = floor((r[1] - R) / SIZE); j <= floor((r[1] + R) / SIZE); j++) f(key(i, j)); };
export function addTread(x, z, ux, uz, long, half, y) {
  const r = [x, z, ux, uz, long, half, y], old = rows[next]; if (old) each(old, k => { const c = cells.get(k), i = c ? c.indexOf(old) : -1; if (i >= 0) c.splice(i, 1); if (c && !c.length) cells.delete(k); });          // the oldest make room
  total++; rows[next] = r; next = (next + 1) % MOST; each(r, k => { const c = cells.get(k); if (!c) cells.set(k, [r]); else if (!c.includes(r)) c.push(r); });
}
// Height of the tread at a point, near the height y somebody walks at. NaN where there is none.
export function treadAt(x, z, y) {
  if (waiting.length) for (const r of waiting.splice(0)) addTread(...r);
  if (flights) near(x, z);
  const c = cells.get(key(floor(x / SIZE), floor(z / SIZE))); let best = NaN; if (!c) return best;
  for (const r of c) { const dx = x - r[0], dz = z - r[1]; if (abs(dx * r[2] + dz * r[3]) <= r[4] && abs(dx * r[3] - dz * r[2]) <= r[5] && abs(r[6] - y) < .4 && !(best >= r[6])) best = r[6]; }
  return best;
}

// The centre of the body is on a solid. Follow a sloping canopy at the
// toe and heel, but never lower the body to the pavement beyond its lip.
export function propTreadAt(decks, x, z, y) {
  const h = decks?.top(x, z, y + .26);
  return abs(h - y) <= .26 ? h : y;
}

// ---- footbridges
let flights = null, part = NaN, asked = false;
export function treadsOf({ P, Y, w }, add = addTread) {
  let from = 0, n = 0; for (let i = 1; i < P.length; i++) {
    const dx = P[i][0] - P[i - 1][0], dz = P[i][1] - P[i - 1][1], L = hypot(dx, dz); if (!L) continue;
    for (let s = .15 + .3 * n; s < from + L || i === P.length - 1 && s < from + L + 1e-6; s = .15 + .3 * ++n) { const t = (s - from) / L; add(P[i - 1][0] + dx * t, P[i - 1][1] + dz * t, dx / L, dz / L, .155, w / 2 - .05, Y[i - 1] + (Y[i] - Y[i - 1]) * t + .02); }
    from += L;
  }
}
// A crowd can step between many 64 m squares in one frame. Keep the
// original flight order in every bucket so the oldest treads still leave first.
const REACH = 120, bucket = x => floor(x / (2 * REACH));
function indexFlights(list) {
  const grid = new Map();
  for (const f of list) {
    if (!f.P.length) continue;
    const [x, z] = f.P[0];
    for (let i = bucket(x - REACH); i <= bucket(x + REACH); i++) {
      for (let j = bucket(z - REACH); j <= bucket(z + REACH); j++) {
        const k = i + ',' + j;
        let group = grid.get(k);
        if (!group) grid.set(k, group = []);
        group.push(f);
      }
    }
  }
  return grid;
}
function near(x, z) { // the flights around, once somebody comes by
  const k = key(floor(x / PART), floor(z / PART)); if (k === part) return; part = k;
  const group = flights.get(bucket(x) + ',' + bucket(z));
  if (!group) return;
  for (const f of group) {
    if (total - f.at < MOST - 300 || hypot(f.P[0][0] - x, f.P[0][1] - z) >= REACH) continue;
    f.at = total; treadsOf(f);
  }
}
// The two walks of the Nodeul footbridge with rails that are partly open (structs/road-structs.js) are left to the eye.
const open = P => P[0][0] === -1712.6 && P[0][1] === 5400.5 || P[0][0] === -1656.4 && P[0][1] === 5427.7;
export function flightsOf(buffer, rails) { // kind 1 of the records described in public/structs/road-structs.js
  const v = new DataView(buffer), out = []; for (let k = 0, n = v.getUint32(4, true), o = 8; k < n; k++) {
    const t = v.getUint8(o), w = v.getUint8(o + 1) / 10, m = v.getUint16(o + 2, true), P = [], Y = []; o += 4;
    if (t === 1 || !t && rails) for (let i = 0; i < m; i++) { const q = o + i * 10; P.push([v.getInt32(q, true) / 10, v.getInt32(q + 4, true) / 10]); Y.push(v.getInt16(q + 8, true) / 10); }
    if (t === 1) out.push({ P, Y, w, at: undefined }); if (rails && m > 1 && t < 2 && !open(P)) rails({ P, Y, w, stair: t === 1 }); o += m * 10;
  }
  return out;
}
export async function loadStairs(url) {
  if (asked) return; asked = true;
  try { flights = indexFlights(flightsOf(decodeRoadStructures(await get(url)), addWalk)); } catch { asked = false; }          // without them the feet follow the slope
}
