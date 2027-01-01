// Okbong Catholic Church, Jinju (1933, longer since 1952 and 1967): one long red brick hall on a planted bank above the
// garden, tall arched lights between piers, doors with round windows above them, a slim belfry with a sheet metal spire.
//   node scripts/regional-landmarks/heritage/churches2/jinju-okbong-catholic-church.mjs
import { finish, source } from '../churches-east/parts-finish.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { box, disc, round_ } from '../churches-east/parts-walls.mjs';
import { gable } from '../churches-east/parts-roofs.mjs';
import { board, boulders, clipped, flight, handrail, shrub, statue, terrace } from '../churches-east/parts-yard.mjs';
import { corbels } from '../industry/parts-brick.mjs';
import { brickWall, headers } from './parts-brickwork.mjs';
import { archDoor, dress } from './parts-openings.mjs';
import { cap, corners, cross, spire, stage } from './parts-tower.mjs';

const k = new Kit({ seed: 154, rough: .9 }).at(0, 0, 0, .6), B = { tones: ['#93503f', '#99563f', '#8d4c3b', '#9b5945', '#904e3e'], line: '#a87565' }, PALE = '#dcd8cd', ROOF = '#9db4bd', ZINC = '#c4cbce', STONE = '#a9a498';
const HW = 5.3, ZB = -16.6, ZF = 13.4, EAVE = 5.7, RIDGE = 8.3, BASE = -5, light = { trim: PALE, tw: .1, td: .05, frame: '#e2e0d8', glass: '#40504e', nv: 2, nh: 4, sillHex: STONE, sillW: .3, warm: '#92805a' };

// Course of projecting brick above the foot, broken at the doors.
function plinth(f, half, doors, gap) { const e = [-half, ...doors.flatMap(u => [u - gap, u + gap]), half]; for (let i = 0; i < e.length; i += 2) f.box(e[i], e[i + 1], .42, .6, 0, .17, B.tones[3], { skip: 'n' }); }

// ---- sides. The garden side has two doors, bays of tall lights between piers and a round window over each door -------------
for (const s of [-1, 1]) {
  const f = k.at(s * HW, (ZB + ZF) / 2, s * Math.PI / 2), L = (ZF - ZB) / 2, n = 11, bay = 2 * L / n, at = i => -L + bay * (i + .5), doors = s < 0 ? [2, 8] : [8];
  const tall = [], D = [], eye = []; for (let i = 0; i < n; i++) if (doors.includes(i)) { D.push(round_(at(i), 0, 1.55, 2.75)); eye.push(disc(at(i), 3.85, .42, 10)); } else tall.push(round_(at(i), 1.15, .95, 2.95, { n: 6 }));
  brickWall(f, box(0, BASE, 2 * L, EAVE - BASE), [...tall, ...D, ...eye], B, { dressed: false }); dress(f, tall, { ...light, edge: 0 }); dress(f, eye, { ...light, nh: 2, lit: 0 });
  for (const H of D) { const u = (H[0][0] + H[1][0]) / 2; archDoor(f, H, 2, { hex: '#4a6470', trim: PALE, tw: .14, panels: [[.05, .3, 'panel'], [.36, .94, 'glass']], head: '#5c7078' }); f.box(u - 1.05, u + 1.05, -1, 0, 0, .95, STONE, { skip: 'nb' }); f.box(u - 1.05, u + 1.05, -1, -.17, .95, 1.3, STONE, { skip: 'nb' }); headers(f, u, 1.55, 2.75, B, { n: 8, t: .3 }); }
  tall.forEach(P => headers(f, (P[0][0] + P[1][0]) / 2, .95, 4.1, B, { n: 5, t: .3 })); // brick arch over the pale moulding
  for (let i = 0; i <= n; i++) { const u = Math.max(-L + .2, Math.min(L - .2, -L + bay * i)); f.box(u - .2, u + .2, BASE, EAVE - .45, 0, .14, B.tones[i % 3], { skip: 'nb' }); }
  plinth(f, L, doors.map(at), .95); f.box(-L, L, BASE, 0, 0, .1, STONE, { skip: 'nb' }); corbels(f, -L, L, EAVE, { step: 1.6, tones: B.tones });
}
const roof = { hex: ROOF, seam: '#b4c6cd', pitch: 1.5, soffit: '#d5d6d2', fascia: '#7f96a0', t: .16 };
gable(k, { X: HW + .5, z0: ZB - .35, z1: ZF + .3, eave: EAVE, ridge: RIDGE, ...roof });
for (const [z, dir] of [[ZB, Math.PI], [ZF, 0]]) { // gable ends, the front one half hidden by the tower
  const f = k.at(0, z, dir), P = [[-HW, BASE], [HW, BASE], [HW, EAVE], [0, RIDGE - .12], [-HW, EAVE]], H = dir ? [round_(-2.9, 1.15, .95, 2.95), round_(2.9, 1.15, .95, 2.95), disc(0, 5.7, .55, 12)] : [-3.55, 3.55].map(u => round_(u, 1.15, .95, 2.95));
  brickWall(f, P, H, B, light); for (const s of [-1, 1]) f.box(s * (HW - .2) - .2, s * (HW - .2) + .2, BASE, EAVE - .2, 0, .14, B.tones[1], { skip: 'nb' }); f.box(-HW, HW, .42, .6, 0, .17, B.tones[3], { skip: 'n' });
}
{ // low sacristy added at the rear on the side of the hill, estimated
  const f = k.at(0, ZB - 2.2, Math.PI);
  f.box(-3.1, 3.1, BASE, 2.9, -2.2, 0, B.tones[1], { skip: 'nbt' }); dress(f, [box(-1.5, 1.1, 1, 1.2), box(1.5, 1.1, 1, 1.2)], { ...light, nh: 2, d: -.02, lit: 0 }); k.poly([[3.4, 2.85, ZB - 2.5], [-3.4, 2.85, ZB - 2.5], [-3.4, 3.6, ZB], [3.4, 3.6, ZB]], '#8aa3ad'); k.poly([[-3.4, 2.72, ZB - 2.5], [3.4, 2.72, ZB - 2.5], [3.4, 2.85, ZB - 2.5], [-3.4, 2.85, ZB - 2.5]], '#6f8892');
}
// ---- belfry in four storeys ------------------------------------------------------------------------------------------------
{
  const w = 1.75, X = [-w, w], Z = [ZF, ZF + 3.35], zc = (Z[0] + Z[1]) / 2, D = round_(0, .05, 1.65, 3), skin = (y0, y1) => (f, h) => brickWall(f, box(0, y0, 2 * f.half, y1 - y0), h, B, { t: 0, dressed: false });
  const F = stage(k, X, Z, [BASE, 5.9], B.tones[0], { skip: 'n', skin: skin(BASE, 5.9), sets: [{ on: 's', P: D, bare: 1 }, { on: 'ew', P: round_(0, 1.15, .95, 2.95), ...light }] });
  archDoor(F.s, D, 2.15, { hex: '#5b3a2c', trim: PALE, tw: .16, head: '#c9a55a', headLit: true }); headers(F.s, 0, 1.65, 3.05, B, { t: .42, n: 10 }); corners(F, BASE, 5.6, .5, .14, B.tones[1], 'sew'); for (const s of 'sew') plinth(F[s], F[s].half, s === 's' ? [0] : [], 1);
  let y = cap(k, X, Z, 5.9, [[.14, .1], [.12, .2]], B.tones[3]);
  const G = stage(k, X, Z, [y, 8.75], B.tones[0], { skin: skin(y, 8.75), sets: [{ on: 'sew', P: round_(0, 6.65, .85, 1.7), ...light, nh: 3, lit: 0 }] }); corners(G, y, 8.6, .45, .12, B.tones[1]); y = cap(k, X, Z, 8.75, [[.12, .1], [.12, .2]], B.tones[3]);
  const O = stage(k, X, Z, [y, 10.7], B.tones[0], { skin: skin(y, 10.7), sets: [{ on: 'senw', P: disc(0, 9.85, .45, 12), ...light, nh: 2, lit: 0 }] }); corners(O, y, 10.6, .45, .12, B.tones[1]); for (const f of Object.values(O)) headers(f, 0, .95, 10.35, B, { n: 6, t: .2 }); y = cap(k, X, Z, 10.7, [[.12, .1], [.1, .18]], B.tones[3]);
  const T = stage(k, X, Z, [y, 13.1], B.tones[0], { skin: skin(y, 13.1), sets: [-.6, .6].map(u => ({ on: 'senw', P: round_(u, y + .3, .72, 1.6), trim: PALE, tw: .08, td: .05, kind: 'louvre', slat: '#7a7469', sillHex: null })) }); corners(T, y, 12.95, .4, .12, B.tones[1]);
  y = cap(k, X, Z, 13.1, [[.12, .12], [.12, .24], [.1, .34]], B.tones[3]); spire(k, 0, zc, y, 4.9, 1.22, { n: 8, hex: ZINC, flare: 1.14, bands: 2 }); cross(k, 0, zc, y + 4.6, 1.4, '#8f9698', { ball: .1, t: .05 });
}
// ---- terrace, concrete stair of 1991, planted bank down to the garden ------------------------------------------------------------
const yt = -.05, G = [-8.6, -4.2];
terrace(k, [[-8.7, ZB - 2.6], [-8.7, ZF + 6.2], [6.2, ZF + 6.2], [6.2, ZB - 2.6]], yt, { deep: 5.5, top: '#a8a296', side: '#938d80', rim: '#bcb6a8' });
{ const e = flight(k, -2.4, 2.4, ZF + 6.2, yt, -1.05, { hex: '#b3aea2', cheek: .25, deep: 3 }); for (const x of [-2.5, 2.5]) handrail(k, [[x, yt + .12, ZF + 6.2], [x, -.93, e]], { step: 2 }); handrail(k, [[-8.5, yt, ZB - 2.3], [-8.5, yt, ZF + 6]], { hex: '#7f8a86', step: 3.4, mid: false }); }
const low = -3.3; k.poly([[-13.2, low - 1.4, ZB - 1], [-13.2, low - 1.4, ZF + 4], [-13.2, low, ZF + 4], [-13.2, low, ZB - 1]], '#7d7568'); k.poly([[-13.2, low, ZF + 4], [-8.7, yt - .5, ZF + 4], [-8.7, yt - .5, ZB - 1], [-13.2, low, ZB - 1]], '#5f6f43'); k.poly([[-13.2, low - 2, ZF + 4], [-8.7, low - 2, ZF + 4], [-8.7, yt - .5, ZF + 4], [-13.2, low, ZF + 4]], '#736b5c'); k.poly([[-8.7, low - 2, ZB - 1], [-13.2, low - 2, ZB - 1], [-13.2, low, ZB - 1], [-8.7, yt - .5, ZB - 1]], '#736b5c');
boulders(k, [[-13, ZB - .6, low - .1], [-13, ZF + 3.6, low - .1]], { h: .65, size: 2.4 }); boulders(k, [[-10.7, ZB + 1, -1.75], [-10.7, ZF + 2, -1.75]], { h: .6, size: 3 });
for (let i = 0; i < 12; i++) shrub(k, G[0] - .9 - (i % 3) * 1.25, ZB + 1.2 + i * 2.6, yt - .55 - (i % 3) * .95, .7 + .15 * (i % 2), { h: .6, seed: 90 + i, hex: i % 4 ? '#4b6a3a' : '#6f7f3c' });
[[-12, -12, 3.2], [-11.4, -3.5, 2.6], [-12, 6.5, 3.4]].forEach(([x, z, h], i) => clipped(k, x, z, -2.6, h, { seed: 21 + i, pads: 3 })); statue(k, -6.6, ZF + 3.6, yt, { h: 1.6, base: 1.1 }); board(k, 4.6, ZF + 4.6, yt, -.2);

await finish(k, {
  id: 'jinju-okbong-catholic-church', name: '진주 옥봉성당', en: 'Okbong Catholic Church, Jinju', gu: '진주', enGu: 'Jinju', lat: 35.198382, lon: 128.087565, ry: .232, near: 1500, night: 1, town: false,
  yard: { level: 45.4, outline: [[-5, -19], [6.4, -19], [6.4, 19.5], [-5, 19.5]], edge: 0, reach: 8 },
  footprint: [[-13.6, -19.4], [6.4, -19.4], [6.4, 23], [-13.6, 23]], coll: [[-HW, HW, ZB - 2.2, ZF, 9], [-8.7, 6.2, ZB - 2.6, ZF + 6.2, .55], [-1.75, 1.75, ZF, ZF + 3.35, 14]],
  notes: source(154, '79/0001540000000/38') + ': brick church of 1933 on the site of a timber one, repaired and lengthened in 1952 and again in 1967, new roof and concrete stair in 1991, 438.27 m2. Plan 33.5 x 11.5 m from the regional map. Bays of arched lights, doors with round windows above, slim belfry, metal spire, pale sheet roof and the planted bank above the garden follow the official photographs. Heights are read off the photographs. The side towards the hill, the rear with its low room, the front door, the statue and the plants are estimated.',
});
