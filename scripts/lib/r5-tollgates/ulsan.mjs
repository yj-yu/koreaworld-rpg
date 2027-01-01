// Ulsan toll plaza (moved here in December 2008): one long curved canopy, 94.4 x 17 m on the
// OpenStreetMap outline. Estimated: the wave profile, heights, colours, columns and islands.
// The canopy climbs with the ground, which rises to the south-west.
import { createLeveled, addStrut } from '../leveled-kit.mjs';
import { C, ground, paving, island, letters, signal, lamps, finish, addBox, ribbon, surface } from './common.mjs';

export const base = 25.3, angle = 1.055;
const gy = ground([[32.2, 30.8, 30, 29.2, 28.5, 27.5, 26.5, 25.9, 25.3, 25.1, 25, 25, 25.4], [31, 29.8, 29.1, 28.3, 27.4, 26.2, 25.3, 24.7, 24, 23.7, 23.8, 24, 24.2], [30.5, 29.6, 28.9, 27.9, 26.8, 25.6, 24.8, 24.2, 23.5, 23.2, 23.2, 23.3, 23.4]], base);
export const isles = [-46.5, -32.8, -29.1, -25.4, -21.7, -5.1, -1.7, 1.7, 5.1, 21.6, 25.4, 29.2, 32.9, 42.8, 46.4];
const H = 47.2, D = 8.5;
// Underside: high at the south-west end, a shallow dip, then a small lift at the other end.
export const under = x => { const u = (x + H) / (2 * H); return 10.4 - 4.2 * (u * u * (3 - 2 * u)) + .7 * Math.sin(Math.PI * 2 * u) ** 2 * (u > .5 ? 1 : .4); };

export function build() {
  const L = createLeveled({ flat: true, emissive: [1, .94, .82], seed: 5103 }), { b, d } = L, n = 36;
  for (const [x0, x1] of [[-47.2, -43.4], [-33.3, -21.2], [-5.7, 5.6], [21, 33.4], [42.2, 47.2]]) paving(L, gy, x0, x1, 10);
  const X = u => -H + 2 * H * u, thick = (u, v) => .35 + 1.0 * Math.sin(Math.PI * v) ** .8;
  surface(b, (u, v) => { const x = X(u); return [x, under(x) + thick(u, v), D - 2 * D * v]; }, n, 6, (u, v) => (v < .1 || v > .9 ? C.white : 0xbcc3c5));
  surface(b, (u, v) => { const x = X(1 - u); return [x, under(x), D - 2 * D * v]; }, n, 1, 0xc9cac5);
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const a = X(i / n), c = X((i + 1) / n), z = s * D, ya = under(a), yc = under(c);
    b.pushQuad(0, [a, ya - .22, z], [c, yc - .22, z], [c, yc + .37, z], [a, ya + .37, z], C.white, [0, 0, s]);
    b.pushQuad(0, [a, ya - .5, z - s * .06], [c, yc - .5, z - s * .06], [c, yc - .22, z - s * .06], [a, ya - .22, z - s * .06], 0x4b86a3, [0, 0, s]);
    b.pushQuad(0, [a, ya - .5, z - s * .06], [c, yc - .5, z - s * .06], [c, yc - .5, z - s * .5], [a, ya - .5, z - s * .5], 0x4b86a3, [0, -1, 0]);
    b.pushQuad(0, [a, ya - .5, z - s * .5], [c, yc - .5, z - s * .5], [c, yc, z - s * .5], [a, ya, z - s * .5], C.panel, [0, 0, -s]);
    ribbon(d, [[a, ya - .22, z + s * .012], [a, ya + .37, z + s * .012]], .04, 0x98a2a8, { across: [1, 0, 0] });
  }
  for (const [x, s] of [[-H, -1], [H, 1]]) for (let j = 0; j < 6; j++) {
    const v = j / 6, w = (j + 1) / 6, y = under(x);
    b.pushQuad(0, [x, y, D - 2 * D * v], [x, y, D - 2 * D * w], [x, y + thick(0, w), D - 2 * D * w], [x, y + thick(0, v), D - 2 * D * v], C.white, [s, 0, 0]);
  }
  // Cross beams under the skin and roof seams.
  for (let i = 1; i < n; i++) { const x = X(i / n), y = under(x);
    ribbon(d, [[x, y - .01, -D + .6], [x, y - .01, D - .6]], .09, 0xa0a4a2, { across: [1, 0, 0] });
    ribbon(d, [0, .17, .33, .5, .67, .83, 1].map(v => [x, y + thick(0, v) + .03, D - 2 * D * v]), .07, 0x9ea6a8, { across: [1, 0, 0] }); }
  isles.forEach((x, i) => {
    island(L, gy, x, { w: 1.05, half: 7, closed: true, lit: i % 4 !== 2 });
    if (![0, 2, 4, 5, 8, 9, 12, 14].includes(i)) return;
    // Round post that forks along the lane to carry the skin.
    for (const z of [-4.2, 4.2]) {
      const g = gy(x, z) + .2, t = under(x), f = Math.max(g + 4.6, t - 2.2);
      addStrut(b, [x, g, z], [x, f, z], .24, C.white); addBox(d, x - .34, x + .34, g, g + 1, z - .34, z + .34, C.yellow);
      for (const k of [-1, 1]) addStrut(b, [x, f - .15, z], [x, t + .05, z + k * 1.7], .15, C.white);
    }
  });
  const over = [-38.2, -31, -27.2, -23.5, -17.5, -13.6, -9.7, -3.4, 0, 3.4, 7.9, 11.5, 15.1, 18.7, 23.5, 27.3, 31, 36, 39.7];
  over.forEach((x, i) => { for (const s of [-1, 1]) signal(L, x, under(x) - 1.05, s * (D - .1), s, { open: ![7, 8, 9, 14, 15, 16].includes(i) }); });
  for (const x of over) lamps(b, [x], under(x) - .025, [-2.4, 2.4]);
  // Name board leaning on the roof edge above the middle lanes.
  for (const s of [-1, 1]) {
    const cx = -13.6, z = s * (D - .5), y = under(cx) + .75;
    addBox(b, cx - 3.7, cx + 3.7, y, y + 2.3, z - .14, z + .14, 0x2d6480, 0, { bottom: true });
    for (const k of [-2.6, 2.6]) addBox(b, cx + k - .1, cx + k + .1, y - .6, y + 2, z - s * .34 - .1, z - s * .34 + .1, C.steel);
    letters(b, '울산', cx, y + .36, z + s * .16, 1.6, s, C.white, { gap: .4 });
  }
  return finish(L, angle);
}
