// Sinheung Market (신흥시장) as a hall of its own: a ring lane between old two-storey shops under a cloud of clear film cushions.
//   Facts: the market dates from the settlers of the 1950s, stood in the middle of the knitwear trade in the 1970s and 80s, lost its slate roof for
//   "Cloud", air filled ETFE cushions on 48 slim steel pipes (165 mm) that stand free of the old houses (design.co.kr 101898, December 2024).
//   Place and outline: OpenStreetMap way 525122383 (ODbL). In the city the block is filled with ordinary houses, so one walks in through a gate.
//   Estimates: a regular ring in place of the bent lanes, widths, heights, which shop stands where. All shops, names, prices and people are invented.
import { openHall } from './hall.js';
import { shapes } from './shapes.js';
import { nightOf, marketSheets, M, MW, MH, uvOf, SCREEN } from './haebangchon-art.js';
import { arcade, knitting, tower, taps, ROWS } from './haebangchon-games.js';
import { speak, bubble } from '../street/encounters.js';
const { sin, cos, min, max, abs, hypot, atan2, PI, exp, random } = Math;
const uv = uvOf(MW, MH), OX = 8.4, OZ = 11.6, IX = 5, IZ = 8.2, H1 = 2.7, H2 = 5.4, WALK = [6.7, 9.9];
const ROOMS = { arc: { x0: -14.4, x1: -OX, z0: -.6, z1: 7.2, door: [2.2, 4.4] }, den: { x0: OX, x1: 14.4, z0: -7.2, z1: .6, door: [-4.4, -2.2] }, knit: { x0: -4.4, x1: 4.4, z0: -17.4, z1: -OZ, door: [-1.1, 1.1] } };

function build(T, { low }, K, st) {
  const dark = nightOf(K), S = shapes(T), sheets = marketSheets(T), mat = new T.MeshStandardMaterial({ vertexColors: true, map: sheets.map, emissiveMap: sheets.glow, emissive: '#ffffff', emissiveIntensity: .38 + dark * .8, roughness: .84, alphaTest: .5 }), obst = [], root = new T.Group();
  const face = (x, y, z, w, h, yaw, c, col) => S.face(x, y, z, w, h, yaw, uv(c), col), hold = (x, z, w, d) => obst.push([x - w / 2 - .27, x + w / 2 + .27, z - d / 2 - .27, z + d / 2 + .27]);
  const floor = (x0, x1, z0, z1, y, c, s, col = '#fff') => { const nx = Math.ceil((x1 - x0) / s), nz = Math.ceil((z1 - z0) / s), a = (x1 - x0) / nx, b = (z1 - z0) / nz; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) S.quad([x0 + i * a, y, z0 + j * b + b], [x0 + i * a + a, y, z0 + j * b + b], [x0 + i * a + a, y, z0 + j * b], [x0 + i * a, y, z0 + j * b], col, uv(c)); };
  // a wall seen from the side yaw points to, from (x, z) over w metres, in cells of about two metres
  const wall = (cx, cz, w, y, h, yaw, c, col) => { const n = Math.max(1, Math.round(w / 2.2)), s = w / n; for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * s; face(cx + cos(yaw) * o, y, cz - sin(yaw) * o, s, h, yaw, c, col); } };

  // ---- the ring lane
  floor(-OX, OX, IZ, OZ, 0, M.pave, 1.12); floor(-OX, OX, -OZ, -IZ, 0, M.pave, 1.12); floor(-OX, -IX, -IZ, IZ, 0, M.pave, 1.13); floor(IX, OX, -IZ, IZ, 0, M.pave, 1.13); floor(-1.68, 1.68, OZ, 17, 0, M.pave, 1.12);
  const UP = [M.upA, M.upB, M.upC], W = ['#fff', '#efe9df', '#e6e4da'];
  // one bay of a row of shops: front, board, awning, upper floor, eaves
  let bay = 0; const shop = (x, z, w, yaw, c, o = {}) => {
    const n = bay++, nx = sin(yaw), nz = cos(yaw), tx = cos(yaw), tz = -sin(yaw), at = (a, d) => [x + tx * a + nx * d, z + tz * a + nz * d], up = o.up ?? n % 3, board = ['#6b5a48', '#3f4d50', '#84705a', '#4f5a48'][n % 4];
    if (c) face(x, 0, z, w, 2.28, yaw, c); if (!o.open || c) { const [a, b] = at(0, .06); S.box(a, 0, b, w - .1, .1, .12, '#8f8a80', yaw); }
    const [bx, bz] = at(0, .09); if (o.sign) { S.box(bx, 2.26, bz, w - .12, .5, .18, '#2c2a28', yaw); const [a, b] = at(0, .19); face(a, 2.29, b, min(2.4, w - .3), .44, yaw, o.sign); } else S.box(bx, 2.26, bz, w - .12, .42, .16, board, yaw);
    if (o.awn) { const col = o.awn, a0 = at(-w / 2 + .15, .12), a1 = at(w / 2 - .15, .12), b0 = at(-w / 2 + .15, .95), b1 = at(w / 2 - .15, .95), v = (p, y) => [p[0], y, p[1]]; S.quad(v(b0, 1.96), v(b1, 1.96), v(a1, 2.27), v(a0, 2.27), col).quad(v(b1, 1.94), v(b0, 1.94), v(a0, 2.25), v(a1, 2.25), [.42, .38, .34]).quad(v(b0, 1.82), v(b1, 1.82), v(b1, 1.96), v(b0, 1.96), col); }
    face(x, H1, z, w, H2 - H1, yaw, UP[up], W[n % 3]); const [ex, ez] = at(0, .14); S.box(ex, H2, ez, w, .1, .34, '#7d776c', yaw).box(ex - nx * .2, H2 + .1, ez - nz * .2, w, .42, .12, '#a39a8a', yaw); const [px, pz] = at(w / 2 - .06, .05); S.tube(px, 0, pz, .035, .035, H2, '#8b8f8c', 6);
    if (n % 4 === 1) { const [a, b] = at(-.7, .2); S.box(a, 3.02, b, .74, .52, .28, '#c9c6bc', yaw); const [q, r] = at(-.7, .345); S.tube(q, 3.28, r, .17, .17, .001, '#77756f', 12); }
    if (n % 3 === 2) { const [a, b] = at(.75, .22); S.box(a, 2.98, b, .9, .05, .34, '#5d5850', yaw); for (const e of [.5, .75, 1.0]) { const [p, q] = at(e, .22); S.tube(p, 3.03, q, .07, .09, .15, ['#8a5742', '#7a7468'][n % 2], 8); for (const k of [0, 1.2]) for (const u of [0, PI]) face(p, 3.14, q, .36, .34, yaw + k + u, M.leaf); } }
    if (o.blade != null) { const [a, b] = at(-w / 2 + .1, .42); S.box(a, 2.95, b, .07, 1.36, .5, '#2f2b27', yaw); for (const s of [1, -1]) face(a + tx * s * .038, 2.98, b + tz * s * .038, .46, 1.3, yaw + s * PI / 2, M.blade[o.blade]); }
  };
  const bw = 23.2 / 7, west = [[M.shutA], [M.film, { blade: 4 }], [M.shutC], [M.hair, { blade: 2, awn: '#8b5a5a' }], [null, { sign: M.sArc, open: 1 }], [M.shutB], [M.flower, { awn: '#6d7d5c' }]], east = [[M.wine, { blade: 3 }], [M.shutB], [null, { sign: M.sDen, open: 1 }], [M.books, { blade: 0, awn: '#7c8a80' }], [M.shutA], [M.rice, { blade: 1, awn: '#9a5b48' }], [M.shutC]];
  west.forEach(([c, o], i) => shop(-OX, -OZ + bw * (i + .5), bw, PI / 2, c, o)); east.forEach(([c, o], i) => shop(OX, -OZ + bw * (i + .5), bw, -PI / 2, c, o));
  [[M.shutB], [M.shutC], [null, { sign: M.sKnit, open: 1 }], [M.shutA], [M.film]].forEach(([c, o], i) => shop(-OX + 3.36 * (i + .5), -OZ, 3.36, 0, c, o)); [[M.rice], [M.shutA], null, [M.shutC], [M.books]].forEach((q, i) => q && shop(-OX + 3.36 * (i + .5), OZ, 3.36, PI, q[0], q[1]));
  // inner block, all four sides
  const iw = 16.4 / 5, J = [[M.shutA, {}], [M.wine, { awn: '#74505a' }], [M.shutB, {}], [M.hair, {}], [M.shutC, {}]];
  J.forEach(([c, o], i) => { shop(IX, -IZ + iw * (i + .5), iw, PI / 2, c, o); shop(-IX, IZ - iw * (i + .5), iw, -PI / 2, J[(i + 2) % 5][0], J[(i + 2) % 5][1]); });
  [[M.cafe, {}], [M.cafe, { sign: M.sCafe, awn: '#b8ab90' }], [M.flower, {}]].forEach(([c, o], i) => shop(-IX + 10 / 3 * (i + .5), IZ, 10 / 3, 0, c, o)); [[M.shutB], [M.books, { awn: '#6b7a72' }], [M.shutA]].forEach(([c, o], i) => shop(IX - 10 / 3 * (i + .5), -IZ, 10 / 3, PI, c, o));
  // jambs of the open rooms
  const jamb = (x, z, yaw, w, a, b, c) => { const tx = cos(yaw), tz = -sin(yaw), one = (l, r) => { if (r - l < .02) return; const m = (l + r) / 2; face(x + tx * m, 0, z + tz * m, r - l, 2.28, yaw, c); }; one(-w / 2, a); one(b, w / 2); const m = (a + b) / 2; S.box(x + tx * m, 2.18, z + tz * m, b - a, .1, .22, '#4b4038', yaw); for (const e of [a, b]) S.box(x + tx * e, 0, z + tz * e, .1, 2.2, .24, '#4b4038', yaw); };
  jamb(-OX, 3.314, PI / 2, bw, -1.1, 1.1, M.brick); jamb(OX, -3.314, -PI / 2, bw, -1.1, 1.1, M.wood); jamb(0, -OZ, 0, 3.36, -1.1, 1.1, M.tile);
  // the passage to the street
  for (const s of [1, -1]) wall(s * 1.68, 14.3, 5.4, 0, 3, -s * PI / 2, M.brick, '#e6ddd2'); floor(-1.68, 1.68, OZ, 17, 0, M.pave, 1.12); wall(0, 17, 3.36, 0, 3, PI, M.shutB); S.quad([-1.68, 3, OZ], [1.68, 3, OZ], [1.68, 3, 17], [-1.68, 3, 17], '#8d8579'); S.box(0, 2.95, OZ - .06, 3.36, .5, .14, '#33474d').face(0, 2.98, OZ - .14, 2.7, .44, PI, uv(M.gate)); wall(0, OZ, 3.36, 3.4, 2, PI, M.plaster);
  face(-1.66, .95, 14.4, 1.7, 1.16, PI / 2, M.map); face(1.66, 1.0, 13.4, .7, 1.02, -PI / 2, M.poster); face(1.66, 1.0, 14.3, .72, 1.02, -PI / 2, M.poster2);

  // ---- things in the lane
  const stool = (x, z, h = .43, col = '#7d5a3a') => { S.tube(x, h - .05, z, .16, .165, .05, col, 12); for (let i = 0; i < 3; i++) { const a = i * 2.1 + x; S.bar([x + cos(a) * .15, 0, z + sin(a) * .15], [x + cos(a) * .1, h - .05, z + sin(a) * .1], .014, '#3d3a36', 5); } };
  const table = (x, z, r = .32, h = .68) => { S.tube(x, h - .035, z, r, r, .035, '#8a6846', 16).tube(x, .03, z, .03, .03, h - .06, '#35322f', 8).tube(x, 0, z, .2, .18, .03, '#35322f', 12); hold(x, z, r * 1.6, r * 1.6); };
  const cup = (x, y, z, c = '#e6dfd0') => S.tube(x, y, z, .032, .042, .075, c, 9).tube(x, y + .066, z, .036, .036, .004, '#8a5a2c', 9);
  const T1 = [[-3.1, 9.15], [2.9, 9.25]]; for (const [x, z] of T1) { table(x, z); stool(x - .62, z); stool(x + .62, z); cup(x + .1, .68, z - .08); } cup(-3.2, .68, 9.25);
  table(7.45, 3.4, .3); stool(7.45, 2.78); stool(7.45, 4.02); stool(-7.6, -2.9, .4, '#8b4a42'); stool(-7.6, -2.2, .4, '#4c6a72'); for (const [x, z] of [[-7.6, -2.9], [-7.6, -2.2]]) hold(x, z, .1, .1);
  const plant = (x, z, k = 1) => { S.tube(x, 0, z, .13 * k, .17 * k, .3 * k, ['#8a5742', '#6d6a62', '#a49a88'][(x * 7 + z * 3 & 3) % 3], 10); for (let i = 0; i < 3; i++) for (const u of [0, PI]) face(x, .26 * k, z, .66 * k, .7 * k, i * 1.05 + u, M.leaf); hold(x, z, .1, .1); };
  for (const [x, z, k] of [[-5.4, 6.6, 1.2], [-5.35, 7.3, .9], [5.4, -6.8, 1.1], [7.95, 7.0, 1], [8, 7.6, 1.3], [-8, 9.3, 1], [-1.9, -11.2, 1.1], [1.9, -11.2, .9], [-7.9, -7.6, 1.2], [1.95, 11.15, 1], [-1.95, 11.15, 1.2], [5.4, 7.7, 1]]) plant(x, z, k);
  for (const [x, z, n] of [[-7.95, 6, 3], [7.9, -9.6, 4], [-5.4, -4, 2], [5.4, 2.4, 3]]) { for (let i = 0; i < n; i++) S.box(x + (i % 2) * .04, i * .27, z, .42, .25, .6, ['#7f8f86', '#9a6a4e', '#88857a'][i % 3], i * .06); hold(x, z, .42, .6); }
  S.box(1.5, 0, 8.75, .5, .02, .4, '#4a4038').box(1.5, .02, 8.72, .5, .82, .03, '#4a4038').face(1.5, .06, 8.74, .46, .74, 0, uv(M.menu)); hold(1.5, 8.74, .4, .2);
  // wires and bulbs over the lane
  const wire = (a, b, sag, bulbs) => { let p = a; for (let i = 1; i <= 8; i++) { const t = i / 8, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; S.bar(p, q, .009, '#26241f', 3); if (bulbs && i < 8) { S.tube(q[0], q[1] - .07, q[2], .018, .018, .06, '#2b2926', 5); const G = new T.SphereGeometry(.042, 8, 6); S.geo(G, '#fff', new T.Matrix4().makeTranslation(q[0], q[1] - .1, q[2]), [uv(M.bulb)[0] + .003, uv(M.bulb)[1] + .003, uv(M.bulb)[2] - .003, uv(M.bulb)[3] - .003]); G.dispose(); } p = q; } };
  for (let i = 0; i < 7; i++) { const z = -10.8 + i * 3.5; for (const s of [1, -1]) { wire([s * IX, 4.6, z], [s * OX, 4.9, z + 1.4], .5, i % 2 === 0); if (i % 2) wire([s * IX, 5.0, z + 1.8], [s * OX, 4.3, z], .3); } } for (const x of [-3.4, 0, 3.4]) for (const s of [1, -1]) wire([x, 4.7, s * IZ], [x + 1.2, 4.9, s * OZ], .5, 1); wire([-IX, 4, 7], [-OX, 4.4, -6], .6); wire([IX, 4.2, -8], [OX, 4.0, 5], .7);

  // ---- rooms: shell, then what stands in them
  const shell = (r, open, wc, wcol, fc, fs, ceil) => { floor(r.x0, r.x1, r.z0, r.z1, .005, fc, fs); const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, w = r.x1 - r.x0, d = r.z1 - r.z0; if (open !== 'z') wall(cx, r.z1, w, 0, H1, PI, wc, wcol); wall(cx, r.z0, w, 0, H1, 0, wc, wcol); if (open !== '-x') wall(r.x0, cz, d, 0, H1, PI / 2, wc, wcol); if (open !== 'x') wall(r.x1, cz, d, 0, H1, -PI / 2, wc, wcol); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const a = r.x0 + w * i / 4, b = r.z0 + d * j / 4; S.quad([a, H1, b], [a + w / 4, H1, b], [a + w / 4, H1, b + d / 4], [a, H1, b + d / 4], ceil); } };
  // inner side of the lane wall beside each door
  const back = (r, x, yaw) => { for (const [a, b] of [[r.z0, r.door[0]], [r.door[1], r.z1]]) wall(x, (a + b) / 2, b - a, 0, H1, yaw, M.room, '#8a8494'); S.box(x, 2.28, (r.door[0] + r.door[1]) / 2, .04, .42, 2.2, '#6a6470'); };
  shell(ROOMS.arc, 'x', M.room, '#6d6484', M.carpet, 1.2, '#2b2834'); back(ROOMS.arc, -OX - .12, -PI / 2); shell(ROOMS.den, '-x', M.room, '#d9c4a0', M.wood, 1.3, '#a08a6c'); back(ROOMS.den, OX + .12, PI / 2); shell(ROOMS.knit, 'z', M.room, '#e4dccb', M.wood, 1.3, '#cfc6b4');
  for (const [a, b] of [[-4.4, -1.1], [1.1, 4.4]]) wall((a + b) / 2, -OZ - .12, b - a, 0, H1, PI, M.room, '#d9d0be'); S.box(0, 2.28, -OZ - .12, 2.2, .42, .04, '#cfc6b4');
  // arcade cabinets. yaw: where the player stands
  const cabinet = (x, z, yaw, k, scr) => {
    const c = cos(yaw), s = sin(yaw), v = (a, h, d) => [x + c * a + s * d, h, z - s * a + c * d], L = [[-.4, 0], [.32, 0], [.32, .8], [.4, .9], [.12, .98], [-.02, 1.42], [-.4, 1.42]], w = .34, side = uv(M.cab[k]), dk = '#17171c';
    for (const q of [w, -w]) { for (let i = 1; i < 6; i++) { const t = [L[0], L[i], L[i + 1]].map(p => v(q, p[1], p[0])); if (q > 0) t.reverse(); const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(t.flat(), 3)); const U = [L[0], L[i], L[i + 1]].map(p => [(p[0] + .4) / .8, p[1] / 1.72]); if (q > 0) U.reverse(); G.setAttribute('uv', new T.Float32BufferAttribute(U.flat(), 2)); G.computeVertexNormals(); S.geo(G, '#fff', null, side); G.dispose(); } }
    const strip = (i, col, cell) => S.quad(v(-w, L[i][1], L[i][0]), v(w, L[i][1], L[i][0]), v(w, L[i + 1][1], L[i + 1][0]), v(-w, L[i + 1][1], L[i + 1][0]), col, cell);
    strip(1, dk); strip(2, dk); strip(3, '#fff', uv(M.keys)); strip(4, dk); if (scr != null) { const P = (a, t) => { const h = 1.0 + t * .4, d = .12 - (h - .98) * .318 + .006; return v(a, h, d); }; S.quad(P(-.28, 0), P(.28, 0), P(.28, 1), P(-.28, 1), '#fff', uv(M.scr[scr])); }
    const m = v(0, 1.42, -.07); S.box(m[0], 1.42, m[2], .7, .3, .66, dk, yaw); const f = v(0, 1.45, .262); face(f[0], 1.45, f[2], .64, .24, yaw, M.scr[scr ?? 0], '#fff'); hold(x, z, .72, .72);
    const co = v(.1, .45, .325); S.box(co[0], .4, co[2], .2, .2, .012, '#8a8c8f', yaw);
  };
  const AZ = [.35, 1.35, 2.75, 4.0, 5.0, 6.0]; AZ.forEach((z, i) => cabinet(-13.95, z, PI / 2, i % 3, i === 2 ? null : [1, 2, 0, 3, 1, 2][i])); for (const [x, i] of [[-12.4, 3], [-11.3, 1], [-10.2, 2]]) cabinet(x, 6.75, PI, i % 3, i);
  cabinet(-12.1, -.15, 0, 1, 2); cabinet(-11.1, -.15, 0, 0, 1);
  for (let i = 0; i < 3; i++) stool(-12.45, [.35, 4.0, 5.0][i], .45, '#6b3038'); S.box(-9.35, 0, .1, .5, 1.5, .5, '#8a8c8f').face(-9.35, .5, .355, .42, .6, 0, uv(M.poster2)); hold(-9.35, .1, .5, .5);
  for (const [z, c] of [[.9, M.neon], [3.3, M.neon2], [5.7, M.neon]]) S.quad([-13.6, 2.66, z - .03], [-9.2, 2.66, z - .03], [-9.2, 2.66, z + .03], [-13.6, 2.66, z + .03], '#fff', uv(c)); S.quad([-14.36, 2.2, 7], [-14.36, 2.2, -.4], [-14.36, 2.25, -.4], [-14.36, 2.25, 7], '#fff', uv(M.neon2)); face(-14.37, 1.85, 3.4, .5, .72, PI / 2, M.poster);
  // board game den
  for (const [x, z, yaw, w] of [[14.3, -3.3, -PI / 2, 6.4], [11.4, -7.1, 0, 5]]) { S.box(x, 0, z, yaw ? .3 : w, 2.2, yaw ? w : .3, '#5a4532'); const n = Math.round(w / 1.7); for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * w / n; face(x + (yaw ? -.155 : o), .1, z + (yaw ? o : .155), w / n - .06, 2.05, yaw, M.boxes); } hold(x, z, yaw ? .3 : w, yaw ? w : .3); }
  const desk = (x, z, w, d, h = .72, col = '#8a6846') => { S.box(x, h - .04, z, w, .04, d, col); for (const a of [-1, 1]) for (const b of [-1, 1]) S.box(x + a * (w / 2 - .06), 0, z + b * (d / 2 - .06), .055, h - .04, .055, '#4a3826'); hold(x, z, w, d); };
  const chair = (x, z, yaw, col = '#6d5138') => { S.box(x, .42, z, .4, .035, .4, col, yaw).box(x - sin(yaw) * .19, .62, z - cos(yaw) * .19, .4, .26, .025, col, yaw); for (const a of [-.17, .17]) for (const b of [-.17, .17]) S.tube(x + cos(yaw) * a + sin(yaw) * b, 0, z - sin(yaw) * a + cos(yaw) * b, .014, .014, b < 0 ? .86 : .42, '#3c332a', 5); };
  desk(10.6, -.55, 1.3, .8); chair(10.3, .15, PI); chair(10.9, .15, PI); chair(10.6, -1.3, 0); desk(12.3, -3.2, .8, .8); chair(12.3, -2.48, PI); chair(12.3, -3.92, 0); desk(10.3, -5.9, 1.2, .8); chair(10.0, -5.2, PI); chair(10.6, -5.2, PI);
  for (let i = 0; i < 9; i++) S.box(10.2 + (i % 3) * .28, .72, -.72 + (i / 3 | 0) * .16, .2, .008, .13, ['#b0493a', '#3d6d86', '#d0a03e', '#e0d8c4'][i % 4], i); for (let i = 0; i < 6; i++) S.tube(10.15 + i * .06, .72, -5.75 + (i % 3) * .07, .018, .018, .05, ['#b0493a', '#3d6d86', '#597d55'][i % 3], 8);
  for (const [x, z] of [[10.6, -.55], [12.3, -3.2], [10.3, -5.9]]) { S.tube(x, 1.72, z, .17, .06, .15, '#5a4a38', 14); S.bar([x, 1.87, z], [x, H1, z], .008, '#2b2926', 4); S.tube(x, 1.715, z, .15, .15, .006, '#fff', 14); const G = new T.SphereGeometry(.05, 8, 6); S.geo(G, '#fff', new T.Matrix4().makeTranslation(x, 1.74, z), uv(M.bulb)); G.dispose(); }
  // knitting workshop
  for (let i = 0; i < 4; i++) face(-3.3 + i * 2.2, .1, -17.36, 2.16, 1.9, 0, M.yarn); S.box(0, 2.0, -17.2, 8.7, .04, .4, '#6b5a48');
  const kz = -15.4; S.box(0, .62, kz, 1.7, .07, .5, '#6d7276').box(0, .69, kz, 1.62, .1, .3, '#9aa0a0'); for (const s of [1, -1]) { S.box(s * .78, 0, kz, .07, .62, .46, '#5b6165').box(s * .78, 0, kz, .1, .05, .6, '#5b6165'); const q = s > 0 ? [[.8, .79, kz + .17], [-.8, .79, kz + .17], [-.8, .88, kz + .02], [.8, .88, kz + .02]] : [[-.8, .79, kz - .17], [.8, .79, kz - .17], [.8, .88, kz - .02], [-.8, .88, kz - .02]]; S.quad(...(s > 0 ? [q[1], q[0], q[3], q[2]] : [q[1], q[0], q[3], q[2]]), '#b9bdbb'); } for (let i = 0; i < 60; i++) S.box(-.77 + i * .026, .845, kz + .055, .005, .012, .13, '#7d8380'); // needles
  for (const s of [1, -1]) S.box(s * .69, .885, kz + .02, .13, .012, .2, '#4f9a5e'); S.bar([-.7, .88, kz - .22], [-.7, 1.62, kz - .3], .012, '#5b6165', 5); S.bar([.7, .88, kz - .22], [.7, 1.62, kz - .3], .012, '#5b6165', 5); S.bar([-.7, 1.62, kz - .3], [.7, 1.62, kz - .3], .012, '#5b6165', 5); [['#a8433a', -.35], ['#e3d9c2', 0], ['#3f5f56', .35]].forEach(([c, x]) => S.tube(x, .7, kz - .42, .085, .035, .2, c, 12)); S.box(0, .66, kz - .42, 1.1, .035, .24, '#6d7276'); hold(0, kz - .1, 1.75, .85);
  desk(-3.2, -14.2, 1.1, 1.6, .74, '#a08a6a'); S.box(-3.2, .74, -14.5, .2, .06, .46, '#cdd0c8').box(-3.2, .8, -14.68, .13, .24, .12, '#cdd0c8').box(-3.2, .98, -14.5, .13, .09, .46, '#cdd0c8').tube(-3.2, .8, -14.31, .012, .012, .2, '#6d7276', 6); chair(-2.4, -14.4, -PI / 2);
  // sweaters on a rail
  const sweater = (x, z, y, yaw, i) => { const c = cos(yaw), s = sin(yaw), at = (a, h) => [x + c * a, y + h, z - s * a], cell = uv(M.fabric[i % 3]); for (const f of [1, -1]) { const q = (a, b, d, e) => f > 0 ? S.quad(at(...a), at(...b), at(...d), at(...e), '#fff', cell) : S.quad(at(...b), at(...a), at(...e), at(...d), '#e6e0d6', cell); q([-.23, 0], [.23, 0], [.25, .56], [-.25, .56]); q([-.4, .1], [-.27, .06], [-.2, .56], [-.27, .54]); q([.27, .06], [.4, .1], [.27, .54], [.2, .56]); } S.tube(x, y + .54, z, .085, .075, .05, ['#a8433a', '#3f5a50', '#3f4f6e'][i % 3], 10); };
  for (let i = 0; i < 6; i++) { sweater(3.9, -16.6 + i * .52, 1.0, -PI / 2 + .25, i); } S.bar([3.9, 1.64, -17], [3.9, 1.64, -13.6], .014, '#5b6165', 6); for (const z of [-17, -13.6]) S.tube(3.9, 0, z, .02, .02, 1.65, '#5b6165', 6); hold(3.9, -15.3, .5, 3.4); face(4.38, 1.1, -12.7, .6, .46, -PI / 2, M.note); face(-4.38, 1.1, -12.6, .7, 1.0, PI / 2, M.poster2); for (const x of [-2, 2]) S.quad([x - .6, 2.67, -14.6], [x + .6, 2.67, -14.6], [x + .6, 2.67, -14.45], [x - .6, 2.67, -14.45], '#fff', uv(M.lampW)); stool(.95, -14.15, .44); hold(.95, -14.15, .1, .1);

  // ---- the cloud: air cushions between white pipes, held by groups of three thin legs
  const base = (x, z) => 7.35 + .55 * sin(x * .32 + 1) * cos(z * .24) + .3 * cos(x * .2 - z * .33), NX = 5, NZ = 6, X0 = -11, Z0 = -14.2, CX = 22 / NX, CZ = 28.4 / NZ, V = [], I = [], VC = [];
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) for (const s of [1, -1]) { const b = V.length / 3, n = 6; for (let a = 0; a <= n; a++) for (let c = 0; c <= n; c++) { const u = a / n, w = c / n, x = X0 + (i + u) * CX, z = Z0 + (j + w) * CZ; V.push(x, base(x, z) + s * (s > 0 ? .95 : .4) * Math.pow(16 * u * (1 - u) * w * (1 - w), .62), z); const e = Math.pow(16 * u * (1 - u) * w * (1 - w), .5), k = 1 - .3 * e; VC.push(k * .97, k, min(1, k * 1.04)); } for (let a = 0; a < n; a++) for (let c = 0; c < n; c++) { const p = b + a * (n + 1) + c, q = p + n + 1; I.push(p, p + 1, q, q, p + 1, q + 1); } }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(V, 3)); G.setAttribute('color', new T.Float32BufferAttribute(VC, 3)); G.setIndex(I); G.computeVertexNormals();
  const film = new T.Mesh(G, new T.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, transparent: true, opacity: .5 - dark * .1, side: T.DoubleSide, roughness: .25, depthWrite: false, emissive: '#dfeaf2', emissiveIntensity: .32 * (1 - dark) + .05 })); film.name = 'haebangchon-cloud'; root.add(film);
  const pipe = '#e9ebe8'; for (let i = 0; i <= NX; i++) for (let j = 0; j <= NZ; j++) { const x = X0 + i * CX, z = Z0 + j * CZ, y = base(x, z); if (i < NX) S.bar([x, y, z], [x + CX, base(x + CX, z), z], .055, pipe, 7); if (j < NZ) S.bar([x, y, z], [x, base(x, z + CZ), z + CZ], .055, pipe, 7); }
  const LEG = []; for (const z of [-9.4, -4.9, -.2, 4.5, 9.2]) LEG.push([-8.05, z], [8.05, z]); LEG.push([-5.4, -8.6], [5.4, -8.6], [-5.4, 8.6], [5.4, 8.6], [-3.4, -11.2], [3.4, -11.2]);
  for (const [x, z] of LEG) { for (let k = 0; k < 3; k++) { const a = k * 2.094 + x, tx = max(-10.5, min(10.5, x + cos(a) * .85 - Math.sign(x) * .3)), tz = z + sin(a) * 1.1; S.bar([x + cos(a) * .1, 0, z + sin(a) * .1], [tx, base(tx, tz) - .02, tz], .04, pipe, 8); } S.tube(x, 0, z, .2, .2, .03, '#a9acaa', 12); hold(x, z, .1, .1); }

  const mesh = S.mesh(mat, 'haebangchon-market'); mesh.castShadow = mesh.receiveShadow = false;
  { // soft dark at the foot of walls, under eaves and in the corners of the rooms
    const p = mesh.geometry.attributes.position, n = mesh.geometry.attributes.normal, c = mesh.geometry.attributes.color, sm = (a, b, x) => { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ny = n.getY(i); let f = 1; const lane = abs(x) < OX + .1 && abs(z) < OZ + .1;
      if (y < 7) { if (lane) { const d = min(abs(abs(x) - OX), abs(abs(z) - OZ), abs(x) < IX && abs(z) < IZ + .2 ? 0 : 9, max(abs(x) - IX, abs(z) - IZ, 0)); f = ny > .9 && y < .1 ? .66 + .34 * sm(0, 1.3, d) : ny < -.5 && y > .5 ? .6 : (.72 + .28 * sm(0, 1.1, y)) * (y > 2 && y < 2.75 ? .86 : 1); if (y > 3 && y < 5.5) f *= 1.04; }
        else { f = .62; for (const r of Object.values(ROOMS)) if (x > r.x0 - .05 && x < r.x1 + .05 && z > r.z0 - .05 && z < r.z1 + .05) { const d = min(x - r.x0, r.x1 - x, z - r.z0, r.z1 - z); f = ny > .9 && y < .1 ? .62 + .38 * sm(0, 1.3, d) : .7 + .3 * sm(0, .9, y) * (1 - .3 * sm(2.1, 2.7, y)); } } }
      c.setXYZ(i, c.getX(i) * f, c.getY(i) * f, c.getZ(i) * f);
    }
  }
  root.add(mesh);

  // ---- things that move
  const game = arcade(K.tr, st.save.arcade || 0), tex = new T.CanvasTexture(game.canvas); tex.colorSpace = T.SRGBColorSpace; tex.magFilter = T.NearestFilter;
  const scr = new T.Mesh(new T.PlaneGeometry(.56, .42), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.set(-13.95 + .062, 1.2, 2.75); scr.rotation.set(0, PI / 2, 0); scr.rotateX(-.308); root.add(scr);
  const kn = { g: null, tex: null, mesh: new T.Mesh(new T.PlaneGeometry(.96, .62), new T.MeshStandardMaterial({ color: '#ffffff', roughness: .95, side: T.DoubleSide, transparent: true, alphaTest: .4 })) }; kn.mesh.position.set(0, .3, kz + .27); kn.mesh.visible = false; root.add(kn.mesh);
  const CS = shapes(T); CS.box(0, .89, .02, .2, .07, .36, '#4c5a60').box(0, .96, .02, .12, .05, .2, '#c9ccc6').bar([-.09, .97, .16], [.09, .97, .16], .016, '#2c2f31', 6).box(0, .9, -.13, .04, .22, .03, '#8d9296').tube(.05, .96, -.05, .022, .022, .05, '#b0483a', 8); const carr = CS.mesh(null, 'haebangchon-carriage'); carr.castShadow = false; carr.position.set(-.6, 0, kz); root.add(carr);
  const tw = tower(T, new T.MeshStandardMaterial({ color: '#ffffff', roughness: .8 })); tw.mesh.position.set(12.3, .72, -3.2); root.add(tw.mesh);

  // ---- people
  const P = [], man = (o) => (P.push(o), o);
  const a1 = man({ x: -3.72, z: 9.15, yaw: PI / 2, mode: 'sit', seatHeight: .43, age: [22, 40] }), a2 = man({ x: -2.48, z: 9.15, yaw: -PI / 2, mode: 'sit', seatHeight: .43, age: [22, 40] }), barista = man({ x: .35, z: 8.6, yaw: 0, duty: true, age: [24, 45] });
  const kid = man({ x: -13.02, z: 5.0, yaw: -PI / 2, age: [9, 16] }), kid2 = man({ x: -12.95, z: .35, yaw: -PI / 2, age: [14, 25] }); const friend = man({ x: 12.3, z: -3.92, yaw: 0, mode: 'sit', seatHeight: .43, age: [20, 34] }), d1 = man({ x: 10.3, z: .15, yaw: PI, mode: 'sit', seatHeight: .43, age: [18, 34] }), d2 = man({ x: 10.6, z: -1.3, yaw: 0, mode: 'sit', seatHeight: .43, age: [18, 34] });
  const master = man({ x: -1.35, z: -14.6, yaw: 2.3, duty: true, age: [62, 80] }), old = man({ x: -7.6, z: -2.9, yaw: PI / 2, mode: 'sit', seatHeight: .4, age: [66, 85] });
  const walk = []; for (let i = 0; i < (low ? 3 : 6); i++) walk.push(man({ x: 0, z: 0, yaw: 0, mode: 'walk', s: i * 11.4 + 3, v: .75 + (i * 37 % 10) / 28, dir: i % 2 ? 1 : -1, off: (i % 3 - 1) * .55, coat: 1, age: [18, 62] }));
  if (!low) man({ x: 7.45, z: 4.02, yaw: PI, mode: 'sit', seatHeight: .43, age: [20, 45] }), man({ x: 6.2, z: -9.3, yaw: 2.2, coat: 1, age: [20, 40] }), man({ x: 6.9, z: -10.0, yaw: -.9, coat: 1, age: [20, 40] });
  const Lx = 2 * WALK[0], Lz = 2 * WALK[1], per = 2 * (Lx + Lz);
  const onRing = (s, off, o) => { s = (s % per + per) % per; const a = WALK[0] + off, b = WALK[1] + off; if (s < Lx) { o.x = -a + 2 * a * s / Lx; o.z = b; o.h = PI / 2; } else if (s < Lx + Lz) { o.x = a; o.z = b - 2 * b * (s - Lx) / Lz; o.h = PI; } else if (s < 2 * Lx + Lz) { o.x = a - 2 * a * (s - Lx - Lz) / Lx; o.z = -b; o.h = -PI / 2; } else { o.x = -a; o.z = -b + 2 * b * (s - 2 * Lx - Lz) / Lz; o.h = 0; } };
  const stroll = (dt, at) => { for (const w of walk) { onRing(w.s + w.dir * .8, w.off, w); const near = hypot(w.x - at.x, w.z - at.z) < .95; if (!near) w.s += w.v * w.dir * dt; onRing(w.s, w.off, w); const h = w.h + (w.dir < 0 ? PI : 0); w.yaw += atan2(sin(h - w.yaw), cos(h - w.yaw)) * min(1, dt * 5); w.mode = near ? 'stand' : 'walk'; } }; stroll(0, { x: 0, z: 99 });

  const FREE = [[-OX + .3, OX - .3, -OZ + .3, OZ - .3], [-1.38, 1.38, OZ - 1, 16.3]]; for (const r of Object.values(ROOMS)) FREE.push([r.x0 + .3, r.x1 - .3, r.z0 + .3, r.z1 - .3]); FREE.push([-OX - .7, -OX + .7, 2.5, 4.1], [OX - .7, OX + .7, -4.1, -2.5], [-.8, .8, -OZ - .7, -OZ + .7]);
  const hit = (x, z) => { let ok = false; for (const f of FREE) if (x > f[0] && x < f[1] && z > f[2] && z < f[3]) { ok = true; break; } if (!ok || abs(x) < IX + .3 && abs(z) < IZ + .3) return true; for (const o of obst) if (x > o[0] && x < o[1] && z > o[2] && z < o[3]) return true; return false; };
  const block = (x, y, z) => { if (abs(x) < OX - .1 && abs(z) < OZ - .1) return abs(x) < IX + .1 && abs(z) < IZ + .1 || y > 6.4; if (abs(x) < 1.55 && z > 0 && z < 16.8) return y > 2.85; for (const r of Object.values(ROOMS)) if (x > r.x0 + .1 && x < r.x1 - .1 && z > r.z0 + .1 && z < r.z1 - .1) return y > 2.55; return !(y < 2.1 && (abs(z - 3.3) < 1 && x < 0 || abs(z + 3.3) < 1 && x > 0 || abs(x) < 1 && z < 0)); };
  const pl = (c, k, d, x, y, z) => { const l = new T.PointLight(c, k, d, 1.6); l.position.set(x, y, z); return l; };
  const dim = 1 - dark;
  return { group: root, start: { x: 0, z: 15.4, yaw: PI }, hit, block, back: dark > .6 ? '#1a2234' : dark > .2 ? '#8d7f93' : '#a9c4d8', sky: [dark > .5 ? '#c8cfe4' : '#f6f8fc', '#a8937c', 2.9 + dim * 2], lights: [pl('#c98ad8', 7, 9, -11.4, 1.9, 3.2), pl('#ffd9a4', 6, 10, 11.4, 1.9, -3.2), pl('#ffe9cc', 6, 10, 0, 1.9, -13.9)], people: P, camMax: 3.6,
    parts: { game, tex, kn, carr, tw, scr, who: { barista, master, friend, kid, old, a1, a2 }, stroll, sheets, triangles: S.triangles + I.length / 3 }, dispose() { game.stop(); kn.tex?.dispose(); tex.dispose(); } };
}

export async function enter(K, save, keep) {
  const g = K.g, st = { save }; let H = null, end = null, off = null, says = []; // says: who has a bubble now
  const tell = (q, t, s = 6) => { if (!q || !H) return; const A = says.find(a => a.q === q) || (says.push({ q }), says.at(-1)); A.x = H.origin.x + q.x; A.y = H.origin.y; A.z = H.origin.z + q.z; A.height = q.mode === 'sit' ? 1.22 : 1.72; speak(A, K.tr(t), s); };
  const quiet = () => { off?.(); off = null; end = null; if (H) { H.shot = null; H.hidePlayer = false; } };
  let W, step = null, talkT = 14, told = 0;
  const plan0 = o => (T, e) => { const p = build(T, e, K, st); W = p.parts; p.near = near; p.tick = tick; return p; };

  // ---- arcade
  async function playArcade() {
    if (!save.coin) { save.coin = 1; keep(); tell(W.who.kid, '첫 판은 제 동전으로 해 보세요!', 5); } else if (!await K.pay(500)) return; if (!H || H.posed) return; const G = W.game; K.cue('card_pay', .3); G.start();
    H.pose({ x: -13.12, z: 2.75, yaw: -PI / 2 }, { doing: 'gamepad', stop: '게임 그만하기', onEnd: () => { const s = G.score; G.stop(); quiet(); step = null; if (s > (save.arcade || 0)) { save.arcade = s; keep(); G.best = s; } } });
    H.shot = [[-13.2, 1.44, 2.75], [-13.88, 1.2, 2.75], 40]; H.hidePlayer = true; K.toast('스페이스나 화면을 눌러 뛰어요. 연탄 네 장을 모아 집에 배달!');
    off = taps(g, () => { if (G.over) { if (performance.now() - overT > 900) { K.pay(500).then(ok => { if (ok && H?.posed) { K.cue('card_pay', .3); G.start(); } }); overT = 1e12; } } else G.tap(); }); let overT = 0;
    step = () => { const e = G.ev; G.ev = ''; if (!e) return; K.cue({ jump: 'step_land', coal: 'note', home: 'ripple_chime', hit: 'hit_prop_1', over: 'race_beep' }[e], .35); if (e === 'over') { overT = performance.now(); if (G.score > (save.arcade || 0)) { save.arcade = G.score; G.best = G.score; keep(); } if (G.score >= 40) { K.reward('arcade', 30, { fx: 'leisure', icon: '🕹️' }); tell(W.who.kid, G.score > 250 ? '우와, 진짜 잘한다!' : '오, 제법인데요?', 4); } else tell(W.who.kid, '고양이가 제일 어려워요', 4); } };
  }
  // ---- knitting
  const STORY = ['칠팔십년대엔 이 골목이 온통 요코 소리였지', '한 집 건너 한 집이 스웨터를 짰어. 수출도 많이 했고', '끝까지 밀고, 탁 돌리고. 박자가 전부야', '이제 몇 집 안 남았지만 난 이 소리가 좋아'];
  function knit() {
    const n = save.knit || 0, k = knitting(n), kn = W.kn; kn.tex?.dispose(); kn.tex = new K.THREE.CanvasTexture(k.canvas); kn.tex.colorSpace = K.THREE.SRGBColorSpace; kn.mesh.material.map = kn.tex; kn.mesh.material.needsUpdate = true; kn.mesh.visible = true;
    H.pose({ x: 0, z: -14.72, yaw: PI }, { doing: 'counter', stop: '손 떼기', onEnd: () => { quiet(); step = null; } }); H.shot = [[.62, 1.5, -13.75], [-.05, .62, -15.4], 50]; H.hidePlayer = true; tell(W.who.master, '손잡이가 초록 칸에 닿으면 스페이스나 화면을 눌러 돌려요', 7); let line = 0, fin = 0;
    const put = () => { kn.tex.needsUpdate = true; }, react = r => { put(); K.cue(r === 'ok' ? 'switch' : 'hit_prop_2', r === 'ok' ? .4 : .22); if (r !== 'ok') tell(W.who.master, '코 빠졌다! 끝까지 밀어요', 3); else if (k.rows % 4 === 0) tell(W.who.master, STORY[line++ % 4], 6); };
    off = taps(g, () => { const r = k.tap(); if (r) react(r); });
    step = dt => { const r = k.tick(dt); if (r) react(r); W.carr.position.x = k.x * .62; const h = max(1, k.rows) / ROWS; kn.mesh.visible = k.rows > 0; kn.mesh.position.y = .62 - .31 + (1 - h) * .5;
      if (k.done && !fin) { fin = 1; setTimeout(async () => { if (H?.closed || step == null) return; H.stand(); const fine = k.good >= ROWS * .75, w = fine ? 6000 : 3000; save.knit = n + 1; keep(); tell(W.who.master, fine ? '곱게 짰네! 품삯이야, 받아요' : '처음엔 다 그래. 그래도 품삯은 줘야지', 6); await K.reward('knit', 40, { won: w, fx: 'leisure', icon: '🧶' }); K.cue('card_pay', .4); K.say('{k}줄 가운데 {n}줄을 곱게 짜고 {w}원을 받았어요', { k: ROWS, n: k.good, w: w.toLocaleString() }); }, 1300); } };
  }
  // ---- the tower
  function towerGame() {
    const t = W.tw; t.reset(); let turn = 'me', wait = 0, over = 0, wins = 0; H.pose({ x: 12.3, z: -2.48, y: 0, yaw: PI }, { seat: .43, doing: 'table', stop: '그만 일어나기', onEnd: () => { quiet(); step = null; } }); H.shot = [[12.75, 1.42, -2.35], [12.3, 1.0, -3.3], 48]; H.hidePlayer = true; tell(W.who.friend, '탑이 가만히 설 때 빼는 거예요. 먼저 하세요!', 6);
    off = taps(g, () => { if (turn !== 'me' || t.busy || over) return; const ok = t.steady; t.pull(ok); K.cue(ok ? 'step_indoor_1' : 'hit_prop_1', .4); if (ok) { turn = 'you'; wait = 2.6; wins++; } else { over = 1; wait = 2.4; tell(W.who.friend, '아이고, 무너졌다! 한 판 더요?', 5); } });
    step = dt => { if (t.busy) return; if (over && (wait -= dt) < 0) { const won = over === 2; over = 3; H.stand(); if (won || wins >= 4) K.reward('tower', 30, { fx: 'leisure', icon: '🧱' }); K.say(won ? '이겼어요! 막대 {n}개를 뺐어요' : '막대 {n}개를 빼고 무너뜨렸어요', { n: wins }); return; }
      if (turn === 'you' && !over && (wait -= dt) < 0) { const bad = random() < .04 + t.pulls * .035; t.pull(!bad); K.cue(bad ? 'hit_prop_1' : 'step_indoor_2', .4); if (bad) { over = 2; wait = 2.4; tell(W.who.friend, '앗, 제가 졌네요!', 5); } else { turn = 'me'; if (random() < .5) tell(W.who.friend, ['떨린다, 떨려', '이제 진짜 조심해야 해요', '손이 덜덜'][random() * 3 | 0], 3); } } };
  }
  // ---- cafe and stools
  async function tea() { if (!await K.pay(4500)) return; tell(W.who.barista, '유자차 나왔습니다. 바깥 자리가 좋아요', 5); K.cue('card_pay', .3); H.pose({ x: 2.28, z: 9.25, yaw: PI / 2 }, { seat: .43, doing: 'sip', stop: '일어나기', onEnd: () => {} }); setTimeout(() => { if (H?.posed) K.reward('tea', 20, { fx: 'eat', icon: '🍵' }); }, 5000); }
  const OLD = ['저 지붕이 구름 같지? 비 오면 소리가 참 좋아', '옛날엔 석면 지붕이라 낮에도 캄캄했어', '여긴 피란민들이 판잣집 짓고 시작한 동네야', '젊은 사람들이 와서 골목이 다시 환해졌지'];
  function sitOld() { H.pose({ x: -7.6, z: -2.2, yaw: PI / 2 }, { seat: .4, stop: '일어나기' }); tell(W.who.old, OLD[told++ % 4], 7); setTimeout(() => { if (H?.posed) { tell(W.who.old, OLD[told++ % 4], 7); K.reward('old', 20, { fx: 'talk', icon: '🪑' }); } }, 7500); }

  const Q = [{ x: -13.0, z: 2.75, r: 1.5, icon: '🕹️', label: '오락하기 (500원)', run: playArcade }, { x: 0, z: -14.6, r: 1.7, icon: '🧶', label: '편직기 돌려 보기', run: knit }, { x: 12.3, z: -2.4, r: 1.6, icon: '🧱', label: '나무 막대 탑 쌓기 한 판', run: towerGame }, { x: .2, z: 9.1, r: 1.3, icon: '🍵', label: '유자차 마시기 (4,500원)', run: tea }, { x: -7.4, z: -2.3, r: 1.5, icon: '🪑', label: '어르신 옆에 앉기', run: sitOld }];
  function near(p, out) { for (const q of Q) H?.offer(out, q); }
  function tick(dt, at) {
    if (!H) return; W.stroll(dt, at); step?.(dt); if (H.posed == null && step) { step = null; quiet(); }
    if (hypot(at.x + 13.5, at.z - 2.75) < 9 && W.game.tick(dt)) W.tex.needsUpdate = true; if (W.tw.busy || W.tw.fallen || hypot(at.x - 12.3, at.z + 3.2) < 3) W.tw.tick(dt);
    if ((talkT -= dt) < 0 && !H.posed) { talkT = 18 + random() * 14; const w = [[W.who.kid, '저기요, 동전 좀 바꿔 주실래요?'], [W.who.master, '스웨터 한번 짜 볼래요?'], [W.who.a1, '여기 옛날 간판이 그대로 있네'], [W.who.barista, '따뜻한 유자차 있어요']][random() * 4 | 0]; if (hypot(w[0].x - at.x, w[0].z - at.z) < 7) tell(w[0], w[1], 4); }
    for (const A of says) bubble(A, dt);
  }
  H = await openHall(K, { name: '신흥시장', build: (T, e) => plan0()(T, e), onEnter: h => { H = h; K.toast('구름 지붕 아래 신흥시장이에요. 오락실, 편직 공방, 보드게임 다락방이 있어요'); K.reward('market', 20); }, onExit: () => { off?.(); off = null; for (const A of says) A.el?.remove(); says = []; H = null; } });
  if (H) K.market = { H, get W() { return W; } }; return H;
}
