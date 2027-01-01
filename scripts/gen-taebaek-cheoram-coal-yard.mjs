// Cheoram coal preparation plant: the long stained loading bunker over the wagon track, its gabled neighbour joined by
// a high gallery, the bare concrete tower, blue sheet roofs, conveyors, tanks and coal heaps behind.
// Evidence and estimates: contributions/assets/taebaek-cheoram-coal-yard.json. Model +X runs north along the tracks, +Z
// faces the railway.
import { mix, range, Site } from './gen-taebaek-kit.mjs';

const s = new Site('taebaek-cheoram-coal-yard', { seed: 1935 });
const C = { conc: '#a9a69c', conc2: '#8d8a80', stain: '#5b5851', dark: '#1f1e1d', cream: '#d9d8c8', cream2: '#c6c5b4', blue: '#3f7fa8', blue2: '#2f6690', pale: '#7fb0c0', steel: '#4a4a48', rust: '#6b4c3c', wagon: '#24477f', wagon2: '#1c3a6b', coal: '#1b1a1a', brick: '#8f6a55', tan: '#8a8168', glass: '#39444a', slate: '#6d6b65' };
const flip = (k, p) => k > 0 ? p : [...p].reverse();
// Weathered concrete: cells with their own tone, darker in streaks that carry down from cell to cell.
function stained(L, y0, y1, n, m, { grime = .5 } = {}) {
  const w = L / n, h = (y1 - y0) / m, run = range(n, () => 0), tone = range(n + 1, () => range(m + 1, () => .88 + s.rng() * .2));
  for (let j = m - 1; j >= 0; j--) for (let i = 0; i < n; i++) {
    run[i] = s.rng() < .3 ? s.rng() * grime * 1.5 : run[i] * .8; const a = -L / 2 + i * w, y = y0 + j * h;
    s.face([[a, y, 0], [a + w, y, 0], [a + w, y + h, 0], [a, y + h, 0]], mix(C.conc, C.stain, Math.min(.62, run[i] * .7 + s.rng() * .08)), { shade: [tone[i][j], tone[i + 1][j], tone[i + 1][j + 1], tone[i][j + 1]] });
  }
}
// Sheet clad upper storey: ribs, small dark windows, and one lit pane now and then.
function clad(L, y0, y1, wins, { color = C.cream, pitch = 1.6 } = {}) {
  s.ribbed([-L / 2, 0], [L / 2, 0], y0, y1, color, { pitch, depth: .05, vary: .05, lo: .82 });
  for (const [x, y] of wins) { s.box(x, y, .06, 1.5, y + 1.3, .12, '#7d8d92', { skip: 'b' }); const lit = s.rng() < .15; for (const k of [-.36, .36]) s.face([[x + k - .3, y + .1, .14], [x + k + .3, y + .1, .14], [x + k + .3, y + 1.2, .14], [x + k - .3, y + 1.2, .14]], lit ? '#f0c777' : C.glass, { glow: lit }); }
}
// Gabled sheet roof with ridge along x over half sizes a, b.
function gable(a, b, y, rise, color, n = 10) {
  for (const k of [-1, 1]) range(n, i => { const x0 = -a + 2 * a * i / n, x1 = x0 + 2 * a / n; s.face(flip(k, [[x0, y, k * b], [x1, y, k * b], [x1, y + rise, 0], [x0, y + rise, 0]]), color, { vary: .09, shade: i % 2 ? [.9, .9, 1.06, 1.06] : [1, 1, 1.1, 1.1] }); });
  for (const k of [-1, 1]) { s.face(flip(k, [[k * (a - .3), y, b], [k * (a - .3), y, -b], [k * (a - .3), y + rise, 0]]), C.cream2); s.box(0, y - .16, k * b, a * 2, y, .12, color, { bottom: true }); }
  s.face([[-a, y - .02, -b], [a, y - .02, -b], [a, y - .02, b], [-a, y - .02, b]], C.steel, { shade: [.6, .6, .6, .6] });
}
const shed = (x, y, z, w, d, h, rise, roof, wall = C.cream2, n = 8) => s.at(x, y, z, 0, () => { s.box(0, -5, 0, w, h, d, wall, { lo: .6, top: false, vary: .05 }); gable(w / 2 + .3, d / 2 + .3, h, rise, roof, n); range(Math.max(1, Math.round(w / 3.4)), i => { const q = -w / 2 + (i + .5) * w / Math.max(1, Math.round(w / 3.4)); s.box(q, h * .4, d / 2, 1.3, h * .4 + 1, .06, C.glass, { skip: 'b' }); }); });

// Main bunker. Haunched bays below, chute hatches above, clad gallery on top.
const HX = 19.8, HZ = 7.25, B = 4.4, T = 12.8, E = 15.6;
for (const k of [-1, 1]) s.at(0, 0, k * HZ, k > 0 ? 0 : Math.PI, () => {
  stained(HX * 2, B, T, 40, 7);
  range(8, i => { const x = -HX + .7 + i * (HX * 2 - 1.4) / 7; s.box(x, -3, -.65, 1.3, B, 1.3, C.conc2, { vary: .12, lo: .5, top: false }); });
  range(7, i => { const w = (HX * 2 - 1.4) / 7, x = -HX + .7 + (i + .5) * w, a = w / 2 - .65; for (const q of [-1, 1]) s.face(flip(q, [[x + q * a, B, .01], [x + q * a * .45, B, .01], [x + q * a, B - 1.1, .01]]), C.conc2, { vary: .1 }); s.bar([x - a, B - .2, .02], [x + a, B - .2, .02], .3, .4, C.conc2, { vary: .1 }); });
  // Hatches in two rows, larger chutes with iron doors along the lower edge.
  range(9, i => { const x = -HX + 2.4 + i * 4.35; s.box(x, T - 1.7, .1, .75, T - 1, .3, C.rust, { bottom: true, skip: 'b' }); s.box(x + .1, T - 1, .3, 1, T - .86, .7, C.conc2, { bottom: true, skip: 'b' }); if (i % 2) s.box(x - .2, T - 4, .1, .7, T - 3.3, .3, C.rust, { bottom: true, skip: 'b' }); });
  range(7, i => { const x = -HX + 3.6 + i * 5.4; s.box(x, B + .7, .3, .95, B + 1.9, .7, C.steel, { bottom: true, skip: 'b' }); s.face([[x - .45, B - .2, .9], [x + .45, B - .2, .9], [x + .4, B + .8, .66], [x - .4, B + .8, .66]], C.rust, { vary: .1 }); });
  s.box(0, T - .2, .05, HX * 2 + .1, T + .05, .16, C.conc2, { skip: 'b' }); clad(HX * 2, T, E, range(5, i => [-HX + 2.2 + i * 8.6, T + 1]));
});
for (const k of [-1, 1]) s.at(k * HX, 0, 0, k * Math.PI / 2, () => { stained(HZ * 2, B, T, 8, 6); for (const x of [-6.4, 0, 6.4]) s.box(x, -3, -.6, 1.3, B, 1.2, C.conc2, { lo: .5, top: false }); clad(HZ * 2, T, E, [[-3.5, T + 1], [3.5, T + 1]]); s.face([[-HZ, E, 0], [HZ, E, 0], [0, E + 1.1, 0]], C.cream); });
gable(HX + .5, HZ + .6, E, 1.2, C.blue, 18);
s.face([[-HX, B - .02, -HZ], [HX, B - .02, -HZ], [HX, B - .02, HZ], [-HX, B - .02, HZ]], C.dark, { shade: [.8, .8, .8, .8] }); s.box(0, -.4, 0, HX * 2 - 1, .06, HZ * 2 - 3, '#3a3733'); range(6, i => s.box(-HX + 3.4 + i * 6.6, .06, -2.6, .9, B, .9, C.dark, { top: false }));
// Outside iron stair, cable trays and the lamp brackets on the south end.
s.at(-HX - .1, 0, 0, -Math.PI / 2, () => { range(3, i => { const y = 1 + i * 3.8, q = i % 2 ? -1 : 1; s.bar([-q * 3, y, 1], [q * 3, y + 3.8, 1], .8, .14, C.rust); s.bar([-q * 3, y + 1, 1.4], [q * 3, y + 4.8, 1.4], .05, .05, C.rust); s.box(q * 3.6, y + 3.7, .8, 1.4, y + 3.85, 1.5, C.rust, { bottom: true }); }); for (const x of [-3.9, 3.9]) s.box(x, -2, 1.5, .14, 13, .14, C.rust, { top: false }); });
// Wagons under and beside the bunker.
range(7, i => { const x = -44 + i * 13.6; s.at(x, 0, 4.1, 0, () => { const c = i % 2 ? C.wagon : C.wagon2; s.box(0, 1.1, 0, 12.6, 3, 2.7, c, { lo: .75, bottom: true, top: false }); s.face([[-6.2, 2.8, 1.3], [6.2, 2.8, 1.3], [6.2, 2.8, -1.3], [-6.2, 2.8, -1.3]], C.coal); for (const k of [-4.6, 4.6]) s.box(k, .15, 0, 2.6, 1.1, 1.9, C.dark, { top: false }); range(7, k => s.box(-5.4 + k * 1.8, 1.15, 1.38, .16, 2.95, .1, '#355a94', { skip: 'b' })); }); });

// Second bunker, gable to the railway, on tall open legs, and the gallery that joins it.
s.at(32.3, 0, 1.4, 0, () => {
  const a = 5, b = 7.7;
  for (const k of [-1, 1]) { s.at(0, 0, k * b, k > 0 ? 0 : Math.PI, () => { stained(a * 2, B + .4, 11.6, 6, 5, { grime: .7 }); clad(a * 2, 11.6, 15.2, [[-2.6, 12.8], [0, 12.8], [2.6, 12.8]]); s.face([[-a, 15.2, .02], [a, 15.2, .02], [0, 17.1, .02]], C.cream); }); s.at(k * a, 0, 0, k * Math.PI / 2, () => { stained(b * 2, B + .4, 11.6, 8, 5, { grime: .7 }); clad(b * 2, 11.6, 15.2, [[-4, 12.8], [4, 12.8]]); }); }
  for (const x of [-4.3, 0, 4.3]) for (const z of [-7, 0, 7]) s.box(x, -3, z, 1.2, B + .4, 1.2, C.conc2, { lo: .5, top: false, vary: .1 });
  s.face([[-a, B + .38, -b], [a, B + .38, -b], [a, B + .38, b], [-a, B + .38, b]], C.dark); s.at(0, 0, 0, Math.PI / 2, () => gable(b + .5, a + .5, 15.1, 2.1, C.pale, 10));
});
s.at(23.6, 0, 1.5, 0, () => { s.box(0, 11.6, 0, 7.8, 14.4, 3.2, C.cream, { bottom: true, lo: .85 }); s.box(0, 14.4, 0, 7.8, 14.6, 3.8, C.pale, { bottom: true }); s.box(0, 12.6, 1.62, 1.3, 13.7, .06, C.glass, { skip: 'b' }); for (const z of [-1.3, 1.3]) { s.box(0, -3, z, .22, 11.6, .22, C.steel, { top: false }); range(5, i => s.bar([0, i * 2.2, -1.3 * (i % 2 ? 1 : -1)], [0, i * 2.2 + 2.2, 1.3 * (i % 2 ? 1 : -1)], .1, .1, C.steel)); } });
// Bare concrete tower and its lower wing, with the open top frame and the chute that leans on it.
s.at(68.4, 3.2, -10.6, 0, () => {
  for (const [r, L, d] of [[0, 9, 5.5], [Math.PI, 9, 5.5], [Math.PI / 2, 11, 4.5], [-Math.PI / 2, 11, 4.5]]) s.at(Math.sin(r) * d, 0, Math.cos(r) * d, r, () => { stained(L, -4, 21, Math.round(L / 1.9), 9, { grime: .42 }); for (const y of [5, 10, 15]) s.box(-1.6, y, .04, 1.1, y + 1.4, .08, C.dark, { skip: 'b' }); });
  s.face([[-4.5, 21, 5.5], [4.5, 21, 5.5], [4.5, 21, -5.5], [-4.5, 21, -5.5]], C.conc2); for (const x of [-4.2, 4.2]) for (const z of [-5.2, -.6]) s.box(x, 21, z, .6, 24.6, .6, C.conc2); s.box(0, 24.6, -2.9, 9.2, 25, 5.4, C.slate, { bottom: true }); s.box(0, 21, -2.9, 6, 24.6, 4, C.stain);
  s.box(-7.6, -4, -5, 6.6, 14.5, 11, C.conc2, { lo: .6, vary: .1 }); s.bar([-10, 1.5, 5], [-4.6, 9.4, 5], 2, 2, C.cream2, { ends: true });
});
// Conveyor galleries on trestles.
function belt(p, q, roof, { w = 2.6, h = 2.2, g0 = -4, g1 = -4, wall = C.steel, n = 4 } = {}) {
  const L = Math.hypot(q[0] - p[0], q[2] - p[2]), r = Math.atan2(-(q[2] - p[2]), q[0] - p[0]); s.at(p[0], p[1], p[2], r, () => { const y = q[1] - p[1]; s.bar([0, h / 2, 0], [L, y + h / 2, 0], w, h, wall, { ends: true }); s.bar([-.2, h + .1, 0], [L + .2, y + h + .1, 0], w + .5, .22, roof, { ends: true }); range(n, i => { const t = (i + .5) / n; for (const z of [-w / 2, w / 2]) s.bar([L * t, y * t, z], [L * t, g0 + (g1 - g0) * t - p[1], z * 1.4], .22, .22, C.steel, { open: true }); s.bar([L * t, (y * t + g0 - p[1]) / 2, -w * .6], [L * t, (y * t + g0 - p[1]) / 2, w * .6], .14, .14, C.steel); }); });
}
belt([35.2, 8.4, -34], [33.2, 11.8, -6.4], C.blue, { g0: 1, g1: -2 }); shed(39.8, 3, -39.4, 17, 10, 8, 2, C.blue, C.cream2);
belt([129, 21, -66], [75.6, 18.4, -52], C.tan, { g0: 11, g1: 8, n: 5 }); belt([107.7, 17, -38.6], [86, 17, -48.2], C.tan, { g0: 7, g1: 7, n: 2 }); belt([115, 15.5, -38.2], [230.7, 18, -38.5], C.pale, { g0: 7, g1: 9.5, n: 13, w: 2.4 }); shed(111.6, 7.5, -38.2, 6, 7, 11.5, 1, C.pale, C.steel, 3);
belt([141, 31, -86.5], [106, 36, -153], C.blue2, { g0: 20, g1: 29, n: 6 }); shed(146, 19, -80.5, 14, 13, 16, 1.2, C.blue, C.cream);
// Tanks: the conical blue one uphill, the small one, and the open thickener.
const tank = (x, y, z, r, h, rise, roof, wall) => s.at(x, y, z, 0, () => { s.turn(0, 0, [[-6, r], [h, r]], wall, { sides: 24, cap: false, shade: [.7, 1] }); s.turn(0, 0, [[h - .02, r + .4], [h + rise, .5]], roof, { sides: 24, flat: true, vary: .04 }); });
tank(-29.7, 8.6, -48, 10.2, 6.5, 2.6, '#2f74b0', C.conc2); tank(.5, 6, -51.3, 3, 5, 1, C.blue, C.steel);
s.at(98.5, 11.6, -57.9, 0, () => { s.turn(0, 0, [[-7, 10], [3.6, 10], [3.6, 9.5]], C.conc, { sides: 28, cap: false, shade: [.6, 1, 1.1] }); s.turn(0, 0, [[3, 9.6], [3, .4]], '#8d968f', { sides: 28 }); s.box(0, 3.5, 0, 20, 4, 1, C.steel, { bottom: true }); });
// Brick stack, low sheds and the track side huts.
s.turn(16, -22, [[-3, 1.15], [23, .75]], C.brick, { sides: 12 }); s.turn(16, -22, [[21.4, .92], [22.2, .92]], C.conc2, { sides: 12 });
shed(9.2, 1, -25.5, 8, 6.5, 4, 1.2, C.pale); shed(-11, 4.5, -42.5, 6.5, 4.5, 3.4, 1, C.blue); shed(98.2, 4, -19.8, 33, 8.4, 5, 1.6, C.blue2, C.conc2, 14);
for (const [x, z] of [[77.6, 8.1], [68.7, 9.8], [52.2, 9.7]]) shed(x, 1.6, z, 5, 5, 3, .9, C.blue, C.cream, 3);
// Coal heaps with a grey green cover sheet on the far one.
const heap = (x, y, z, a, b, h, c) => { const n = 10, ring = (k, t) => range(n, i => { const q = i / n * Math.PI * 2, r = .88 + ((i * 7 + x | 0) % 5) * .05; return [x + Math.cos(q) * a * k * r, y + t * (.85 + ((i * 3) % 4) * .08), z + Math.sin(q) * b * k * r]; }), A = ring(1, -3), D = ring(.55, h * .75), top = [x, y + h, z]; range(n, i => { const j = (i + 1) % n; s.face([A[j], A[i], D[i], D[j]], c, { vary: .25 }); s.face([D[j], D[i], top], c, { vary: .25 }); }); };
heap(60, 5, -48, 13, 9, 6.5, C.coal); heap(8, 9, -74, 18, 9, 7, C.coal); heap(158, 13, -60, 16, 10, 7, C.coal); heap(-30, 12, -78, 15, 8, 5, '#7f9a8c');
await s.save();
