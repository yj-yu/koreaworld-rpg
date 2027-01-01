// Choe Champan house, Pyeongsari, Hadong: the house of the novel Toji built as a set of 14 tiled and
// thatched buildings. Published (ktriptips.com 127664 for the place; knnews.co.kr 325530 for the parts):
// gate range, middle range, women's house, men's hall, detached house with a pond, thatched cottage, shrine.
// Every building stands on its OpenStreetMap outline (ODbL, read as the eave line). Estimated: which
// outline is which building, heights, bays, stone bases fitted to the terrain model, pond and walls.
// Local frame: x to the east end, z to the front (south, over the Akyang fields); y = 0 at 87.8 m.
import { createLeveled, addBox, addPolyFrustum } from '../leveled-kit.mjs';
import { C, steps, tone, masonry, outEdges, body } from './hanok.mjs';
import { place, tileWall, thatch, wing, board, heights, line } from './parts.mjs';
import { shed } from './light.mjs';
import { pavilionRoom } from './hall.mjs';
import { gateRange, yardGate, jars, gardenRock } from './gate.mjs';

export const RY = -.122;
export const ground = heights(-40, -60, 8, [
  [7.6, 6.8, 5.7, 4.7, 3.8, 3.1, 2.5, 1.9, 1.5, 1, .6, .1], [7.5, 6.5, 5.4, 4.5, 3.8, 3.2, 2.7, 2.2, 1.9, 1.5, 1.2, .7], [7.3, 6.5, 5.5, 4.5, 3.8, 3.3, 2.8, 2.3, 2.1, 1.9, 1.4, .9], [7.1, 6.4, 5.5, 4.6, 3.9, 3.3, 2.8, 2.3, 2.1, 1.4, .9, .4],
  [6.9, 5.9, 5.1, 4.5, 3.9, 3.3, 2.7, 2.1, 1.5, .8, .1, -.6], [6.6, 5.7, 4.8, 4, 3.3, 2.6, 2, 1.3, .5, -.5, -1.3, -2], [5.8, 5.1, 4.3, 3.3, 2.3, 1.6, 1, .3, -.5, -1.6, -2.6, -3.4], [4.9, 4.2, 3.3, 2.1, 1.2, .6, 0, -.6, -1.4, -2.5, -3.7, -4.8],
  [4, 3.1, 2, .8, -.2, -.7, -1.1, -1.7, -2.5, -3.5, -4.6, -5.8], [2.6, 1.6, .3, -.8, -1.7, -2.2, -2.5, -3.1, -3.8, -4.6, -5.5, -6.7], [.8, -.3, -1.5, -2.6, -3.2, -3.6, -3.8, -4.3, -5, -5.7, -6.5, -7.5], [-1.1, -2, -3, -3.8, -4.5, -4.8, -4.9, -5.4, -6, -6.6, -7.4, -8.4]]);
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .86, metal: 0 }, emissive: [.95, .74, .44], seed: 6 }), { b, d } = L, W = tone(C.wood, .94), g = ground, Q = Math.PI / 2;
  place(L, { ry: RY }, () => {
    // Gate range along the front, stepped down to the east, and the short range behind it.
    place(L, { x: -2, z: 11.45 }, () => gateRange(L, { y: -.5, deep: -4.6, d: 3.5, t: 4.1, half: 1.7, spikes: true, sign: true, left: null, right: null, frontSteps: 0 }));
    steps(b, -3.7, -.3, 13.6, 17, -3, -.8, 6, 0xa59d8e);
    place(L, { x: -14, z: 11.45 }, () => shed(L, { bays: 7, w: 19.6, z: 3.5, y: .3, deep: -4, front: ['plaster', 'window', 'plaster'], back: ['door', 'plank', 'door', 'plank'] }));
    place(L, { x: 8.1, z: 11.45 }, () => shed(L, { bays: 6, w: 16, z: 3.5, y: -.7, deep: -5, front: ['window', 'plaster', 'plaster'], back: ['plank', 'door', 'door'] }));
    place(L, { x: -7.6, z: 5, ry: Q }, () => shed(L, { bays: 3, w: 7.6, z: 3.5, y: .5, deep: -2.5, front: ['door', 'plank', 'door'], back: ['plaster'] }));
    place(L, { x: -26.5, z: 4.7, ry: Q }, () => shed(L, { bays: 3, w: 7.9, z: 2.6, y: 2.4, deep: -1, over: .7, front: ['plank', 'door', 'plank'] }));
    // Middle range and the women's house: together a closed court on two levels.
    place(L, { x: 2.7, z: -4.7 }, () => { shed(L, { bays: 7, w: 18.8, z: 3.9, y: 1.1, deep: -2, over: .8, front: ['plaster', 'window', 'plank', 'open', 'plaster', 'window', 'plaster'], back: ['plaster', 'door', 'open', 'plank', 'plaster', 'window', 'plaster'] }); steps(b, -1.4, 1.4, 2.36, 4.1, -.2, .8, 3, 0xa59d8e); });
    place(L, { x: 11.35, z: -10.4, ry: -Q }, () => shed(L, { bays: 3, w: 6.6, z: 2.8, y: 1.5, deep: -2, over: .65, front: ['door', 'plank', 'door'], back: ['window', 'plaster'], ends: [0, 0] }));
    place(L, { x: 2, z: -20.4 }, () => { const y = 3.9; shed(L, { bays: 7, w: 16.2, z: 5.4, y, h: 2.7, deep: 0, front: ['door', 'door', 'plank', 'plank', 'door', 'door', 'window'], back: ['window', 'plaster', 'plank', 'plank', 'plaster'], roof: false, out: [.4, .9], over: 0 });
      wing(L, 9, 3.85, y + 2.65, 2.5, { kind: 'paljak', nu: 4, wx: 8.1, wz: 2.75, g: .42, gap: 1.6, lift: .34 }); steps(b, -1.6, 1.6, 3.6, 5.2, 2, y - .3, 4, 0xa59d8e); });
    place(L, { x: -4.45, z: -13, ry: Q }, () => shed(L, { bays: 3, w: 7.2, z: 3.4, y: 3, deep: -1, over: .75, front: ['door', 'door', 'plank'], back: ['plaster'], ends: [1, 0] }));
    // Men's hall on a tall dry-stone base, its pavilion room looking out over the fields.
    place(L, { x: 29.8, z: -5.45 }, () => {
      const y = 1.6, base = y - .5, x0 = 6.7, xs = line(5, x0 * 2), f = { round: 4, lite: true, wood: W, base: .02, head: .26 };
      outEdges(-7.1, 7.1, -3.5, 3.5).forEach((e, i) => { if (i < 2 || i === 3) masonry(b, e, { y0: i ? -3 : -3.4, y1: base - .16, course: .7, len: 1.7, seed: 31 + i, hex: 0x9e978a }); else e.quad(b, 0, e.len, -2, base - .16, 0, 0x968e80); e.quad(b, 0, e.len, -5.2, -2.9, -.02, 0x8d8678); e.bar(b, -.06, e.len + .06, base - .16, base, -.4, .06, 0xb0a99b); });
      b.pushQuad(0, [-6.9, base - .01, -3.3], [-6.9, base - .01, 3.3], [6.9, base - .01, 3.3], [6.9, base - .01, -3.3], 0xb0a48c, [0, 1, 0]);
      addBox(b, -x0, x0, y - .2, y, -2.8, 2.75, W, 0, { bottom: true });
      body(L, { xs, zs: [-2.8, 1.45], y0: y, y1: y + 2.6, r: .14, ...f, sides: { front: ['door', 'door', 'open', 'door', 'door'], back: ['window', 'plaster', 'plank', 'plaster', 'window'], left: 'window', right: 'plaster' }, opt: { bars: 3, lit: true } });
      for (const x of [xs[2], xs[3]]) b.pushQuad(0, [x, y, -2.7], [x, y, 1.4], [x, y + 2.4, 1.4], [x, y + 2.4, -2.7], C.plaster, [1, 0, 0]);
      for (const x of xs.slice(0, 3)) addPolyFrustum(b, { cx: x, cz: 2.65, y0: base, y1: y + 2.6, r0: .15, r1: .14, sides: 5, hex: W, capTop: false });
      addBox(b, -x0 - .1, 2, y + 2.32, y + 2.6, 2.55, 2.75, W, 0, { bottom: true });
      wing(L, 7.9, 4.15, y + 2.5, 2.7, { kind: 'paljak', nu: 4, wx: x0, wz: 2.8, g: .44, gap: 1.6, lift: .38, ridgeLift: .18, rafters: 1.7 }); board(L, -.2, y + 2.1, 1.62, 1.5, .5);
      steps(b, -5.6, -3.4, 3.54, 7.6, -2.4, base, 7, 0xa59d8e);
      place(L, { x: 4.45, z: 3.5 }, () => pavilionRoom(L, { y, u: 2.6, foot: -4.6, stone: -1, zc: .05, gap: 1.4, rise: 2.3 }));
    });
    // House behind the hall, thatched cottage and shrine up the slope.
    place(L, { x: 29, z: -21.2 }, () => shed(L, { bays: 5, w: 10.7, z: 4.8, y: 1.7, deep: -3, over: 1, side: .6, front: ['door', 'plank', 'door', 'door', 'window'], back: ['plaster'] }));
    place(L, { x: 8.6, z: -36, ry: 0 }, () => { shed(L, { bays: 2, w: 3.9, z: 3.8, y: 3, h: 2, deep: .6, roof: false, front: ['door', 'window'], plaster: 0xb39c78 }); thatch(L, { X: 2.75, Z: 3.05, y: 4.95, h: 1.55, ridge: .5, seed: 3 }); });
    place(L, { x: -20.6, z: -48.2, ry: .09 }, () => shed(L, { bays: 3, w: 7.6, z: 3.2, y: 5.9, h: 2.5, deep: 3, over: .75, side: .7, front: ['plank'], wood: 0x7a5641 }));
    // Detached house of the daughter, with a square pond below it.
    place(L, { x: -18.55, z: -21.95 }, () => { const y = 5; shed(L, { bays: 4, w: 10.3, z: 5.6, y, h: 2.55, deep: 2, over: 1.2, side: .8, front: ['door', 'plank', 'plank', 'door'], back: ['plaster'], out: [.4, .8] }); });
    const px = -18.6, pz = -9.2, py = 3.95; for (const [a, c, e, f] of [[-4.2, 4.2, 2.4, 2.8], [-4.2, 4.2, -2.8, -2.4], [-4.2, -3.8, -2.4, 2.4], [3.8, 4.2, -2.4, 2.4]]) addBox(b, px + a, px + c, 1, py + .3, pz + e, pz + f, 0x9d9689);
    b.pushQuad(0, [px - 3.8, py - .02, pz - 2.4], [px - 3.8, py - .02, pz + 2.4], [px + 3.8, py - .02, pz + 2.4], [px + 3.8, py - .02, pz - 2.4], 0x47564f, [0, 1, 0]);
    gardenRock(L, px + .4, pz, py - .2, 1.1, .75, 3); for (let i = 0; i < 1; i++) { const a = i * 2.4, x = px + Math.cos(a) * 2.6, z = pz + Math.sin(a) * 1.6, r = .34; d.pushQuad(0, [x - r, py + .02, z], [x, py + .02, z + r], [x + r, py + .02, z], [x, py + .02, z - r], 0x7d7a52, [0, 1, 0]); }
    // Walls around the house and between its courts.
    tileWall(L, [[-24.4, 13], [-30.5, 13], [-30.5, -24], [-30.5, -53]], g, { seed: 1, h: 1.6, len: 14, deep: 1.4 }); tileWall(L, [[-30.5, -53], [-12, -53], [-12, -41], [14, -41], [38.6, -28]], g, { seed: 2, h: 1.6, len: 14, deep: 1.4 }); tileWall(L, [[38.6, -28], [38.6, -12]], g, { seed: 3, h: 1.6, len: 8, deep: 1.4 });
    tileWall(L, [[38.6, 4.6], [18, 7], [18, 13]], g, { seed: 4, h: 1.5, len: 14, deep: 1.4 }); tileWall(L, [[-10.2, -28], [-10.2, -6]], g, { seed: 5, h: 1.5, len: 11 }); tileWall(L, [[-10.2, -3.6], [-24.4, -3.6], [-30.3, -3.6]], g, { seed: 6, h: 1.5, len: 11 }); place(L, { x: -10.2, z: -4.8, ry: Q }, () => yardGate(L, { y: 1.8 }));
    tileWall(L, [[17, -28], [17, -13]], g, { seed: 7, h: 1.5, len: 8 });
    
  });
  return L;
}
