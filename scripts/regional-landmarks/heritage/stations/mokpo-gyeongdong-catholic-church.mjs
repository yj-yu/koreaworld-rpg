// Gyeongdong Catholic Church in Mokpo (1954): a long two storey stone hall with a steep gable front between buttresses with
// pointed panels, a great pointed window over a ribbed band, three doors under a stepped arch, and an open bell cote on one corner.
//   node scripts/regional-landmarks/heritage/stations/mokpo-gyeongdong-catholic-church.mjs
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { box, coping, cornice, fill, joints, pierce, pointed, rubble, surround, TAU } from '../churches-east/parts-walls.mjs';
import { glaze, leaves } from '../churches-east/parts-openings.mjs';
import { cross, gable } from '../churches-east/parts-roofs.mjs';
import { clipped, flight, handrail, shrub, terrace } from '../churches-east/parts-yard.mjs';
import { fanUnit } from '../industry/parts-cladding.mjs';
import { gabledHall, lights } from './parts-church.mjs';
import { block, publish, range } from './parts-site.mjs';

const k = new Kit({ seed: 764, rough: .93 }), { PI, cos, sin, abs } = Math, X = 5.3, Z0 = -20, Z1 = 18.6, EAVE = 9.6, RIDGE = 14.2, P = (RIDGE - EAVE) / X, FL = .64;
const FACE = '#938e80', DARK = '#6f6a5f', PALE = '#a29c8c', TONES = ['#a59e8e', '#989182', '#b0a999', '#8d8678', '#a39a86'], BED = '#6d675b', IRON = '#2c2d2e', ROOF = '#8fb5a4', TAN = '#b7ab8c';

terrace(k, [[-9.4, -20.8], [-9.4, 26], [7.3, 26], [7.3, -20.8]], .05, { deep: 3.5, top: '#b3aea3', side: '#8d887c', rim: '#bdb8ac' }); k.poly([[-9.3, .07, 18], [-6, .07, 18], [-6, .07, -20.7], [-9.3, .07, -20.7]], '#b89f78');
// ---- long walls: rock-faced courses, 12 windows a storey in three bays between piers ----------------------------------------------------
const L = (Z1 - Z0) / 2, US = [0, 1, 2].flatMap(b => [0, 1, 2, 3].map(i => -L + 1.7 + b * 12.75 + i * 3.05)), WINS = US.flatMap(u => [box(u, 1.15, .95, 2.05), box(u, 5.75, .95, 2.35)]);
const F = gabledHall(k, { X, z0: Z0, z1: Z1, eave: EAVE, ridge: RIDGE, hex: BED, t: .35, skip: 's', holes: { e: WINS, w: WINS, n: [box(-2.2, 1.2, 1, 2), box(2.2, 1.2, 1, 2), pointed(0, 6, 1.6, 4)] },
  skin: (f, Q, H, s) => rubble(f, s === 'n' ? [[-X, 0], [X, 0], [X, EAVE], [0, RIDGE], [-X, EAVE]] : box(0, 0, 2 * L, EAVE), H, { tones: TONES, h: .58, w: s === 'w' ? 1.3 : 1.55, d: .07, gap: .022, y0: 0 }) });
for (const [s, m] of [['w', 0], ['e', 2]]) {
  const f = F[s]; WINS.forEach((h, i) => { const on = i % 5 === m; glaze(f, h, { frame: '#5b5346', glass: on ? '#9a8a63' : '#2c3336', nv: 1, nh: 2, d: .26, lit: on, bar: .07 }); const u = (h[0][0] + h[1][0]) / 2; f.box(u - .65, u + .65, h[0][1] - .16, h[0][1], 0, .12, PALE, { skip: 'n' }); f.box(u - .65, u + .65, h[2][1], h[2][1] + .28, 0, .09, PALE, { skip: 'n' }); });
  for (const b of [-L + 12.85, -L + 25.6]) { f.box(b - .5, b + .5, -2, EAVE - .8, 0, .62, PALE, { skip: 'nbt' }); f.box(b - .5, b + .5, EAVE - .8, EAVE + 1.1, -.4, .42, PALE, { skip: 'bt' }); f.poly([[b - .5, EAVE - .8, .62], [b + .5, EAVE - .8, .62], [b + .5, EAVE - .35, .42], [b - .5, EAVE - .35, .42]], PALE); f.box(b - .6, b + .6, EAVE + 1.1, EAVE + 1.28, -.5, .52, DARK, { skip: '' }); joints(f.at(0, .625), box(b, 0, 1, EAVE - .8), [], { h: .5, w: 4, hex: DARK, upright: false }); }
  cornice(f, -L, L, [[EAVE - .42, EAVE - .18, .12], [EAVE - .18, EAVE, .26]], PALE, { ends: '' });
}
glaze(F.n, box(-2.2, 1.2, 1, 2), { nh: 2, nv: 1 }); glaze(F.n, box(2.2, 1.2, 1, 2), { nh: 2, nv: 1 }); lights(F.n, pointed(0, 6, 1.6, 4), 8.7, { n: 2, frame: '#5b5346' });
// ---- front: field between two corner buttresses ----------------------------------------------------------------------------------------------
const f = k.at(0, Z1 + .35), BIG = pointed(0, 6.35, 3.05, 5.6), SP = 9.75, MID = [[-.95, FL], [.95, FL], [.95, 3.35], ...Array.from({ length: 9 }, (_, i) => { const a = (i + .5) / 10 * PI; return [.95 * cos(a), 3.35 + .95 * sin(a)]; }), [-.95, 3.35]], SIDE = [-1.92, 1.92].map(u => box(u, FL, .98, 2.75)), SH = 10.7, TOP = 15.1, Q = (TOP - SH) / (X + .35);
{
  const P0 = [[-X - .35, -3], [X + .35, -3], [X + .35, SH], [0, TOP], [-X - .35, SH]], H = [BIG, MID, ...SIDE]; pierce(f, P0, H, FACE, { t: .45, reveal: PALE });
  joints(f, [[-3.7, .1], [3.7, .1], [3.7, SH + Q * 1.9], [0, TOP - .1], [-3.7, SH + Q * 1.9]], H, { h: .72, w: 1.55, y1: 4.1, hex: DARK, t: .03 }); joints(f, [[-3.7, 6.2], [3.7, 6.2], [3.7, 12], [-3.7, 12]], [pointed(0, 6, 3.9, 6.6)], { h: 1.18, w: 2.4, hex: DARK, t: .028 });
  for (let i = 0; i < 9; i++) { const a = PI * (.1 + .8 * i / 8), p = [cos(a) * .5, 12.5 + sin(a) * .45], r = [cos(a) * 1.75, 12.5 + sin(a) * 1.45], n = [-sin(a) * .016, cos(a) * .016]; f.poly([[p[0] - n[0], p[1] - n[1], .01], [r[0] - n[0], r[1] - n[1], .01], [r[0] + n[0], r[1] + n[1], .01], [p[0] + n[0], p[1] + n[1], .01]].reverse(), DARK); } // joints fan out under the apex
  // weather stains of the cement face
  range(26, () => { const u = (f.rng() - .5) * 7, y = 6.4 + f.rng() * 6, h = .5 + f.rng() * 1.4, w = .15 + f.rng() * .4; if (abs(u) < 2.2 && y < 12.4 || y + h > SH + Q * (X - abs(u)) - .3) return; f.poly([[u - w / 2, y, .006], [u + w / 2, y, .006], [u + w * .4, y + h, .006], [u - w * .4, y + h, .006]], f.rng() < .6 ? '#8a8476' : '#aca596'); });
  lights(f, BIG, SP, { n: 3, rows: [.1, .45, .62], glass: '#6f8796', head: TAN, frame: '#4a4238', d: .3, bar: .1, edge: .09, lit: true, trim: PALE, tw: .24, td: .16 });
  range(8, i => { const u = -1.15 + i * .33, top = SP + 2.1 * (1 - abs(u) / 1.75) - .1; f.box(u - .035, u + .035, SP + .45, top, -.3, -.24, '#8d8266', { skip: 'nb' }); });
  for (const [u, y, r] of [[-1.02, 7.3, .3], [1.02, 7.3, .3], [0, 9.5, .28]]) { fill(f, Array.from({ length: 10 }, (_, i) => [u + r * cos(i / 10 * TAU), y + r * 1.35 * sin(i / 10 * TAU)]), -.27, '#b9cfe0', 2); fill(f, Array.from({ length: 6 }, (_, i) => [u + r * .5 * cos(i / 6 * TAU), y + r * .8 * sin(i / 6 * TAU)]), -.262, '#5d7ea3', 2); }
  f.box(-3.75, 3.75, 6, 6.2, 0, .3, PALE, { skip: 'n' }); f.box(-3.72, 3.72, 4.42, 6, 0, .05, '#a39c87', { skip: 'n' }); range(37, i => { const u = -3.6 + i * .2; f.box(u - .055, u + .055, 4.5, 6, .05, .12, '#b3ab95', { skip: 'nbt' }); });
  // drip mould that steps over the middle door
  const arch = Array.from({ length: 9 }, (_, i) => { const a = PI * (.86 - .72 * i / 8); return [1.5 * cos(a), 3.6 + 1.42 * sin(a)]; }), mould = [[-3.75, 4.18], [-1.95, 4.18], ...arch, [1.95, 4.18], [3.75, 4.18]]; coping(f, mould, .2, 0, .34, PALE); fill(f, [[-1.45, 4.2], [1.45, 4.2], ...arch.slice().reverse()], .13, FACE);
  surround(f, MID, .22, .14, PALE); for (const s of [-1, 1]) f.box(s * 1.24 - .16, s * 1.24 + .16, 0, 3.7, 0, .3, PALE, { skip: 'nb' });
  leaves(f, 0, FL, 1.9, 2.75, { d: .4, n: 2, hex: IRON, panels: [[.03, .97, 'glass']], glass: '#33393a', lit: true, handle: '#c9ccce', stile: .06 }); fill(f, [[-.95, 3.35], [.95, 3.35], ...MID.slice(3, 12)], -.4, '#3f4a57', 2); f.box(-.95, .95, 3.36, 3.48, -.4, -.3, '#8d8f8c', { skip: 'n' }); fill(f, Array.from({ length: 8 }, (_, i) => [.2 * cos(i / 8 * TAU), 3.85 + .2 * sin(i / 8 * TAU)]), -.39, '#d9d4c4');
  SIDE.forEach(h => { const u = (h[0][0] + h[1][0]) / 2; leaves(f, u, FL, .98, 2.35, { d: .4, n: 1, hex: IRON, panels: [[.03, .97, 'glass']], glass: '#2f3536', handle: '#c9ccce', stile: .07 }); f.box(u - .49, u + .49, 2.99, 3.12, -.4, -.3, '#8d8f8c', { skip: 'n' }); fill(f, box(u, 3.12, .98, .27), -.4, '#23292b', 1); f.box(u - .6, u + .6, 3.39, 3.6, 0, .1, PALE, { skip: 'n' }); });
  coping(f, [[-X - .4, SH], [-X + .5, SH], [0, TOP], [X - .5, SH], [X + .4, SH]], .26, -.5, .2, DARK); cross(k, 0, Z1 + .3, TOP + .2, .9, '#4a4a48', { t: .03 });
}
for (const s of [-1, 1]) {
  const u = s * (X - .72), w = 1.05; // two offsets, each closed by a pointed panel
  for (const [y0, y1, a, d] of [[-3, 5.1, w, 1.05], [5.1, 9.7, w * .82, .62]]) {
    f.box(u - a, u + a, y0, y1, 0, d, FACE, { skip: 'nbt' }); f.poly([[u - a, y1, d], [u + a, y1, d], [u, y1 + 1.05, d]], FACE); for (const m of [-1, 1]) { const q = [[u + m * a, y1, d], [u + m * a, y1, 0], [u, y1 + 1.05, 0], [u, y1 + 1.05, d]]; f.poly(m > 0 ? q : q.reverse(), PALE); }
    coping(f, [[u - a - .06, y1 - .06], [u, y1 + 1.02], [u + a + .06, y1 - .06]], .16, 0, d + .1, DARK); joints(f, [[u - a, .1], [u + a, .1], [u + a, y1], [u - a, y1]], [], { y0: Math.max(.1, y0), h: .72, w: 1.3, d: d + .008, hex: DARK, t: .028 });
  }
  f.box(u - 1, u + 1, 7.05, 7.25, 0, .72, PALE, { skip: 'n' }); f.box(u - 1.02, u + 1.02, SH - .5, SH - .28, 0, .3, DARK, { skip: 'n' }); const g = k.at(s * (X + .35), Z1 - .4, s * PI / 2); g.box(-.75, .75, -3, SH, -.35, 0, FACE, { skip: 'b' }); g.box(-.55, .75, -3, 5.4, 0, .5, FACE, { skip: 'nb' }); joints(g, box(0, .1, 1.5, SH - .1), [box(.1, 0, 1.3, 5.4)], { h: .72, w: 3, hex: DARK });
}
// ---- bell cote on the right corner ----------------------------------------------------------------------------------------------------------
{
  const x = X - .1, z = Z1 - .25, g = k.at(x, z + .5), H = [[-.33, 12.35], [.33, 12.35], [.33, 14], ...Array.from({ length: 5 }, (_, i) => { const a = (i + 1) / 6 * PI; return [.33 * cos(a), 14 + .5 * sin(a)]; }), [-.33, 14]], O = [[-.72, SH - .1], [.72, SH - .1], [.62, 14.1], [.5, 14.72], [.22, 15.12], [0, 15.24], [-.22, 15.12], [-.5, 14.72], [-.62, 14.1]];
  for (const [q, m] of [[g, 1], [k.at(x, z - .5, PI), -1]]) { pierce(q, O, [H], PALE, { t: m > 0 ? 1 : 0 }); joints(q, O, [H], { h: .72, w: 1.4, hex: DARK, upright: false }); surround(q, H, .1, .06, DARK); }
  O.forEach((p, i) => { const q = O[(i + 1) % O.length]; if (i) g.poly([[...p, 0], [...p, -1], [...q, -1], [...q, 0]], i > 1 ? DARK : PALE); }); k.box(x - .85, x + .85, 12, 12.2, z - .62, z + .62, DARK, { skip: '' });
  k.cyl(x, z, 12.95, 13.4, .27, .2, 8, '#3c3a34'); k.cyl(x, z, 13.4, 13.6, .2, .06, 8, '#3c3a34'); k.box(x - .33, x + .33, 13.62, 13.7, z - .05, z + .05, '#2b2a27', { skip: '' });
}
// ---- roof, steps with rails, garden on the left with shaped pines ----------------------------------------------------------------------------------
const V = .3; gable(k, { X: X + V, z0: Z0 - .2, z1: Z1 - .1, eave: EAVE + .16 - P * V, ridge: RIDGE + .16, hex: ROOF, seam: '#7aa190', pitch: 1.1, rise: .035, t: .12, soffit: '#7d776a', fascia: '#5d6a62', cross: 4 }); cross(k, 0, Z0 + .3, RIDGE + .2, .9, '#4a4a48', { t: .035 });
const zt = Z1 + 1.65; k.box(-X + .9, X - .9, -2, FL, Z1 + .2, zt, '#55544f', { skip: 'bn' }); flight(k, -X - .35, X + .35, zt, FL, .05, { rise: .15, tread: .34, hex: '#5f5e59', nose: '#7b7a74', deep: 2 });
for (const u of [-1.35, 1.35]) for (const d of [-.16, .16]) handrail(k, [[u + d, FL, zt - .5], [u + d, FL, zt], [u + d, .05, zt + 1.36]], { h: .85, step: 1.2 }); for (const s of [-1, 1]) handrail(k, [[s * 2.9, FL, zt - .1], [s * 5.2, .5, zt + .15]], { h: .8, step: 1.4, hex: '#5a4b40', mid: false });
for (let i = 0; i < 6; i++) { k.box(-7.7, -6.1, -.2, .3, Z1 - 4.6 - i * 5.6, Z1 - 1.2 - i * 5.6, '#7b7263', { skip: 'b' }); shrub(k, -6.9, Z1 - 2.9 - i * 5.6, .2, .75, { h: .4, seed: i + 3, hex: '#6d5f3e' }); clipped(k, -7, Z1 - 2.1 - i * 5.6, .2, 3.4 + (i % 2) * .6, { pads: 3, r: 1, seed: i * 3 + 1, hex: '#44603a' }); }
fanUnit(k, -X - .5, Z1 - 5.6, { w: .85, h: .75 }); fanUnit(k, -X - .5, Z1 - 11.4, { w: .85, h: .75 });

await publish(k, {
  id: 'mokpo-gyeongdong-catholic-church', name: '목포 경동성당', en: 'Mokpo Gyeongdong Catholic Church', gu: '목포', enGu: 'Mokpo', lat: 34.785204, lon: 126.380877, ry: 1.6326,
  yard: { level: 4.8, outline: [[-9.4, -20.8], [7.3, -20.8], [7.3, 26], [-9.4, 26]], edge: 5, reach: 14 }, footprint: [[-9.4, -20.8], [7.3, -20.8], [7.3, 26], [-9.4, 26]],
  coll: [block(X + .4, L + .3, 12, 0, (Z0 + Z1) / 2 + .1), ...[-1, 1].map(s => block(1.05, .55, 6, s * (X - .72), Z1 + .9)), [-9.4, 7.3, -20.8, 26, .05], [-X + .9, X - .9, Z1, zt, FL], ...[1, 2, 3].map(i => [-X - .35, X + .35, zt + .34 * (i - 1), zt + .34 * i, FL - .15 * i])],
  code: '79/0007640000000/36',
  documented: 'stone church built in 1954 with the support of the Columban mission for the islands of Sinan, the oldest Catholic church building left in Mokpo, 481 m2. The gable front with its buttresses, pointed window, ribbed band and three doors, the bell cote, the two rows of windows between piers and the green roof follow the official photographs.',
  estimated: 'length, width and heading come from the mapped outline of 40.4 x 11.5 m; which end is the front follows from the forecourt and the neighbours in the aerial photograph. Heights, the rear gable, the right side (a copy of the left) and the number of windows are read by eye. The figures in the glass are plain pale fields.',
});
