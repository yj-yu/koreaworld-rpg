// Seoul Forest from the air and from across the lawn: the courts, the skate floor, the open air stage, the tent of the family lawn, the fountain square with the entrance walk and the settling
// tanks as a few plain faces. These stand in only until the matching surface is drawn in full. No shadow, nothing solid.
// Places and sizes: seoulsup.js. Colours: the same floors, seen as one tone. Lifted off the ground, because far away the depth of the picture is coarse.
import { hash, mix, tint } from './kit.js';
import { FOUNTAIN, HORSES, JOKGU, SKATE as PARK, TANKS } from './seoulsup.js';
import { TENT, cloth } from './seoulsup-tent.js';
import { HALLS, PUMPS } from './seoulsup-halls.js';
export const id = 'seoulsup-far', R = 1500, FINE = 1, OWN = true, SHADED = true, FROM = 120;
const { hypot, sin, cos, PI, ceil } = Math, LIFT = .3;
const CLAY = [.69, .52, .36], SAND = [.70, .61, .47], TURF = [.2, .43, .16], RED = [.62, .26, .25], RIM = [.16, .40, .33], SKATE = [.30, .47, .40], RAMP = [.52, .36, .27], SLAB = [.62, .60, .57], SETT = [.52, .51, .49], EARTH = [.55, .45, .34], TIMBER = [.74, .65, .51], WALL = [.55, .54, .51], WATER = [.13, .20, .21];
const court = mix(CLAY, [.71, .62, .48], .55);
// floors: [middle x, z, turn, [[u0, u1, v0, v1, colour, step up], ...]]
const FLOORS = [
  // The two court groups have separate budgets and can arrive a frame apart.
  ['tennisA', 5480.2, 2208.9, -.312, [[-41, 7.75, -15.2, 15.2, tint(CLAY, .93), 0], ...[-32.4, -16.4, -.4].map(u => [u - 4.9, u + 4.9, -11.5, 11.5, court, .05])]],
  ['tennisB', 5480.2, 2208.9, -.312, [[7.75, 41, -15.2, 15.2, tint(CLAY, .93), 0], ...[15.9, 31.9].map(u => [u - 4.9, u + 4.9, -11.5, 11.5, court, .05])]],
  ['gateball', 5460.9, 2236.6, -.32, [[-28.1, -1.1, -11, 11, SAND, 0], [1.1, 28.1, -11, 11, SAND, 0]]],
  ['turf', 5533.1, 2239.1, -.312, [[-15.5, 15.5, -26.9, 26.9, TURF, 0]]],
  ['jokgu', JOKGU.x, JOKGU.z, JOKGU.yaw, [[-JOKGU.a, JOKGU.a, -JOKGU.b, JOKGU.b, RIM, 0], ...[-1, 0, 1].map(i => [i * JOKGU.step - 3.05, i * JOKGU.step + 3.05, -6.7, 6.7, RED, .05])]],
  ['basket', 5561.6, 2281.3, -.312, [[-12.6, 12.6, -16.8, 16.8, RIM, 0], [-7.9, 7.9, -14.4, 14.4, RED, .05]]],
  ['skate', 5677.2, 2383.9, -.324, [[-31.1, 31.1, -18.9, 18.9, SKATE, 0], [.8, 4.6, -6.4, 6.4, RAMP, .5], [-23, -17.8, -6.2, 6.2, RAMP, .5], [-10.7, -6.9, -2.4, 1, RAMP, .3]]],
  ['square', FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.yaw, [[-12.6, 12.6, -11.5, 11.5, SLAB, 0], [-FOUNTAIN.half, FOUNTAIN.half, -FOUNTAIN.half, FOUNTAIN.half, SETT, .05]]],
  ['walk', HORSES.x, HORSES.z, HORSES.yaw, [[-20.6, 28, 6.2, 12.2, SLAB, 0], [-20.6, 28, -12, -6.2, EARTH, 0], [14, 28, -6.2, 6.2, SLAB, 0]]],
  ['shade', 5560, 2429, -.35, [[-68, 67, 1.6, 8.6, EARTH, 0], [-68, 67, -8.6, -1.6, EARTH, 0]]],
  ['court', 5565.8, 2532.5, -.333, [[-8.6, .4, -7.6, 7.6, SLAB, 0]]],
];
// insect house and butterfly garden (insecthouse.js): gables across the length, half length, half width, eave, ridge
export const GLASS = [['insects', 5401.2, 2780.8, [[0, 13.6]], 25.1, 7.2, 11.6], ['butterflies', 5430.9, 2782.5, [[-6.65, 6.65], [6.65, 6.65]], 13.3, 6.5, 9.2]].map(([k, x, z, G, L, E, T]) => ({ k, x, z, yaw: -2.0170, G, half: L, E, T, r: 25 }));
// community centre, lakeside toilets and waterworks museum (seoulsup-halls.js): boxes [u0, u1, v0, v1, height, colour, roof]
const GREY = [.64, .63, .60], PLASTER = [.82, .82, .79], LAWN = [.28, .34, .20], HOUSES = { centre: [[0, 24.4, -10.9, 0, 4.6, GREY, LAWN], [0, 18, -19.2, -9, 7.9, GREY]], toilets: [[-8.2, 8.2, -8.7, 0, 3.3, [.42, .32, .27], [.5, .5, .48]]], pumps: [[-PUMPS.a, PUMPS.a, -PUMPS.b, PUMPS.b, PUMPS.E, [.52, .35, .30]]], annex: [[0, 22.9, -9.7, 0, 6.6, PLASTER, [.42, .43, .43]], [0, 10, -14.3, -9.7, 4.2, GREY]], water: [[-3, 14, -17, -2, 7.8, PLASTER, GREY], [-10, 4, -2, 18.5, 6.6, PLASTER, GREY]] };
const SITES = [...HALLS.filter(s => HOUSES[s.k]).map(s => ({ ...s })), ...FLOORS.map(([k, x, z, yaw, L]) => ({ k, x, z, yaw, L, r: 20 })), { ...PARK, k: 'grove', r: 40 }, ...GLASS, { k: 'stage', x: 5565.8, z: 2532.5, yaw: -.333, r: 16 }, { ...TENT, k: 'tent', r: 20 }, ...TANKS.map(([x, z, t], i) => ({ k: 'tank' + i, x, z, yaw: 0, t, r: 18 }))];
// Use the exact painted part as the handoff, including on low settings.
// The grove has no substitute. It plants the trees once at both distances.
const detailed = { walk: 'seoulsup:paving', court: 'seoulsup:stage', insects: 'insecthouse:house', butterflies: 'insecthouse:garden' };
for (const site of SITES) if (!site.trees) site.coveredBy = HOUSES[site.k] ? 'seoulsup-halls:' + site.k : detailed[site.k] || 'seoulsup:' + site.k;
export const sites = (d, x, z, r) => SITES.filter(s => hypot(s.x - x, s.z - z) < r + s.r);
export function* build(s, env, { far, crown }) {
  const P = (u, v, h) => { const x = s.x + cos(s.yaw) * u + sin(s.yaw) * v, z = s.z - sin(s.yaw) * u + cos(s.yaw) * v; return [x, env.H(x, z) + h, z]; };
  if (s.L) { far.at(0, 0, 0); for (const [a, b, c, d, col, up] of s.L) { // follows the ground in steps of at most 14 m
    const n = ceil((b - a) / 14), m = ceil((d - c) / 14), U = i => a + (b - a) * i / n, V = j => c + (d - c) * j / m;
    for (let i = 0; i < n; i++) { for (let j = 0; j < m; j++) far.quad(P(U(i), V(j + 1), LIFT + up), P(U(i + 1), V(j + 1), LIFT + up), P(U(i + 1), V(j), LIFT + up), P(U(i), V(j), LIFT + up), col); yield; }
  } return; }
  if (s.trees) { s.trees.forEach(([u, v], i) => { const [x, y, z] = P(u, v, 0); crown('zelk', x, y, z, i < 3 ? 6.5 : 7 + hash(i, 3) * 1.8, 1, i * 1.7); }); return; } // from the streamer's own pools, near and far
  const [x, y, z] = P(0, 0, 0); far.at(x, y, z, s.yaw);
  if (s.G) { const A = [.62, .69, .69], B = [.55, .59, .53]; for (const [m, w] of s.G) { const p = (e, k, h) => [e * s.half, h, m + k * w]; far.box(0, -1.5, m, 2 * s.half, s.E + 1.5, 2 * w, B); for (const k of [-1, 1]) far.quad(p(-k, k, s.E), p(k, k, s.E), p(k, 0, s.T), p(-k, 0, s.T), A); far.tri(p(1, 1, s.E), p(1, -1, s.E), p(1, 0, s.T), B).tri(p(-1, -1, s.E), p(-1, 1, s.E), p(-1, 0, s.T), B); } return; }
  if (HOUSES[s.k]) { for (const [a, b, c, d, h, col, top = col] of HOUSES[s.k]) far.box((a + b) / 2, -1.5, (c + d) / 2, b - a, h + 1.5, d - c, col, { top }); if (s.k === 'pumps') { const { a, b, E, T } = PUMPS, C = [.36, .37, .38]; for (const e of [-1, 1]) { far.quad([e * a, E, e * b], [e * a, E, -e * b], [0, T, -e * b], [0, T, e * b], C); far.tri([-e * a, E, e * b], [e * a, E, e * b], [0, T, e * b], [.52, .35, .30]); } } return; }
  if (s.k === 'tent') { cloth(far, 2, 2, .1).box(1.4, -1, 0, 6.2, 1.95, 13, WALL); return; }
  if (s.t) { const n = 20, q = (i, r, h) => [sin(i / n * 2 * PI) * r, h, cos(i / n * 2 * PI) * r]; for (let i = 0; i < n; i++) { far.quad(q(i, s.t, -.5), q(i + 1, s.t, -.5), q(i + 1, s.t, 1), q(i, s.t, 1), WALL).tri([0, .7, 0], q(i, s.t, 1), q(i + 1, s.t, 1), WATER); } return; }
  far.box(3.9, -1, 0, 7.2, 1.5, 19.2, TIMBER); far.box(3.7, 3.6, 0, 8.4, .5, 20.4, TIMBER, { bottom: true }); far.box(6.2, .4, 0, .2, 2.1, 9.6, TIMBER); for (const e of [-1, 1]) { far.box(2, .4, e * 6.4, 2.8, 3.2, 1.2, TIMBER); far.box(4, .4, e * 9.4, 6.4, 3.2, .2, tint(TIMBER, .8)); }
}
