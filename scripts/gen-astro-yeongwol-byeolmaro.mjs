// Byeolmaro observatory on the summit ridge of Bongnaesan: a low planetarium dome, a block with a cafe deck, a rolling
// roof observation room, a glass prow over the valley and the round tower with the large dome. Plan measured on
// satellite pictures. Evidence and estimates: contributions/assets/astro-yeongwol-byeolmaro.json.
// Model +Z faces the valley and the town below, -Z the summit and the approach road.
import { mix, range, Site } from './gen-taebaek-kit.mjs';

const s = new Site('astro-yeongwol-byeolmaro', { seed: 799, emissive: [.8, .66, .42] });
const C = { wall: '#d3d2cb', wall2: '#bdbcb4', base: '#8b867b', glass: '#21323c', glass2: '#3b5663', frame: '#e6e8e8', dark: '#2f3437', dome: '#c3c9cd', dome2: '#aab2b7', seam: '#8f989d', roof: '#6d7274', steel: '#a4abae', wood: '#7c5b41', granite: '#9a948a' };
const H = 3.6, DECK = H * 3;
function wall(x0, x1, y0, y1, { w = 2.3, h = 1.8, color = C.wall } = {}) {
  s.face([[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], C.base);
  const n = Math.max(1, Math.round((x1 - x0) / w)), r = Math.max(1, Math.round((y1 - y0) / h)), a = (x1 - x0) / n, b = (y1 - y0) / r;
  for (let i = 0; i < n; i++) for (let j = 0; j < r; j++) { const p = x0 + i * a + .02, q = y0 + j * b + .02; s.face([[p, q, .04], [p + a - .04, q, .04], [p + a - .04, q + b - .04, .04], [p, q + b - .04, .04]], color, { vary: .04 }); }
}
function windows(x0, x1, y0, y1, n, { light = .25 } = {}) {
  s.face([[x0 - .1, y0 - .1, .07], [x1 + .1, y0 - .1, .07], [x1 + .1, y1 + .1, .07], [x0 - .1, y1 + .1, .07]], C.frame);
  s.box((x0 + x1) / 2, y0 - .18, .16, x1 - x0 + .4, y0 - .06, .22, C.frame);
  for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n + .05, b = x0 + (x1 - x0) * (i + 1) / n - .05, g = s.rng() < light; for (const [p, q] of [[y0, y0 + (y1 - y0) * .66 - .04], [y0 + (y1 - y0) * .66 + .04, y1]]) s.face([[a, p, .1], [b, p, .1], [b, q, .1], [a, q, .1]], g ? '#e8cf9c' : mix(C.glass, C.glass2, s.rng()), { glow: g, shade: [.8, .8, 1.2, 1.2] }); }
}
function rail(path, y) { for (let i = 0; i + 1 < path.length; i++) { const [p, q] = [path[i], path[i + 1]], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 1.5)); for (const h of [.35, .7, 1.12]) s.bar([p[0], y + h, p[1]], [q[0], y + h, q[1]], h > 1 ? .07 : .03, h > 1 ? .06 : .03, C.steel); for (let k = 0; k <= n; k++) s.box(p[0] + (q[0] - p[0]) * k / n, y, p[1] + (q[1] - p[1]) * k / n, .06, y + 1.1, .06, C.steel, { top: false }); } }
C.beige = '#d6cbb0'; C.beige2 = '#c4b898'; C.turf = '#50685a'; C.teal = '#3f8580'; C.teal2 = '#6fb0aa';
const W0 = -20, MID = -1.8, E0 = 14.5, ZB = -6.4, ZF = 7.2;
// Buried base down the slope, then the clad block of the cafe and the observation room.
s.box((W0 + E0) / 2, -11, (ZB + ZF) / 2, E0 - W0, -.02, ZF - ZB, C.base, { lo: .5 });
s.at(0, 0, ZF, 0, () => {
  wall(W0, E0, 0, DECK + .3);
  for (const f of [1, 2]) { windows(W0 + 1.4, -5.2, f * H + .7, f * H + 2.9, 9, { light: f === 2 ? .45 : .2 }); windows(7.2, E0 - 1.2, f * H + .7, f * H + 2.9, 4); }
  windows(-9, -4.8, .7, 2.7, 3); windows(7.2, E0 - 1.2, .7, 2.7, 4);
  for (const f of [1, 2]) s.box((W0 + E0) / 2, f * H - .2, .12, E0 - W0, f * H + .06, .24, C.wall2, { bottom: true });
});
s.at(0, 0, ZB, Math.PI, () => { wall(-E0, -W0, 0, DECK + .3); for (const f of [1, 2]) windows(-E0 + 1.5, 1, f * H + .8, f * H + 2.6, 8, { light: .15 }); windows(5, 18, 2 * H + 1.8, 2 * H + 2.9, 7, { light: .3 }); });
s.at(W0, 0, (ZB + ZF) / 2, -Math.PI / 2, () => wall(-6.8, 6.8, H, DECK + .3));
s.at(E0, 0, (ZB + ZF) / 2, Math.PI / 2, () => wall(-6.8, 6.8, 0, DECK + .3));
// Cafe deck: green floor with pale joints, glass railing on slim posts, tables.
s.box((W0 + MID) / 2, DECK - .1, (ZB + ZF) / 2, MID - W0, DECK + .02, ZF - ZB, C.turf);
for (const x of [-15.5, -11, -6.5]) s.box(x, DECK, .4, .08, DECK + .035, ZF - ZB - .4, '#7f9688');
s.box(-4.6, DECK, .2, .8, DECK + .5, 12, C.frame);
const G = [[MID, ZF - .25], [W0 + .25, ZF - .25], [W0 + .25, ZB + .25], [MID, ZB + .25]];
for (let i = 0; i < 3; i++) { const [p, q] = [G[i], G[i + 1]], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(L / 2.2); s.bar([p[0], DECK + 1.2, p[1]], [q[0], DECK + 1.2, q[1]], .07, .05, C.steel); for (let k = 0; k <= n; k++) { const t = k / n; s.box(p[0] + (q[0] - p[0]) * t, DECK, p[1] + (q[1] - p[1]) * t, .07, DECK + 1.2, .07, C.dark, { top: false }); } s.bar([p[0], DECK + .35, p[1]], [q[0], DECK + .35, q[1]], .03, .03, C.steel); }
for (const [x, z] of [[-17, 4.6], [-13.2, 4.6], [-9.2, 4.6], [-17, .6], [-13.2, .6]]) { s.box(x, DECK + .7, z, 1.8, DECK + .77, .9, '#4b352b', { bottom: true }); s.turn(x, z, [[DECK, .3], [DECK + .06, .06], [DECK + .7, .06]], C.steel, { sides: 5, cap: false }); for (const k of [-1, 1]) { s.box(x, DECK + .42, z + k * .9, .5, DECK + .46, .45, C.steel, { bottom: true }); s.box(x, DECK + .46, z + k * 1.12, .5, DECK + .9, .04, C.steel); } }
// Observation room: side walls, telescopes under the open sky, the arched beige roof rolled back in two shells to the north.
{
  const x0 = MID, x1 = 10.6, zb = -8, zf = 7.3, y = DECK, top = y + 1.5;
  s.box((x0 + x1) / 2, y - 3, zb + .8, x1 - x0, y + .02, 1.6, C.base, { bottom: true });
  s.box((x0 + x1) / 2, y - .1, (zb + zf) / 2, x1 - x0, y + .03, zf - zb, '#8b938d');
  for (const x of [x0, x1]) s.box(x, y, (zb + zf) / 2, .3, top, zf - zb, C.wall, { hi: 1 }); s.box((x0 + x1) / 2, y, zf, x1 - x0, y + 1.1, .3, C.steel);
  s.box((x0 + x1) / 2, y, zb, x1 - x0, y + 3, .3, C.wall);
  const shell = (za, zc, lift, n) => { const w = (x1 - x0) / 2 + .35 + lift, cx = (x0 + x1) / 2, P = t => [cx - w + 2 * w * t, top + lift + 2.1 * (1 - (2 * t - 1) ** 2) ** .8]; for (let i = 0; i < 8; i++) { const [a, ya] = P(i / 8), [b, yb] = P((i + 1) / 8); range(n, k => { const c = za + (zc - za) * k / n, d = za + (zc - za) * (k + 1) / n; s.face([[a, ya, d], [b, yb, d], [b, yb, c], [a, ya, c]], k % 2 ? C.beige : C.beige2, { vary: .04 }); }); s.face([[a, ya - .4, zc], [b, yb - .4, zc], [b, yb, zc], [a, ya, zc]], C.beige); s.face([[a, ya - .1, zc - .02], [a, ya - .1, za], [b, yb - .1, za], [b, yb - .1, zc - .02]], C.dark); } };
  shell(-8.2, -1.6, 0, 4); shell(-8, .6, .28, 4);
  const back = range(9, i => { const t = i / 8, w = (x1 - x0) / 2 + .35; return [(x0 + x1) / 2 + w - 2 * w * t, top + 2.1 * (1 - (2 * t - 1) ** 2) ** .8, -8.2]; }); s.face([...back].reverse(), C.wall2); s.face(back, C.wall2);
  for (const [x, z, r] of [[1.2, 3.8, .16], [4.4, 4.6, .2], [7.8, 3.6, .14], [2.8, 1.8, .13], [6.4, 1.6, .13]]) { s.turn(x, z, [[y, .24], [y + 1, .17]], C.dome, { sides: 7 }); s.bar([x - .45, y + 1, z + .1], [x + .55, y + 2, z - .25], r * 2, r * 2, '#efece2', { ends: true }); s.bar([x - .3, y + 1.15, z], [x - .55, y + .9, z + .05], .14, .14, C.dark, { ends: true }); }
}
// Glass prow: teal panes on a pointed plan that leans out over the slope.
{
  const P = [[-3.8, ZF], [-3.6, 13.4], [1.8, 13.8], [6, 8.6], [6, ZF]], y1 = DECK + .9, y0 = -7;
  P.slice(0, 4).forEach((p, i) => { const q = P[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 1.8)); for (let k = 0; k < n; k++) { const at = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], a = at(k / n), b = at((k + 1) / n); s.face([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], 0, b[1]], [a[0], 0, a[1]]], C.base, { shade: [.5, .5, .9, .9] }); range(6, j => { const u = y1 * j / 6, v = y1 * (j + 1) / 6, g = s.rng() < .18; s.face([[a[0], u, a[1]], [b[0], u, b[1]], [b[0], v, b[1]], [a[0], v, a[1]]], g ? '#dcd2a4' : mix(C.teal, C.teal2, s.rng() * .6), { glow: g, shade: [.8, .8, 1.15, 1.15] }); }); s.bar([a[0], 0, a[1]], [a[0], y1, a[1]], .12, .12, C.frame); } for (let j = 0; j <= 6; j += 2) s.bar([p[0], y1 * j / 6, p[1]], [q[0], y1 * j / 6, q[1]], .14, .14, C.frame); });
  // Glass roof rising to a point between the deck and the observation room.
  const apex = [-1.9, DECK + 2.6, -2.6], R = [[-3.8, ZF - 5], ...P.slice(0, 4)].map(p => [p[0], y1, p[1]]); for (let i = 0; i + 1 < R.length; i++) s.face([apex, R[i], R[i + 1]], mix(C.teal, '#17332f', .25 + .1 * (i % 2)));
  for (const r of R) s.bar(apex, r, .1, .1, C.frame);
}
// Round tower at the east end with the large silver dome.
const TX = 19.1, TZ = .2, TR = 5.4, ty = DECK + 1.2, seg = 24;
s.turn(TX, TZ, [[-12, TR], [0, TR]], C.base, { sides: seg, cap: false, shade: [.5, .9] });
range(seg, i => { const a = i / seg * Math.PI * 2, b = (i + 1) / seg * Math.PI * 2, P = (t, r, y) => [TX + Math.sin(t) * r, y, TZ + Math.cos(t) * r], Y = [0, H, 2 * H, 3 * H, ty];
  for (let j = 0; j < 4; j++) { s.face([P(a, TR, Y[j]), P(b, TR, Y[j]), P(b, TR, Y[j + 1]), P(a, TR, Y[j + 1])], C.wall, { vary: .03 }); if (j && j < 3 && i % 3 && i < 15) { const g = s.rng() < .2, k = (b - a) * .1, l = Y[j] + .8; s.face([P(a + k, TR + .06, l), P(b - k, TR + .06, l), P(b - k, TR + .06, l + 2), P(a + k, TR + .06, l + 2)], g ? '#e8cf9c' : mix(C.glass, C.glass2, s.rng()), { glow: g, shade: [.8, .8, 1.2, 1.2] }); } } });
for (const y of [H, 2 * H, 3 * H]) s.turn(TX, TZ, [[y - .2, TR + .14], [y + .04, TR + .14]], C.wall2, { sides: seg, cap: false });
s.turn(TX, TZ, [[ty - .1, TR], [ty - .1, TR + .7], [ty + .15, TR + .7], [ty + .15, TR - .3]], C.frame, { sides: seg, cap: false, flat: true });
function dome(x, z, y0, r, h, rows, ribs, c = [C.dome, C.dome2]) {
  const D = (a, e, k = 0) => [x + Math.sin(a) * Math.cos(e) * (r + k), y0 + Math.sin(e) * (h + k), z + Math.cos(a) * Math.cos(e) * (r + k)];
  for (let i = 0; i < ribs; i++) for (let j = 0; j < rows; j++) { const a = i / ribs * Math.PI * 2, b = (i + 1) / ribs * Math.PI * 2, e = j / rows * Math.PI / 2, f = (j + 1) / rows * Math.PI / 2; s.face(j < rows - 1 ? [D(a, e), D(b, e), D(b, f), D(a, f)] : [D(a, e), D(b, e), D(a, f)], c[i % 2], { vary: .04 }); if (i % 2 === 0 && j < rows - 1) s.bar(D(a, e, .02), D(a, f, .02), .06, .06, C.seam); }
  return D;
}
{
  const DR = 5.3, y = ty + .9, slot = .5, D = dome(TX, TZ, y, DR, DR, 6, seg);
  s.turn(TX, TZ, [[ty + .1, DR - .1], [y, DR]], C.steel, { sides: seg, cap: false });
  const q = (o, t, k) => { const c = D(slot, t, k); return [c[0] + Math.cos(slot) * o, c[1], c[2] - Math.sin(slot) * o]; };
  for (let j = 0; j < 8; j++) { const e = .1 + j * .185, f = e + .185; s.face([q(-.85, e, .12), q(.85, e, .12), q(.85, f, .12), q(-.85, f, .12)], C.frame, { vary: .03 }); for (const o of [-.92, .92]) s.bar(q(o, e, .16), q(o, f, .16), .16, .2, C.seam); }
}
// Entrance on the north side of the tower: glazed doors, white canopy on posts, steps to the road.
s.at(21.4, 0, -5.2, Math.PI, () => {
  s.box(0, -3.5, 3.2, 8, 1, 6.4, C.granite, { lo: .6 }); range(4, i => s.box(0, -2, 6.4 + .2 + i * .4, 8, .8 - i * .2, .42, C.granite)); s.at(0, 1, 0, 0, () => windows(-3, 3, .1, 2.8, 5, { light: .7 }));
  s.box(0, 1, -.6, 6.6, 4.9, 1.2, C.wall2); s.box(0, 4.7, 2.8, 7.4, 5.05, 5.6, C.frame, { bottom: true }); for (const x of [-3.2, 3.2]) s.box(x, 1, 5, .35, 4.7, .35, C.frame);
  s.box(0, 4.6, 2.2, .6, 4.66, .6, '#ffe9bd', { glow: true, bottom: true });
});
// Low planetarium dome at the west end and the flat link to the main block.
s.turn(-30.8, .4, [[1, 5.4], [8.5, 5.4]], C.wall, { sides: 28, cap: false, shade: [.6, 1] }); s.turn(-30.8, .4, [[8.5, 5.7], [8.75, 5.7], [8.75, 5]], C.frame, { sides: 28, cap: false });
dome(-30.8, .4, 8.7, 5.25, 2.7, 5, 28);
s.box(-23.2, 0, 1, 6.6, 9.6, 8, C.wall, { lo: .6 }); s.box(-23.2, 9.6, 1, 6.8, 9.8, 8.2, '#b5a98e');
// Low red shielded path lights.
for (const [x, z, y] of [[26, -8.6, 0], [16.4, -8.6, 1.6], [-22, -9, 9]]) { s.box(x, y - .6, z, .16, y + .7, .16, C.dark); s.box(x, y + .55, z, .19, y + .64, .19, '#ff7a4a', { glow: true }); }
await s.save();
