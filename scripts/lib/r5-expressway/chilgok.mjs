// Chilgok rest area, Seoul-bound side of the Gyeongbu Expressway (36.01175, 128.43091).
// Mapped (OSM, ODbL): the row of joined buildings facing the parking lot in the west: main hall
// 41 x 31.5 m, taller hall 26 x 22 m, restroom wing 36 x 10 m, rear blocks. Heights 5 to 9 m come
// from the map. Estimated: roof lantern, canopy, facade division, colours, stalls and fittings.
import { edge, addBox, ribbon, GLOW } from '../leveled-kit.mjs';
import { newModel, place, glazed, stall, bench, column, planter, lamp, shell, sides } from './parts.mjs';

export const AZ = Math.atan2(-.983, -.183);
const WHITE = 0xcfcfca, ROOF = 0x9da09f, CLAY = 0x9b7563, STONE = 0xb7b1a4, GREY = 0x7f878b;

export function build() {
  const L = newModel(11), { b, d } = L;
  addBox(b, -82, 24, -3.5, .14, 4, 26.5, 0xa7a49b);

  // Main hall: tall glazed front, solid flanks, long roof lantern.
  const X0 = -19.1, X1 = 21.9, Z0 = -15.8, Z1 = 15.8;
  shell(b, X0, X1, Z0, Z1, -3.5, 6.4, WHITE, ROOF);
  const m = sides(X0, X1, Z0, Z1);
  glazed(L, m.front, .8, 40.2, .15, 5.1, { cols: 13, rows: 2, o: .06, doors: [2, 6, 10], lit: (c, r) => r === 1 ? c % 3 !== 0 : c % 4 === 1 });
  glazed(L, m.right, 1.5, 13.5, .15, 4.6, { cols: 4, rows: 2, o: .06 });
  for (let i = 0; i < 6; i++) m.right.quad(b, 16 + i * 2.4, 17.6 + i * 2.4, 3.2, 4.4, .06, 0x55656e);
  for (let i = 1; i < 9; i++) m.right.quad(d, i * 3.5 - .02, i * 3.5 + .02, 4.7, 6.3, .05, 0xaaaba7);
  for (const [z, s] of [[-4.5, -1], [4.5, 1]]) {
    const e = s > 0 ? edge([-13, z], [16, z], -1) : edge([16, z], [-13, z], -1);
    e.quad(b, 0, 29, 5.9, 8.2, 0, 0x5b7382);
    for (let i = 0; i <= 12; i++) e.quad(d, i * 29 / 12 - .06, i * 29 / 12 + .06, 6, 8.2, .05, 0xc4c6c4);
  }
  for (const x of [-13, 16]) b.pushQuad(0, [x, 5.9, -4.5], [x, 8.2, -4.5], [x, 8.2, 4.5], [x, 5.9, 4.5], WHITE, [Math.sign(x), 0, 0]);
  // Lantern roof: two gentle slopes meeting in a low ridge.
  for (const s of [-1, 1]) {
    b.pushQuad(0, [-14.2, 9, 0], [17.2, 9, 0], [17.2, 8.3, s * 5.8], [-14.2, 8.3, s * 5.8], 0xb4b8b8);
    b.pushQuad(0, [-14.2, 8.1, s * 5.8], [17.2, 8.1, s * 5.8], [17.2, 8.3, s * 5.8], [-14.2, 8.3, s * 5.8], GREY, [0, 0, s]);
    b.pushQuad(0, [-14.2, 8.1, s * 5.8], [17.2, 8.1, s * 5.8], [17.2, 8.2, s * 4.5], [-14.2, 8.2, s * 4.5], 0xa9aaa6, [0, -1, 0]);
    for (const x of [-14.2, 17.2]) b.pushTri(0, [x, 8.1, 0], [x, 8.3, s * 5.8], [x, 9, 0], GREY, [Math.sign(x), 0, 0]);
    for (let i = 1; i < 14; i++) ribbon(d, [[-14.2 + i * 2.24, 9.03, 0], [-14.2 + i * 2.24, 8.33, s * 5.8]], .06, 0x969b9b, { across: [1, 0, 0] });
  }
  // Back wall: service doors, high windows, ducts.
  for (let i = 0; i < 5; i++) m.back.quad(b, 3 + i * 8, 7 + i * 8, 3.9, 5.1, .05, 0x55656e);
  for (const s of [5, 21, 37]) { m.back.quad(b, s - 1.2, s + 1.2, .1, 2.6, .05, 0x7a8286); m.back.bar(d, s - 1.5, s + 1.5, 2.75, 2.9, 0, .9, 0xa9aca9); }
  for (const s of [12.5, 30]) { m.back.bar(b, s - .5, s + .5, .4, 6.6, 0, .6, 0xa3a7a5); }
  for (let i = 1; i < 12; i++) m.back.quad(d, i * 3.42 - .02, i * 3.42 + .02, 0, 6.3, .03, 0xaaaba7);
  // Rooftop units behind the lantern.
  for (const x of [-15, -10.5, 6, 11, 18]) { addBox(b, x - 1.1, x + 1.1, 5.9, 7.3, -12.4, -10.6, 0xb0b3b1); addBox(d, x - .8, x + .8, 7.3, 7.36, -12.1, -10.9, 0x5e6568); }

  // Entrance canopy along the main hall, folded edge on slim twin columns.
  const cz = 21.6;
  addBox(b, X0 + .2, 24.2, 5.05, 5.7, 15.9, cz, WHITE, 0, { bottom: false });
  b.pushQuad(0, [X0 + .2, 5.05, 15.9], [24.2, 5.05, 15.9], [24.2, 5.05, cz], [X0 + .2, 5.05, cz], 0xb08a62, [0, -1, 0]);
  ribbon(b, [[X0 + .2, 5.12, cz + .04], [24.24, 5.12, cz + .04]], .14, 0x53606a);
  for (let i = 0; i < 7; i++) for (const s of [-.35, .35]) column(b, -16 + i * 6.3 + s, cz - .9, .1, 5.05, .12, 0x8b9296, 6);
  for (let i = 0; i < 24; i++) ribbon(d, [[-18.4 + i * 1.8, 5.03, 16.2], [-18.4 + i * 1.8, 5.03, cz - .1]], .05, 0x8c6a48, { across: [1, 0, 0] });
  for (let i = 0; i < 12; i++) b.pushQuad(GLOW, [-16.8 + i * 3.4, 5.02, 18.4], [-15.8 + i * 3.4, 5.02, 18.4], [-15.8 + i * 3.4, 5.02, 18.8], [-16.8 + i * 3.4, 5.02, 18.8], 0xeadfbe, [0, -1, 0]);
  addBox(b, -3.2, 7.2, 5.7, 7.1, cz - 1, cz - .7, 0x4a5a66);
  ribbon(b, [[-2.8, 6.4, cz - .67], [6.8, 6.4, cz - .67]], .9, 0xe8e2d2, { bucket: GLOW });

  // Taller hall in clay panels: glass corner stair, second-floor band.
  shell(b, -45.2, -19.1, -1.7, 20.4, -3.5, 9.3, CLAY, ROOF);
  const h = sides(-45.2, -19.1, -1.7, 20.4);
  glazed(L, h.front, .7, 19, .15, 3.9, { cols: 7, o: .06, doors: [1, 5], lit: c => c === 3 });
  glazed(L, h.front, .7, 19, 5.3, 8, { cols: 9, o: .06, lit: c => c === 2 || c === 7 });
  glazed(L, h.front, 20.4, 25.4, .15, 8.6, { cols: 3, rows: 4, o: .08, lit: (c, r) => r === 2 });
  for (let i = 0; i < 9; i++) h.front.quad(d, .7, 25.6, 4.1 + i * .13, 4.13 + i * .13, .04, 0x8d5f49);
  for (const y of [4.6, 8.75]) for (let i = 1; i < 6; i++) h.left.quad(d, i * 3.7 - .02, i * 3.7 + .02, y - (y > 5 ? 4 : 4.4), y, .04, 0x8d5f49);
  glazed(L, h.left, 12.5, 20.5, 5.6, 7.9, { cols: 4, o: .05 });
  glazed(L, h.right, 0, 0 + 4.2, .15, 4.6, { cols: 2, o: .05 });
  for (let i = 0; i < 6; i++) h.back.quad(b, 1.5 + i * 4.1, 3.9 + i * 4.1, 6, 7.5, .05, 0x55656e);
  for (let i = 0; i < 4; i++) h.right.quad(b, 6.5 + i * 3.7, 9 + i * 3.7, 7, 8.2, .05, 0x55656e);
  addBox(b, -45.4, -25.6, 4, 4.35, 20.4, 23, 0xc9c8c2); // awning above the shops
  for (const x of [-44.6, -38.4, -32.2, -26.2]) column(b, x, 22.5, .1, 4, .1, 0x8b9296, 6);
  for (const x of [-41, -34]) { addBox(b, x - 1.2, x + 1.2, 8.8, 10.2, 4, 6, 0xb0b3b1); }

  // Restroom wing: stone base, ribbon window under a floating roof, two screened doors.
  addBox(b, -81.3, -45.2, -3.5, 4.4, 5.3, 15.4, STONE, 0, { top: false });
  addBox(b, -64.9, -46, -3.5, 4.4, -1.75, 5.3, STONE, 0, { top: false });
  addBox(b, -82.5, -45.3, 4.75, 5.2, 3.9, 18.2, WHITE, 0, { bottom: true });
  addBox(b, -65.6, -45.4, 4.4, 4.85, -2.4, 3.9, ROOF);
  const w = sides(-81.3, -45.2, 5.3, 15.4);
  for (const e of [w.front, w.left]) e.quad(b, 0, e.len, 4.4, 4.75, -.4, 0x55656e);
  glazed(L, w.front, .8, 10.4, 2.9, 4.2, { cols: 6, o: .05, lit: c => c === 2 });
  glazed(L, w.front, 25.6, 35.2, 2.9, 4.2, { cols: 6, o: .05, lit: c => c === 4 });
  for (const [s, c] of [[13, 0x5d7488], [21, 0xa2685a]]) {
    w.front.quad(b, s - 1.4, s + 1.4, .15, 2.9, .05, 0x38434a);
    w.front.quad(b, s - 1.4, s + 1.4, 2.95, 3.75, .08, 0xe5dcc4, GLOW);
    addBox(b, -81.3 + s + 1.7, -81.3 + s + 2, .1, 3.9, 15.4, 17.9, c);
  }
  w.front.quad(b, 16, 18.4, .15, 3.2, .05, 0x5e7582);
  for (let i = 0; i < 9; i++) w.front.quad(d, i * 4 + .02, i * 4 + .06, .2, 4.3, .03, 0x989285);
  for (const y of [1.5, 2.8]) for (const [a, c] of [[0, 11.4], [22.6, 36]]) w.front.quad(d, a, c, y, y + .03, .03, 0x989285);

  // Staff and store blocks on the slope behind.
  shell(b, -83.4, -43.8, -17.6, -6.1, -2, 9, 0xbdbab0, ROOF);
  shell(b, -41.7, -29.7, -16.2, -4.7, -2, 8.6, 0xb0aea6, ROOF);
  const r = sides(-83.4, -43.8, -17.6, -6.1);
  for (const e of [r.front, r.back]) for (let i = 0; i < 11; i++) for (const y of [3.4, 6.2]) { e.quad(b, 1.4 + i * 3.4, 3.3 + i * 3.4, y, y + 1.4, .05, i % 4 ? 0x566874 : 0x4a5a66); e.bar(d, 1.3 + i * 3.4, 3.4 + i * 3.4, y - .12, y, 0, .12, 0xd0cec6); }
  for (const y of [3.4, 6.2]) for (const s of [2, 5.5, 9]) { r.left.quad(b, s - .8, s + .8, y, y + 1.4, .05, 0x566874); }
  // Separate house at the south end.
  shell(b, 37.6, 50, -18.8, -1, -3.5, 7.6, 0xb9a890, ROOF);
  const g = sides(37.6, 50, -18.8, -1);
  g.front.quad(b, 1, 5.4, .1, 3.4, .05, 0x8c9294); g.front.quad(b, 6.6, 11, .1, 3.4, .05, 0x8c9294);
  for (let i = 0; i < 8; i++) g.front.quad(d, 1, 11, .5 + i * .4, .53 + i * .4, .07, 0x73797b);
  for (const e of [g.front, g.left, g.right]) for (let i = 0; i < 3; i++) e.quad(b, 1.6 + i * 3.6, 3.6 + i * 3.6, 4.6, 6.1, .05, 0x566874);

  // Stall row in front of the main hall, seats, lamps, shrubs.
  [0xa8553c, 0x7d8f6a, 0xc39a4a, 0x5f7f95].forEach((c, i) => stall(L, [-15.5, -10.4, 9.6, 14.7][i], 16.1, 4, c, .14));
  for (const x of [-6, 0, 5, 19]) bench(L, x, 20, 2, .14);
  for (const x of [-50, -56, -74, -79]) bench(L, x, 21, 2, .14);
  planter(L, -80, -70, 23.2, 24.6); planter(L, -58, -48, 23.2, 24.6); planter(L, -43, -27, 24.6, 25.8);
  for (const x of [-64, -23.5, 23]) lamp(L, x, 25.4, 7.5);
  // Info board by the walk.
  addBox(b, -22.6, -20.2, .1, 2.6, 24.2, 24.4, 0x55636c); ribbon(b, [[-22.4, 1.7, 24.44], [-20.4, 1.7, 24.44]], 1.3, 0xd9d4c4);
  return place(newModel(11), L, 0, 0, 0, AZ);
}
