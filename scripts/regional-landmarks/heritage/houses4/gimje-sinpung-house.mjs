// House of a farm manager at Sinpung-dong, Gimje (1928): a hipped middle part along a passage, a higher gabled wing at the north-east
// end, a small upper storey across the other end, blue painted verges and hoods, and a wall of cast blocks with a gate at the corner.
import { cloudPine, shrub } from '../modern-east/parts-yard.mjs';
import { pots } from '../civic-east/parts-allotment.mjs';
import { cutGable, gableField } from '../civic-east/parts-roofs.mjs';
import { eavePipe, guard } from '../civic-east/parts-fittings.mjs';
import { face } from '../civic-west/parts-front.mjs';
import { struts } from '../civic-west/parts-timber.mjs';
import { COVER, gable, hip, pent } from '../modern-east/parts-roofs.mjs';
import { GREY, yardWall } from './parts-roofs.mjs';
import { ring, shutterBox, storey } from './parts-storey.mjs';
import { anchor, publish, start } from './parts-site.mjs';

const k = start(73), b = k.b, FLOOR = .5, BLUE = '#2a72a8', WOOD = '#41342b', CREAM = '#ddd3b8', PITCH = .52;
const TILE = { ...GREY, lo: '#3c3c3b', hi: '#6a6863', ridge: '#383736', edge: BLUE, under: '#54453a' }, HOOD = { ...COVER.tin, step: .5, rows: 1, lo: '#2f79b0', hi: '#3b88bf', ridge: BLUE, under: '#6a5748', edge: '#246596' };
const look = { tones: ['#5a4030', '#654838', '#4f382b', '#6b4c3a'], timber: WOOD, frame: '#4a392d', bar: '#8a7763', plaster: CREAM, row: .34, batten: 40, foot: '#99938a' };
const tall = { y: FLOOR + .05, h: 1.95, leaves: 4, grid: [2, 4], panel: .22 }, high = { y: 1.45, h: 1.05, leaves: 2, grid: [2, 2] };
const at = f => (u, y, d) => f.w([u, y, d]);
/** Row of blue hoods over openings: x0, x1 along the wall frame. */
const hood = (f, x0, x1, y, out = .62) => { pent(f, x0, x1, y, y + .28, out, { cover: HOOD }); struts(f, [x0 + .1, x1 - .1], y - .5, y + .02, out * .8, WOOD, .07); };

// ---- middle part ----
const M = { x0: -7.9, x1: 3.5, z0: -2.9, z1: 3.1, top: 2.95 }, m = storey(k, ring(M.x0, M.x1, M.z0, M.z1), FLOOR, 1.95, M.top, [
  [{ ...high, x: 1.6, w: 1.7 }, { ...high, x: 5.1, w: 2.6, leaves: 4, grid: [1, 2] }, { ...tall, x: 10.35, w: 1.5, leaves: 2 }], [],
  [{ ...high, x: 1.3, w: 1.3 }, { ...tall, x: 4.6, w: 3.6, lit: true }, { ...tall, x: 8.6, w: 3 }],
  [{ ...high, x: 1.6, w: 1.2, lit: true }, { ...high, x: 4.4, w: 1.6 }],
], look);
hip(k.at((M.x0 + M.x1) / 2, (M.z0 + M.z1) / 2), { X: (M.x1 - M.x0) / 2, Z: (M.z1 - M.z0) / 2, top: M.top + .35, pitch: PITCH, over: .5, cover: TILE });
// Tiled pent roof along the back, a little lower than the main eave, over the glazed passage; its blue hoods below.
pent(k.at(0, M.z0, Math.PI), -M.x1, -M.x0 + .5, 2.74, 3.22, 1.05, { cover: { ...TILE, rows: 1 } }); hood(m[2], .6, 10.4, 2.5, .9);
shutterBox(m[2], 6.5, 7.02, FLOOR, 2.45, { hex: '#5b4132' }); shutterBox(m[0], 2.55, 3.7, 1.3, 2.6, { hex: '#5b4132' }); shutterBox(m[0], 6.5, 7.2, 1.3, 2.6, { hex: '#5b4132' });
hood(m[0], .55, 6.55, 2.62, .8); guard(b, at(m[3]), 1, 2.2, 1.45, 2.5, { out: .16, hex: 0x4a3b33 });

// ---- gabled wing: cream plaster between dark posts, roof above that of the middle part ----
const W = { x0: 3.5, x1: 8, z0: -3.9, z1: 1.5, top: 3.55 }, wall = { ...look, batten: 40, bay: 2.2 };
const w = storey(k, ring(W.x0, W.x1, W.z0, W.z1), FLOOR, FLOOR + .3, W.top, [
  [{ ...high, x: 2.4, w: 1.8, lit: true }], [{ x: 1.15, w: .85, y: 1.6, h: .9, grid: [1, 2] }, { x: 4.4, w: .8, y: .9, h: 1.5, leaves: 1, grid: [1, 2], bar: '#3f7a5c' }],
  [{ ...high, x: 2.5, w: 1.9, y: 1.1, h: 1.2, bar: '#54616a' }], [],
], wall);
const wf = k.at((W.x0 + W.x1) / 2, (W.z0 + W.z1) / 2), wr = cutGable(wf, { X: (W.x1 - W.x0) / 2, Z: (W.z1 - W.z0) / 2, top: W.top, pitch: .56, over: .75, end: .85, cover: TILE, board: BLUE, ridgeScale: 1.15 });
for (const s of [1, -1]) {
  const f = wf.at(s * (W.x1 - W.x0) / 2, 0, s * Math.PI / 2), g = at(f); face(b, g, gableField(wr.line, W.top), .01, 0xddd3b8);
  f.box(-.07, .07, W.top, wr.y - .25, 0, .07, WOOD, { skip: 'nbt' }); f.box(-1.4, 1.4, W.top + .62, W.top + .74, 0, .07, WOOD, { skip: 'n' }); f.box(-2.7, 2.7, W.top - .06, W.top + .08, 0, .09, WOOD, { skip: 'n' });
}
hood(w[2], 1.35, 3.65, 2.46, .7); hood(w[1], .35, 5.1, 2.72, .95);

// ---- upper storey across the south-west end, ridge from front to back ----
const U = { x0: -7.3, x1: -3.6, z0: -2.45, z1: 2.65, top: 5.85 }, u = storey(k, ring(U.x0, U.x1, U.z0, U.z1), 3.1, 5.1, U.top, [
  [{ x: 1.85, w: 2, y: 4.25, h: 1.05, leaves: 4, grid: [1, 2], lit: true }], [{ x: 2.6, w: 1.6, y: 4.5, h: .8, grid: [2, 2] }], [{ x: 1.85, w: 2.1, y: 4.2, h: 1.1, leaves: 2, grid: [2, 2] }], [{ x: 2.5, w: 1.7, y: 4.4, h: .9, grid: [2, 2] }],
], { ...look, foot: null });
const uf = k.at((U.x0 + U.x1) / 2, (U.z0 + U.z1) / 2, Math.PI / 2), ur = cutGable(uf, { X: (U.z1 - U.z0) / 2, Z: (U.x1 - U.x0) / 2, top: U.top, pitch: .55, over: .65, end: .6, cover: { ...TILE, rows: 2 }, board: BLUE });
for (const s of [1, -1]) { const f = uf.at(s * (U.z1 - U.z0) / 2, 0, s * Math.PI / 2); face(b, at(f), gableField(ur.line, U.top), .01, 0xddd3b8); f.box(-.05, .05, U.top, ur.y - .25, 0, .05, WOOD, { skip: 'nbt' }); f.box(-1.8, 1.8, U.top - .05, U.top + .07, 0, .08, WOOD, { skip: 'n' }); }
hood(u[0], .6, 3.1, 5.36, .5); hood(u[2], .6, 3.1, 5.36, .5);

// ---- entrance on the road side under a small gable of its own ----
{
  const x = .55, p = k.at(x, M.z1), g = p.at(0, 1.3); // posts, doors, gable
  for (const s of [-1, 1]) { g.box(s * 1.2 - .07, s * 1.2 + .07, .1, 2.75, -.14, 0, WOOD, { skip: 'bt' }); p.box(Math.min(s * 1.2, s * 1.14), Math.max(s * 1.2, s * 1.14), .2, 2.75, 0, 1.2, CREAM, { skip: 'bn' }); }
  storey(p, ring(-1.05, 1.05, 0, .12), .3, .35, 2.7, [[{ x: 1.05, w: 1.8, y: .36, h: 2, leaves: 2, grid: [3, 4], panel: .3, bar: '#7d5a40', lit: true }], null, null, null], { ...look, bay: 3 });
  gable(p.at(0, .5, Math.PI / 2), { X: .95, Z: 1.25, top: 2.75, pitch: .56, over: .4, end: .3, cover: { ...TILE, rows: 2 }, board: BLUE });
  g.poly([[-1.25, 2.72, 0], [1.25, 2.72, 0], [0, 3.42, 0]], CREAM); g.box(-1.3, 1.3, 2.62, 2.78, -.12, .04, WOOD); g.box(-.05, .05, 2.78, 3.35, 0, .05, WOOD, { skip: 'nbt' });
  p.box(-1.35, 1.35, -2.5, .3, 0, 1.35, '#a39d92', { skip: 'n' }); p.box(-.9, .9, -2.5, .15, 1.35, 1.75, '#aca69a', { skip: 'n' });
}
for (const [f, q, y, o] of [[m[0], .15, 2.9, .5], [m[2], .15, 2.6, 1], [w[2], .15, 3.2, .72], [w[0], 4.35, 3.2, .72]]) eavePipe(b, at(f), q, y, o, .1, 0x2a72a8);

// ---- wall of cast blocks, higher smooth piece and gate at the corner of the lanes ----
{
  const z = -6.5, x = 10.6, blocks = { h: 1.65, block: .42, hex: '#a29b8d' }, plain = { hex: '#cfc7b3', capHex: '#bdb5a3' };
  yardWall(k, [5.9, z], [-9.4, z], 1.65, blocks); yardWall(k, [x, 6.4], [x, -3.2], 1.65, blocks); yardWall(k, [7.9, z], [5.9, z], 1.8, plain); yardWall(k, [x, z], [9.6, z], 2, plain);
  for (const [a, c] of [[9.6, z], [7.9, z], [x, -3.2], [x, z]]) k.box(a - .2, a + .2, -3, 2.3, c - .2, c + .2, '#d3ccb9');
  yardWall(k, [x, -3.2], [x, z], 1.85, { ...plain, block: .42, hex: '#a8a193' });
  for (const s of [1, -1]) { const f = k.at(8.75, z, s > 0 ? Math.PI : 0); f.box(-.65, .65, .1, 1.95, -.03, .03, '#4f7f62', { skip: 'n' }); for (const v of [-.62, -.02, .56]) f.box(v, v + .06, .1, 1.95, .03, .05, '#3f6b51', { skip: 'nb' }); }
  gable(k.at(8.75, z), { X: .95, Z: .3, top: 2.25, pitch: .5, over: .32, end: .2, cover: { ...TILE, rows: 1 }, board: BLUE });
}

// ---- garden towards the road: beds along a cement path, a clipped pine, pots by the wall ----
k.box(-8.2, 8.6, -1.5, .06, 3.75, 5.1, '#aaa498', { amt: .03 });
for (let i = 0; i < 9; i++) shrub(k, -7.6 + i * 1.75, 5.9 + (i % 2) * .45, .55 + (i % 3) * .12, { hex: ['#5f8a3c', '#4f7434', '#7c9a48'][i % 3], seed: i + 2, sub: 0 });
cloudPine(k, 6.8, 6.6, 3.3, { seed: 3 }); pots(b, -7.4, -3.4, 3.55, 6, { seed: 4 }); shrub(k, -8.6, -4.7, .8, { seed: 9, hex: '#4f7434' });

await publish(k, {
  id: 'gimje-sinpung-house', place: 'gimje', record: '79-0001870000000-35', name: '김제 신풍동 일본식 가옥', en: 'Japanese Style House, Sinpung-dong, Gimje',
  ...anchor([35.792213, 126.900993], 0, [0, 0], Math.PI / 4),
  footprint: ring(-9.6, 10.9, -6.8, 7.4),
  coll: [[M.x0, M.x1, M.z0, M.z1, 4.2], [W.x0, W.x1, W.z0, W.z1, 5], [U.x0, U.x1, U.z0, U.z1, 6.8], [-9.4, 7.9, -6.6, -6.4, 1.75], [9.6, 10.7, -6.65, -6.35, 2.1], [10.5, 10.7, -6.5, 6.4, 1.75], [-.8, 1.9, 3.1, 4.45, .3], [-.35, 1.45, 4.45, 4.85, .15], [-8.2, 8.6, 3.75, 5.1, .06]],
  documented: 'House of the manager of a Japanese farm, 1928, two storeys, 99.1 m2, rooms along a middle passage, triple window leaves and boxes outside the wall that take the shutters (three of which are modelled). The gabled wing, the hipped middle part, the small upper storey across the end, the blue verges, gutters and hoods, the brown boards and the block wall with its corner follow the photographs of the record. Place and heading from the regional map, whose outline includes the eaves.',
  estimated: 'which side each photograph shows, wall positions inside the outline, heights, window sizes, the gate leaf and the planting. The passage and the locks of the shutters are inside details that are left out.',
});
