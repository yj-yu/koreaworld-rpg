// Waegwan Catholic Church (1960s), designed by the Benedictine priest Alwin Schmid. White modern building on a free plan:
// a curved wall that climbs to a sharp corner, a fan shaped red roof over the hall, a wall of staggered slits, a slab
// tower beside a bending open stair to the upper floor, and the low wing of the priests on the left.
//   node scripts/regional-landmarks/heritage/churches-east/chilgok-waegwan-catholic-church.mjs
import { flat } from '../../../lib/modern-kit.mjs';
import { finish, source } from './parts-finish.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { box, coping, fill, pierce } from './parts-walls.mjs';
import { glaze, leaves } from './parts-openings.mjs';
import { cross, slope } from './parts-roofs.mjs';
import { board, pot, shrub } from './parts-yard.mjs';

const k = new Kit({ seed: 727, rough: .88 }), { atan2, hypot, PI } = Math;
const W = '#e5e2d9', T = '#f1efe8', SH = '#cfccc3', RED = '#b8433b', DARK = '#8f2f2b', FLOOR = 2.75, win = { frame: '#6d6f6e', glass: '#333c42', edge: .06 };

/** Wall from p to q ([x, z, top]), outside on the right hand when walking from q to p. holes are given along the wall from its middle. */
function wall(p, q, holes = [], { t = .3, y = -3.2, hex = W } = {}) {
  const L = hypot(q[0] - p[0], q[1] - p[1]), f = k.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, atan2(-(q[1] - p[1]), q[0] - p[0]));
  pierce(f, [[-L / 2, y], [L / 2, y], [L / 2, q[2]], [-L / 2, p[2]]], holes, hex, { t }); f.L = L; return f;
}
const lights = (f, list, o = {}) => list.forEach(([u, y, w, h, lit]) => glaze(f, box(u, y, w, h), { ...win, nv: 2, nh: 1, lit, glass: lit ? '#7b6a50' : win.glass, ...o }));
const rects = list => list.map(([u, y, w, h]) => box(u, y, w, h));

// ---- the hall: curved wall from the porch to the corner, then the sharp return ----------------------------------------
const arc = [[4.3, 5.2], [4.55, 6.9], [5.35, 8.3], [6.7, 9.35], [8.4, 10], [10.2, 10.25], [12, 10.1], [13.7, 9.6]].map(([x, z], i) => [x, z, 9.7 + 3.4 * (i / 7) ** 1.15]);
arc.slice(0, -1).forEach((p, i) => {
  const H = { 3: [[0, 5.1, 1.15, 1.15], [0, .9, 1.05, 1.3]], 4: [[-.1, 5.1, 1.15, 1.15, 1], [0, .55, 1.15, 1.75]], 5: [[.1, .9, 1.2, 1.3, 1]] }[i] ?? [], f = wall(p, arc[i + 1], rects(H)); lights(f, H, { nh: 2 });
});
const C = arc.at(-1), D = [15.2, 3.7, 11.7], E = [21, .9, 10.7];
{ // return with the tall slit, stepped where it meets the wall of slits
  const slit = [[-.95, 4.1, .62, 6.6, 1]], low = [[-1.2, .8, 1.5, 1.6], [1.5, .45, 1.1, 2.1]], f = wall(C, D, rects([...slit, ...low])); lights(f, slit, { nh: 9, nv: 1 }); lights(f, low, { nv: 3, nh: 2 });
  f.box(-.5, -.34, 3.8, 11.1, 0, .16, T, { skip: 'n' }); f.box(.75, 2.3, 2.75, 2.95, 0, 1, T, { skip: 'n' }); f.box(-3, 3.05, 3.05, 3.17, 0, .05, SH, { skip: 'nb' });
}
{ // wall of slits: five columns in three rows, each column a little lower than the one before
  const p = [D[0], D[1], 9.5], f0 = hypot(E[0] - D[0], E[1] - D[1]), rows = [7.05, 5.2, 3.35], S = rows.flatMap((y, r) => Array.from({ length: 5 }, (_, i) => [-f0 / 2 + .72 + i * 1.17 + (r % 2 ? .38 : 0), y + i * .13, .42, 1.45, (i + r) % 3 === 0])).filter(s => s[0] < f0 / 2 - .4), low = Array.from({ length: 8 }, (_, i) => [-f0 / 2 + .7 + i * .7, .75, .46, 1.5]);
  const f = wall(p, E, rects([...S, ...low]), { t: .36 }); lights(f, S, { nv: 1, nh: 3, edge: .05, d: .28 }); lights(f, low, { nv: 1, nh: 2, edge: .05, d: .28 });
  // Heavy roof slab that rises to the right, and the end wall standing out as a fin.
  coping(f, [[-f0 / 2 - .5, 9.35], [f0 / 2 + .35, 10.55]], .95, -.5, 1, T); f.box(f0 / 2 - .05, f0 / 2 + .35, -3.2, 10.7, -.4, .95, T, { skip: 'n' });
}
// Back of the building. Not shown by the photographs: plain walls with a few windows, estimated.
const back = [[21, .9, 10.7], [12.2, -12.6, 9.7], [7.7, -12.4, 9.7], [.3, -17.2, 9.7], [-8.4, -11.4, 9.7], [-6.9, -4.2, 9.7], [-8.3, 2.4, 9.7]];
back.slice(0, -1).forEach((p, i) => { const L = hypot(back[i + 1][0] - p[0], back[i + 1][1] - p[1]), n = L > 6 ? Math.floor(L / 2.6) : 0, H = Array.from({ length: n }, (_, j) => [-L / 2 + L * (j + .5) / n, i === 2 || i === 3 ? 6.6 : 4.4, .6, 2.4, j % 3 === 1]), low = i < 4 && n ? Array.from({ length: n }, (_, j) => [-L / 2 + L * (j + .5) / n, .9, 1.3, 1.2]) : []; const f = wall(p, back[i + 1], rects([...H, ...low])); lights(f, H, { nv: 1, nh: 4 }); lights(f, low); });
// ---- roofs of the hall -----------------------------------------------------------------------------------------------
{
  const A = [4.6, 15.6, -3.6], rim = [...arc.map(([x, z, h]) => [x, h + .02, z]), [15.35, 11.75, 3.6], [12.4, 10.6, -8.2], [7.8, 9.95, -12.6], [.3, 9.8, -17.4], [-8.6, 9.8, -11.5], [-7.1, 9.8, -4.2], [-1.6, 9.7, 1.8], [4.2, 9.7, 5.1]];
  rim.slice(0, -1).forEach((p, i) => slope(k, [p, rim[i + 1], A, A], { hex: RED, seam: '#c9574d', pitch: 1, t: .1, soffit: SH, fascia: DARK, rise: .06 })); k.cyl(A[0], A[2], 15.45, 15.8, .35, .2, 8, DARK, { cap: true });
  k.poly([[-8.3, 9.62, 2.4], [-1.6, 9.62, 1.8], [-7.1, 9.62, -4.2]], SH);
slope(k, [[21.3, 11.45, .9], [12.4, 10.4, -13], [15.2, 10.4, 3.6], [15.2, 10.4, 3.6]], { hex: '#dbd9d1', t: .8, soffit: T, fascia: T, pitch: 30, rise: 0 }); // white roof over the side aisle
  wall([15.3, 3.7, 11.7], [12.3, -12.6, 10.3], [], { y: 9.4 });
}
// ---- porch on the upper floor ------------------------------------------------------------------------------------------
{
  wall([-8.3, 2.4, 6.6], [4.3, 2.4, 6.6], [], { y: FLOOR - .2 }); const f = k.at(2.6, 5.25), w = 3.4; k.box(-1.4, 4.6, -3, FLOOR, 5.2, 11.4, SH, { skip: 'nb' });
  fill(f, box(0, FLOOR, w, 3.4), 0, '#3b3530'); leaves(f, 0, FLOOR, 2.7, 2.5, { n: 4, hex: '#5a3c2d', d: -.06, panels: [[.05, .3, 'panel'], [.36, .95, 'glass']] }); f.box(-w / 2, w / 2, FLOOR + 2.5, FLOOR + 2.65, 0, .12, '#4a3a30', { skip: 'n' }); f.poly([[-w / 2 + .2, FLOOR + 2.7, .02], [w / 2 - .2, FLOOR + 2.7, .02], [w / 2 - .2, FLOOR + 3.25, .02], [-w / 2 + .2, FLOOR + 3.25, .02]], '#8a7350', 2);
  wall([.9, 5.25, 7], [.9, 5.2, 7]); k.poly([[.9, FLOOR, 11.4], [.9, FLOOR, 5.2], [.9, 7, 5.2], [.9, 7, 11.4]], W);
  slope(k, [[.2, 7, 12.4], [5.9, 6.75, 12.4], [5.9, 8, 4.6], [.2, 8.1, 4.6]], { hex: '#dbd9d1', t: .62, soffit: T, fascia: T, pitch: 9, rise: 0 });
}
// ---- slab tower: rounded shoulder, two columns of openings high up on the side of the stair ----------------------------
{
  const x = [1.1, 3.1], z = [11.6, 15.9], H = 17.4, f = k.at(x[1], (z[0] + z[1]) / 2, PI / 2), d = (z[1] - z[0]) / 2;
  const top = [[d, H - 1.1], [d - .35, H - .5], [d - 1, H - .15], [d - 2, H], [-d, H]], P = [[-d, -3.2], [d, -3.2], ...top], hole = [...[0, 1, 2, 3, 4].map(i => box(-.35, H - 2 - i * 1.02, .62, .62)), ...[0, 1, 2, 3].map(i => box(.85, H - 2.05 - i * 1.18, .8, .78))];
  pierce(f, P, hole, W, { t: 1 }); const g = f.at(0, -2, PI), m = Q => Q.map(([a, b]) => [-a, b]).reverse(); pierce(g, m(P), hole.map(m), W, { t: 1 });
  k.poly([[x[0], -3.2, z[1]], [x[1], -3.2, z[1]], [x[1], H, z[1]], [x[0], H, z[1]]], T); k.poly([[x[1], -3.2, z[0]], [x[0], -3.2, z[0]], [x[0], H - 1.1, z[0]], [x[1], H - 1.1, z[0]]], W);
  top.slice(0, -1).forEach(([a, b], i) => { const [c, e] = top[i + 1]; f.poly([[a, b, 0], [a, b, -2], [c, e, -2], [c, e, 0]], T); });
  for (let i = 0; i < 2; i++) k.box(x[0] + .6, x[1] - .6, 12.7 + i * 1.7, 13.5 + i * 1.7, 13.2, 14.3, '#4b4a45', { skip: '' }); // bells seen through the openings
  k.cyl(2.1, 14.9, H - .1, H + 1.1, .07, .06, 6, '#d3d3cf'); cross(k, 2.1, 14.9, H + .7, 2.4, '#e9e8e2', { t: .1, arm: .72, at: .62 });
}
// ---- open stair: winds down from the porch between tower and curved wall towards the street ------------------------------
{
  const n = 17, path = i => { const s = i / n; return [5.1 + 2.6 * s * s, 11.4 + 7.6 * s, -.12 + 1.05 * s]; }, wd = i => 1.75 + .5 * (i / n) ** 2, edge = (i, s) => { const [x, z, a] = path(i), w = wd(i) * s; return [x + w * Math.cos(a * .8), z - w * Math.sin(a * .8)]; }, Y = i => FLOOR - (FLOOR - .05) * i / n;
  for (let i = 0; i < n; i++) { const a = edge(i, -1), b = edge(i, 1), c = edge(i + 1, 1), d = edge(i + 1, -1), y = Y(i), y1 = Y(i + 1); k.poly([[d[0], y, d[1]], [c[0], y, c[1]], [b[0], y, b[1]], [a[0], y, a[1]]], k.v('#a09a90', .06)); k.poly([[d[0], y1, d[1]], [c[0], y1, c[1]], [c[0], y, c[1]], [d[0], y, d[1]]], '#7a756d'); }
  for (const s of [-1, 1]) for (let i = s < 0 ? 0 : 0; i < n; i++) { // parapet: outer and inner face, coping, blue rail on the street side
    const h = 1, o = .16, p = edge(i, s), q = edge(i + 1, s), a = [p[0] + s * o, p[1]], b = [q[0] + s * o, q[1]], y = Y(i), v = Y(i + 1), F = (P, c) => k.poly(s > 0 ? P : P.reverse(), c);
    F([[b[0], -3, b[1]], [a[0], -3, a[1]], [a[0], y + h, a[1]], [b[0], v + h, b[1]]], T); F([[p[0], y - .4, p[1]], [q[0], v - .4, q[1]], [q[0], v + h, q[1]], [p[0], y + h, p[1]]], W); F([[b[0], v + h, b[1]], [a[0], y + h, a[1]], [p[0], y + h, p[1]], [q[0], v + h, q[1]]], s < 0 ? '#7fa0b8' : T);
    if (i === n - 1) k.poly(s > 0 ? [[q[0], -3, q[1]], [b[0], -3, b[1]], [b[0], v + h, b[1]], [q[0], v + h, q[1]]] : [[b[0], -3, b[1]], [q[0], -3, q[1]], [q[0], v + h, q[1]], [b[0], v + h, b[1]]], T);
  }
  k.poly([[-1.4, FLOOR + .01, 11.4], [6.9, FLOOR + .01, 11.4], [6.2, FLOOR + .01, 8.8], [4.3, FLOOR + .01, 5.2], [-1.4, FLOOR + .01, 5.2]], '#a9a398');
  const g = k.at(7.5, 13.7, 1.25); g.box(-1.5, 1.5, .5, 2, .25, .4, '#58483a', { skip: '' }); for (let i = 0; i < 3; i++) fill(g, box(-.96 + i * .96, .62, .84, 1.24), .41, ['#c9c4a4', '#a8bfa6', '#d6d2c6'][i]); // notice case under the stair
}
// ---- wing of the priests: flat white roofs, the far end under a red hipped roof ------------------------------------------
{
  const front = [[-21.8, 13, 6.3], [-11.8, 12.6, 6.3], [1.1, 13.6, 6.3]];
  for (let i = 0; i < 2; i++) { const L = hypot(front[i + 1][0] - front[i][0], front[i + 1][1] - front[i][1]), n = i ? 4 : 4, up = Array.from({ length: n }, (_, j) => [-L / 2 + L * (j + .5) / n, 3.9, 1.7, 1.25, (i + j) % 3 === 0]), lo = up.map(([u], j) => (i === 0 && j === 3 ? [u, .1, 1.2, 2.2] : [u, .95, 1.7, 1.25])), f = wall(front[i], front[i + 1], rects([...up, ...lo])); lights(f, up); lights(f, lo); f.box(-L / 2, L / 2, 3.1, 3.24, 0, .1, T, { skip: 'n' }); }
  wall([-22.1, 4.2, 6.3], front[0], rects([[-1.8, 3.9, 1.4, 1.25], [1.9, 3.9, 1.4, 1.25], [1.9, .95, 1.4, 1.25]])); wall([-8.3, 2.4, 6.3], [-22.1, 4.2, 6.3], rects([-4.5, -1.5, 1.5, 4.5].map(u => [u, 3.9, 1.3, 1.2])));
  flat(k.b, [[-12, 13.4], [1.1, 14.4], [1.1, 3], [-8.3, 1.9], [-12, 2.4]], 6.75, '#dcdad3'); k.poly([[-12, 6.3, 13.4], [1.1, 6.3, 14.4], [1.1, 6.75, 14.4], [-12, 6.75, 13.4]], T); k.poly([[-12, 6.3, 2.4], [1.1, 6.3, 3], [1.1, 6.3, 14.4], [-12, 6.3, 13.4]], SH); k.poly([[-8.3, 6.3, 1.9], [-12, 6.3, 2.4], [-12, 6.75, 2.4], [-8.3, 6.75, 1.9]], T);
  const q = [[-22.6, 6.45, 13.7], [-11.6, 6.45, 13.2], [-11.4, 6.45, 1.8], [-22.8, 6.45, 3.5]], a = [-18.6, 8.7, 8.4], b = [-15.2, 8.7, 7.9], o = { hex: RED, seam: '#c9574d', pitch: .95, soffit: T, fascia: T }; slope(k, [q[0], q[1], b, a], o); slope(k, [q[1], q[2], b, b], o); slope(k, [q[2], q[3], a, b], o); slope(k, [q[3], q[0], a, a], o);
  for (let i = 0; i < 6; i++) shrub(k, -19.5 + i * 2.2, 14.5, -.05, .75, { h: .8, seed: 70 + i });
}
for (let i = 0; i < 7; i++) pot(k, 10.4 + i * 1.55, 14.6 - i * .75, 0, 1.15); board(k, 9.9, 12.4, 0, .35, { w: 1.1, h: 1.2, foot: .5 });

await finish(k, {
  id: 'chilgok-waegwan-catholic-church', name: '칠곡 왜관성당', en: 'Waegwan Catholic Church, Chilgok', gu: '칠곡', enGu: 'Chilgok', lat: 35.988098, lon: 128.397502, ry: -.25, near: 1500, night: 1,
  footprint: [[-22.8, 13.8], [-22.8, 4.3], [-8.2, 2.7], [-10.4, -1.8], [-7.6, -4.4], [-9.2, -11.6], [.3, -18], [7.9, -13.2], [12.4, -13.2], [21.8, .8], [15.8, 4.4], [14.3, 10.4], [9.6, 11], [10.4, 19.6], [4.6, 19.6], [4, 16.6]],
  coll: [{ pts: back.concat([[4.3, 2.4]], arc, [D]).map(p => p.slice(0, 2)), h: 11 }, { pts: [[-22.1, 4.2], [-8.3, 2.4], [1.1, 3], [1.1, 13.6], [-21.8, 13]], h: 6.5 }, [1.1, 3.1, 11.6, 15.9, 17], [3.1, 7, 5.2, 11.4, 2.75], { pts: [[3.3, 11.4], [6.9, 11.4], [9.6, 18.4], [6, 19.6]], h: 1.6 }],
  notes: source(727, '79/0007270000000/37') + ': church of the 1960s by the German priest Alwin Schmid, whose own drawings survive, two storeys, 731 m2 on the ground. Plan from the regional map (793 m2). Curved wall, sharp corner with the tall slit, wall of staggered slits, slab tower, open stair, red fan roof and the wing follow the official photographs, one of them from the air. Heights are read off the photographs. The back, the windows of the wing and the exact curve of the stair are estimated.',
});
