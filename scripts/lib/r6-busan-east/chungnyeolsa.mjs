// Chungnyeolsa shrine, Anrak-dong. Plan: six OpenStreetMap roof outlines (ODbL) on one axis, turned 13.5 degrees.
// Which outline is which hall follows the visit described at ohmynews.com A0002228857 and the site list at
// busan.go.kr/cys_eng/visit: outer gate, memorial hall left and lecture hall right behind it, steps, inner gate,
// Uiyeolgak to the left, main hall at the top. Estimated: heights, bays, roof forms, colours, terraces, stairs, walls.
import { createLeveled, addBox, edge } from '../leveled-kit.mjs';
import { hall, place, masonry, spread, flight, cheek, shrineGate, tiledWall, stoneBase, PAINT, tone } from './hanok.mjs';
import { block, both, lantern } from './stone.mjs';

export const RY = 13.5 * Math.PI / 180;
const c = { ...PAINT, plaster: 0xd6cdb8, gable: 0xc9bfa8 };

export function build() {
  const L = createLeveled({ flat: true, seed: 11 }), { b, d } = L;
  place(L, { ry: RY }, () => {
    // Main hall on its terrace, long stair below it.
    const T = 10.4;
    edge([-13, -31], [13, -31], -1).quad(b, 0, 26, 1.5, T, 0, 0x9f978a); masonry(d, edge([-13, -31], [13, -31], -1), { o: .02, y0: 1.5, y1: T - .3, course: 1.5, len: 3.2, hex: 0xa59d90, gap: .04, seed: 5 });
    edge([-13, -31], [13, -31], -1).bar(b, -.1, 26.1, T - .3, T, -.6, .12, 0xb9b3a7);
    for (const s of [-1, 1]) { const e = s > 0 ? edge([13, -31], [13, -52], -1) : edge([-13, -52], [-13, -31], -1); e.quad(b, 0, e.len, s > 0 ? 1.5 : 6, T, 0, 0x9f978a); masonry(d, e, { y0: s > 0 ? 1.5 : 6, y1: T, course: 1.8, len: 3.6, o: .02, hex: 0xa59d90, gap: .04, seed: 6 + s }); }
    b.pushQuad(0, [-13, T, -52], [-13, T, -31], [13, T, -31], [13, T, -52], 0xb3ab99, [0, 1, 0]);
    flight(b, -3.4, 3.4, -30.9, -9, 1.2, T, 22, 0xb1aa9d);
    for (const x of [-3.9, 3.4]) cheek(b, x, x + .5, -30.9, -9, 1.2, T, -3, .35, 0xa69f93);
    const xs = spread(5, 17, 1.15), zs = [-6, -3, 3, 6];
    place(L, { z: -44 }, () => hall(L, { xs, zs, y: T + 1, h: 4, over: 2.2, sideOver: 2.2, rise: 4.6, c, r: .26, bracket: .7, out: .6, gapB: 2, inner: { z: 3 }, base: { out: 1.3, y0: T - 1 },
      sides: { front: 'open', back: 'plain', left: ['open', 'plain', 'plain'], right: ['plain', 'plain', 'open'] }, roof: { lift: .65, gap: 1.45, rafters: 1.8, ridgeH: .55, ornament: .7, nu: 5 } }));
    addBox(b, -1.2, 1.2, T + 5.05, T + 5.75, -37.7, -37.55, 0x2c2f33); addBox(d, -1.08, 1.08, T + 5.14, T + 5.66, -37.55, -37.52, 0xd0c9b6);
    flight(b, -2.4, 2.4, -36.7, -34.9, T, T + 1, 5, 0xb5aea1); for (const x of [-7, 7]) lantern({ b: d }, x, T, -33, 1.1);
    // Inner gate on its landing, walls climbing to the back of the hall.
    const G = 1.2, gx = [-4.3, -1.6, 1.6, 4.3];
    stoneBase(L, -7, 7, -6, 6.6, -5, G);
    shrineGate(L, { xs: gx, d: 2.5, y: G + .3, h: 3.5, y0: G - .5, c, base: .7, rise: 2.4 });
    b.pushQuad(0, [-5.5, G, -9], [-5.5, G, -6], [5.5, G, -6], [5.5, G, -9], 0xb3ab99, [0, 1, 0]); 
    flight(b, -2.6, 2.6, 6.6, 18, -3.3, G, 14, 0xb1aa9d); for (const x of [-3, 2.6]) cheek(b, x, x + .4, 6.7, 18, -3.3, G, -6, .35, 0xa69f93);
    tiledWall(L, [[-5.2, 0, -1, 3.4], [-15, 0, 0, 5], [-15, -12, 1.5, 7.6], [-15, -25, 5, 11.6], [-15, -39, 10, 15.6], [-15, -54, 9, 15.6], [0, -54, 8, 13.4], [15, -54, 2, 11.6], [15, -40, -2, 8], [15, -27, -4, 4.4], [15, -13, -7, 1.6], [15, 0, -7, 1.4], [5.2, 0]], { hex: 0xcdc4b0 });
  });
  // Uiyeolgak, the hall of the loyal women and commoners.
  place(L, fr(-23.4, -11.9, Math.PI / 2), () => {
    hall(L, { xs: [-5.5, -1.9, 1.9, 5.5], zs: [-3.3, 1.7, 3.3], y: 8, h: 3.3, over: 1.7, sideOver: 1.5, rise: 2.7, kind: 'matbae', c, r: .19, round: 4, bracket: 0, inner: { z: 1.7 }, base: { out: 1, y0: 0 }, sides: { front: 'open', back: 'plain', left: ['open', 'plain'], right: ['plain', 'open'] }, leaves: 2, roof: { gap: 2, nu: 3, rafters: 0, ornament: .4 } });
  });
  // Memorial hall on the left, lecture hall on the right of the lower court.
  place(L, fr(-23.9, 31, Math.PI / 2), () => {
    hall(L, { xs: spread(5, 20), zs: [-6.4, 0, 6.4], y: -.6, h: 3.8, over: 2.1, sideOver: 2, rise: 4.7, c, r: .22, round: 4, bracket: 0, base: { out: 1.1, y0: -6.5 }, sides: { front: ['window', 'window', 'door', 'window', 'window'], back: 'plain', left: 'plain', right: 'plain' }, leaves: 2, roof: { gap: 2.1, nu: 3, rafters: 3, ornament: .6 } });
    flight(b, -2, 2, 7.5, 13, -4.2, -.6, 12, 0xb1aa9d); for (const x of [-2.4, 2]) cheek(b, x, x + .4, 7.6, 13, -4.2, -.6, -6.5, .3, 0xa69f93);
  });
  place(L, fr(21.4, 30.7, -Math.PI / 2), () => {
    hall(L, { xs: spread(5, 11.8), zs: [-2.9, 1.2, 2.9], y: -6.3, h: 3.1, over: 1.6, sideOver: 1.3, rise: 2.9, c, r: .18, round: 4, bracket: 0, inner: { z: 1.2 }, base: { out: .9, y0: -11 }, sides: { front: 'open', back: 'plain', left: ['open', 'plain'], right: ['plain', 'open'] }, leaves: 2, roof: { gap: 2, nu: 3, rafters: 0, ornament: 0 } });
  });
  place(L, fr(-.8, 50.6, 0), () => {
    shrineGate(L, { xs: [-4.9, -1.9, 1.9, 4.9], d: 2.5, y: -6.1, h: 3.9, y0: -9.5, c, base: .9, rise: 2.6 });
    addBox(b, -.9, .9, -2.75, -2.15, 2.72, 2.84, 0x2c2f33); flight(b, -2, 2, 3.4, 4.6, -7.1, -6.1, 5, 0xb1aa9d);
    tiledWall(L, [[-5, 0, -9, -3.4], [-19, 0]], { hex: 0xcdc4b0 }); tiledWall(L, [[5, 0, -12, -4.9], [19, 0]], { hex: 0xcdc4b0 });
  });
  // Purification stele beside the upper steps.
  place(L, fr(9.6, 13, 0), () => { const q = both({ b: d, d }, { y: -4 }); block(q.b, 0, -2, 0, 3, 2.6, 2, 0x9f988c); block(q.b, 0, .6, 0, 1.5, 3.2, .5, 0x4a4b4c); block(q.b, 0, 3.8, 0, 1.9, .4, .8, 0xb3ada1); });
  return L;
}
export const fr = (a, z, turn) => ({ x: a * Math.cos(RY) + z * Math.sin(RY), z: -a * Math.sin(RY) + z * Math.cos(RY), ry: RY + turn });
