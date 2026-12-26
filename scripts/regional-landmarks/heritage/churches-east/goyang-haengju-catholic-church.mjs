// Haengju Catholic Church, Goyang: a timber hall of 1910 with a tiled hip and gable roof, moved here in 1928 and made two
// bays longer in 1949. One enters through the gable end. Shown as restored: field stone and brick below, plaster above.
//   node scripts/regional-landmarks/heritage/churches-east/goyang-haengju-catholic-church.mjs
import { finish, source } from './parts-finish.mjs';
import { Kit, roof } from '../../gangwon/wonju-hanok.mjs';
import { fill, box } from './parts-walls.mjs';
import { frame, lattice, lean, mortarTips, pergola, stoneAndBrick } from './parts-hanok.mjs';
import { cross } from './parts-roofs.mjs';
import { board, boulders, flight, handrail, shrub, terrace } from './parts-yard.mjs';

const k = new Kit({ seed: 455, rough: .9 }), { PI } = Math, WOOD = '#6d4b35', NEW = '#b58a58', PL = '#e6e1d5';
const X = 3.6, ZB = -14.6, ZF = 9.2, zc = (ZB + ZF) / 2, L = (ZF - ZB) / 2, y0 = .42, y1 = 3.05, bays = Array.from({ length: 8 }, (_, i) => -L + 2 * L * i / 7), ends = [-X, -1.4, 1.4, X];

// ---- walls -----------------------------------------------------------------------------------------------------------
const plaster = (f, a, b, lo, hi) => fill(f, box((a + b) / 2, lo, b - a, hi - lo), 0, f.v(PL, .02));
const low = (f, a, b, h = 1.42) => { stoneAndBrick(f, a, b, y0, h); plaster(f, a, b, h, y1); f.box(a, b, h - .02, h + .08, 0, .08, WOOD, { skip: 'n' }); };
const windowBay = side => (f, a, b, i) => {
  low(f, a, b); const m = (a + b) / 2, w = 1.5; if (side < 0 && i === 5) { fill(f, box(m, y0, 1.1, 2.2), .06, WOOD); lattice(f, m - .5, m + .5, y0 + .05, y0 + 2.12, { leaves: 1, cols: 3, rows: 5, foot: .34, z: .07, wood: NEW }); return; }
  f.box(m - w / 2 - .1, m + w / 2 + .1, 1.5, 2.74, 0, .07, WOOD, { skip: 'n' }); lattice(f, m - w / 2, m + w / 2, 1.58, 2.66, { cols: 3, rows: 4, z: .075, lit: i % 2 === 0, wood: NEW });
};
for (const s of [1, -1]) frame(k.at(s * X, zc, s * PI / 2), bays, y0, y1, windowBay(s), { wood: WOOD, round_: true, r: .12 });
frame(k.at(0, ZF), ends, y0, y1, (f, a, b, i) => { if (i !== 1) return low(f, a, b); plaster(f, a, b, y0, y1); f.box(a + .1, b - .1, y0 + 2.2, y0 + 2.32, 0, .09, NEW, { skip: 'n' }); lattice(f, a + .25, b - .25, y0 + .05, y0 + 2.2, { leaves: 2, cols: 3, rows: 6, foot: .34, z: .04, lit: true, wood: NEW }); }, { wood: WOOD, round_: true, r: .13 });
frame(k.at(0, ZB, PI), ends, y0, y1, (f, a, b, i) => { low(f, a, b); if (i === 1) lattice(f, -.6, .6, 1.6, 2.55, { cols: 3, rows: 3, z: .05, wood: NEW }); }, { wood: WOOD, round_: true, r: .12 });
terrace(k, [[-X - .55, ZB - .55], [X + .55, ZB - .55], [X + .55, ZF + .55], [-X - .55, ZF + .55]], y0 - .14, { deep: 4, top: '#a59d8f', side: '#8f887b', rim: '#aca596' });

// ---- roof: long ridge from front to back, plastered gable triangle, pale mortar at the tile ends ------------------------
const EX = L + 1.05, EZ = X + 1.1, eave = 3.24, lift = .32, rk = k.at(0, zc, PI / 2);
roof(rk, { EX, EZ, eave, rise: 2.35, kind: 'paljak', split: .46, lift, pitch: .36, rows: 3, plate: y1 - .22, wallX: L, wallZ: X, rafters: .62, lod: 1, rafterCol: NEW, tip: '#8a6440', gable: PL });
const bend = t => lift * Math.abs(t) ** 5;
for (const s of [1, -1]) { mortarTips(rk.at(0, 0, s > 0 ? 0 : PI), [-EX, eave - .06, EZ + .02], [EX, eave - .06, EZ + .02], { step: .36, bend }); mortarTips(rk.at(0, 0, s * PI / 2), [-EZ, eave - .06, EX + .02], [EZ, eave - .06, EX + .02], { step: .36, bend }); }
{ const g = k.at(0, zc + EX - .46 * EZ - .43); g.box(-1.5, 1.5, eave + 1.16, eave + 1.26, 0, .06, NEW, { skip: 'n' }); g.box(-.06, .06, eave + 1.26, eave + 2, 0, .06, NEW, { skip: 'nb' }); }

// ---- porch: plank floor between light new posts under a lean-to of tiles -----------------------------------------------
{
  const w = 1.85, za = ZF + .15, zb = 12.5, P = 2.32; k.box(-w, w, -1.5, .3, za, zb, '#8b7a63', { skip: 'nb' }); for (let i = 0; i < 9; i++) k.box(-w + 2 * w * i / 9, -w + 2 * w * (i + 1) / 9 - .015, .3, .36, za, zb + .03, k.v('#a77f52', .08), { skip: 'nb' });
  for (const x of [-w, w]) { for (const z of [za + .1, zb - .1]) { k.cyl(x, z, -.9, z < 11 ? 2.62 : P, .085, .08, 7, NEW); k.box(x - .17, x + .17, -.9, .1, z - .17, z + .17, '#aaa396'); } k.beam([x, 2.62, za], [x, P, zb + .1], .13, .16, NEW, { ends: 'both' }); }
  k.beam([-w - .25, P, zb - .1], [w + .25, P, zb - .1], .15, .17, NEW, { ends: 'both' }); lean(k, [-2.35, 2.36, 13.15], [2.35, 2.36, 13.15], [2.35, 2.98, 9.3], [-2.35, 2.98, 9.3], {});
  for (const x of [-2.3, 2.3]) k.beam([x, 3.06, 9.4], [x, 2.44, 13.1], .2, .17, '#30353a', { ends: 'both' }); // cover tiles at both edges
  for (let i = 0; i < 7; i++) k.beam([-1.9 + i * .633, 2.86, za], [-1.9 + i * .633, 2.27, 13], .07, .08, NEW, { ends: '' });
  handrail(k, [[-w, .3, za + .3], [-w, .3, zb - .1]], { h: .7, hex: NEW, r: .035, step: .7 }); flight(k, -1.2, 1.2, zb + .05, .34, -.35, { hex: '#a9a294', rise: .17, deep: 1.5 });
}
cross(k, 0, zc + EX - .46 * EZ - .3, eave + 2.95, .9, '#3c3f42'); // small cross on the front end of the ridge, estimated

// ---- grounds: paved yard, stone edged beds along the lane on the left, a frame with a swing on the right ----------------
k.poly([[-6.6, .03, 20], [6.6, .03, 20], [6.6, .03, 13.6], [-6.6, .03, 13.6]], '#b3aca0'); for (let i = 1; i < 11; i++) { const z = 13.6 + i * .58; k.poly([[-6.6, .036, z + .02], [6.6, .036, z + .02], [6.6, .036, z - .02], [-6.6, .036, z - .02]], '#968f83'); } for (let i = 1; i < 16; i++) { const x = -6.6 + i * .825; k.poly([[x - .02, .037, 20], [x + .02, .037, 20], [x + .02, .037, 13.6], [x - .02, .037, 13.6]], '#968f83'); }
boulders(k, [[-6.9, 12, 0], [-6.9, 4, 0], [-6.8, -4, 0], [-6.9, -12, 0]], { h: .55, size: .95 }); boulders(k, [[-7.9, 9.5, .35], [-7.8, -9.5, .35]], { h: .5, size: 1.15 });
for (let i = 0; i < 9; i++) shrub(k, -7.35, 10.6 - i * 2.5, .45, .48, { h: .42, seed: 40 + i, hex: ['#4c6a3b', '#5d7a42', '#a34a63'][i % 3] }); for (let i = 0; i < 4; i++) shrub(k, -4.9, 7.2 - i * 1.7, .05, .36, { h: .3, seed: 90 + i, hex: '#b0486a' });
k.poly([[-5.35, .04, 9], [-5.05, .04, 9], [-5.05, .04, -14], [-5.35, .04, -14]], '#5d6366'); // drain beside the house
{ const g = k.at(8.6, 7.6, -.2); pergola(g, 3.4, 2.4, 2.4); for (let i = 0; i < 5; i++) shrub(g, -1.4 + i * .7, (i % 2 - .5) * 1.1, 2.4, .7, { h: .3, seed: 60 + i }); } board(k, 4.7, 14.4, 0, -.4);

await finish(k, {
  id: 'goyang-haengju-catholic-church', name: '고양 행주성당', en: 'Haengju Catholic Church, Goyang', gu: '고양', enGu: 'Goyang', lat: 37.602186, lon: 126.816867, ry: -2.318, near: 1100, night: .8,
  yard: { level: 21.2, outline: [[-7, -15], [6, -15], [8, 18], [-8, 18]], edge: 2, reach: 13 },
  footprint: [[-5, -16.2], [5, -16.2], [5, 14.4], [-5, 14.4]], coll: [[-X, X, ZB, ZF, 4], [-2.05, -1.65, ZF, 12.6, 2.4], [1.65, 2.05, ZF, 12.6, 2.4], [-8.4, -6.5, -12, 12, .9], [6.7, 7, 6, 9.6, 2.4], [10.2, 10.5, 5.6, 9.2, 2.4]],
  notes: source(455, '79/0004550000000/31') + ': Korean style timber church of 1910, moved here in 1928, lengthened in 1949, surveyed area 173 m2. Seven bays (five of 1910 and two of 1949, press report of the Kyeongin Ilbo) by three fit the mapped outline of 9 x 32 m with its porch. Restored state after the official photographs: hip and gable roof with the gable to the front, stone and brick below white plaster, tiled porch, stone edged beds beside the lane. Bay widths, window pattern, the cross on the ridge, the back and the level of the yard are estimated.',
});
