// Hangae village, Seongju: the bend of the main lane between mud and stone walls, with the houses on both
// sides. Published (encykorea.aks.ac.kr E0069058): large tiled houses of the 18th to 20th century, each
// entered from a side path, men's quarters in front and women's quarters behind; the Hahoe house has a
// U-shaped women's house. Outlines, angles and places of the U-shaped house, the front house, the long
// range at the lane and the straw-roofed range: OpenStreetMap (ODbL); lane line from the same map.
// Estimated: heights, bays, roof types, wall lines beside the lane, both gates, and the men's quarters
// with a raised floor north of the lane (not mapped). No house is named, since the map gives no names.
// World axes, x east, z south, y = 0 at 54 m; plan coordinates below count from 36 m south of the origin.
import { createLeveled, addBox, addPolyFrustum } from '../leveled-kit.mjs';
import { C, balustrade, steps, tone } from './hanok.mjs';
import { place, tileWall, thatch, wing, room, board, heights } from './parts.mjs';

export const DZ = 36;
export const ground = heights(-40, -90, 10, [
  [3.5, 4.7, 5.8, 6.6, 7, 7.9, 9.2, 10.6, 11.7],
  [2.9, 3.9, 4.6, 5.2, 5.7, 6.6, 7.9, 9, 9.9],
  [1.9, 2.5, 3.2, 4.1, 5.1, 6, 6.8, 7.4, 8.2],
  [0.8, 1.3, 2.2, 3.5, 4.9, 5.9, 6, 6.2, 7],
  [-0.1, 0.8, 2.2, 3.5, 4.8, 5.4, 5.2, 5.5, 6.3],
  [-0.3, 0.6, 1.9, 3.3, 4.1, 4.4, 4.5, 5, 5.7],
  [-0.2, 0.3, 1.2, 2.6, 3.1, 3.1, 3.6, 4.4, 5.1],
  [-0.7, -0.3, 0.5, 1.5, 1.8, 1.8, 2.4, 3.4, 4.6],
  [-1.5, -0.9, -0.2, 0.2, 0.4, 0.5, 1, 2.1, 3.2],
  [-2.1, -1.5, -0.9, -0.8, -0.9, -0.8, -0.2, 0.5, 1.4],
  [-2.8, -2.1, -1.5, -1.4, -2, -2.2, -1.5, -0.8, -0.1],
  [-3.3, -2.8, -2.4, -2.3, -2.8, -3.2, -2.8, -2.1, -1.7]]);
export const U = { x: 9, z: -81.6, ry: -.554 }, FRONT = { x: 8.25, z: -1.8, ry: -.553 }, RANGE = { x: -9.9, z: -12.4, ry: -.726 }, STRAW = { x: -25.95, z: -.2, ry: -.521 }, MEN = { x: 11.5, z: -46.5, ry: -.42 }, GATE = { x: 1.2, z: -28.6, ry: .2525 };
export const WALLS = [
  [[-34.5, -14], [-17.7, -21.8], [-4.6, -25.1]], [[7, -28.1], [15.2, -30.2], [31.3, -48.6], [33.6, -51.9], [37.8, -65]], [[37.8, -65], [28, -84.5], [-5, -84.5], [-9.5, -45], [-7.6, -24.4]],
  [[-34.5, -7.6], [-16.2, -16.3]], [[-11.2, -17.9], [14.9, -24.6], [24.5, -17.2], [27.8, -9.4], [27, -2.2]], [[26.7, .4], [25.7, 9.4], [-4, 11.5], [-35, 7.5], [-34.5, -7.6]],
];
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .88, metal: 0 }, emissive: [.95, .74, .44], seed: 8 }), { b, d } = L, W = tone(C.wood, .92), G = (o, a = 0, c = 0) => ground(o.x + a * Math.cos(o.ry) + c * Math.sin(o.ry), o.z - a * Math.sin(o.ry) + c * Math.cos(o.ry));
  place(L, { z: DZ }, () => {
    // U-shaped women's house: a deep main range and two wings toward the south.
    place(L, U, () => {
      const y = 6.7;
      place(L, { x: 8.95, z: 3.7 }, () => { room(L, { bays: 6, w: 15.4, z: 4.4, y, deep: 4, h: 2.65, r: .15, out: [.5, .8], sides: { front: ['none', 'door', 'open', 'open', 'door', 'none'], back: ['window', 'plaster', 'plank', 'plank', 'window', 'plaster'], left: ['window', 'plaster'], right: 'plaster' } }); for (const x of [-2.57, 2.57]) b.pushQuad(0, [x, y, -2.2], [x, y, 2.2], [x, y + 2.4, 2.2], [x, y + 2.4, -2.2], C.plaster, [1, 0, 0]); wing(L, 8.95, 3.6, y + 2.6, 2.4, { kind: 'paljak', nu: 6, wx: 7.7, wz: 2.2, g: .42, lift: .32, rafters: 1.2 }); steps(b, -1.1, 1.1, 3, 4.2, 5.2, y - .3, 3, 0x9d9587); });
      for (const [x, s, w] of [[2.75, 1, 5.2], [15.5, -1, 4.8]]) place(L, { x, z: 7.6, ry: s * Math.PI / 2 }, () => { const q = y - .15; room(L, { bays: 2, w: 5.4, z: 3, y: q, deep: 3.4, h: 2.35, out: [.35, .4], sides: { front: ['door', 'plank'], back: ['window', 'plaster'], left: s > 0 ? 'window' : 'none', right: s > 0 ? 'none' : 'plaster' } }); wing(L, 3.85, w / 2, q + 2.3, 1.5, { kind: 'matbae', nu: 2, wx: 2.75, wz: 1.55, rafters: 1.2 }); });
    });
    // Men's quarters with a raised open floor at one end.
    place(L, MEN, () => { const y = G(MEN, 0, -2) + 1.15, w = 10.8;
      room(L, { bays: 4, w, z: 4, zs: [-2, .9, 2], y, deep: y - 3.2, h: 2.55, r: .15, out: [.5, .5], front: .1, sides: { front: 'open', back: ['window', 'plank', 'window', 'plaster'], left: 'window', right: 'open' } });
      place(L, { x: -1.35, z: .9 }, () => { room(L, { bays: 3, w: 8.1, z: 0, zs: [-.02, 0], y, deep: y - .4, h: 2.5, out: [0, 0], sides: { front: ['door', 'plank', 'door'], back: 'none', left: 'none', right: 'none' }, opt: { lit: true } }); });
      b.pushQuad(0, [2.7, y, -2], [2.7, y, .9], [2.7, y + 2.5, .9], [2.7, y + 2.5, -2], C.plaster, [1, 0, 0]); addBox(b, 2.7, 6, y + .22, y + .4, -2.3, 2.9, W, 0, { bottom: true }); for (const [x, z] of [[2.9, 2.75], [5.85, 2.75], [5.85, -2.15]]) addBox(b, x - .1, x + .1, y - 3, y + .25, z - .1, z + .1, W); balustrade(L, [[2.8, y + .4, 2.85], [5.95, y + .4, 2.85], [5.95, y + .4, -2.2]], { h: .5, gap: 1.05 });
      wing(L, 6.7, 3.35, y + 2.5, 2.2, { kind: 'paljak', nu: 6, wx: 5.4, wz: 2.05, g: .45, lift: .36, rafters: .9, ornament: .24 }); board(L, 0, y + 2.3, 2.14, 1.4, .5); steps(b, -.9, .9, 2.52, 4.2, y - 2, y - .3, 5, 0x9d9587); });
    // Raised gate with one bay on each side, on the north side of the lane.
    place(L, GATE, () => { const g = ground(GATE.x, GATE.z), y = g + .55;
      for (const s of [-1, 1]) place(L, { x: s * 3.05 }, () => { room(L, { bays: 1, w: 3, z: 2.5, y, deep: g - 1.6, h: 2.15, r: .12, out: [.25, .3], sides: { front: s < 0 ? 'window' : 'plaster', back: s < 0 ? 'door' : 'plank', left: 'plaster', right: 'plaster' } }); wing(L, 2.1, 1.95, y + 2.1, 1.2, { kind: 'matbae', nu: 2, wx: 1.5, wz: 1.3, gap: .5, ribW: .09, rafters: .8 }); });
      addBox(b, -1.55, 1.55, g - 1.5, g + .2, -1.6, 1.6, 0xa39b8c); const t = g + 3.95; for (const x of [-1.35, 1.35]) for (const z of [-1.2, 0, 1.2]) addPolyFrustum(b, { cx: x, cz: z, y0: g + .18, y1: t, r0: .15, r1: .14, sides: 5, hex: W, capTop: false }); for (const z of [-1.2, 1.2]) addBox(b, -1.45, 1.45, t - .24, t, z - .09, z + .09, W, 0, { bottom: true }); for (const x of [-1.35, 1.35]) addBox(b, x - .05, x + .05, y + 2, t, -1.2, 1.2, C.plaster);
      addBox(b, -1.3, 1.3, g + 2.75, g + 2.97, -.12, .12, W, 0, { bottom: true }); addBox(b, -1.3, 1.3, g + .2, g + .38, -.1, .1, W); for (const s of [-1, 1]) { b.pushQuad(0, [s * 1.15, g + .4, -.12], [s * .95, g + .4, -1.3], [s * .95, g + 2.72, -1.3], [s * 1.15, g + 2.72, -.12], tone(W, .85)); for (const v of [.8, 2.1]) d.pushQuad(0, [s * 1.12, g + v, -.16], [s * .92, g + v, -1.3], [s * .92, g + v + .1, -1.3], [s * 1.12, g + v + .1, -.16], 0x3c342b); }
      for (let i = 0; i < 9; i++) d.pushQuad(0, [-1.2 + i * .3 - .03, g + 2.97, .02], [-1.2 + i * .3 + .03, g + 2.97, .02], [-1.2 + i * .3 + .03, t - .24, .02], [-1.2 + i * .3 - .03, t - .24, .02], tone(W, .8), [0, 0, 1]);
      wing(L, 2.25, 2.1, t, 1.4, { kind: 'matbae', nu: 2, wx: 1.45, wz: 1.25, gap: .45, ribW: .08, rafters: .6, lift: .22, gable: tone(W, .9) }); });
    // Houses south of the lane.
    place(L, FRONT, () => { const y = .45; room(L, { bays: 4, w: 10, z: 3.9, y, deep: -3, h: 2.5, r: .14, out: [.5, .7], sides: { front: ['door', 'open', 'door', 'plaster'], back: ['window', 'plank', 'window', 'plaster'], left: 'plaster', right: 'window' } }); wing(L, 6.05, 3, y + 2.45, 2.05, { kind: 'paljak', nu: 4, wx: 5, wz: 1.95, g: .43, lift: .3, rafters: 1.2 }); steps(b, -2.1, -.4, 2.66, 3.9, -1.4, y - .3, 4, 0x9d9587); });
    place(L, RANGE, () => { const y = 1.75; room(L, { bays: 5, w: 10.4, z: 2.8, y, deep: -1.6, h: 2.25, out: [.3, .4], sides: { front: ['plank', 'door', 'door', 'plank', 'plaster'], back: ['plaster', 'window', 'plaster', 'window', 'plaster'], left: 'plaster', right: 'plaster' } }); wing(L, 5.95, 2.2, y + 2.2, 1.45, { kind: 'matbae', nu: 4, wx: 5.2, wz: 1.45, rafters: 1.2 }); });
    place(L, STRAW, () => { const y = -.55; room(L, { bays: 4, w: 8.2, z: 2.9, y, deep: -3.6, h: 2, out: [.3, .4], opt: { plaster: 0xb39c78 }, sides: { front: ['door', 'plank', 'door', 'open'], back: ['plaster', 'window', 'plaster', 'plaster'], left: 'plaster', right: 'plaster' } }); thatch(L, { X: 5, Z: 2.35, y: y + 1.95, h: 1.6, seed: 5 }); });
    // Walls along the lane and round the yards, with a small gap for the south gate.
    WALLS.forEach((p, i) => tileWall(L, p, ground, { seed: i + 1, h: i % 2 ? 1.65 : 1.8, len: i === 2 || i === 5 ? 9 : 6, deep: 1.1, hex: 0x9c8c71 }));
    for (let i = 0; i < 6; i++) { const x = 29.5 + (i % 3) * .85, z = -72 + (i > 2 ? .85 : 0), q = ground(x, z) - .1, h = .7 + .13 * (i % 3), a = [0x5c4636, 0x664e3c][i % 2]; addPolyFrustum(b, { cx: x, cz: z, y0: q - .3, y1: q + h * .6, r0: .2, r1: .36, sides: 5, hex: a, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: q + h * .6, y1: q + h, r0: .36, r1: .22, sides: 5, hex: a }); }
  });
  return L;
}
