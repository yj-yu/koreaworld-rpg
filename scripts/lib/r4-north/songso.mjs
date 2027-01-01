// Songso old house, Deokcheon village, Cheongsong. Published (encykorea.aks.ac.kr E0015432, csenh.com,
// yeongnam.com 2019-08-27): built about 1880; gate range seven bays by one with a raised gate and red
// spikes; large men's hall five by two bays, hipped and gabled roof; small men's range six bays with the
// middle gate, gable roof; women's house six bays with wings closing a square court; a yard house of
// three bays beside the gate, a straw-roofed mill beyond the court, low screen walls in the front yard.
// The plan follows aerial views (Esri World Imagery, viewed only) and OpenStreetMap outlines (ODbL): a deep
// women's house along the back, one long wing on the right, the hall and its link on the left, two small
// houses in the north-east corner, and the enclosing walls. The house faces east-south-east, back to the
// hill. Estimated: heights, bay widths, openings, and terraces fitted to the terrain model.
// Local frame: x to the right seen from the gate, z to the front; y = 0 at 188 m.
import { createLeveled, addBox, addPolyFrustum, GLOW } from '../leveled-kit.mjs';
import { C, giwaRoof, balustrade, steps, tone, masonry, outEdges, body } from './hanok.mjs';
import { place, tileWall, thatch, wing, room, board, heights, line } from './parts.mjs';

export const RY = 1.1307;
export const ground = heights(-28, -30, 6, [
  [16.6, 14.8, 12.6, 10.4, 8.4, 6.3, 4.3, 2.7, 1.3, 0.3, -0.3, -0.7, -0.9, -0.9],
  [14.4, 12.7, 10.9, 8.9, 7, 5.4, 3.7, 2.2, 0.9, -0.2, -0.7, -1, -1.1, -0.9],
  [12.3, 11, 9.4, 7.8, 6.3, 4.9, 3.5, 2.1, 0.8, -0.3, -0.9, -1.1, -1, -0.6],
  [10.4, 9.4, 8.1, 6.9, 5.7, 4.6, 3.3, 2.1, 0.9, -0.2, -0.9, -1.2, -1, -0.6],
  [8.7, 7.9, 7.1, 6.1, 5, 4, 3.1, 1.9, 0.8, -0.3, -1.1, -1.3, -1.2, -0.8],
  [7.3, 6.6, 5.9, 5.1, 4.2, 3.3, 2.4, 1.5, 0.5, -0.5, -1.2, -1.6, -1.4, -1],
  [5.9, 5.4, 4.8, 4.2, 3.3, 2.4, 1.7, 0.9, 0.1, -0.8, -1.5, -1.8, -1.6, -1.2],
  [4.5, 4.1, 3.7, 3.2, 2.5, 1.7, 0.9, 0.3, -0.4, -1.1, -1.8, -2, -1.8, -1.4],
  [2.9, 2.7, 2.7, 2.4, 1.9, 1.1, 0.4, -0.2, -0.8, -1.5, -2, -2.2, -1.9, -1.5],
  [1.5, 1.5, 1.6, 1.6, 1.4, 0.7, 0, -0.6, -1.2, -1.7, -2.1, -2.2, -1.8, -1.5],
  [0.3, 0.5, 0.7, 0.9, 0.7, 0.2, -0.3, -0.8, -1.3, -1.7, -1.9, -1.8, -1.6, -1.3],
  [-0.5, -0.2, 0, 0.1, 0, -0.3, -0.7, -0.9, -1.1, -1.4, -1.5, -1.4, -1.2, -1.1]]);
export const PARTS = { hall: { x: -4.4, z: 4.2 }, small: { x: 12.6, z: 3 }, inner: { x: 5.4, z: -12.6 }, gate: { x: 5, z: 28.1 }, yard: { x: 21.4, z: 25.7 }, mill: { x: 25.2, z: -5.7 } };
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .86, metal: 0 }, emissive: [.95, .74, .44], seed: 4 }), { b, d } = L, W = tone(C.wood, .94);
  place(L, { ry: RY }, () => {
    // Large men's hall on a high terrace: two heated rooms, open floor, railed veranda along the front.
    place(L, { ...PARTS.hall }, () => {
      const y = 5.4, x0 = 6.8, z0 = 2.7; outEdges(-7.7, 7.7, -3.5, 4.2).forEach((e, i) => { masonry(i === 2 ? d : b, e, { y0: i ? 2 : 1, y1: 4.7, course: .9, len: 2.4, seed: 11 + i, hex: 0xa39b8c }); if (i === 2) e.quad(b, 0, e.len, 2, 4.7, -.02, 0x968e80); e.quad(b, 0, e.len, -1, i ? 2 : 1, 0, 0x8d8678); e.bar(b, -.06, e.len + .06, 4.7, 4.9, -.4, .06, 0xb0a99b); });
      b.pushQuad(0, [-7.5, 4.88, -3.3], [-7.5, 4.88, 4], [7.5, 4.88, 4], [7.5, 4.88, -3.3], 0xb0a48c, [0, 1, 0]);
      addBox(b, -x0, x0, y - .22, y, -z0, z0 + .75, W, 0, { bottom: true });
      body(L, { xs: line(5, x0 * 2), zs: [-z0, 0, z0], y0: y, y1: y + 2.65, r: .17, round: 6, lite: true, wood: W, base: .02, head: .32, sides: { front: 'open', back: ['plaster', 'window', 'plank', 'plank', 'window'], left: ['window', 'plaster'], right: ['window', 'plank'] }, opt: { bars: 4 } });
      place(L, { z: 1.35 }, () => body(L, { xs: line(5, x0 * 2), zs: [-4, 0], y0: y, y1: y + 2.6, r: .12, round: 4, lite: true, wood: W, base: .02, head: .26, sides: { front: ['door', 'door', 'none', 'none', 'door'], back: 'none', left: 'none', right: 'none' }, opt: { lit: true, bars: 5, leaves: 2 } }));
      for (const x of [-1.36, 4.08]) b.pushQuad(0, [x, y, -z0], [x, y, 1.35], [x, y + 2.6, 1.35], [x, y + 2.6, -z0], C.plaster, [1, 0, 0]);
      balustrade(L, [[-x0, y, z0 + .75], [-1.6, y, z0 + .75]], { h: .55, gap: 1.36 }); balustrade(L, [[1.5, y, z0 + .75], [x0, y, z0 + .75], [x0, y, .1]], { h: .55, gap: 1.36 });
      for (const x of [-1.2, 1.3]) addBox(d, x - .5, x + .5, 4.9, 5.15, 3.6, 4, 0x958d7f);
      steps(b, -1.1, 1.3, 4.24, 6.4, 1.8, 4.9, 6, 0xa59d8e);
      giwaRoof(L, { X: 8.55, Z: 4.35, y: y + 2.55, h: 2.75, kind: 'paljak', wx: x0, wz: z0, g: .46, nu: 6, gap: .66, ribW: .105, flat: true, rafters: .9, rafterR: .065, lift: .42, ridgeLift: .2, ridgeH: .4, ornament: .3 }); board(L, .1, y + 2.28, z0 + .12, 1.5, .56);
      // Rear link to the women's court.
      place(L, { x: .1, z: -7.6 }, () => { const q = 5.7; addBox(b, -2.2, 2.2, 2.6, q - .25, -4, 4, 0x9a9284); place(L, { ry: Math.PI / 2 }, () => { body(L, { xs: line(3, 7.4), zs: [-1.7, 1.7], y0: q - .25, y1: q + 2.1, r: .13, round: 4, lite: true, wood: W, base: .02, head: .22, sides: { front: ['window', 'plank', 'none'], back: ['plaster', 'window', 'none'], left: 'plaster', right: 'none' }, opt: { bars: 4 } }); wing(L, 4.9, 2.55, q + 2.05, 1.45, { kind: 'matbae', wx: 3.7, wz: 1.75, nu: 2 }); }); });
    });
    // Small men's range with the middle gate, gable roof.
    place(L, PARTS.small, () => { const y = 3.4; room(L, { bays: 6, w: 14.7, z: 3, y, deep: -.8, h: 2.45, out: [.5, .8], sides: { front: ['open', 'plank', 'door', 'door', 'window', 'plaster'], back: ['open', 'plaster', 'window', 'plaster', 'plank', 'plaster'], left: 'none', right: 'plaster' } });
      const g = -6.12; for (const s of [-1, 1]) { b.pushQuad(0, [g + s * 1.1, y - .1, .1], [g + s * .72, y - .1, 1.15], [g + s * .72, y + 2.1, 1.15], [g + s * 1.1, y + 2.1, .1], tone(W, .8)); for (const u of [.5, 1.5]) d.pushQuad(0, [g + s * 1.09, y + u, .16], [g + s * .73, y + u, 1.17], [g + s * .73, y + u + .1, 1.17], [g + s * 1.09, y + u + .1, .16], 0x3c342b); } addBox(b, -4.9, -4.88, y, y + 2.2, -1.5, 1.5, C.plaster);
      addBox(b, -2.4, 2.4, y - .1, y + .02, 1.5, 2.15, W, 0, { bottom: true }); steps(b, g - .9, g + .9, 2.32, 3.7, 1.1, y - .3, 4, 0xa59d8e); steps(b, -.8, .8, 2.32, 4.1, .7, y - .3, 4, 0x9d9587);
      wing(L, 8.3, 2.75, y + 2.4, 1.85, { kind: 'matbae', nu: 4, wx: 7.45, wz: 1.55, rafters: 1.8 }); });
    // Women's house at the back, higher, with an open floor in the middle.
    place(L, PARTS.inner, () => { const y = 6; room(L, { bays: 6, w: 16.4, z: 7, y, deep: 1, h: 2.7, r: .15, out: [.5, .9], sides: { front: ['door', 'door', 'open', 'open', 'door', 'plank'], back: ['window', 'plaster', 'plank', 'plank', 'window', 'plaster'], left: 'plaster', right: 'window' }, opt: { bars: 4 } });
      for (const x of [-2.6, 2.6]) b.pushQuad(0, [x, y, -3.5], [x, y, 3.5], [x, y + 2.5, 3.5], [x, y + 2.5, -3.5], C.plaster, [1, 0, 0]);
      wing(L, 9.6, 4.9, y + 2.65, 3.1, { kind: 'paljak', nu: 6, wx: 8.2, wz: 3.55, g: .42, gap: .88, lift: .3 }); steps(b, -1.2, 1.2, 4.42, 6.2, 2.9, y - .3, 5, 0x9d9587); });
    // Right wing, stepping down from the women's house to the small range; roof ridges run front to back.
    for (const [z, w, y, n] of [[-11.6, 10.4, 4.9, 3], [-2.2, 8, 3.9, 2]]) place(L, { x: 17.4, z, ry: -Math.PI / 2 }, () => { room(L, { bays: n, w, z: 4.4, y, deep: 0, h: 2.4, out: [.02, .5], sides: { front: ['door', 'plank', 'window', 'door'].slice(0, n), back: ['plaster', 'window', 'plaster', 'plank'].slice(0, n), left: 'plaster', right: 'plaster' } }); wing(L, w / 2 + .7, 3.3, y + 2.35, 1.95, { kind: 'matbae', nu: 2, wx: w / 2, wz: 2.25, ornament: 0 }); });
    // Two small houses in the walled corner on the right.
    for (const [x, z, w, dp, n] of [[29.6, 8.4, 5, 2.8, 2], [37, 23, 9, 4, 3]]) place(L, { x, z, ry: x > 30 ? Math.PI / 2 : 0 }, () => { const y = ground(x, z) + .75; room(L, { bays: n, w, z: dp, y, deep: y - 2.6, h: 2.2, out: [.2, .4], sides: { front: ['door', 'window', 'door'].slice(0, n), back: ['plaster', 'window', 'plaster'].slice(0, n), left: 'plaster', right: 'plaster' } }); wing(L, w / 2 + .7, dp / 2 + .85, y + 2.15, dp * .42, { kind: 'matbae', nu: 2, wx: w / 2, wz: dp / 2 + .05 }); });
    // Gate range: three bays, the raised gate with red spikes, three bays.
    place(L, PARTS.gate, () => {
      const y = 1.35, h = 2.35;
      for (const s of [-1, 1]) place(L, { x: s * 5.35 }, () => { room(L, { bays: 3, w: 7.5, z: 2.7, y, deep: -2.2, h, r: .12, out: [.35, .35], sides: { front: s < 0 ? ['window', 'plaster', 'window'] : ['plaster', 'window', 'plaster'], back: s < 0 ? ['door', 'door', 'plank'] : ['plank', 'plank', 'door'], left: 'plaster', right: 'plaster' } }); wing(L, 4.45, 2.2, y + h - .05, 1.4, { kind: 'matbae', nu: 2, wx: 3.75, wz: 1.4, rafters: 1.2 }); });
      const t = 4.3; for (const e of outEdges(-1.75, 1.75, -1.8, 1.8)) e.quad(b, 0, e.len, -2.2, 1.04, 0, 0x958d7f); b.pushQuad(0, [-1.75, 1.04, -1.8], [-1.75, 1.04, 1.8], [1.75, 1.04, 1.8], [1.75, 1.04, -1.8], 0xaaa294, [0, 1, 0]);
      for (const x of [-1.5, 1.5]) for (const z of [-1.35, 0, 1.35]) addPolyFrustum(b, { cx: x, cz: z, y0: 1, y1: 1 + t, r0: .17, r1: .16, sides: 5, hex: W, capTop: false });
      for (const z of [-1.35, 0, 1.35]) addBox(b, -1.6, 1.6, .72 + t, 1 + t, z - .1, z + .1, W, 0, { bottom: true });
      for (const x of [-1.5, 1.5]) { addBox(b, x - .1, x + .1, .7 + t, 1 + t, -1.4, 1.4, W, 0, { bottom: true }); for (const z of [-1, 1]) addBox(b, x - .05, x + .05, 1.1, .8 + t, Math.min(0, z * 1.3), Math.max(0, z * 1.3), z > 0 ? tone(W, .9) : C.plaster); }
      // Lintel, spikes and two plank leaves standing open.
      addBox(b, -1.4, 1.4, 3.62, 3.86, -.12, .12, W, 0, { bottom: true }); addBox(b, -1.4, 1.4, 4.62, 4.74, -.08, .08, 0x7c3a2c, 0, { bottom: true }); addBox(b, -1.4, 1.4, 1.02, 1.24, -.12, .12, W);
      for (let i = 0; i < 11; i++) { const x = -1.25 + i * .25; b.pushQuad(0, [x - .035, 3.86, .02], [x + .035, 3.86, .02], [x + .035, 4.95, .02], [x - .035, 4.95, .02], 0x8a3b2b, [0, 0, 1]); }
      for (const s of [-1, 1]) { const x = s * 1.28; addBox(b, x - .035, x + .035, 1.26, 3.6, -1.3, -.12, tone(W, .85), 0, { bottom: true }); for (const u of [1.5, 2.4, 3.3]) addBox(d, x - s * .06 - .03, x - s * .06 + .03, u, u + .09, -1.25, -.16, 0x3b352e); }
      wing(L, 2.55, 2.4, .95 + t, 1.6, { kind: 'matbae', nu: 2, wx: 1.6, wz: 1.42, rafters: .8, gap: .5, lift: .24, gable: tone(W, .9) }); board(L, 0, 4.82, 1.46, 1.4, .46);
      steps(b, -1.5, 1.5, 1.8, 2.7, -.6, 1.04, 3, 0xa59d8e); d.pushQuad(GLOW, [-.12, 4.32, .5], [.12, 4.32, .5], [.12, 4.6, .5], [-.12, 4.6, .5], 0xffe2ae, [0, 0, 1]);
    });
    // Yard house beside the gate and the straw-roofed mill beyond the court.
    place(L, PARTS.yard, () => { const y = 0; room(L, { bays: 3, w: 7, z: 2.6, y, deep: -3, h: 2.2, out: [.3, .4], sides: { front: ['plaster', 'window', 'plaster'], back: ['door', 'open', 'plank'], left: 'plaster', right: 'plaster' } }); wing(L, 4.2, 2.1, y + 2.15, 1.35, { kind: 'matbae', nu: 2, wx: 3.5, wz: 1.35 }); });
    place(L, { ...PARTS.mill, ry: -Math.PI / 2 }, () => { const y = 1.5; room(L, { bays: 3, w: 7.8, z: 3.4, y, deep: -2.4, h: 2, out: [.3, .4], opt: { plaster: 0xb39c78 }, sides: { front: ['plank', 'open', 'plaster'], back: ['plaster', 'window', 'plaster'], left: 'plaster', right: 'plaster' } }); thatch(L, { X: 5, Z: 2.8, y: y + 1.95, h: 1.75, seed: 6 }); });
    // Walls: the enclosure, and the low screens that hide the hall from the gate.
    const g = ground, w = (pts, seed, h = 1.7, o = {}) => tileWall(L, pts, g, { seed, h, len: 8, ...o });
    w([[-4.8, 28.1], [-23.9, 28.5], [-21.8, -17.8], [-6, -20]], 1); w([[-6, -20], [24.7, -24.2], [33, 2.5]], 2); w([[33, 2.5], [45, 29.8], [27.8, 29.7], [25.7, 27.4]], 6); w([[14.9, 27.2], [17.4, 26.3]], 3);
    w([[33, 2.5], [25, 3.3], [25.4, 11.6], [27.8, 29.7]], 7, 1.5); w([[6.3, 11.4], [5.6, 21.6]], 4, 1.25, { w: .36, len: 11 }); w([[-13.4, 1], [-21.9, 1]], 5, 1.5);
    // Jar stand behind the women's house.
    for (let i = 0; i < 6; i++) { const x = 23.4 + (i % 3) * .85, z = -10.6 + (i > 2 ? .85 : 0), q = g(x, z) - .1, h = .7 + .13 * (i % 3), a = [0x5c4636, 0x664e3c][i % 2]; addPolyFrustum(b, { cx: x, cz: z, y0: q - .3, y1: q + h * .6, r0: .2, r1: .36, sides: 5, hex: a, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: q + h * .6, y1: q + h, r0: .36, r1: .22, sides: 5, hex: a }); }
  });
  return L;
}
