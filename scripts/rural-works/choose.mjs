// The rule that decides which ground or which building near a stop is the works. The map tiles know no names, so every choice is ESTIMATED.
//   Plants (water, sewage, concrete): the largest rectangle of free yard near the stop. A yard is built-up ground, bare soil or grass on the land cover map, at least
//     HARD of it built-up or bare; a smaller size is taken when it lies STEP metres nearer, and is looked for STEP metres less far. What satellite pictures show
//     as a car park with stalls, a school yard, turf, a plaza or trees is no yard. Nothing plausible within REACH: no site.
//   Sewage works whose round tanks are among the buildings of the map: those tanks are the site, and no yard is looked for.
//     The height of such a tank is a default of the map (15 m): a clarifier stands little over the ground, so the bake lowers it to LOW.
//   Mills: the workshop or shed nearest to the stop, of the size of a mill and close to a rectangle. No such building within REACH: no site.
import { boxOf } from '../small-stations/pick-building.mjs';
import { cellOf } from '../lib/korea-cells.mjs';
import { LOW } from '../../public/countryside/works/tank.js';
import { buildings, survey, toBuilding, yard } from './land.mjs';

const { PI, abs, atan2, cos, hypot, max, min, round, sin } = Math;
/** Sizes of a plant, width along the front by depth, the largest first */
export const SIZES = {
  water: [[84, 60], [66, 50], [52, 42], [42, 34]],
  sewage: [[90, 64], [70, 52], [54, 42], [44, 34]],
  concrete: [[72, 54], [58, 44], [46, 36]],
};
export const REACH = { water: 260, sewage: 260, concrete: 180, mill: 60, rpc: 160 };
const STEP = 45;
const HARD = .6;
const SCAN = 6;
const [GENERAL, WORKSHOP] = [3, 6];

export const area = P => { let a = 0; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) a += P[j] * P[i + 1] - P[i] * P[j + 1]; return abs(a / 2); };
export const toStops = (stops, x, z) => min(...stops.map(s => hypot(s.x - x, s.z - z)));
const middle = stops => ['x', 'z'].map(k => stops.reduce((q, s) => q + s[k], 0) / stops.length);

/** Directions, 0 to a quarter turn, of the roads and workshops round a place, the most common first */
function directions(x, z) {
  const bins = new Map();
  const add = (dx, dz, weight) => {
    const a = ((atan2(-dz, dx) % (PI / 2)) + PI / 2) % (PI / 2);
    const k = round(a / (PI / 36)) % 18;
    const b = bins.get(k) || bins.set(k, { n: 0, a }).get(k);
    const l = hypot(dx, dz) * weight;
    if (l > (b.best || 0)) Object.assign(b, { best: l, a });
    b.n += l;
  };
  for (let a = -1; a <= 1; a++) {
    for (let b = -1; b <= 1; b++) {
      for (const [, P] of cellOf(Math.floor(x / 500) + a, Math.floor(z / 500) + b).r) {
        for (let i = 0; i + 3 < P.length; i += 2) if (hypot(P[i] - x, P[i + 1] - z) < 200) add(P[i + 2] - P[i], P[i + 3] - P[i + 1], 1);
      }
    }
  }
  for (const { P, kind } of buildings(x, z, 200)) {
    if (kind === GENERAL || kind === WORKSHOP) for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) add(P[i] - P[j], P[i + 1] - P[j + 1], 1.5);
  }
  return [...bins.values()].sort((a, b) => b.n - a.n).slice(0, 4).map(b => b.a);
}

/** Turns a rectangle so that its front looks to the nearest stop */
function facing(q, stops) {
  const [sx, sz] = stops.reduce((a, s) => (hypot(s.x - q.x, s.z - q.z) < hypot(a[0] - q.x, a[1] - q.z) ? [s.x, s.z] : a), [Infinity, Infinity]);
  return (sx - q.x) * sin(q.yaw) + (sz - q.z) * cos(q.yaw) < 0 ? { ...q, yaw: q.yaw + PI } : q;
}

/** { x, z, yaw, w, d } or null. sizes and reach: those of the kind, or of another layer that looks for ground by the same rule */
export function plot(kind, stops, taken, sizes = SIZES[kind], reach = REACH[kind]) {
  const [cx, cz] = middle(stops);
  const wide = reach + max(...stops.map(s => hypot(s.x - cx, s.z - cz)));
  const land = survey(cx, cz, wide + 60, { taken });
  let best = null;
  for (const base of directions(cx, cz)) {
    for (const yaw of [base, base + PI / 2]) {
      const s = sin(yaw);
      const c = cos(yaw);
      for (let u = -wide; u <= wide; u += SCAN) {
        for (let v = -wide; v <= wide; v += SCAN) {
          const x = cx + c * u + s * v;
          const z = cz - s * u + c * v;
          if (!land.at(x, z)) continue;
          const d = toStops(stops, x, z);
          if (d > reach) continue;
          sizes.forEach(([w, deep], i) => {
            const cost = d + i * STEP;
            if (cost > reach || best && cost >= best.cost - 1e-6) return;
            const hard = yard(land, x, z, yaw, w, deep);
            if (hard >= HARD) best = { x, z, yaw, w, d: deep, cost };
          });
        }
      }
    }
  }
  return best && facing(best, stops);
}

export { LOW };
const WIDE = 8; // metres of radius: narrower round tanks are digesters or stores and stay as high as they are

/** Round tanks among the buildings: [{ x, z, r, P }] */
export function rounds(stops) {
  const out = [];
  const [cx, cz] = middle(stops);
  for (const { P } of buildings(cx, cz, 420)) {
    if (P.length < 14) continue;
    const A = area(P);
    let edge = 0;
    let x = 0;
    let z = 0;
    for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
      edge += hypot(P[i] - P[j], P[i + 1] - P[j + 1]);
      x += P[i] / P.length * 2;
      z += P[i + 1] / P.length * 2;
    }
    if (4 * PI * A / edge ** 2 < .9 || A < 110 || A > 1900) continue;
    // the largest circle inside the outline, so that nothing drawn on the tank hangs over its edge
    const r = min(...P.flatMap((_, i) => (i % 2 ? [] : [segment(x, z, P, i)])));
    if (r >= WIDE) out.push({ x, z, r, P });
  }
  return out.sort((a, b) => a.x - b.x || a.z - b.z);
}
function segment(x, z, P, i) {
  const j = (i + 2) % P.length;
  const dx = P[j] - P[i];
  const dz = P[j + 1] - P[i + 1];
  return abs((x - P[i]) * dz - (z - P[i + 1]) * dx) / (hypot(dx, dz) || 1);
}

/** Floor area of a mill, by its kind, in square metres. ESTIMATED */
const FLOOR = { mill: [70, 900], rpc: [250, 5000] };

/** The building of a mill: { P, h, box } or null */
export function millHouse(kind, stops, taken = []) {
  const [cx, cz] = middle(stops);
  const [least, most] = FLOOR[kind];
  let best = null;
  for (const { P, kind: use, h } of buildings(cx, cz, REACH[kind] + 120)) {
    if (use !== WORKSHOP && use !== GENERAL || h > 14) continue;
    const A = area(P);
    if (A < least || A > most) continue;
    const d = min(...stops.map(s => toBuilding(s.x, s.z, P)));
    if (d > REACH[kind]) continue;
    const box = boxOf(P);
    if (box.fill < .86 || box.hw < 3.2 || box.hl > box.hw * 5) continue;
    if (taken.some(([x, z, r]) => hypot(x - box.x, z - box.z) < r)) continue;
    const cost = d + (use === GENERAL ? 18 : 0) - min(A, kind === 'rpc' ? 2500 : 500) / 25;
    if (!best || cost < best.cost) best = { P, h, box, cost, d };
  }
  return best;
}
