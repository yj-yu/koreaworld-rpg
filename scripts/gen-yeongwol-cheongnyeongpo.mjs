// Cheongnyeongpo: the rebuilt exile residence of King Danjong inside its wall, the thatched servants house and the
// pine grove. Evidence and estimates: contributions/assets/yeongwol-cheongnyeongpo.json. Model +X is east, +Z is south.
import { mix, Site, terrain } from './gen-taebaek-kit.mjs';

const range = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
const s = new Site('yeongwol-cheongnyeongpo', { seed: 71, emissive: [.95, .74, .42] });
const C = { wood: '#6b4a33', wood2: '#8a6546', plaster: '#ddd2bb', paper: '#e9e1cb', stone: '#948d80', stone2: '#7f796e', earth: '#84745a', turf: '#4d5733', dark: '#2e2823', straw: '#a8905c', straw2: '#8b7446', clay: '#b8a078', granite: '#a5a096' };
// Sampled terrain above the origin elevation 205.96 m, 5 m grid from x -30, z -40.
const land = terrain(-30, -40, 5, 16, [72,70,63,55,46,38,33,28,24,18,11,5,-2,-10,-20,-32,70,67,59,50,40,33,28,25,21,16,8,2,-5,-11,-21,-33,66,63,55,46,35,28,23,20,16,11,4,-1,-7,-12,-21,-32,62,57,49,41,31,24,18,14,10,5,0,-4,-8,-13,-21,-32,57,51,43,35,27,21,14,8,3,-2,-6,-8,-10,-13,-21,-30,50,43,36,30,24,18,11,4,-1,-6,-10,-12,-14,-16,-22,-30,43,35,29,24,20,15,8,1,-5,-10,-13,-15,-17,-20,-25,-31,35,28,23,19,16,12,6,-2,-7,-12,-16,-18,-21,-24,-28,-32,32,24,18,14,11,6,0,-7,-12,-16,-18,-21,-24,-27,-31,-34,29,21,15,10,5,0,-7,-13,-18,-21,-22,-24,-26,-30,-33,-36,27,19,12,5,-1,-7,-14,-21,-25,-27,-27,-27,-29,-33,-36,-39,20,14,7,1,-6,-13,-21,-28,-32,-33,-33,-34,-36,-40,-43,-46,12,8,1,-5,-12,-20,-27,-35,-39,-41,-41,-43,-45,-49,-52,-55,3,0,-6,-12,-18,-26,-34,-41,-46,-49,-51,-53,-56,-60,-62,-65,-6,-10,-15,-21,-28,-35,-41,-48,-53,-57,-61,-64,-67,-70,-73,-76]);
const P1 = 1.5, P2 = 2.4;
// Terrace of the residence and the higher strip behind it.
s.mound([[-10.5, -11.5], [13.5, -11.5], [13.5, 10.5], [-10.5, 10.5]], P1, 6, 5.5, C.turf, { topColor: C.earth });
s.mound([[-10.5, -22.5], [13.5, -22.5], [13.5, -11.5], [-10.5, -11.5]], P2, 6, 4.5, C.turf, { topColor: C.earth });

// Timber frame wall along +x facing +z: posts, sills, plaster, papered lattice doors or an open floor.
function front(w, h, bays, kinds) {
  const b = w / bays;
  for (let i = 0; i <= bays; i++) s.box(-w / 2 + i * b, 0, 0, .24, h, .24, C.wood, { vary: .06 });
  s.box(0, h - .3, 0, w, h, .2, C.wood); s.box(0, 0, 0, w, .22, .2, C.wood);
  for (let i = 0; i < bays; i++) {
    const x = -w / 2 + (i + .5) * b, k = kinds[i % kinds.length], W = b - .24;
    if (k === 'o') continue;
    s.box(x, .2, -.04, W, h - .3, .1, C.plaster, { vary: .03 }); s.box(x, h * .62 + .25, .02, W, h * .62 + .37, .1, C.wood);
    if (k === 'p') { s.box(x, .85, .02, W, .95, .1, C.wood); continue; }
    const dw = k === 'd' ? Math.min(1.7, W - .3) : .8, y0 = k === 'd' ? .3 : .95, y1 = h * .62 + .2;
    s.box(x, y0, .04, dw + .16, y1 + .06, .08, C.wood); s.box(x, y0 + .08, .06, dw, y1, .09, C.paper, { glow: k === 'd' && i % 2 === 0 });
    for (const u of range(-dw / 2, dw / 2, k === 'd' ? 6 : 3)) s.box(x + u, y0 + .08, .11, .035, y1, .03, C.wood2); for (const v of range(y0 + .1, y1 - .02, 5)) s.box(x, v, .11, dw, v + .03, .03, C.wood2);
    if (k === 'd') s.box(x, y0 + .08, .12, .09, y1, .04, C.wood);
  }
}
function hall(x, y, z, ry, w, d, h, bays, f, sides, back, roof) {
  s.at(x, y, z, ry, () => {
    s.masonry(-w / 2 - .7, w / 2 + .7, -.9, .5, d / 2 + 1.1, { course: .35, block: .8, color: C.stone }); s.box(0, -.9, .2, w + 1.4, .5, d + 1.75, C.stone2, { vary: .05 });
    s.box(0, .5, 0, w, .9, d - .1, C.stone, { vary: .08 }); s.box(0, .88, .35, w - .1, 1, d + .7, C.wood2, { bottom: true, vary: .05 });
    for (const u of range(-w / 2, w / 2, bays + 1)) { s.box(u, .45, d / 2, .4, .9, .4, C.granite); s.box(u, .5, d / 2 + .6, .14, .9, .14, C.wood); }
    s.box(0, .95, -d / 4, w - .3, h + .9, d / 2 - .3, C.dark, { top: false });
    s.at(0, .95, d / 2 - .12, 0, () => front(w, h, bays, f)); s.at(0, .95, -d / 2 + .12, Math.PI, () => front(w, h, bays, back));
    for (const k of [-1, 1]) s.at(k * (w / 2 - .12), .95, 0, k * Math.PI / 2, () => front(d, h, 2, sides));
    s.box(0, h + .95, 0, w + .2, h + 1.15, d + .2, C.wood); s.giwa({ hx: w / 2 + 1.05, hz: d / 2 + 1.15, eave: h + 1.05, ...roof });
  });
}
// Main house on the mapped footprint: a south facing range and a forward wing.
hall(0, P1, -3.6, 0, 15, 5.4, 2.5, 5, ['d', 'd', 'o', 'o', 'd'], ['w', 'p'], ['w', 'd', 'p', 'w', 'p'], { crest: 6.6, kind: 'hipgable', rows: 2, pitch: .62, rafterPitch: .9 });
hall(-5.2, P1, 1.9, Math.PI / 2, 6, 4.2, 2.4, 2, ['d', 'd'], ['w', 'd'], ['p', 'w'], { crest: 5.7, kind: 'gable', rows: 2, pitch: .62, rafterPitch: .9, lift: .2 });
s.box(-1, P1 - .2, 1.6, 1.7, P1 + .28, .7, C.granite); s.box(3, P1 - .2, 1.6, 1.5, P1 + .28, .7, C.granite);
for (const [x, z] of [[-8.4, 7.4], [-7.3, 7.6], [-6.1, 7.4], [-4.9, 7.5], [-3.7, 7.2], [-2.6, 6.6], [-1.8, 5.7], [-1.3, 4.6], [-1, 3.5], [-1, 2.5]]) s.box(x, P1 - .3, z, .7, P1 + .07, .6, C.granite, { vary: .12 });
// Stele shelter behind the house: low rail, four posts, one tiled roof, a blank stone on a plinth.
s.at(1.1, P2, -16.1, 0, () => {
  s.box(0, -.8, 0, 4, .35, 4, C.stone, { vary: .06, lo: .8 });
  for (const x of [-1.3, 1.3]) for (const z of [-1.3, 1.3]) { s.box(x, .35, z, .4, .6, .4, C.granite); s.turn(x, z, [[.6, .13], [2.9, .12]], '#7c3a2c', { sides: 8, cap: false }); }
  for (let k = 0; k < 4; k++) s.at(0, 0, 0, k * Math.PI / 2, () => { s.box(0, 2.65, 1.3, 2.7, 2.9, .16, '#4b6f5e'); for (const y of [.65, 1.3]) s.box(0, y, 1.3, 2.5, y + .08, .08, '#7c3a2c'); for (const x of range(-1, 1, 6)) s.box(x, .65, 1.3, .05, 1.35, .05, '#7c3a2c', { top: false }); });
  s.box(0, .35, 0, 1.1, .7, .75, C.granite); s.box(0, .7, 0, .62, 2.05, .24, '#6e6c66'); s.box(0, 2.05, 0, .82, 2.3, .4, C.granite);
  s.giwa({ hx: 2.15, hz: 2.15, eave: 2.95, crest: 4.5, kind: 'hipgable', rows: 2, pitch: .55, rafterPitch: .85, lift: .3 });
});
// Enclosing wall: fieldstone and clay with a tiled coping, stepping with the ground; a gate gap on the uphill west side.
function wall(a, b, y) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 6));
  s.at((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), () => {
    s.box(0, -1.2, 0, L + .4, 1.5, .4, C.clay); for (const f of [0, Math.PI]) s.at(0, 0, 0, f, () => s.masonry(-L / 2 - .2, L / 2 + .2, -.3, 1.45, .24, { course: .44, block: 1.2, color: C.stone }));
    const N = Math.round(L / .9); for (const z of [1, -1]) for (let k = 0; k < N; k++) { const x0 = -L / 2 - .25 + (L + .5) * k / N, x1 = x0 + (L + .5) / N, f = [[x0, 1.45, z * .5], [x1, 1.45, z * .5], [x1, 1.86, 0], [x0, 1.86, 0]]; s.face(z > 0 ? f : f.reverse(), '#454a51', { vary: .25 }); }
    s.box(0, 1.4, 0, L + .5, 1.47, .96, C.wood, { bottom: true, top: false }); s.box(0, 1.82, 0, L + .55, 1.98, .2, '#30343a');
  });
}
wall([-10, -22], [13, -22], P2); wall([-10, -22], [-10, -11.5], P2); wall([13, -22], [13, -11.5], P2);
wall([-10, -11.5], [-10, 5.8], P1); wall([13, -11.5], [13, 10], P1); wall([-10, 9.2], [-10, 10], P1); wall([-10, 10], [13, 10], P1);
s.at(-10, P1, 7.5, -Math.PI / 2, () => { // one bay gate, leaves open
  for (const x of [-1.5, 1.5]) { s.box(x, -.8, 0, .5, .3, .5, C.granite); s.box(x, .3, 0, .26, 2.75, .26, C.wood); s.box(x * .86, .15, -.75, .08, 2.4, 1.35, C.wood2, { bottom: true }); }
  s.box(0, 2.45, 0, 3.4, 2.75, .28, C.wood, { bottom: true }); s.giwa({ hx: 2.35, hz: 1.1, eave: 2.8, crest: 3.85, kind: 'gable', rows: 2, pitch: .55, rafterPitch: .8, lift: .12 });
  for (let i = 0; i < 4; i++) s.box(0, -3, .75 + i * .38, 2.6, -.02 - i * .2, .4, C.stone, { vary: .1, lo: .7 });
});

// Thatched servants house: rounded straw roof held by a rope net, clay walls, kitchen door and a porch.
s.at(24.5, -.35, -20.5, -Math.PI / 2, () => {
  const w = 10, d = 4.2, h = 2.15;
  s.box(0, -2, 0, w + 1.2, .3, d + 1.3, C.stone, { lo: .7, vary: .06 }); s.masonry(-w / 2 - .6, w / 2 + .6, -1.3, .3, d / 2 + .66, { course: .32, block: .6, color: C.stone });
  s.box(0, .3, 0, w, h + .3, d, C.clay, { lo: .8 });
  for (const f of [0, Math.PI]) s.at(0, .3, 0, f, () => { for (const x of range(-w / 2, w / 2, 5)) s.box(x, 0, d / 2, .2, h, .16, C.wood); s.box(0, h - .2, d / 2, w, h, .14, C.wood); });
  s.at(0, .3, 0, 0, () => {
    for (const x of [-1.25, 1.25]) { s.box(x, .35, d / 2 + .02, 1, 1.75, .08, C.wood); s.box(x, .42, d / 2 + .05, .86, 1.68, .09, C.paper, { glow: x < 0 }); for (const u of range(-.4, .4, 5)) s.box(x + u, .42, d / 2 + .1, .035, 1.68, .03, C.wood2); for (const v of range(.5, 1.6, 6)) s.box(x, v, d / 2 + .1, .86, v + .03, .03, C.wood2); }
    s.box(0, .22, d / 2 + .38, 4.8, .34, .75, C.wood2, { bottom: true, vary: .08 }); for (const x of [-2.2, 0, 2.2]) s.box(x, 0, d / 2 + .65, .12, .24, .12, C.wood);
    for (const u of range(-.6, .6, 6)) s.box(3.75 + u, .05, d / 2 + .05, .22, 1.8, .07, C.wood2, { vary: .15 }); s.box(-3.75, .8, d / 2 + .04, .7, 1.4, .07, C.wood); s.box(-3.75, .86, d / 2 + .06, .58, 1.34, .08, C.dark);
  });
  const N = 28, ring = (hx, hz, y) => Array.from({ length: N }, (_, i) => { const a = Math.PI * 2 * i / N, c = Math.cos(a), k = Math.sin(a), e = .55; return [Math.sign(c) * Math.abs(c) ** e * hx, y + .05 * Math.sin(i * 2.3), Math.sign(k) * Math.abs(k) ** e * hz]; });
  const R = [ring(4.9, 2, 2.62), ring(5.85, 3, 2.32), ring(5.95, 3.1, 2.62), ring(5.6, 2.6, 3.18), ring(4.9, 1.8, 3.72), ring(4.1, .9, 4.12), ring(3.5, .12, 4.3)];
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < N; i++) { const k = (i + 1) % N; s.face([R[j][k], R[j][i], R[j + 1][i], R[j + 1][k]], j < 1 ? C.straw2 : mix(C.straw, C.straw2, (i * 7 + j * 3) % 5 / 6), { vary: .12, shade: j < 1 ? [.6, .6, .5, .5] : j === 1 ? [.7, .7, 1, 1] : [1, 1, 1.08, 1.08] }); }
  for (let i = 0; i < N; i += 2) for (let j = 2; j < R.length - 1; j++) s.bar(R[j][i], R[j + 1][i], .05, .05, C.wood2); for (const j of [4]) for (let i = 0; i < N; i++) s.bar(R[j][i], R[j][(i + 1) % N], .05, .05, C.wood2);
  s.bar([-3.6, 4.32, 0], [3.6, 4.32, 0], .3, .16, C.straw2, { ends: true });
  s.box(6.2, -2.5, -.7, 1.7, .27, 2.4, C.stone, { lo: .7, vary: .06 });
  // Clay chimney and soy jars by the end wall.
  s.at(-5.55, 0, -1, 0, () => { s.box(0, -3, 0, .7, 1.9, .7, C.clay, { lo: .7 }); s.box(0, 1.9, 0, .5, 2.2, .5, C.dark); });
  for (const [x, z, k] of [[5.75, -1.4, 1], [6.35, -.7, .8], [5.75, -.1, .7]]) s.turn(x, z, [[-1.2, .2 * k], [.25, .22 * k], [.25 + .35 * k, .38 * k], [.25 + .7 * k, .25 * k], [.27 + .75 * k, .29 * k], [.3 + .8 * k, .05]], '#4b3226', { sides: 9, cap: false, vary: .05 });
});

// Old forked pine west of the residence, a pine bowing over the wall toward the house, and the grove.
const tree = (x, z, h, dir, lean, pads, seed) => s.pine(x, land(x, z) - .3, z, h, { dir, lean, pads, seed });
tree(-24.2, 4, 21, 3.6, .14, 4, 3); tree(-23.8, 3.8, 20, .5, .14, 4, 4);
tree(-6.5, 15.5, 11, -1.5, .75, 4, 8);
[[-17, -8, 15, 1], [-19, -20, 16, 4], [-15, 19, 14, 2], [5, 19, 15, 5], [18, -2, 15, 2.4], [-3, -31, 16, 1.7], [34, -13, 14, 5.6], [33, -31, 15, .9]].forEach(([x, z, h, d], i) => tree(x, z, h, d, .06, 2 + (i % 3 === 0), 20 + i));
await s.save();
