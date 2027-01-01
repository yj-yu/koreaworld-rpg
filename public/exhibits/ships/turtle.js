// Joseon warships as rebuilt for display: the turtle ship (geobukseon) with its dragon head and plated roof, and the panokseon with its raised command post.
// Sizes come from places.js. ESTIMATED: everything between them, after the general form of the picture and text of 1795 (Complete Works of Admiral Yi):
// flat bottom, square bow of upright planks, an upper house wider than the hull, eight or ten sweeps a side, a roof of scales with spikes.
import { along, body, railing, skin, stair } from '../forms.js';
import { block, deckSolids, edgeSolids, openings, runs } from './hull.js';

const { PI, abs, cos, sin } = Math;
const PLANK = [.43, .29, .18], DARK = [.27, .18, .12], BEAM = [.33, .22, .14], IRON = [.17, .18, .19], RED = [.55, .14, .10], GOLD = [.78, .58, .20], GREEN = [.16, .36, .28], WHITE = [.88, .86, .80], BLACK = [.05, .05, .05];
const FLOOR = 1.55; // the fighting deck over the water

/** Tables of the wooden hull: flat bottomed, blunt, rising to both ends */
const LINES = beam => ({ deck: [[0, 2.5], [.15, 1.7], [.5, FLOOR], [.85, 1.8], [1, 2.6]], wide: [[0, beam * .24], [.15, beam * .33], [.5, beam * .37], [.85, beam * .33], [1, beam * .22]] });

function planks(S, hull, L) {
  const n = 14, rows = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, z = (t - .5) * hull, w = along(L.wide, t), y = along(L.deck, t), k = -.95 + 2.2 * abs(t - .5) ** 2.6 * 4; return [[0, k, z], [w * .66, k, z], [w * .86, k + (y - k) * .35, z], [w * .95, k + (y - k) * .68, z], [w, y, z]]; });
  const col = (i, j) => (j < 1 ? DARK : (j + (i >> 2)) % 2 ? PLANK : BEAM);
  skin(S, rows, col, { crease: .8 });
  skin(S, rows.map(r => r.map(([x, y, z]) => [-x, y, z])), col, { flip: true, crease: .8 });
  for (const [r, way] of [[rows[0], -1], [rows[n], 1]]) for (let j = 1; j < r.length; j++) { // square ends of upright planks
    const [a, b] = [r[j - 1], r[j]], q = [[-a[0], a[1], a[2]], [a[0], a[1], a[2]], [b[0], b[1], b[2]], [-b[0], b[1], b[2]]];
    S.quad(...(way > 0 ? q : q.reverse()), BEAM);
  }
  for (const v of [.35, .9]) for (const s of [-1, 1]) for (let i = 1; i < n - 1; i++) { const p = t => { const w = along(L.wide, t); return [s * (w * (.9 + v * .06) + .03), v + .15, (t - .5) * hull]; }; S.bar(p(i / n), p((i + 1) / n), .06, .06, 4, DARK); }
}
/** Sweeps under the overhang of the upper house, blades towards the water */
function sweeps(S, half, hull, count) {
  for (const s of [-1, 1]) for (let i = 0; i < count; i++) {
    const z = ((i + .5) / count - .5) * hull * .72;
    S.bar([s * (half - .5), FLOOR + .1, z], [s * (half + 1.5), -.15, z - .5], .07, .06, 5, PLANK);
    S.box(s * (half + 1.7), -.75, z - .56, .1, 1.0, .3, PLANK, { bottom: true });
  }
}
/** Side wall of the upper house: posts, planks, a row of round ports */
function side(S, s, half, y0, y1, z0, z1, ports) {
  const q = [[s * half, y0, z0], [s * half, y0, z1], [s * half, y1, z1], [s * half, y1, z0]];
  S.quad(...(s < 0 ? q : q.reverse()), PLANK);
  S.box(s * (half + .02), y0 - .12, (z0 + z1) / 2, .22, .24, z1 - z0 + .3, BEAM, { bottom: true });
  S.box(s * (half + .02), y1 - .1, (z0 + z1) / 2, .22, .24, z1 - z0 + .3, BEAM, { bottom: true });
  for (let i = 0; i <= ports; i++) S.box(s * (half + .03), y0, z0 + (z1 - z0) * i / ports, .12, y1 - y0, .16, BEAM);
  for (let i = 0; i < ports; i++) { const z = z0 + (z1 - z0) * (i + .5) / ports, y = (y0 + y1) / 2 + .05, e = s * (half + .02); S.bar([e, y, z], [e + s * .03, y, z], .27, .27, 10, RED, 1); S.bar([e, y, z], [e + s * .05, y, z], .19, .19, 10, BLACK, 1); }
}
function dragon(S, z, y, k) {
  const neck = [[0, 0, .62, .66], [.7, .35, .55, .6], [1.5, .95, .5, .55], [2.2, 1.35, .62, .6], [3.0, 1.35, .6, .5], [3.7, 1.2, .42, .34], [4.0, 1.15, .22, .18]];
  body(S, neck.map(([a, b, rx, ry]) => [z + a * k, y + b * k, rx * k, ry * k, 2.6]), i => (i < 2 ? GREEN : [.20, .42, .32]), { n: 10 });
  body(S, [[2.3, .62, .4, .16], [3.2, .55, .42, .15], [3.75, .6, .26, .1]].map(([a, b, rx, ry]) => [z + a * k, y + b * k, rx * k, ry * k, 2.6]), RED, { n: 8 });
  for (const s of [-1, 1]) {
    S.rock(s * .45 * k, y + 1.72 * k, z + 2.75 * k, .17 * k, .17 * k, .17 * k, WHITE, { rough: 0, sunk: .5, smooth: true, sides: 8 });
    S.bar([s * .4 * k, y + 1.8 * k, z + 2.2 * k], [s * .75 * k, y + 2.6 * k, z + 1.5 * k], .1 * k, .03 * k, 6, GOLD, 1);
    S.bar([s * .35 * k, y + 1.3 * k, z + 3.7 * k], [s * .95 * k, y + 1.0 * k, z + 3.4 * k], .035 * k, .012 * k, 4, GOLD);
    for (const a of [2.9, 3.2, 3.5]) S.bar([s * .36 * k, y + .92 * k, z + a * k], [s * .36 * k, y + .74 * k, z + a * k], .05 * k, .01, 4, WHITE);
  }
}

/** Where a gangway meets the upper house, over the water line */
export const edge = ({ beam }) => ({ y: FLOOR, x: beam / 2 });
export function solids({ hull, beam, roof, gates }) {
  const half = beam / 2, z0 = -hull * .44, z1 = hull * .44, L = { deck: [[0, FLOOR], [1, FLOOR]], wide: [[0, half], [1, half]] }, wall = roof ? { top: FLOOR + 2.1 } : { top: FLOOR + 1.1 };
  const rails = edgeSolids(hull, L, z0, z1, openings(gates)).map(p => ({ ...p, ...wall, see: true }));
  const ends = [z0, z1].map(z => block(0, z, beam, .16, 0, wall.top, { in: true, see: true, guard: .5 }));
  return [...deckSolids(hull, L, z0, z1, 30), ...rails, ...ends, ...(roof ? [] : [block(0, 0, 4.2, 4.2, 0, FLOOR + 5)])];
}

/** high: from the water line to the ridge */
export function* turtleShip(S, { length, hull, beam, high, gates }) {
  const half = beam / 2, L = LINES(beam), z0 = -hull * .44, z1 = hull * .44, wall = FLOOR + 1.95, top = high - .95;
  planks(S, hull, L);
  yield;
  for (const s of [-1, 1]) {
    for (const [a, b] of runs(z0, z1, gates, s)) side(S, s, half, FLOOR, wall, a, b, Math.round((b - a) / 2.9));
    S.quad(...(s < 0 ? [[s * half, FLOOR - .06, z0], [0, FLOOR - .3, z0], [0, FLOOR - .3, z1], [s * half, FLOOR - .06, z1]] : [[0, FLOOR - .3, z0], [s * half, FLOOR - .06, z0], [s * half, FLOOR - .06, z1], [0, FLOOR - .3, z1]]), DARK);
  }
  S.box(0, FLOOR - .06, 0, beam - .1, .06, hull * .88, PLANK);
  for (const [z, way] of [[z0, -1], [z1, 1]]) { const q = [[-half, FLOOR, z], [half, FLOOR, z], [half, wall, z], [-half, wall, z]]; S.quad(...(way > 0 ? q : q.reverse()), PLANK); S.box(0, FLOOR, z, 1.5, 1.6, .14, RED); }
  yield;
  // roof of iron scales: an arch over the house that comes down to both ends, inside dark
  const n = 14, m = 12, arch = Array.from({ length: n + 1 }, (_, i) => { const t = i / n * 2 - 1, h = (top - wall) * (1 - abs(t) ** 5 * .55), z = z0 - .35 + (z1 - z0 + .7) * i / n; return Array.from({ length: m + 1 }, (_, j) => { const a = j / m * PI; return [cos(a) * (half + .25), wall + sin(a) ** .82 * h, z]; }); });
  skin(S, arch, (i, j) => ((i + j) % 2 ? IRON : [.22, .23, .24]), { crease: .9 });
  skin(S, arch, DARK, { flip: true });
  for (const [r, way] of [[arch[0], -1], [arch[n], 1]]) for (let j = 0; j < m; j++) { const t = [[0, wall, r[0][2]], r[j], r[j + 1]]; S.tri(...(way > 0 ? t : t.reverse()), PLANK); }
  yield;
  for (let i = 1; i < n; i++) for (let j = 2; j < m - 1; j++) if ((i + j) % 2) { const [x, y, z] = arch[i][j], a = j / m * PI; S.bar([x, y - .03, z], [x + cos(a) * .22, y + .3, z], .045, .004, 4, [.42, .43, .44]); }
  yield;
  S.box(0, top - .02, 0, .7, .12, (z1 - z0) * .8, BEAM); // the ridge walk
  dragon(S, z1 - .2, wall - .35, (length / 2 - z1 + .2) / 4);
  // tail
  body(S, [[-length / 2, wall + 1.9, .05, .04], [-length / 2 + 1.2, wall + 1.5, .16, .13], [z0 - 1.6, wall + .55, .3, .24], [z0 + .2, wall - .1, .42, .34]], (i, j) => ((i + j) % 2 ? GREEN : [.20, .42, .32]), { n: 8 });
  S.bar([0, FLOOR + .6, z0 - .1], [0, -1.1, z0 - 1.5], .16, .16, 6, BEAM); S.box(0, -1.5, z0 - 1.5, .16, 2.4, 1.4, PLANK, { bottom: true });
  sweeps(S, half, hull, 8);
}

/** Panokseon: the same hull with an open upper deck behind a breastwork, a command post and two masts */
export function* panokseon(S, { hull, beam, gates }) {
  const half = beam / 2, L = LINES(beam), z0 = -hull * .44, z1 = hull * .44;
  planks(S, hull, L);
  yield;
  S.box(0, FLOOR - .3, 0, beam, .3, hull * .88, PLANK, { bottom: true });
  for (const s of [-1, 1]) for (const [a, b] of runs(z0, z1, gates, s)) {
    side(S, s, half, FLOOR, FLOOR + 1.1, a, b, Math.round((b - a) / 2.8));
    const q = [[s * (half - .06), FLOOR, a], [s * (half - .06), FLOOR, b], [s * (half - .06), FLOOR + 1.1, b], [s * (half - .06), FLOOR + 1.1, a]]; S.quad(...(s > 0 ? q : q.reverse()), PLANK);
  }
  for (const z of [z0, z1]) S.box(0, FLOOR, z, beam, 1.1, .12, PLANK);
  yield;
  // command post: four red posts, a railed floor and a hipped tiled roof
  const y = FLOOR + 2.6;
  for (const [a, b] of [[-1.9, -1.9], [1.9, -1.9], [1.9, 1.9], [-1.9, 1.9]]) S.bar([a, FLOOR, b], [a, y + 2.3, b], .13, .13, 8, RED);
  S.box(0, y - .15, 0, 4.4, .15, 4.4, BEAM, { bottom: true });
  railing(S, [[-2.1, y, -2.1], [2.1, y, -2.1], [2.1, y, 2.1], [-2.1, y, 2.1], [-2.1, y, -2.1]], RED, { high: .8, gap: 1.05, r: .035 });
  const e = 2.9, r = [[-e, y + 2.2, -e], [e, y + 2.2, -e], [e, y + 2.2, e], [-e, y + 2.2, e]], p = [[-.9, y + 3.5, 0], [.9, y + 3.5, 0]];
  S.quad(r[3], r[2], p[1], p[0], IRON); S.quad(r[1], r[0], p[0], p[1], IRON); S.tri(r[2], r[1], p[1], IRON); S.tri(r[0], r[3], p[0], IRON); S.quad(...r, RED);
  yield;
  for (const [z, h] of [[hull * .24, 11.5], [-hull * .3, 9.5]]) { S.bar([0, FLOOR, z], [0, FLOOR + h, z], .2, .11, 8, PLANK, 1); S.bar([-2.6, FLOOR + 3.3, z + .25], [2.6, FLOOR + 3.3, z + .25], .09, .09, 6, BEAM, 2); S.bar([-2.5, FLOOR + 3.7, z + .25], [2.5, FLOOR + 3.7, z + .25], .3, .3, 7, [.74, .66, .50], 2); }
  stair(S, 1.2, FLOOR, -4.6, y, .8, 1, PLANK);
  sweeps(S, half, hull, 9);
}
