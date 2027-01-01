// Japanese style house at Sujeong-dong, Busan (1943): a timber house of two storeys with glazed galleries, a tiled entrance porch, a masonry
// wing with a roof terrace on its right, all on a raised garden behind a retaining wall, with a tiled gate of three bays above side steps.
import { flat, prism } from '../../../lib/modern-kit.mjs';
import { boulders } from '../churches-west/parts-stone.mjs';
import { chimney } from '../churches2/parts-brickwork.mjs';
import { eavePipe, guard } from '../civic-east/parts-fittings.mjs';
import { shopBay, struts } from '../civic-west/parts-timber.mjs';
import { turnedBlock } from '../industry/parts-site.mjs';
import { gable, hip, pent } from '../modern-east/parts-roofs.mjs';
import { cloudPine, shrub } from '../modern-east/parts-yard.mjs';
import { rockWall } from '../schools-east/parts-stone.mjs';
import { forkedTree } from '../schools3/parts-verandah.mjs';
import { GREY, hipGable, yardWall } from './parts-roofs.mjs';
import { ring, shutterBox, storey } from './parts-storey.mjs';
import { anchor, publish, start } from './parts-site.mjs';

const k = start(1943), b = k.b, Y = 1.7, FLOOR = Y + .5, MID = 5.1, UP = 5.35, TOP = 7.95, coll = [];
const WOOD = '#2f2722', WALL = '#e4dfd0', BRICK = { tones: ['#8a4a3a', '#97523f', '#7c4234'], line: '#a98f7d' }, TILE = { ...GREY, step: .75, rows: 2, lo: '#3a3f43', hi: '#62686d', ridge: '#2f3336', under: '#4a3b30', edge: '#33291f' };
const look = { tones: ['#4a3a30', '#523f34', '#42342b', '#574438'], timber: WOOD, frame: '#3a2e27', bar: '#6d5644', plaster: WALL, row: .6, batten: 40, foot: '#8f8a80' };
const at = f => (u, y, d) => f.w([u, y, d]), B = { x0: -6.5, x1: 6.5, z0: -11.2, z1: -3 }, L = B.x1 - B.x0;

// ---- raised garden: earth body, the street frame S runs along the foot of the wall from the gate (x 0) down to the corner (x 12.4) ----
const S = k.at(-3.6, 9.4, .294), P = (x, z) => { const [a, , c] = S.w([x, 0, z]); return [a, c]; };
const YARD = [[-12.3, -12.8], [13.5, -12.8], [13.8, -3], [12.2, 3.6], P(12.4, 0), P(0, 0), P(0, 1.4), P(-5, 1.4), [-12.3, 3]];
prism(b, YARD, -4, Y, '#7f776a', { roofHex: '#8d8468' }); coll.push({ pts: YARD, h: Y });
{
  const stone = { hex: 0x8c857a, row: .55, len: 1.35, rough: .07, tint: .25, warm: 0x77695c }, up = k.at(0, 0, 0, Y), cap = { h: 1.45, hex: '#e9e6dc', cap: { ...TILE, step: 2, round: .3 }, deep: .15 };
  rockWall(b, at(S), 0, 12.4, -1.6, Y - .02, [], stone); rockWall(b, at(S.at(0, 1.4)), -5, 0, -1, Y - .02, [], stone);
  const E = [P(12.4, 0), [12.2, 3.6], [13.8, -3]]; E.slice(1).forEach((q, i) => { const p = E[i], f = k.at(p[0], p[1], Math.atan2(p[1] - q[1], q[0] - p[0])); rockWall(b, at(f), 0, Math.hypot(q[0] - p[0], q[1] - p[1]), -1.5, Y - .02, [], { ...stone, len: 1.8 }); });
  for (const [p, q] of [[P(.1, -.2), P(12.4, -.2)], [P(12.3, -.2), [12.05, 3.5]], [[12.05, 3.5], [13.6, -3]], [[13.6, -3], [13.3, -12.6]], [[13.3, -12.6], [-12.1, -12.6]], [[-12.1, -12.6], [-12.1, 3]], [[-12.1, 3], P(-4.8, .4)]]) { const f = yardWall(up, p, q, cap.h, cap); coll.push(turnedBlock(f, 0, Math.hypot(q[0] - p[0], q[1] - p[1]), -.12, .12, cap.h)); }
  // Rendered field on the street wall, brick bed with a pale kerb at its foot.
  S.box(6.1, 11.6, Y + .5, Y + 1.05, -.12, -.07, '#cfc9ba', { skip: 'n' }); S.box(6, 12.5, -2, .25, .02, .62, '#8f4d3b', { skip: 'n', amt: .03 }); S.box(5.95, 12.55, .25, .33, .02, .66, '#b9b2a5', { skip: 'n' });
  for (let i = 0; i < 6; i++) { const [x, z] = P(6.6 + i * 1.08, .32); shrub(k, x, z, .3, { y: .25, h: .22, hex: i % 2 ? '#587a39' : '#6e8a44', seed: i + 40, sub: 0 }); }
}

// ---- steps along the wall, iron railing, gate of three bays: boarded sides, two leaves in the middle ----
{
  const n = 12, t = .47, y1 = -.15, h = (Y - y1) / n;
  for (let i = 0; i < n; i++) { const y = Y - h * (i + 1); S.box(i * t, (i + 1) * t, -2.4, y, 0, 1.4, i % 2 ? '#a8a398' : '#b0aba0', { skip: 'bnw', low: .85 }); if (i % 2) coll.push(turnedBlock(S, (i - 1) * t, (i + 1) * t, 0, 1.4, y)); }
  const rail = [[-4.9, Y], [0, Y], [n * t, y1 + h]]; for (const v of [.45, .92]) rail.slice(1).forEach((q, i) => S.beam([rail[i][0], rail[i][1] + v, 1.34], [q[0], q[1] + v, 1.34], .04, .04, '#7e8586', { ends: '' }));
  for (let i = 0; i <= 9; i++) { const x = -4.9 + i * (4.9 + n * t) / 9, y = x < 0 ? Y : Y - (x / t) * h; S.box(x - .02, x + .02, y - .1, y + .92, 1.32, 1.36, '#7e8586', { skip: 'bt' }); }
  const G = S.at(-2.4, -.9, 0, Y), w = 2.2, top = 2.5; G.box(-w - .25, w + .25, -.1, .1, -1.1, 1.1, '#a8a195', { skip: 'b' });
  for (const e of [-1, 1]) { // boarded side bays, the leaves of the middle bay stand open towards the garden
    const [a, c] = e < 0 ? [-w, -.95] : [.95, w]; storey(G, ring(a, c, -.75, .75), .1, top - .5, top, [[], [], [], []], { ...look, foot: null, corner: .16 }); coll.push(turnedBlock(G, a, c, -.75, .75, top));
    G.box(e * .92 - .03, e * .92 + .03, .14, 2.1, -1.55, -.72, '#5b4536', { skip: '' });
  }
  for (const s of [1, -1]) { const g = G.at(0, s * .75, s > 0 ? 0 : Math.PI); g.box(-.95, .95, 2.12, 2.3, -.12, .04, WOOD, { skip: '' }); g.poly([[-.95, 2.3, 0], [.95, 2.3, 0], [.95, top, 0], [-.95, top, 0]], WALL); }
  gable(G, { X: w, Z: .75, top, pitch: .55, over: .7, end: .4, cover: TILE, board: WOOD }); struts(G.at(0, .75), [-w, -.95, .95, w], top - .55, top - .1, .55, WOOD, .08);
  coll.push(turnedBlock(G, -w - .25, w + .25, -1.1, 1.1, .1));
  G.box(-.1, .1, top - .62, top - .4, .82, 1, '#f2e4bf', { bucket: 2, skip: 't' });
}

// ---- timber body: gallery with sliding glass below and above, plaster under the eaves, pent roof between the storeys ----
const tall = { y: FLOOR + .05, h: 2.05, leaves: 4, grid: [1, 3], panel: .16 }, mid = { y: FLOOR + .85, h: 1.15, leaves: 2, grid: [1, 3] }, high = { y: UP + .62, h: 1.35, leaves: 4, grid: [1, 2] };
const [front, right, back, left] = storey(k, ring(B.x0, B.x1, B.z0, B.z1), FLOOR, MID - .55, MID, [
  [{ ...tall, x: 1.75, w: 2.9, lit: true }, { ...tall, x: 4.85, w: 2.9 }, { ...tall, x: 7.6, w: 2.1, leaves: 2 }], [], [{ ...mid, x: 2, w: 1.7 }, { ...mid, x: 5.6, w: 1.7, lit: true }, { ...mid, x: 9.6, w: 2.4, leaves: 4 }], [{ ...tall, x: 6.5, w: 2.2, leaves: 2 }],
], { ...look, bay: 1.86, deep: 2.5 });
pent(k.at(0, B.z1), B.x0 - .5, B.x1 + .1, MID - .42, MID + .22, 1.15, { cover: { ...TILE, rows: 1, step: .62 } }); pent(k.at(B.x0, (B.z0 + B.z1) / 2 + 1.4, -Math.PI / 2), -2.6, 3.2, MID - .42, MID + .22, 1.15, { cover: { ...TILE, rows: 1, step: .62 } }); pent(k.at(0, B.z0, Math.PI), -B.x1, -B.x0, MID - .42, MID + .22, 1, { cover: { ...TILE, rows: 1 } });
const upper = storey(k, ring(B.x0, B.x1, B.z0, B.z1), MID, TOP - .62, TOP, [
  [{ ...high, x: 2.1, w: 3.1 }, { ...high, x: 5.65, w: 3.1, lit: true }, { ...high, x: 9.4, w: 2.9 }], [{ ...high, x: 2.2, w: 2, leaves: 2 }, { ...high, x: 5.8, w: 1.6, leaves: 2, lit: true }],
  [{ ...high, x: 2.4, w: 2.2, leaves: 2 }, { ...high, x: 10.8, w: 1.6, leaves: 2 }], [{ ...high, x: 2.4, w: 1.8, leaves: 2 }, { ...high, x: 5.9, w: 2.4 }],
], { ...look, bay: 1.86, foot: null });
guard(b, at(upper[0]), .5, 7.3, high.y - .05, high.y + .72, { out: .3, step: .5, hex: 0x3a2e27 }); shutterBox(upper[0], 11.15, 12.4, high.y - .1, high.y + high.h + .1, { hex: '#4d3c32' }); shutterBox(front, .02, .28, FLOOR, FLOOR + 2.15, { hex: '#4d3c32', n: 2 }); shutterBox(upper[3], 3.6, 4.5, high.y - .1, high.y + high.h + .1, { hex: '#4d3c32' });
const roof = k.at(0, (B.z0 + B.z1) / 2); hipGable(roof, { X: L / 2, Z: (B.z1 - B.z0) / 2, top: TOP, pitch: .46, over: .95, iz: 2.1, cover: TILE, board: WOOD, field: WALL, slats: 4 });
for (const [f, u, y, o] of [[upper[0], .1, TOP - .25, .85], [upper[0], L - .1, TOP - .25, .85], [upper[2], .1, TOP - .25, .85]]) eavePipe(b, at(f), u, y, o, MID + .25, 0x6d5b48);
coll.push([B.x0, B.x1, B.z0, B.z1, TOP + .9]);

// ---- low hipped wing on the left, store shed beside it ----
storey(k, ring(-11.3, B.x0, -11.4, -6), FLOOR, MID - 1.1, MID - .55, [[{ ...mid, x: 2.4, w: 2.4, leaves: 4, h: 1 }], null, [], [{ ...mid, x: 2.7, w: 1.7, h: 1 }]], { ...look, deep: 2.5 });
hip(k.at(-8.6, -8.7), { X: 2.7, Z: 2.65, top: MID - .55, pitch: .42, over: .65, cover: { ...TILE, rows: 1 } }); coll.push([-11.3, B.x0, -11.4, -6, 5.6]);
storey(k, ring(-11.6, -8.7, -4.2, 0), Y + .15, Y + 2, Y + 2.3, [[], [{ x: 2.1, w: 1.5, y: Y + .2, h: 1.7, leaves: 2, grid: [1, 1], panel: .95 }], [], []], { ...look, deep: 2 });
gable(k.at(-10.15, -2.1, Math.PI / 2), { X: 2.1, Z: 1.45, top: Y + 2.3, pitch: .45, over: .4, end: .3, cover: { ...TILE, rows: 1 }, board: WOOD }); coll.push([-11.6, -8.7, -4.2, 0, 5]);
for (const s of [1, -1]) { const g = k.at(-10.15, s > 0 ? 0 : -4.2, s > 0 ? 0 : Math.PI); g.poly([[-1.45, Y + 2.28, 0], [1.45, Y + 2.28, 0], [0, Y + 3, 0]], '#4a3a30'); }

// ---- masonry wing on the right: rendered brick, barred windows, white balustrade round its flat roof, brick stack ----
{
  const x0 = B.x1, x1 = 12, z0 = -10, z1 = -2.7, y = 5.2, f = k.at(x0, z1), e = k.at(x1, z1, Math.PI / 2), n = k.at(x1, z0, Math.PI), render = '#c4a493';
  k.box(x0, x1, -2, Y + .45, z0 - .05, z1 + .05, '#8a5243', { skip: 'bwt', amt: .03 }); k.box(x0, x1, Y + .45, y, z0, z1, render, { skip: 'bwt', amt: .02 }); flat(b, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y + .1, '#9d988d');
  for (const [g, us] of [[f, [1.55, 4]], [e, [1.7, 5.4]], [n, [2.8]]]) {
    const W = g === e ? z1 - z0 : x1 - x0; g.box(-.12, W + .12, y - .12, y + .12, -.2, .16, '#e6e2d8', { skip: 'n' }); g.box(0, W, Y + .4, Y + .52, 0, .06, '#a5735f', { skip: 'n' });
    for (const u of us) { g.box(u - .72, u + .72, Y + 1.25, Y + 2.85, 0, .05, '#8a4a3a', { skip: 'n' }); g.poly([[u - .6, Y + 1.35, .06], [u + .6, Y + 1.35, .06], [u + .6, Y + 2.75, .06], [u - .6, Y + 2.75, .06]], u < 2 ? '#cdb98a' : '#46545c', u < 2 ? 2 : 1); g.box(u - .03, u + .03, Y + 1.35, Y + 2.75, .06, .1, '#d9d5c8', { skip: 'nbt' }); g.box(u - .6, u + .6, Y + 2.2, Y + 2.26, .06, .1, '#d9d5c8', { skip: 'new' }); g.box(u - .82, u + .82, Y + 1.13, Y + 1.25, 0, .13, '#b9aa9a', { skip: 'n' }); guard(b, at(g), u - .62, u + .62, Y + 1.4, Y + 2.1, { out: .16, step: .4, hex: 0xe4e2da }); }
    const m = Math.round(W / .6); g.box(-.05, W + .05, y + .95, y + 1.05, -.12, .06, '#efeee8', { skip: '' }); for (let i = 0; i <= m; i++) { const u = W * i / m, big = i % 4 === 0; g.box(u - (big ? .07 : .03), u + (big ? .07 : .03), y + .12, y + .95, -.09, .03, '#efeee8', { skip: big ? 'bt' : 'btn' }); }
  }
  chimney(k, 9.2, -8.6, y, 10.6, .95, .95, BRICK, { cope: '#8a4a3a', pots: 0 }); coll.push([x0, x1, z0, z1, y + .1]);
}

// ---- entrance porch: tiled roof with a boarded gable to the garden, white panels beside the sliding doors, lamp, stone step ----
{
  const x = 3.95, zf = .1, p = k.at(x, zf), F = Y + .22, top = 4.75, w = 1.65;
  k.box(x - w - .2, x + w + .2, Y - .4, F, B.z1, zf + .25, '#9b958a', { skip: 'bn' }); k.box(x - 1.2, x + 1.2, Y - .3, Y + .1, zf + .25, zf + .85, '#aaa498', { skip: 'bn' }); coll.push([x - w - .2, x + w + .2, B.z1, zf + .25, F], [x - 1.2, x + 1.2, zf + .25, zf + .85, Y + .1]);
  for (const s of [-1, 1]) { p.box(s * w - .1, s * w + .1, F, top, -.2, 0, WOOD, { skip: 'bt' }); const side = k.at(x + s * w, (B.z1 + zf) / 2, s * Math.PI / 2), h = (zf - B.z1) / 2; storey(side.at(-h, 0), [[0, 0], [2 * h, 0]], F, top - .9, top, [[{ x: h, w: 1.2, y: F + 1, h: .9, leaves: 2, grid: [2, 3] }], null], { ...look, foot: null, corner: .02 }); }
  const d = k.at(x, zf - .75); d.box(-w, w, top - .55, top, -.1, .02, '#4a3a30', { skip: 'nb' }); d.box(-w, w, top - .62, top - .5, -.1, .06, WOOD, { skip: 'n' });
  for (const s of [-1, 1]) { d.box(s * 1.35 - .3, s * 1.35 + .3, F, F + .85, -.05, .01, '#4a3a30', { skip: 'n' }); d.box(s * 1.35 - .3, s * 1.35 + .3, F + .85, F + 1.6, -.05, .01, '#efece2', { skip: 'n' }); d.box(s * 1.35 - .3, s * 1.35 + .3, F + 1.6, top - .55, -.05, .01, WALL, { skip: 'n' }); d.box(s * 1.05 - .05, s * 1.05 + .05, F, top - .5, -.05, .07, WOOD, { skip: 'nb' }); }
  shopBay(d.at(0, -.04), -1, 1, F + .02, F + 1.98, { leaves: 2, grid: [2, 4], wood: '#6b4a34', paper: .1, foot: .24, lit: true }); d.box(-1, 1, F + 1.98, F + 2.06, -.05, .06, WOOD, { skip: 'n' }); d.poly([[-1, F + 2.06, 0], [1, F + 2.06, 0], [1, top - .6, 0], [-1, top - .6, 0]], WALL);
  p.box(-w - .1, w + .1, top - .22, top, -.22, .04, WOOD); p.poly([[-w, top - .02, -.8], [w, top - .02, -.8], [w, top - .02, 0], [-w, top - .02, 0]].reverse(), '#5a4636'); p.box(-.16, .16, top - .36, top - .23, -.5, -.18, '#f5e6bd', { bucket: 2, skip: 't' });
  hipGable(k.at(x, (B.z1 + zf) / 2, Math.PI / 2), { X: (zf - B.z1) / 2, Z: w, top, pitch: .56, over: .75, iz: 1.35, end: .28, cover: { ...TILE, rows: 1 }, board: WOOD, field: '#4f3f34', slats: 6 });
}

// ---- garden: stepping stones from the gate to the porch, boulders, clipped pines and round shrubs, the big tree by the gate ----
const step = (t, a, c) => a + (c - a) * t, G0 = P(-2.4, -2.4);
for (let i = 0; i < 9; i++) { const t = i / 8, x = step(t, G0[0], 3.7) - Math.sin(t * 3.1) * 1.1, z = step(t, G0[1], 1.35), f = k.at(x, z, i * 1.3); f.box(-.42, .42, Y - .2, Y + .05, -.3, .3, ['#a8a297', '#989286', '#b2aca0'][i % 3], { skip: 'b', amt: .06 }); }
boulders(b, [[6.2, 1.2], [8.4, 2.2], [11.2, 1.6]], Y - .1, Y + .6, { size: 1.1 }); boulders(b, [[-5.6, .2], [-2.4, .9], [1.2, .3]], Y - .1, Y + .35, { size: .95 });
cloudPine(k, -4.6, 2.2, 3.4, { seed: 2, y: Y }); cloudPine(k, 8.6, .4, 4.2, { seed: 5, y: Y + .3 });
forkedTree(b, -1.8, Y - .1, 6.3, [[.6, 1.3, 4.4], [3.2, 1.5, 5]], { r: .24, crown: 1.7, leaf: 0x3f6330, seed: 6 });
[[-1.2, 1.8, .75], [.9, 1.5, .55], [-6.8, 1.4, .85], [6.7, 3, .6], [5.9, 4.4, .7], [-7.6, 4.6, .8], [7.6, 3.9, .5], [-2.8, 4.6, .6], [10.2, 2.9, .75]].forEach(([x, z, r], i) => shrub(k, x, z, r, { y: Y - .05, hex: ['#4d7434', '#5d8440', '#6e9440', '#3f6630'][i % 4], seed: i + 11, sub: r > .8 ? 1 : 0 }));
k.box(-5.35, -4.95, Y - .1, Y + .75, .95, 1.35, '#a39d92'); k.box(-5.5, -4.8, Y + .75, Y + 1.15, .8, 1.5, '#b0aa9e', { skip: '' }); k.box(-5.6, -4.7, Y + 1.15, Y + 1.32, .7, 1.6, '#98928a', { skip: '' }); // stone lantern

await publish(k, {
  id: 'busan-sujeong-house', place: 'busan', record: '79-0003300000000-21', name: '부산 수정동 일본식 가옥', en: 'Japanese Style House, Sujeong-dong, Busan',
  ...anchor([35.125661, 129.042676], .19, [-2, 3], .19), town: false, footprint: YARD, coll,
  documented: 'Japanese style house of 1943 with a gate of three bays under a gabled roof and a main building that faces south, two storeys, 204.79 m2 on the ground and 332.76 m2 in all, and a store of 12.4 m2. Masonry on the right of the entrance, timber for the rest, galleries with sliding glass upstairs. The porch with its boarded gable and white panels, the clipped garden with boulders, the wall over its retaining wall, the side steps with their railing, the brick bed, the white balustrade of the roof terrace and the brick stack follow the photographs of the record.',
  estimated: 'the heading and the line of the front come from the mapped outline (426 m2, more than the house, so later parts are included), the plan inside it from the recorded areas. Heights, the back, the left wing, the place of the store, the exact place of gate and steps and the planting are assumptions. The rooms with their tatami and alcoves are not modelled.',
});
