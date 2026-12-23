// Byeongbangchi skywalk: a U shaped glass walk on a white tubular truss, held out from a cliff top deck with frosted
// glass wind walls, dark pergolas, a lookout stair, the zip line launch and the ticket row.
// Evidence and estimates: contributions/assets/sky-jeongseon-byeongbangchi.json. Model +Z looks out over the river bend.
import { range, Site } from './gen-taebaek-kit.mjs';
import { write } from './regional-landmarks/gangwon/hangul-strokes.mjs';

const s = new Site('sky-jeongseon-byeongbangchi', { seed: 583 }), RY = -1.247, F = 1.6;
const C = { white: '#e6e9e8', dark: '#3b3f42', dark2: '#4c5154', orange: '#b8672f', glass: '#9fd0cd', glass2: '#b9dedb', floor: '#58aea8', wood: '#5a4a40', wood2: '#695749', conc: '#a29d92', conc2: '#837f76', steel: '#aab1b5', blue: '#1f4f9c', yellow: '#e3b920', red: '#b23326' };
// Map metres (x east, z south) to the model plan.
const M = ([x, z]) => [x * Math.cos(RY) - z * Math.sin(RY), x * Math.sin(RY) + z * Math.cos(RY)];
const plan = [[-18, -25.5], [-7, 4.9], [-9.6, 7.4], [-2.5, 15.1], [6.1, 26.8], [24, 19], [-4, -29]].map(M);
s.mound(plan, F - .3, 16, .9, C.conc2, { topColor: C.conc });
plan.forEach((p, i) => {
  const q = plan[(i + 1) % plan.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = q[0] - p[0], dz = q[1] - p[1];
  s.at((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, Math.atan2(-dz, dx), () => { s.box(0, F - .5, 0, L + .3, F - .02, .5, C.conc, { bottom: true }); if (i < 4) { const n = Math.max(2, Math.round(L / 3)); range(n, k => s.box(-L / 2 + (k + .5) * L / n, -10, .2, .4, F - .5, .6, C.conc, { lo: .55, skip: 'b' })); } });
});
const inside = (x, z) => { let c = false; for (let i = 0, j = plan.length - 1; i < plan.length; j = i++) { const [a, b] = [plan[i], plan[j]]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
// Composite deck boards on the south half, green matting on the zip line apron to the north.
for (let z = -24; z < 24; z += .62) { let a = null, b = null; for (let x = -34; x <= 34; x += .25) if (inside(x, z)) { a ??= x; b = x; } if (a === null) continue; a += .3; b -= .3; const m = -11.5; if (b > Math.max(a, m)) s.box((Math.max(a, m) + b) / 2, F - .3, z, b - Math.max(a, m), F, .56, (Math.round(z / .62) & 1) ? C.wood : C.wood2, { vary: .1, skip: 'lr' }); if (a < m) s.face([[a, F, z + .31], [Math.min(b, m), F, z + .31], [Math.min(b, m), F, z - .31], [a, F, z - .31]], '#2f8a63', { vary: .05 }); }
// The skywalk. Two straight legs joined by a half circle.
const CX = -2.4, R = 3.15, Z0 = 6.4, ZC = 12.9, W = 1.7, seg = 12;
const side = r => [[CX - r, Z0], [CX - r, 8.4], [CX - r, 10.7], ...range(seg + 1, i => { const a = Math.PI - Math.PI * i / seg; return [CX + Math.cos(a) * r, ZC + Math.sin(a) * r]; }), [CX + r, 10.7], [CX + r, 8.4], [CX + r, Z0]];
const outer = side(R + W / 2), inner = side(R - W / 2), K = outer.length, up = (p, y) => [p[0], y, p[1]], mid = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
for (let i = 0; i + 1 < K; i++) {
  const [a, b, c, d] = [outer[i], outer[i + 1], inner[i + 1], inner[i]];
  for (const [u, v] of [[.1, .49], [.51, .9]]) { const f = [mid(a, d, u), mid(b, c, u), mid(b, c, v), mid(a, d, v)].map(p => up(p, F + .02)); s.face(f, C.floor, { vary: .1 }); }
  for (const [u, v] of [[0, .1], [.9, 1]]) s.face([mid(a, d, u), mid(b, c, u), mid(b, c, v), mid(a, d, v)].map(p => up(p, F + .06)), '#9aa09f');
  s.bar(up(a, F - .06), up(d, F - .06), .09, .12, C.steel, { open: true });
}
// Truss: chords, a lower ring that rises toward the tip, and round web members.
const deep = p => F - .55 - 2.5 * Math.max(0, Math.min(1, (ZC + R - p[1]) / 8)) ** .8, low = side(R - .15).map(p => up(p, deep(p)));
s.tube(outer.map(p => up(p, F - .22)), .2, C.white, { sides: 7 }); s.tube(inner.map(p => up(p, F - .22)), .17, C.white, { sides: 6 }); s.tube(low, .2, C.white, { sides: 7 });
for (let i = 1; i < K - 1; i++) for (const E of [outer, inner]) { s.tube([up(E[i], F - .25), low[i % 2 ? i : i + (i < K / 2 ? 1 : -1)]], .085, C.white, { sides: 5 }); if (i % 2) s.tube([up(E[i], F - .25), low[Math.max(0, i - 1)]], .085, C.white, { sides: 5 }); }
for (const x of [CX - R, CX + R]) s.box(x, F - 4.4, 8.1, 2.4, F - .1, .8, C.conc, { lo: .7, bottom: true });
// Round white handrail on bent posts and glass that stands above it on the outside.
for (const [E, h, o] of [[outer, 1.55, 1], [inner, 1.2, -1]]) {
  s.tube(E.map(p => up(p, F + 1.12)), .065, C.white, { sides: 6 });
  for (let i = 0; i + 1 < K; i++) { s.tube([up(E[i], F), up(E[i], F + 1.1)], .045, C.white, { sides: 4 }); const a = E[i], b = E[i + 1], f = [up(a, F + .12), up(b, F + .12), up(b, F + .32), up(a, F + .32)], g = [up(a, F + h - .1), up(b, F + h - .1), up(b, F + h), up(a, F + h)]; s.face(f, C.glass2); s.face(g, C.glass2); }
}
// Frosted wind walls along the cliff, with doors at both ends of the walk.
function windwall(p, q, doors = []) {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(L / 2);
  s.at((p[0] + q[0]) / 2, F, (p[1] + q[1]) / 2, Math.atan2(-(q[1] - p[1]), q[0] - p[0]), () => {
    for (let k = 0; k <= n; k++) s.box(-L / 2 + L * k / n, 0, 0, .12, 2.45, .14, C.steel);
    for (let k = 0; k < n; k++) { const a = -L / 2 + L * k / n + .07, b = -L / 2 + L * (k + 1) / n - .07, door = doors.includes(k); if (door) { s.box((a + b) / 2, 2.3, 0, b - a, 2.42, .12, C.steel, { bottom: true }); s.at(a, 0, 0, 1.2, () => s.face([[0, .1, 0], [1.1, .1, 0], [1.1, 2.1, 0], [0, 2.1, 0]], C.glass2)); continue; } for (let j = 0; j < 4; j++) s.face([[a, .08 + j * .58, 0], [b, .08 + j * .58, 0], [b, .62 + j * .58, 0], [a, .62 + j * .58, 0]], (j + k) % 3 ? C.glass : C.glass2, { vary: .06, shade: [.92, .92, 1.05, 1.05] }); }
  });
}
const w0 = M([-7, 4.9]), w1 = M([-15.6, -19]), T = (x) => mid(w1, w0, (x - w1[0]) / (w0[0] - w1[0]));
windwall(T(-12), T(8), [2, 5].map(k => k)); windwall(M([-9.2, 7.6]), M([-2.8, 14.6]));
s.at(CX + 1, F + 1.55, 7.55, Math.PI, () => { s.box(0, 0, 0, 1.6, .75, .08, C.blue); write(s, '스카이워크', 0, .4, .06, .26, '#f2f4f5'); });
// Dark pergolas with timber lined posts and corner benches.
function pergola(x, z, r) {
  s.at(x, F, z, r, () => {
    for (const [a, b] of [[-1.6, -1.6], [1.6, -1.6], [1.6, 1.6], [-1.6, 1.6]]) { s.box(a, 0, b, .5, 2.7, .24, C.dark2, { top: false }); s.box(a, .5, b + (b < 0 ? .13 : -.13), .34, 2.3, .04, C.orange, { top: false }); }
    for (const b of [-1.6, 1.6]) { s.box(0, 2.5, b, 3.7, 2.9, .26, C.dark2, { bottom: true }); s.box(0, 0, b, 3.2, .3, .3, C.dark2); }
    s.face([[-2.4, 2.9, 2.4], [2.4, 2.9, 2.4], [2.4, 3.2, -2.4], [-2.4, 3.2, -2.4]], C.dark); s.face([[2.4, 2.78, 2.4], [-2.4, 2.78, 2.4], [-2.4, 3.08, -2.4], [2.4, 3.08, -2.4]], C.orange, { shade: [.6, .6, .45, .45] });
    for (const [a, b] of [[[-2.4, 2.4, 2.78], [2.4, 2.4, 2.78]], [[2.4, -2.4, 3.08], [-2.4, -2.4, 3.08]], [[2.4, 2.4, 2.78], [2.4, -2.4, 3.08]], [[-2.4, -2.4, 3.08], [-2.4, 2.4, 2.78]]]) s.face([[a[0], a[2], a[1]], [b[0], b[2], b[1]], [b[0], b[2] + .12, b[1]], [a[0], a[2] + .12, a[1]]], C.dark);
    s.box(-.9, 0, .9, 1.6, .42, .6, C.dark2); s.box(-.9, .42, .9, 1.6, .5, .62, C.orange); s.box(.9, 0, -.4, .6, .42, 1.7, C.dark2); s.box(.9, .42, -.4, .62, .5, 1.7, C.orange);
  });
}
pergola(3.5, -3.2, .1); pergola(11.6, -4.4, .1); pergola(18.4, -7.2, .12);
// White steel stair to the raised lookout.
s.at(10, F, 3.2, .08, () => {
  s.box(4.6, 2.86, 0, 3, 3, 2.6, C.steel, { bottom: true }); for (const x of [3.4, 5.9]) for (const z of [-1.1, 1.1]) s.box(x, 0, z, .14, 2.86, .14, C.white, { top: false });
  range(14, i => s.box(-.9 + i * .3, .1 + i * .205, 0, .32, .16 + i * .205, 1.5, '#8d9694', { bottom: true }));
  for (const z of [-.8, .8]) { s.bar([-1.1, .02, z], [3.2, 2.9, z], .08, .26, C.white); s.bar([-1.1, 1.1, z], [3.2, 4, z], .07, .07, C.wood); s.face([[-1, .3, z], [3.2, 3.15, z], [3.2, 3.9, z], [-1, 1.02, z]], C.glass2, { vary: .04 }); }
  for (const [x, z, w, d] of [[4.6, 1.3, 3, .05], [4.6, -1.3, 3, .05], [6.1, 0, .05, 2.6]]) { s.box(x, 3.1, z, w, 3.95, d, C.glass2); s.box(x, 3.98, z, w + .06, 4.05, d + .05, C.wood); }
});
// Zip line launch: red raking frame under a sheet roof, seat carriers on the wires.
s.at(-10.5, F, 1.5, .02, () => {
  for (const x of [-4, 0, 4]) { s.bar([x, 0, -5.4], [x, 4.6, -2.6], .22, .22, C.red); s.bar([x, 0, 3], [x, 4.4, 1.6], .22, .22, C.red); s.bar([x, 4.6, -3.2], [x, 4.4, 4.6], .22, .28, C.red); s.bar([x, 4.45, 3.4], [x, 1.2, 12.5], .04, .04, C.dark); }
  s.bar([-4.6, 4.75, -2.8], [4.6, 4.75, -2.8], .18, .2, C.red); s.bar([-4.6, 4.6, 3], [4.6, 4.6, 3], .18, .2, C.red); s.face([[-4.8, 4.8, 1.2], [4.8, 4.8, 1.2], [4.8, 5.1, -3.8], [-4.8, 5.1, -3.8]], '#68716f'); s.face([[4.8, 4.76, 1.2], [-4.8, 4.76, 1.2], [-4.8, 5.06, -3.8], [4.8, 5.06, -3.8]], '#596160', { shade: [.6, .6, .6, .6] });
  for (const x of [-4, 0]) { s.box(x, 1.6, 4, .8, 2.1, .5, '#c23a2a', { bottom: true }); s.box(x, 2.1, 3.8, .8, 2.9, .12, '#c23a2a'); s.bar([x, 2.9, 3.9], [x, 4.3, 3.8], .05, .05, C.dark); }
  for (const x of [-6, 6]) for (const y of [.4, .75, 1.1]) s.bar([x, y, -4], [x, y, 5], .05, .05, C.steel);
});
// Ticket office and the low shop row on the parking side.
s.at(-6, F - .1, -9.2, Math.PI - .16, () => {
  s.box(-9.6, -3, 0, 3.2, 2.7, 3, C.yellow, { lo: .9 }); s.box(-9.6, 2.7, .1, 3.5, 3.3, 3.3, C.blue, { bottom: true }); s.at(-9.6, 0, 1.76, 0, () => write(s, '매표소', 0, 3, 0, .4, '#f2f4f5')); s.face([[-10.6, 1, 1.52], [-8.8, 1, 1.52], [-8.8, 2, 1.52], [-10.6, 2, 1.52]], '#ffdf9a', { glow: true }); s.box(-9.7, .86, 1.7, 2, .96, .4, C.steel, { bottom: true });
  s.box(-1.2, -3, -1, 13, 3, 3, '#77736b', { skip: 'f' }); s.face([[-7.7, 0, .1], [5.3, 0, .1], [5.3, 2.9, .1], [-7.7, 2.9, .1]], '#2b2a2a'); s.box(-1.2, 2.95, .6, 13.6, 3.12, 4.6, '#5b5f60', { bottom: true }); s.box(-1.2, 3.12, -.6, 13.2, 4.2, .3, '#a8a59b');
  for (let i = 0; i < 5; i++) s.box(-7.6 + i * 3.2, -.3, 2.6, .12, 2.95, .12, C.red, { top: false }); s.box(-1.2, 2.72, 2.7, 13.4, 2.95, .1, C.red);
  for (let i = 0; i < 9; i++) { const x = -7 + i * 1.42; s.box(x, 0, .7, 1.05, 1.9 - (i % 3) * .3, .8, ['#33507e', '#8d2f28', '#d8d6cd', '#3a3d40'][i % 4]); s.face([[x - .4, .9, 1.12], [x + .4, .9, 1.12], [x + .4, 1.45, 1.12], [x - .4, 1.45, 1.12]], ['#ffe3a6', '#a8d8f0', '#f2b6a0'][i % 3], { glow: true }); }
});
// Steps from the parking apron, and the slim fence round the south corner.
range(6, i => s.box(9 + i * 0, F - .3 - i * .3 - 3, -13.6 - i * .36 + .9, 8, F - .3 - i * .3, .38, C.conc, { vary: .05 }));
for (const [p, q] of [[[-2.6, 15], [6, 26.4]], [[6, 26.4], [23.5, 18.8]]]) { const a = M(p), b = M(q), n = 9; for (const y of [.15, 1.1]) s.bar([a[0], F + y, a[1]], [b[0], F + y, b[1]], .06, .06, C.dark); range(n * 3 + 1, i => { const m = mid(a, b, i / n / 3); s.face([[m[0] - .02, F + .15, m[1]], [m[0] + .02, F + .15, m[1]], [m[0] + .02, F + 1.1, m[1]], [m[0] - .02, F + 1.1, m[1]]], C.dark); }); }
await s.save();
