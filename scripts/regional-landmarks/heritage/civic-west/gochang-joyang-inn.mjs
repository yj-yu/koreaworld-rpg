// Joyang restaurant, Gochang (1935, built as an inn): two boarded storeys on the river street with hooded windows and a white
// plaster band under a tiled hip-and-gable roof, a red pent roof between the floors, one-storey rooms at the right and behind.
import { addBox, addStrut } from '../../../lib/honam-kit.mjs';
import { flat, letters, rect } from '../../../lib/modern-kit.mjs';
import { japaneseRoof } from '../modern-west/parts-roofs.mjs';
import { plinth } from '../modern-west/parts-walls.mjs';
import { plaque, shrub } from '../modern-west/parts-yard.mjs';
import { COVER, gutter, hip, pent, rafters } from '../modern-east/parts-roofs.mjs';
import { anchor, publish, start } from './parts-site.mjs';
import { boardedStorey, cornerPosts, hood, skirtRoof, struts } from './parts-timber.mjs';
import { railFence } from './parts-yard.mjs';

const k = start(35), b = k.b, x0 = -7.9, xm = .9, x1 = 8, zf = 5.9, zb = -2, zr = -10.3, FLOOR = .35, H1 = 3.05, Y2 = 3.35, H2 = 6.15, UP = { x0: x0 + .05, x1: xm, z0: -1.5, z1: 5.65 };
const TAR = ['#2b2a2a', '#343231', '#242424', '#3b3836', '#1f1f20'], WOOD = '#8a5038', DARK = '#26241f';
const look = { tones: TAR, timber: DARK, frame: WOOD, bar: '#9a5d40', row: .3 }, win = { hood: true, leaves: 2, grid: [1, 3] };
const right = (x, z) => k.at(x, z, Math.PI / 2), left = (x, z) => k.at(x, z, -Math.PI / 2), back = (x, z) => k.at(x, z, Math.PI), S = k.at(0, zf);

// ---- ground floor: boards between posts, wide sliding windows, the way in at the left end ----
boardedStorey(S, x0, x1, FLOOR, 2.62, H1 + .1, { ...look, posts: [x0 + .1, -5.65, -3.4, -1.1, xm, 3.2, 5.6, x1 - .1], openings: [
  { x: -4.52, w: 1.9, y: 1, h: 1.4, leaves: 4, grid: [1, 3], lit: true }, { x: -.05, w: 1.7, y: 1, h: 1.4, leaves: 4, grid: [1, 3] },
  { x: 4.4, w: 2, y: FLOOR + .02, h: 2.1, leaves: 4, grid: [1, 4], panel: .3, lit: true }, { x: 6.8, w: 1.5, y: 1.1, h: 1.2 }] });
const L = left(x0, (zf + zb) / 2), half = (zf - zb) / 2;
boardedStorey(L, -half, half, FLOOR, 2.62, H1 + .1, { ...look, posts: [-half + .1, -1.6, .75, half - .1], openings: [{ x: 2.3, w: 1.9, y: FLOOR + .02, h: 2.15, leaves: 2, grid: [2, 4], panel: .35, lit: true }, { x: -2.7, w: 1.4, y: 1.1, h: 1.2 }] });
const B = back((x0 + xm) / 2, zb), bh = (xm - x0) / 2;
boardedStorey(B, -bh, bh, FLOOR, 2.62, H1 + .1, { ...look, posts: [-bh + .1, -1.3, 1.3, bh - .1], openings: [{ x: -2.7, w: 1.6, y: 1.1, h: 1.2 }, { x: 0, w: 1.6, y: FLOOR + .02, h: 2.1, grid: [2, 4], panel: .3 }] });
const R = right(x1, (zf + zr) / 2), rh = (zf - zr) / 2;
boardedStorey(R, -rh, rh, FLOOR, 2.62, H1 + .1, { ...look, posts: [-rh + .1, -5.4, -2.7, 0, 2.7, 5.4, rh - .1], openings: [-6.75, -1.35, 4.05].map((x, i) => ({ x, w: 1.5, y: 1.1, h: 1.2, lit: i === 1 })) });
const W = left(xm, (zb + zr) / 2), wh = (zb - zr) / 2;
boardedStorey(W, -wh, wh, FLOOR, 2.62, H1 + .1, { ...look, posts: [-wh + .1, -1.4, 1.4, wh - .1], openings: [{ x: -2.8, w: 1.5, y: 1.1, h: 1.2 }, { x: .4, w: 1.6, y: FLOOR + .02, h: 2.1, grid: [2, 4], panel: .3 }] });
boardedStorey(back((xm + x1) / 2, zr), -(x1 - xm) / 2, (x1 - xm) / 2, FLOOR, 2.62, H1 + .1, { ...look, posts: [0], openings: [{ x: -1.9, w: 1.4, y: 1.2, h: 1.1 }] });
plinth(b, x0, x1, zb, zf, FLOOR, 0x8c867b, { lip: .05 }); plinth(b, xm, x1, zr, zb, FLOOR, 0x8c867b, { lip: .05 });
flat(b, rect(x0, xm, zb, zf), Y2 - .05, 0x3a3029);
cornerPosts(k, [[x0, zf], [x0, zb], [x1, zf], [x1, zr], [xm, zr]], FLOOR, H1 + .1, DARK); cornerPosts(k, [UP.x0, UP.x1].flatMap(x => [[x, UP.z0], [x, UP.z1]]), Y2, H2, DARK);
// Narrow veranda below the windows of the rooms, on the yard side.
addBox(b, x0 + .6, -.6, .35, .47, zb - .75, zb, 0x7b5b40, 0, { bottom: true }); for (const x of [x0 + .8, -3.9, -.8]) addBox(b, x - .06, x + .06, -1, .35, zb - .68, zb - .56, 0x4c3a2c);

// ---- pent roof of red sheet between the floors, carried by struts ----
const RED = { ...COVER.tin, step: .45, rows: 1, lo: '#7a3a33', hi: '#8c473d', ridge: '#5f2d28', under: '#3a2f28', edge: '#6a342d' }, OUT = 1.1;
skirtRoof(k.at(0, UP.z1), UP.x0, xm + .85, H1 - .02, Y2 + .3, OUT, { cover: RED, mitre: 'l' });
skirtRoof(left(UP.x0, (UP.z0 + UP.z1) / 2), -(UP.z1 - UP.z0) / 2, (UP.z1 - UP.z0) / 2, H1 - .02, Y2 + .3, OUT, { cover: RED, mitre: 'lr' });
skirtRoof(back((UP.x0 + xm) / 2, UP.z0), -(xm - UP.x0) / 2, (xm - UP.x0) / 2, H1 - .02, Y2 + .3, OUT, { cover: RED, mitre: 'r' });
struts(S, [x0 + .1, -5.65, -3.4, -1.1, xm], 2.2, H1 - .08, .85, DARK); struts(L, [-1.6, .75], 2.2, H1 - .08, .8, DARK);
// Tiled canopy over the side entrance, as on the photograph of 2007.
{ const c = left(x0, zf - 1.65); pent(c, -1.4, 1.35, 2.52, 2.95, 1.25, { cover: { ...COVER.tile, rows: 2, step: .28 } }); for (const x of [-1.25, 1.2]) { c.box(x - .06, x + .06, -1, 2.5, 1.02, 1.14, DARK); c.beam([x, 2.45, 0], [x, 2.45, 1.2], .09, .1, DARK); } c.box(-1.5, 1.45, -1, .18, 0, 1.3, '#8f8a80'); }

// ---- upper floor: corridor windows in front, three hooded windows in the end wall ----
const cx = (UP.x0 + UP.x1) / 2, cz = (UP.z0 + UP.z1) / 2, hx = (UP.x1 - UP.x0) / 2, hz = (UP.z1 - UP.z0) / 2, upper = (f, h, posts, openings) => boardedStorey(f, -h, h, Y2, 5.42, H2, { ...look, posts, openings: openings.map(o => ({ ...win, y: 3.98, h: 1.25, ...o })) });
upper(k.at(cx, UP.z1), hx, [-2.75, -.9, .95, 2.8], [{ x: -3.68, w: 1.35, lit: true }, { x: -1.8, w: 1.3 }, { x: 1.9, w: 1.3 }, { x: 3.7, w: 1.3 }]);
upper(left(UP.x0, cz), hz, [-hz + .08, -2, -.65, .75, 2.05, hz - .08], [{ x: 2.75, w: 1.2 }, { x: .05, w: 2, leaves: 4, lit: true }, { x: -2.8, w: 1.1 }]);
upper(back(cx, UP.z0), hx, [-hx + .08, -1.6, 1.6, hx - .08], [{ x: -3, w: 1.6 }, { x: 0, w: 1.6, lit: true }, { x: 3, w: 1.6 }]);
upper(right(UP.x1, cz), hz, [-hz + .08, -1.2, 1.2, hz - .08], [{ x: 0, w: 1.3 }]);
japaneseRoof(b, { X: hx + .95, Z: hz + .95, eave: H2 - .08, ridge: 8.45, cx, cz, wood: 0x4a3a2f, soffit: 0x5d4a3c, tile: 0x565a5c, makse: 0x6b6f70, seg: 3, pitch: .64 });
for (const [f, h] of [[k.at(cx, UP.z1), hx], [back(cx, UP.z0), hx], [left(UP.x0, cz), hz], [right(UP.x1, cz), hz]]) {
  rafters(f, -h, h, 0, H2 + .12, .85, .12, { step: .85, hex: '#4a3a30', tip: '#6a5546' });
  gutter(f, -h - .9, h + .9, H2 - .02, .95, [], { hex: '#8d8f8c' });
}
for (const s of [-1, 1]) { const c = s < 0 ? UP.x0 : UP.x1; addStrut(b, [c + s * .85, H2 - .15, UP.z1 + .95], [c + s * .1, H2 - .75, UP.z1 + .1], .05, 0xa8623f); addStrut(b, [c + s * .1, Y2 + .4, UP.z1 + .1], [c + s * .1, H2 - .75, UP.z1 + .1], .05, 0xa8623f); }

// ---- one-storey rooms: a hipped tile roof that runs back into the yard ----
const low = hip(k.at((xm + x1) / 2, (zf + zr) / 2, Math.PI / 2), { X: rh, Z: (x1 - xm) / 2, top: H1 + .1, pitch: .46, over: .65, cover: { ...COVER.tile, lo: '#484b4c', hi: '#6a6e6f', rows: 2, step: .4 } });
gutter(k.at(0, zf), xm + .2, x1 + .6, low.eave, .65, [x1 - .3], { hex: '#8d8f8c', wall: 0 });
{ const f = k.at(4.4, zf); hood(f, -1.1, 1.1, 2.62, { out: .5, hex: WOOD, drop: .12 }); }

// Name board on the river side, rail fence along the raised street, shrubs and the record stone.
{ const z = UP.z1 + .5, X = [-4.7, .5]; addBox(b, ...X, 5.2, 6, z - .1, z, 0x2f5a44, 0, { bottom: true }); for (const y of [5.2, 5.95]) addBox(b, X[0] - .05, X[1] + .05, y, y + .06, z - .1, z + .04, 0xd8d6cc);
  letters(b, '조양식당', { x: -1.8, y: 5.36, z: z + .01, h: .48, hex: '#eceadf', depth: .03, weight: .13, track: .45 }); for (const x of X) addStrut(b, [x + .2, 5.6, UP.z1], [x + .2, 5.6, z], .035, 0x33302c); }
railFence(b, [[x0 - .4, zf + 1.75], [2.6, zf + 1.75]], { h: .95, hex: 0x4d5b68 }); railFence(b, [[5.9, zf + 1.75], [x1, zf + 1.75]], { h: .95, hex: 0x4d5b68 });
flat(b, rect(2.6, 5.9, zf, zf + 2), .04, 0x9a968c); plaque(b, 6.9, zf + 1.1);
for (const [x, z, r] of [[-6.6, -3.6, .5], [-2.6, -4.6, .7], [-.6, -8.6, .6]]) shrub(b, x, z, r, 0, 0x55703f, Math.round(z * -7));

const MAP = -.18;
await publish(k, {
  id: 'gochang-joyang-inn', town: 'gochang', record: '79-0003250000000-35', name: '고창 조양식당', en: 'Joyang Restaurant, Gochang',
  ...anchor([35.433755, 126.701404], MAP, [-.9, 0], MAP + Math.PI),
  footprint: [[-8.6, -2.8], [-.4, -2.8], [-.4, -11], [8.7, -11], [8.7, 7.2], [-8.6, 7.2]],
  coll: [[x0, xm, zb, zf, 8.4], [xm, x1, zb, zf, 5], [xm, x1, zr, zb, 5]],
  documented: 'Built as an inn in 1935, two storeys, 188.5 m2 on the ground and 254.6 m2 in all, lapped boards in a timber frame, corridors at the front and rear of the upper floor, narrow verandas. Boards, plaster band, hooded windows, red pent roof and rail fence follow the photographs after the repair, the name board and the side canopy those of 2007. Outline and heading from the regional map; the front faces the river street.',
  estimated: 'heights, the yard side, the split between two storeys (63 m2, close to the difference of the areas) and one storey, planting.',
});
