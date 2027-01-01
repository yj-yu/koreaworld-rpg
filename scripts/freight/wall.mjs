// Halls with a loading side: which building near a stop it is, along which part of its walls lorries can back up, and what else has room beside it.
// The map tiles know no names. ESTIMATED: the hall is the building of the right size that is near the stop and has the longest wall with open yard before it.
import { buildings, survey, toBuilding, yard } from '../rural-works/land.mjs';
import { area } from '../rural-works/choose.mjs';

const { abs, atan2, ceil, floor, hypot, max, min } = Math;
const [GENERAL, PUBLIC, WORKSHOP] = [3, 4, 6];
/** Metres from the stop, floor area of the hall, the widest loading side, and how deep a yard it needs: { long } for trailers of 13 m, { short } for small lorries */
export const HALLS = {
  logistics: { reach: 240, floor: [600, 70000], most: 72, long: 17, short: 10 },
  meat: { reach: 200, floor: [400, 30000], most: 36, long: 17, short: 10 },
  cold: { reach: 160, floor: [150, 8000], most: 27, long: 17, short: 9 },
  auction: { reach: 200, floor: [300, 40000], most: 60, long: 14, short: 10 },
};
const LOW = 4.5;    // metres: a hall with a loading dock is at least this high
const STEP = 2;     // metres between the places looked at along a wall
const SKIP = 3;     // metres before the wall that belong to the building on the map of squares
const LEAST = 10;   // metres of wall
const LOOK = 8;     // the buildings that are looked at closely
const HARD = .55;   // share of the yard that is built-up ground or bare soil

/** The frame of a wall: u along it, v away from the building */
function frame(x, z, yaw) {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  return { x, z, yaw, at: (u, v) => [x + c * u + s * v, z - s * u + c * v] };
}

/** The walls of an outline: { x, z, yaw, long }, yaw looking away from the building */
function* walls(P) {
  let turn = 0;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) turn += P[j] * P[i + 1] - P[i] * P[j + 1];
  const side = turn > 0 ? 1 : -1;
  for (let i = 0; i < P.length; i += 2) {
    const j = (i + 2) % P.length;
    const [dx, dz] = [P[j] - P[i], P[j + 1] - P[i + 1]];
    const long = hypot(dx, dz);
    if (long >= LEAST) yield { x: (P[i] + P[j]) / 2, z: (P[i + 1] + P[j + 1]) / 2, yaw: atan2(side * dz, -side * dx), long };
  }
}

/** The best stretch of one wall with `deep` metres of free yard: { u, w } or null */
function stretch(land, f, long, deep, most) {
  const n = floor((long - 1) / STEP);
  let best = null;
  let from = null;
  for (let k = 0; k <= n; k++) {
    const u = (k - n / 2) * STEP;
    let open = true;
    for (let v = SKIP; v <= deep && open; v += STEP) open = land.at(...f.at(u, v)) > 0;
    if (!open) { from = null; continue; }
    from ??= u;
    if (!best || u - from > best.w) best = { u: (u + from) / 2, w: u - from };
  }
  return best && best.w >= LEAST - STEP ? { u: best.u, w: min(most, best.w) } : null;
}

/** { P, h, f, w, d, land } or null */
export function loadingSide(kind, stops, taken) {
  const rule = HALLS[kind];
  const mid = ['x', 'z'].map(k => stops.reduce((q, s) => q + s[k], 0) / stops.length);
  const wide = max(...stops.map(s => hypot(s.x - mid[0], s.z - mid[1])));
  const list = [];
  for (const { P, kind: use, h } of buildings(...mid, rule.reach + wide + 60)) {
    const A = area(P);
    if (![GENERAL, PUBLIC, WORKSHOP].includes(use) || h < LOW || h > 30 || A < rule.floor[0] || A > rule.floor[1]) continue;
    const d = min(...stops.map(s => toBuilding(s.x, s.z, P)));
    if (d < rule.reach) list.push({ P, h, cost: d - min(A, 6000) / 40 - (use === WORKSHOP ? 25 : 0) + max(0, h - 20) * 8 });
  }
  let best = null;
  for (const b of list.sort((p, q) => p.cost - q.cost).slice(0, LOOK)) {
    const X = b.P.filter((_, i) => i % 2 === 0);
    const Z = b.P.filter((_, i) => i % 2);
    const [x, z] = [X, Z].map(L => (min(...L) + max(...L)) / 2);
    const r = hypot(max(...X) - x, max(...Z) - z);
    const land = survey(x, z, r + 60, { except: b.P, taken });
    for (const side of walls(b.P)) {
      const f = frame(side.x, side.z, side.yaw);
      for (const deep of [rule.long, rule.short]) {
        const run = stretch(land, f, side.long, deep, rule.most);
        if (!run) continue;
        const own = frame(...f.at(run.u, 0), side.yaw);
        if (yard(land, ...own.at(0, (deep + SKIP) / 2), own.yaw, run.w - 1, deep - SKIP) < HARD) continue;
        const cost = b.cost - run.w * 1.5 - (deep === rule.long ? 20 : 0);
        if (!best || cost < best.cost - 1e-6) best = { P: b.P, h: b.h, f: own, w: run.w, d: deep, land, cost };
        break;
      }
    }
  }
  return best;
}

/** Free ground for a thing of w by d beside the yard of a hall: { u, v } nearest to its middle, or null. own: rectangles { u, v, w, d } that are given away */
export function room({ land, f, w: wide, d: deep }, w, d, own, reach = 60) {
  let best = null;
  const n = ceil(reach / 3);
  for (let a = -n; a <= n; a++) {
    for (let b = 1; b <= n; b++) {
      const [u, v] = [a * 3, b * 3];
      // to the side of the yard rather than behind it, where lorries turn
      const cost = max(0, abs(u) - wide / 2) + abs(v - deep / 2) * 1.6 + (abs(u) < wide / 2 && v > deep ? 24 : 0) + abs(u) / 50;
      if (best && cost >= best.cost) continue;
      if (own.some(q => abs(q.u - u) < (q.w + w) / 2 + 1 && abs(q.v - v) < (q.d + d) / 2 + 1)) continue;
      if (yard(land, ...f.at(u, v), f.yaw, w, d) >= 0) best = { u, v, cost };
    }
  }
  return best && { u: best.u, v: best.v };
}
