// Bukdaegu toll plaza: a flat canopy in two depths, 77.8 m long, 17.3 m deep on the left and
// 12.6 m on the right (OpenStreetMap outline, 6.5 m tall there). From an aerial view: right part 35.5 m, pale
// parapet all round, sunk near-black roof on the left, worn olive grey roof with white cable
// runs and boxes on the right, no board above the edge. Estimated: face panels, blue line,
// columns, islands, the step in height, letters on the face.
import { createLeveled } from '../leveled-kit.mjs';
import { C, ground, paving, island, letters, signal, lamps, finish, addBox, ribbon, surface, slab } from './common.mjs';

export const base = 33.9, angle = 2.14;
const gy = ground([[32.7, 33.4, 33.9, 34, 34, 34, 34, 34.3, 34.9, 35.7, 37.8, 41.2, 46], [32.8, 33.8, 34, 34, 34, 33.9, 33.6, 33.5, 33.9, 34.8, 36.7, 40, 44.8], [32.2, 33.3, 33.8, 33.9, 33.8, 33.5, 33.1, 32.6, 32.8, 33.7, 35.5, 38.7, 43.7]], base);
export const isles = [-40.6, -36.7, -32.8, -28.9, -25, -13.6, -10, -6.5, -3, 7.8, 11.4, 15, 17.7, 25.9, 29.7, 33.4];

const SILVER = 0xb9bbc4, RIM = 0xc3c3cf, BACK = 0x8f929c;
// One canopy part: panelled face, wide parapet, sunk roof, soffit with joints and beams.
function part(L, x0, x1, z0, z1, y, t, roof, joined) {
  const { b, d } = L, w = .85, sunk = .55, yr = y + t - sunk, X0 = x0 + (joined < 0 ? 0 : w), X1 = x1 - (joined > 0 ? 0 : w);
  const box = (a, c, e, f, h0, h1, hex) => { // four outer faces
    for (const s of [-1, 1]) {
      const z = s < 0 ? e : f, x = s < 0 ? a : c;
      b.pushQuad(0, [a, h0, z], [a, h1, z], [c, h1, z], [c, h0, z], hex, [0, 0, s]);
      b.pushQuad(0, [x, h0, e], [x, h1, e], [x, h1, f], [x, h0, f], hex, [s, 0, 0]);
    }
  };
  // Face in three bands: shadow gap at the foot, blue line, silver panels.
  box(x0 + .12, x1 - .12, z0 + .12, z1 - .12, y, y + .12, 0x6d7278);
  box(x0, x1, z0, z1, y + .12, y + .3, C.blue); box(x0, x1, z0, z1, y + .3, y + t, SILVER);
  slab(b, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y + .12, 0x8f9498, { down: true });
  slab(b, [[x0 + .12, z0 + .12], [x1 - .12, z0 + .12], [x1 - .12, z1 - .12], [x0 + .12, z1 - .12]], y, 0xc6c8c4, { down: true });
  // Parapet cap, its inner side and the sunk roof.
  const cap = (a, c, e, f) => b.pushQuad(0, [a, y + t, e], [a, y + t, f], [c, y + t, f], [c, y + t, e], RIM, [0, 1, 0]);
  cap(x0, x1, z0, z0 + w); cap(x0, x1, z1 - w, z1);
  for (const [x, u, s] of [[x0, X0, 1], [x1, X1, -1]]) if (x !== u) { cap(Math.min(x, u), Math.max(x, u), z0 + w, z1 - w); b.pushQuad(0, [u, yr, z0 + w], [u, y + t, z0 + w], [u, y + t, z1 - w], [u, yr, z1 - w], BACK, [s, 0, 0]); }
  for (const s of [-1, 1]) { const z = s < 0 ? z0 + w : z1 - w; b.pushQuad(0, [X0, yr, z], [X0, y + t, z], [X1, y + t, z], [X1, yr, z], BACK, [0, 0, -s]); }
  // Weathered roof sheet: stains fade from one tone to the next.
  surface(b, (u, v) => [X0 + (X1 - X0) * u, yr, z1 - w - (z1 - z0 - 2 * w) * v], 14, 5, (u, v) => roof[Math.floor(Math.abs(Math.sin(u * 91.7 + v * 47.3)) * roof.length * .999)]);
  for (let x = x0 + 1.5; x < x1 - .5; x += 1.5) for (const [z, s] of [[z0, -1], [z1, 1]]) {
    ribbon(d, [[x, y + .3, z + s * .012], [x, y + t, z + s * .012]], .035, 0x868b94, { across: [1, 0, 0] });
  }
  for (const [z, s] of [[z0, -1], [z1, 1]]) ribbon(d, [[x0, y + .88, z + s * .012], [x1, y + .88, z + s * .012]], .035, 0x868b94);
  for (let x = x0 + 3; x < x1 - 1; x += 3) ribbon(d, [[x, y - .012, z0 + .2], [x, y - .012, z1 - .2]], .05, 0x9fa29f, { across: [1, 0, 0] });
  for (const z of [z0 + 3.2, z1 - 3.2]) addBox(b, x0 + .6, x1 - .6, y - .28, y, z - .2, z + .2, 0xaeb1af, 0, { top: false, bottom: true });
  return yr;
}

export function build() {
  const L = createLeveled({ flat: true, emissive: [1, .94, .82], seed: 5102 }), { b, d } = L;
  for (const [x0, x1] of [[-41.6, -24], [-14.1, -2.4], [7.2, 18.3], [25.3, 34.4]]) paving(L, gy, x0, x1, 12);
  const Y = 6.5;
  const T = 1.6;
  const yl = part(L, -41.8, .5, -8.7, 8.7, Y + .5, T, [0x23292a, 0x282e2e, 0x1f2526, 0x2b312f], 0);
  const yr = part(L, .5, 36, -8.7, 3.95, Y, T, [0x525746, 0x5b5f4d, 0x4a5043, 0x69695a], -1);
  // Cable runs with a white box each across the right roof, one run along it.
  for (const x of [3.4, 12.6, 21.8, 31.2]) {
    ribbon(b, [[x, yr + .1, 2.9], [x + .5, yr + .1, 0], [x + .2, yr + .1, -4.2], [x - 1.2, yr + .1, -7.7]], .16, 0xd4d3c8, { across: [1, 0, 0] });
    addBox(b, x + .1, x + .9, yr, yr + .75, -3.6, -2.8, C.white);
  }
  ribbon(b, [[3.6, yr + .12, 1.9], [14, yr + .12, 1.9]], .22, 0xd4d3c8, { across: [0, 0, 1] });
  for (const x of [-36, -24, -12]) addBox(d, x - .35, x + .35, yl, yl + .4, -.35, .35, 0x7b8084);
  isles.forEach((x, i) => {
    const left = x < .5, bz = left ? 0 : -2.4;
    island(L, gy, x, { bz, half: 7.5, w: 1.05, lit: i % 3 !== 1, closed: true, top: (left ? Y + .5 : Y) - .2, colR: .22, cols: i % 2 ? [] : left ? [-5.5, 5.5] : [-5.5, .75] });
  });
  // Last two columns stand on the verge at the high end.
  for (const z of [-5.5, .75]) addBox(b, 34.75, 35.19, gy(35, z) - 1.5, Y, z - .22, z + .22, C.white, 0, { top: false });
  const over = [-38.6, -34.7, -30.8, -27, -20.7, -16.9, -11.8, -8.2, -4.7, .2, 4.3, 9.6, 13.2, 21.7, 27.8, 31.6];
  over.forEach((x, i) => { for (const s of [-1, 1]) { const left = x < .4; signal(L, x, (left ? Y + .5 : Y) - .56, s > 0 ? (left ? 8.2 : 3.45) : -8, s, { open: ![6, 7, 11].includes(i) }); } });
  lamps(b, over.filter(x => x < 0), Y + .48, [-2.6, 2.6]); lamps(b, [...over.filter(x => x > 1), 34.8], Y - .02, [-4, -.6]);
  // Place name on the face of the canopy, seen from both directions.
  for (const [s, z] of [[1, 8.7], [-1, -8.7]]) letters(b, '북대구', -20.6, Y + .5 + .38, z + s * .03, 1.1, s, 0x274f7d, { gap: .4 });
  return finish(L, angle);
}
