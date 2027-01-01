// Old main building of Dongsan Hospital, Daegu: 48 m of red painted brick over a low ground floor, white bands, and a parapet set with
// diamonds, framed fields and a shaped gable. The porch in the middle was taken down in 2010 and is not built. The later wings of the
// hospital behind it, one block with it on the map, are plain bodies.
import { addBox, bar, panel, wallFrame } from '../../../lib/honam-kit.mjs';
import { flat, prism, rect, windowsAll } from '../../../lib/modern-kit.mjs';
import { downpipe } from '../modern-west/parts-yard.mjs';
import { diamond, ribbon } from '../civic3/parts-relief.mjs';
import { slab as shaped } from '../civic-west/parts-front.mjs';
import { deepDoor, landing } from '../schools-east/parts-fronts.mjs';
import { placeAt, publish, start } from '../schools-west/parts-site.mjs';
import { banded, slab, spread } from '../schools-west/parts-walls.mjs';
import { whiteSash } from './parts-brick.mjs';
import { light, pierRow } from './parts-colonnade.mjs';

const b = start(1931), BRICK = 0x953530, WHITE = 0xe2dcc8, FOOT = 0x9b9ba6, ALU = 0xb4bbb8, PIPE = 0x2c3a35, GREEN = 0x93a878;
const X = 24, ZB = -7, ZP = 6.1, ZM = 5.3, ZE = 2.9, PL = -15.8, PR = 11, PE = 18.8, CX = (PL + PR) / 2, CORN = 10.75, TOP = 12.2;
const at = (side, d) => wallFrame(side, d), hollow = { cols: 1, rows: 1, lit: 0, depth: .14, frame: ALU };

/** Wall of the three storeys. U: axes of the upper windows as [u, width], low: those of the ground floor. */
function wall(f, u0, u1, U, low, { step = 0 } = {}) {
  const open = [...U.flatMap(([u, w]) => [[4.35, 2.15], [7.95, 2.1]].map(([y, h]) => ({ u, y, w, h }))), ...low.map(([u, w]) => ({ u, y: 1.05, w, h: 1.55 }))];
  banded(b, f, u0, u1, .95, TOP - .15, open.map(o => ({ ...o, ...hollow })), { hex: BRICK, row: .7, run: 4.2, amount: .07 }); slab(b, f, u0, u1, -3.4, .95, .08, FOOT);
  for (const o of open) { whiteSash(b, f, o, { frame: ALU, low: .62, t: .06 }); if (o.y > 3) slab(b, f, o.u - o.w / 2 - .14, o.u + o.w / 2 + .14, o.y - .2, o.y, .14, WHITE, { under: true }); }
  slab(b, f, u0 - step, u1 + step, 3, 3.5, .1, WHITE, { under: true }); slab(b, f, u0 - step, u1 + step, 3.5, 3.68, .2, WHITE, { under: true });
  slab(b, f, u0 - step, u1 + step, CORN, CORN + .3, .16, WHITE, { under: true }); slab(b, f, u0 - step, u1 + step, CORN + .3, CORN + .46, .34, WHITE, { under: true });
  slab(b, f, u0 - step, u1 + step, TOP - .15, TOP + .04, .12, WHITE, { under: true }); b.pushQuad(0, f(u0, TOP + .04, 0), f(u1, TOP + .04, 0), f(u1, TOP + .04, -.35), f(u0, TOP + .04, -.35), WHITE);
  b.pushQuad(0, f(u1, TOP - .9, -.35), f(u0, TOP - .9, -.35), f(u0, TOP + .04, -.35), f(u1, TOP + .04, -.35), GREEN);
}
const gems = (f, U, r = .22) => { for (const u of U) diamond(b, f, u, 11.66, r, WHITE); };
/** Framed field of a pavilion parapet between two hooked strips. */
function field(f, u) {
  ribbon(b, f, [[u - .95, 11.4], [u + .95, 11.4], [u + .95, 11.95], [u - .95, 11.95]], .13, WHITE, { closed: true });
  for (const s of [-1, 1]) shaped(b, f, s < 0 ? [[u - 1.7, 11.3], [u - 1.42, 11.3], [u - 1.42, TOP - .15], [u - 2.1, TOP - .15], [u - 2.1, 11.85], [u - 1.7, 11.85]] : [[u + 1.42, 11.3], [u + 1.7, 11.3], [u + 1.7, 11.85], [u + 2.1, 11.85], [u + 2.1, TOP - .15], [u + 1.42, TOP - .15]], 0, .06, WHITE);
}
// Middle: thirteen axes in groups of four, five and four between downpipes. The brickwork behind the lost porch is darker and greyer.
{
  const f = at('front', ZM), U = spread(PL + .5, PR - .5, 13).map((u, i) => [u, [1.02, 1.3, 1.02, 1.25][i % 4]]);
  wall(f, PL, PR, U, [...spread(PL + .8, CX - 4.6, 4), ...spread(CX + 4.6, PR - .8, 4)].map(u => [u, 1.5]));
  panel(b, f, CX - 4.3, CX + 4.3, 3.7, 4.12, .015, 0x74504c); for (const [a, c] of [[CX - 4.3, CX - 2.1], [CX + 2.1, CX + 4.3]]) panel(b, f, a, c, .95, 2.98, .015, 0x74504c);
  // Shallow lobby box that closes the wall where the porch stood.
  const g = at('front', ZM + 1); deepDoor(b, g, CX, .15, 3.4, 2.6, { depth: .8, wall: 0x6d6a68, frame: 0x8f9696, leaves: 4, top: .5 });
  for (const s of [-1, 1]) bar(b, g, CX + (s < 0 ? -2.1 : 1.7), CX + (s < 0 ? -1.7 : 2.1), -2.5, 2.98, -1, 0, 0x7d3a35); bar(b, g, CX - 2.2, CX + 2.2, 2.75, 3.1, -1, .1, WHITE); landing(b, CX, 4, ZM + 1, .9, .15, 0xaaa79f, { n: 1 });
  gems(f, [PL + 1.5, PL + 3.6, PL + 5.8, PR - 5.8, PR - 3.6, PR - 1.5]);
  // Raised piece of the parapet with its stepped gable and the ribbon that repeats the outline.
  const P = [[-5.2, TOP], [5.2, TOP], [5.2, TOP + .32], [2, TOP + .32], [0, TOP + 1.35], [-2, TOP + .32], [-5.2, TOP + .32]].map(([u, y]) => [u + CX, y]);
  shaped(b, f, P, -.35, 0, BRICK, { back: true }); ribbon(b, f, P.slice(2), .2, WHITE, { d0: -.42, d1: .14 });
  ribbon(b, f, [[-3.3, 11.45], [3.3, 11.45], [3.3, 11.95], [1.55, 11.95], [0, 12.85], [-1.55, 11.95], [-3.3, 11.95]].map(([u, y]) => [u + CX, y]), .14, WHITE, { closed: true, d1: .15 });
  for (const s of [-1, 1]) slab(b, f, CX + s * 4.35 - .2, CX + s * 4.35 + .2, 11.35, TOP + .2, .15, WHITE);
  for (const u of [PL + .3, CX - 5.1, CX + 5.1]) downpipe(b, f, u, .2, CORN - .3, PIPE, .04);
}
// Pavilions, the set-back bay on the right, ends and rear.
{
  const f = at('front', ZP), e = at('front', ZE), pair = c => [[c - 1.95, 1.75], [c + 1.95, 1.75]];
  for (const [a, c] of [[-X, PL], [PR, PE]]) { const m = (a + c) / 2; wall(f, a, c, pair(m), pair(m), { step: .1 }); gems(f, [a + .8, c - .8]); field(f, m); downpipe(b, f, m, .2, CORN - .3, PIPE, .04); }
  wall(e, PE, X, [[20.2, 1.15], [22.6, 1.2]], [[21.6, 1.7]]); gems(e, [21.4]); downpipe(b, e, 21.3, 2.8, CORN - .3, PIPE, .04);
  for (const [side, d, u0, u1] of [['right', PL, -ZP, -ZM], ['left', -PR, ZM, ZP]]) wall(at(side, d), u0, u1, [], []);
  wall(at('right', PE), -ZP, -ZE, [[-4.5, 1.05]], [[-4.5, 1.05]]); wall(at('right', X), -ZE, -ZB, [[-.9, 1.25], [2.2, 1.25], [5.2, 1.25]], [[-.9, 1.5], [3.6, 1.5]]); gems(at('right', X), [-1.6, 1, 3.6, 6]);
  wall(at('left', X), ZB, ZP, [-5, -1.7, 1.7, 4.6].map(u => [u, 1.3]), [-3.4, 3.4].map(u => [u, 1.5])); gems(at('left', X), [-5.6, -3, 2.4, 5]);
  wall(at('back', -ZB), -X, X, spread(-X, X, 16).map((u, i) => [u, i % 3 ? 1.2 : 1.45]), spread(-X, X, 9).map(u => [u, 1.5]));
}
// Flat roof with the sheds that were put up on it: a brick lift house, a tin roofed store and a green shelter.
flat(b, [[-X, ZB], [X, ZB], [X, ZE], [PE, ZE], [PE, ZP], [PR, ZP], [PR, ZM], [PL, ZM], [PL, ZP], [-X, ZP]], TOP - .85, 0x9b9388);
addBox(b, -9.5, -2.5, TOP - .85, TOP + 1.6, -5.2, .6, 0x7b5a4c); addBox(b, -10.3, -1.6, TOP + 1.6, TOP + 1.78, -6, 1.6, 0x8a847c, 0, { bottom: true }); addBox(b, -7.6, -4.2, TOP + 1.78, TOP + 3.3, -4.6, -1.6, 0x8c4a3a); addBox(b, -7.8, -4, TOP + 3.3, TOP + 3.5, -4.8, -1.4, GREEN, 0, { bottom: true });
addBox(b, -2.5, 3.4, TOP - .85, TOP + .95, -5, -.6, 0xc3cc9c); addBox(b, -2.7, 3.7, TOP + .95, TOP + 1.1, -5.3, -.2, 0x8a847c, 0, { bottom: true }); addBox(b, -16.6, -13.6, TOP - .85, TOP + 1.3, -3.4, .2, 0xa9513d);
prism(b, rect(14.6, 20.4, -5.6, -1.4), TOP - .85, TOP + .7, '#8c4a3a', { roofHex: '#93a878' });

// Later hospital: lobby wing beside the old hall, long wings with bands of windows, a stone clad stair tower. Only their masses.
{
  const plain = (x0, x1, z0, z1, floors, fh, o = {}) => { const P = rect(x0, x1, z0, z1), y = floors * fh + .6; prism(b, P, -3.4, y, '#dcdccf', { roofHex: '#a39a8c' }); windowsAll(b, P, { floors, fh, bay: 7, style: 'ribbon', sill: 1.1, head: .75, glass: '#52666a', frame: '#c9ccc4', margin: 1.2, lit: .25, ...o }); };
  plain(-99.4, -8, -34, -14.5, 5, 3.5); plain(-99.4, -14, -71.6, -52, 4, 3.5); plain(4, 23.6, -40.5, -16, 4, 3.6); plain(-34, -14, -52, -34, 4, 3.5, { minEdge: 19 });
  prism(b, rect(-7.6, 2.6, -26, -13.5), -3.4, 25, '#8f9294', { roofHex: '#7f8283' });
  const t = at('front', -13.5); for (let i = 0; i < 6; i++) { panel(b, t, -1.1, .9, 4.4 + i * 3.4, 6.4 + i * 3.4, .05, 0xe2dfd4); panel(b, t, -.8, .6, 4.7 + i * 3.4, 6.1 + i * 3.4, .07, 0x46545c, 1); } for (const u of [1.35, 1.85, 2.35]) bar(b, t, u - .1, u + .1, 0, 25.6, 0, .4, 0xe2dfd4);
  const f = at('front', 4.6), x0 = -66, x1 = -X - .3, y = 8.4; prism(b, rect(x0, x1, -13, 3.8), -3.4, y, '#d4d4c8', { roofHex: '#a39a8c' }); bar(b, f, x0, x1, y - .7, y + .5, -.8, 1, 0xdcdccf); bar(b, f, x0, x1, 3.6, 4.4, -.8, .5, 0xdcdccf);
  pierRow(b, f, x0, x1, -3, y - .7, 12, (i, a, c) => { light(b, f, a, c, .3, 3.6, -.6, { frame: 0x8f9696, cols: 2 }); panel(b, f, a, c, 4.4, 5.3, -.55, 0x8fa9a3); light(b, f, a, c, 5.3, y - .7, -.6, { frame: 0x8f9696, cols: 2 }); }, { w: .4, deep: .8, hex: 0xdcdccf, course: 12 });
}

await publish(b, {
  id: 'daegu-dongsan-hospital-old-hall', record: '79-0000150000000-22', name: '대구 동산병원 구관', en: 'Old Main Building of Dongsan Hospital, Daegu', gu: '대구', enGu: 'Daegu',
  ...placeAt([35.869009, 128.58261], -1.4849, [-6.1, 0]),
  footprint: [[-99.6, -72.5], [7, -72.5], [7, -41.3], [24.3, -41.3], [24.3, ZP + .4], [2.2, ZP + .4], [2.2, 7.6], [-6.8, 7.6], [-6.8, ZP + .4], [-66.3, ZP + .4], [-66.3, -14.2], [-99.6, -14.2]],
  coll: [[-X, PE, ZB, ZM, TOP], [PE, X, ZB, ZE, TOP], [-X, PL, ZM, ZP, TOP], [PR, PE, ZM, ZP, TOP], [CX - 2.1, CX + 2.1, ZM, ZM + .3, 3], [CX - 2, CX + 2, ZM + .3, ZM + 1.9, .15], [-99.4, -8, -34, -14.5, 18.1], [-99.4, -14, -71.6, -52, 14.6], [4, 23.6, -40.5, -16, 15], [-34, -14, -52, -34, 14.6], [-7.6, 2.6, -26, -13.5, 25], [-66, -24.3, -13, 4.6, 8.9]],
  documented: 'Mission hospital of 1931 in one straight block with rooms on both sides of a corridor; the porch that stood before the middle was removed in 2010 for metro line 3 and is left out; floor area 2,015 m2.',
  estimated: 'plan of 48 by 13 m from the floor area and the photographs, which were taken with the porch still standing, because the map draws the whole hospital as one block of 9,695 m2; its south west corner gives place and heading. Heights, the closed entrance, the rear and the roof sheds are estimates too. The later wings behind are masses only, and window air conditioners and signs are left out.',
});
