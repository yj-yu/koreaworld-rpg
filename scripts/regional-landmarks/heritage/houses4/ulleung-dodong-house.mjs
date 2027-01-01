// House of a Japanese timber merchant at Dodong-ri, Ulleungdo (1910s): two storeys of lapped boards along the lane to the harbour, a
// green sheet pent roof all round between them, sliding doors on the lane, shutter boxes beside the upper windows.
import { addBox, jitter, panel } from '../../../lib/honam-kit.mjs';
import { nameBoard } from '../civic-west/parts-front.mjs';
import { shopBay, skirtRoof } from '../civic-west/parts-timber.mjs';
import { eavePipe } from '../civic-east/parts-fittings.mjs';
import { COVER, hip } from '../modern-east/parts-roofs.mjs';
import { cloudPine } from '../modern-east/parts-yard.mjs';
import { pots } from '../civic-east/parts-allotment.mjs';
import { edge, ring, shutterBox, storey } from './parts-storey.mjs';
import { anchor, publish, start } from './parts-site.mjs';

const k = start(76), b = k.b, FLOOR = .55, BAND = 3.15, MID = 3.42, UP = 6.05, X0 = -5.36, X1 = 5.9, Z0 = -3.6, Z1 = 3, IN = .75, WOOD = '#3f362f';
const GREEN = { ...COVER.tin, step: .42, rows: 1, round: .32, lo: '#1f7a55', hi: '#2f9468', ridge: '#1c6a4a', under: '#5b4b3c', edge: '#195c41', rw: .16, rh: .1 };
const look = { tones: ['#6a5c50', '#73655a', '#5f5248', '#7a6b5d', '#665a4f'], timber: WOOD, frame: '#54463a', bar: '#8b7c68', row: .23, batten: 40, corner: .2 };
const low = { y: 1.35, h: 1.25, leaves: 4, grid: [1, 4] }, up = { y: 4.3, h: 1.35, leaves: 4, grid: [2, 4] };

// ---- lower storey: lane side with sliding doors, sheet on the near end, windows to the yard ----
const L = X1 - X0, lower = storey(k, ring(X0, X1, Z0, Z1), FLOOR, BAND, BAND, [
  [{ ...low, x: 1.6, w: 1.9, lit: true }], [], [{ ...low, x: 2.2, w: 1.8, leaves: 2 }, { x: 5.1, w: 1.7, y: FLOOR + .03, h: 1.95, grid: [2, 4], panel: .3 }, { ...low, x: 8.8, w: 2.6 }], [{ ...low, x: 1.8, w: 1.6, leaves: 2, lit: true }, { ...low, x: 4.7, w: 1.6, leaves: 2 }],
], { ...look, bay: 1.95, foot: '#8b867b' });
const [lane, end, yard] = lower;
for (const [a, c, leaves, lit] of [[5.25, 6.1, 1, false], [6.8, 9.65, 3, true]]) shopBay(lane, a, c, FLOOR + .02, 2.72, { leaves, grid: [2, 4], wood: '#7a5638', paper: .08, foot: .32, lit });
lane.box(6.16, 6.76, FLOOR + .04, 2.66, .02, .05, '#1d1916', { skip: 'n' }); lane.box(5.1, 9.8, 2.72, 2.88, 0, .13, WOOD, { skip: 'n' }); for (const x of [5.18, 6.13, 6.75, 9.7]) lane.box(x - .07, x + .07, FLOOR, 2.8, 0, .12, WOOD, { skip: 'nb' });
nameBoard(b, (u, y, d) => lane.w([u, y, d]), 10.06, 1.05, 2.85, .3, 0x9a7448, { marks: 9, ink: 0x3a2b1f, d: .06 });
// Corrugated sheet over the boards of the near end.
for (let i = 0, n = 34; i < n; i++) { const w = (end.L - .3) / n, a = .15 + i * w; end.poly([[a, FLOOR - .1, .12], [a + w, FLOOR - .1, .12], [a + w, BAND - .1, .12], [a, BAND - .1, .12]], end.v('#a7a59f', .03), 0, [[-.5, 0, .86], [.5, 0, .86], [.5, 0, .86], [-.5, 0, .86]]); }

// ---- pent roof round the house, upper storey, wide hipped roof ----
const U = ring(X0 + IN, X1 - IN, Z0 + IN, Z1 - IN), PENT = 1.45, eave = MID - .52;
U.forEach((p, i) => { const f = edge(k, p, U[(i + 1) % 4]); skirtRoof(f, 0, f.L, eave, MID + .1, PENT, { cover: GREEN, mitre: 'lr' }); });
const upper = storey(k, U, MID, UP, UP, [
  [{ ...up, x: 3.1, w: 3.1, lit: true }, { ...up, x: 7.2, w: 2.6 }], [{ ...up, x: 3.6, w: 2.1, y: 4.2, h: 1.45, leaves: 2, grid: [3, 4], lit: true }],
  [{ ...up, x: 2.4, w: 2.4 }, { ...up, x: 7.5, w: 2.6, lit: true }], [{ ...up, x: 2, w: 1.9, leaves: 2 }],
], { ...look, bay: 2.7 });
const BOX = '#6e6358';
for (const [f, a, c] of [[upper[0], .25, 1.4], [upper[0], 4.8, 5.85], [upper[0], 8.7, 9.7], [upper[1], .45, 2.3], [upper[2], .3, 1.05], [upper[2], 5, 6.1], [upper[3], 3.2, 4.3]]) shutterBox(f, a, c, up.y - .1, up.y + up.h + .1, { hex: BOX, d: .2 });
hip(k.at((X0 + X1) / 2, (Z0 + Z1) / 2), { X: L / 2 - IN, Z: (Z1 - Z0) / 2 - IN, top: UP, pitch: .36, over: .85, cover: GREEN });
for (const f of upper) { f.box(-.7, f.L + .7, UP - .38, UP - .27, .7, .78, '#4b4037', { skip: 'b' }); for (let i = 0, n = Math.round(f.L / .62); i <= n; i++) f.beam([f.L * i / n, UP - .06, .04], [f.L * i / n, UP - .33, .74], .07, .08, '#4b4037', { ends: '', top: false }); }
for (const [f, u, y, o] of [[upper[0], .1, UP - .2, .75], [upper[2], .1, UP - .2, .75], [yard, .12, eave - .02, .68], [lane, .12, eave - .02, .68]]) eavePipe(b, (x, h, d) => f.w([x, h, d]), u, y, o, f === upper[0] || f === upper[2] ? MID + .1 : .1, 0x6b6a63);

// ---- stone foot along the falling lane, steps, plants on the kerb, benches and jars of the yard ----
for (let i = 0; i < 10; i++) addBox(b, X0 + i * L / 10, X0 + (i + 1) * L / 10 - .02, -3, FLOOR - .16 - (9 - i) * .012, Z1 + .02, Z1 + .34, jitter(b, 0x928c80, .1));
lane.box(5.2, 9.7, -2, .3, .34, .72, '#9f998c', { skip: 'n' });
addBox(b, X1 - 1.15, X1 - .05, -2.5, .5, Z1 + .26, Z1 + .86, 0x8f897e); k.box(X1 - .9, X1 - .25, .5, .72, Z1 + .34, Z1 + .78, '#3a3532'); cloudPine(k, X1 - .57, Z1 + .56, 1.45, { seed: 2, y: .7 });
pots(b, X0 + .4, X0 + 1.5, Z1 + .7, 3, { seed: 7 });
k.box(X0 + .4, X1 - .4, -2.5, .12, Z0 - 2, Z0 - .05, '#9b9589', { amt: .03 }); k.box(-1.2, 1.1, -1, .34, Z0 - .65, Z0 - .06, '#8f897e');
panel(b, (u, y, d) => lane.w([u, y, d]), 8.1, 8.35, 2.92, 3.06, .3, 0xf3e4bd, 2);

await publish(k, {
  id: 'ulleung-dodong-house', place: 'ulleung', record: '79-0002350000000-37', name: '울릉 도동리 일본식 가옥', en: 'Japanese Style House, Dodong-ri, Ulleung',
  ...anchor([37.482878, 130.907124], 0, [2.3, -4.8], Math.PI - .724), town: false,
  footprint: [[-6.7, -5], [6.7, -5], [6.7, 3.2], [-6.7, 3.2]],
  coll: [[X0, X1, Z0, Z1, 3.4], [X0 + IN, X1 - IN, Z0 + IN, Z1 - IN, 7.2], [X0, X1, Z1, Z1 + .34, FLOOR - .16], [X0 + 5.2, X0 + 9.7, Z1 + .34, Z1 + .72, .3], [X1 - 1.15, X1 - .05, Z1 + .26, Z1 + .86, .5], [X0 + .4, X1 - .4, Z0 - 2, Z0, .12], [-1.2, 1.1, Z0 - .65, Z0, .34]],
  documented: 'House built in the 1910s by a Japanese timber merchant, two storeys, 99.19 m2 of building area without later additions and 159.19 m2 in all. The lapped boards, the green pent roof and hipped roof, the sliding doors on the lane, the shutter boxes, the sheet on the near end and the upright board follow the photographs of the record. Place and heading from the mapped outline next to the official point, which way it faces from the photograph along the lane towards the sea.',
  estimated: 'plan (within the mapped outline, whose 78 m2 are less than the recorded building area, so that the lanes at both ends stay free), heights, the yard side, the far end, the bars on the name board, which do not form letters.',
});
