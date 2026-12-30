// The boarding platforms on the pontoons of the river bus: as high as the deck of the boat, with a ramp up to it. Drawn into the mesh of the piers by
// ./han-water.js, solid by ../harbours/river.js; what moves on them is ./bus-aboard.js. Height, ramp, rails and card readers are ESTIMATES.
// Axes as in ./pier-houses.js: x along the pier, +z = the river, y above the deck of the pontoon.
import { kit, block, poly, tube, rail, DECK, STEEL, LAMP } from '../traffic-ext/boat-geometry.js';
import { berth } from './boat-routes.js';
const { min, max, abs, sign, cos, atan2, round } = Math;

export const UP = 0.89, DEPTH = 1.8, RAMP = 5.6, DOOR_AT = -2.56, GATE = 1.7; // the boat's deck is 1.6 m above the water, the pontoon's 0.75
/** Platforms of pier no: [{ x0, x1, z0, z1, d: way the ramp goes, foot, doors: [x] }] from the places where the boats of the table lie */
export function platforms(p, no, bus, side) {
  const at = [], b = p.hw + 2.5; for (const S of bus?.boats || []) for (const s of S) if (s.pier === no) { const a = (s.q.at[0] - p.c[0]) * p.u[0] + (s.q.at[1] - p.c[1]) * p.u[1], h = sign(cos(s.h - atan2(p.u[1], p.u[0]))), x = (a + h * DOOR_AT) * side; if (!at.some(v => abs(v - x) < 0.5)) at.push(x); }
  const out = []; for (const x of at.sort((a, b) => a - b)) { const l = out.at(-1); if (l && x - l.doors.at(-1) < 9) l.doors.push(x); else out.push({ doors: [x] }); }
  for (const o of out) { o.x0 = min(...o.doors) - 1.6; o.x1 = max(...o.doors) + 1.6; o.z1 = b - 0.1; o.z0 = o.z1 - DEPTH; o.d = abs(o.x0 + o.x1) > 12 ? -sign(o.x0 + o.x1) : 1; o.top = o.d > 0 ? o.x1 : o.x0; o.foot = o.top + o.d * RAMP; } return out;
}
/** world places for ./bus-aboard.js: the hinges of the planks and the bar at the foot of the ramp */
export function placed(list, p, side) {
  const [ux, uz] = [p.u[0] * side, p.u[1] * side], P = (x, z) => ({ x: p.c[0] + ux * x - uz * z, z: p.c[1] + uz * x + ux * z });
  return list.map(o => ({ ...o, doors: o.doors.map(x => ({ ...P(x, o.z1 - 0.1), fx: -uz, fz: ux })), gate: { ...P(o.foot + o.d * 0.15, (o.z0 + o.z1) / 2), s: o.foot + o.d * 0.15, d: o.d, fx: ux * o.d, fz: uz * o.d } }));
}
/** solid parts in the axes of pierSolids turned to the river (ahead = x, side = -z) */
export function platformSolids(list) {
  const P = [], box = (x0, x1, z0, z1, low, top, o) => P.push({ low, top, pts: [[-max(z0, z1), min(x0, x1)], [-min(z0, z1), min(x0, x1)], [-min(z0, z1), max(x0, x1)], [-max(z0, z1), max(x0, x1)]], ...o }), thin = { in: true, see: true, guard: 0.5 }, t = 0.04;
  for (const o of list) {
    const { x0, x1, z0, z1, top, foot, d } = o, end = d > 0 ? x0 : x1; box(x0, x1, z0, z1, -0.2, UP); box(top, foot, z0, z1, -0.2, UP, { rise: [top, UP, foot, 0] }); // platform, ramp
    box(x0, x1, z0 - t, z0 + t, 0, UP + 1.05, thin); box(end - t, end + t, z0, z1, 0, UP + 1.05, thin); for (const z of [z0, z1]) box(top, foot, z - t, z + t, 0, 1, { ...thin, rise: [top, UP + 1.05, foot, 1.05] });
    let c = x0; for (const x of [...o.doors, null]) { const e = x === null ? x1 : x - 1; if (e - c > 0.1) box(c, e, z1 - t, z1 + t, 0, UP + 1.05, thin); if (x !== null) c = x + 1; }
    for (const z of [z0 + 0.03, z1 - 0.03]) box(foot + d * 0.02, foot + d * 0.3, z - 0.08, z + 0.08, 0, 1.15, { in: true, see: true }); // card readers
  }
  return P;
}
export function buildPlatforms(list) {
  const G = kit(0), W0 = [0.84, 0.86, 0.87], ST = [0.45, 0.48, 0.5], NAVY = [0.03, 0.09, 0.2], YEL = [0.82, 0.55, 0.04], FL = [0.36, 0.38, 0.4];
  for (const { x0, x1, z0, z1, top, foot, d, doors } of list) {
    const m = (z0 + z1) / 2, w = z1 - z0; block(G, (x0 + x1) / 2, UP - 0.12, m, x1 - x0, 0.12, w, ST); poly(G, [[x0, UP + 0.003, z0], [x1, UP + 0.003, z0], [x1, UP + 0.003, z1], [x0, UP + 0.003, z1]], FL, DECK, [0, 1, 0]);
    poly(G, [[top, UP + 0.003, z0], [foot, 0.01, z0], [foot, 0.01, z1], [top, UP + 0.003, z1]], FL, DECK, [0, 1, 0]); for (const z of [z0, z1]) poly(G, [[top, UP, z], [foot, 0, z], [top, 0, z]], ST, STEEL, [0, 0, z === z0 ? -1 : 1]);
    const n = max(2, round((x1 - x0) / 2)); for (let k = 0; k <= n; k++) for (const z of [z0 + 0.08, z1 - 0.08]) block(G, x0 + 0.06 + (x1 - x0 - 0.12) * k / n, 0, z, 0.1, UP - 0.12, 0.1, ST, STEEL);
    const end = d > 0 ? x0 : x1, o = { step: 1.4, bars: 3 }; rail(G, [[top, UP, z0], [end, UP, z0], [end, UP, z1]], 1.05, W0, o); let c = x0; for (const x of [...doors, null]) { const e = x === null ? x1 : x - 1; if (e - c > 0.1) rail(G, [[c, UP, z1], [e, UP, z1]], 1.05, W0, o); if (x !== null) { c = x + 1; block(G, x, UP, z1 - 0.12, 1.9, 0.01, 0.12, YEL, DECK); } }
    for (const z of [z0, z1]) { rail(G, [[top, UP, z], [foot, 0, z]], 1.05, W0, o); const x = foot + d * 0.16; block(G, x, 0, z + (z === z0 ? 0.03 : -0.03), 0.28, 1.05, 0.16, NAVY); poly(G, [[x - 0.1, 1.056, z - 0.06], [x + 0.1, 1.056, z - 0.06], [x + 0.1, 1.056, z + 0.06], [x - 0.1, 1.056, z + 0.06]], [0.2, 0.65, 0.9], LAMP, [0, 1, 0]); }
    tube(G, [[foot + d * 0.16, 1.05, z0], [foot + d * 0.16, 2.5, z0], [foot + d * 0.16, 2.5, z1], [foot + d * 0.16, 1.05, z1]], 0.045, NAVY, STEEL);
  }
  return G;
}
