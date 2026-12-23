// Pohang Technopark main building and first venture building on their plans in
// OpenStreetMap. Origin 10 m west and 10 m north of 36.0362, 129.3141. Floors,
// facade, entrance and colours are estimated.
import { createLeveled, mulberry32, walls, GLASS, GLOW, lathe } from '../leveled-kit.mjs';
import { block, entrance, roofGear, LIT } from './block.mjs';
import { lamp, turned } from './parts.mjs';

// Footprints were read around 36.03618, 129.31412.
const at = pts => pts.map(([x, z]) => [x + 10, z + 10]);
export const MAIN = at([[-31.3, -11.3], [-10, -21.6], [-17, -36.2], [15.3, -51.8], [28.2, -20.8], [19, -16.7], [19.8, -14.3], [-23.4, 5.8], [-26.8, -.6]]);
export const VENTURE = at([[-44, -15.3], [-13.6, 48.9], [-32.6, 57.9], [-62.9, -6.3]]);

export function pohang() {
  const L = createLeveled({ flat: true, emissive: [1, .86, .62], matte: { rough: .72, metal: .04 } }), { b, d } = L, rng = mulberry32(36);
  const LIGHT = 0xd3cfc4, SILVER = 0xaeb4b7, BRICK = 0x9a7a68;
  const top = block(L, MAIN, { rng, floors: 5, fh: 3.8, down: -8, wall: LIGHT, base: 0x8f8a80, mod: 3.2,
    pick: i => i === 6 ? { band: SILVER, sill: .55, head: .3 } : [3, 0].includes(i) ? { pier: .9 } : [1, 5, 7, 8].includes(i) ? {} : { pier: .9 } });
  walls(MAIN, (e, i) => {
    if (i !== 6) return;
    entrance(L, e, e.len * .55, 10, { h: 3.7, down: -5, out: 2.8 });
    // Tall glass stair tower in the middle of the front.
    const s = e.len * .55;
    e.quad(b, s - 3.4, s + 3.4, 4.3, 20.6, .9, 0x4d6476, GLASS);
    for (const [x, k] of [[s - 3.4, -1], [s + 3.4, 1]]) b.pushQuad(0, e.p(x, 4.3, 0), e.p(x, 20.6, 0), e.p(x, 20.6, .9), e.p(x, 4.3, .9), SILVER, [e.dx * k, 0, e.dz * k]);
    e.bar(b, s - 3.7, s + 3.7, 20.6, 21, -.3, 1.25, 0xc9ccca);
    for (let k = 0; k <= 5; k++) { const x = s - 3.4 + 6.8 * k / 5; e.bar(k % 5 ? d : b, x - .06, x + .06, 4.3, 20.6, .9, 1.02, 0xc9ccca); }
    for (let k = 0; k <= 9; k++) e.quad(d, s - 3.4, s + 3.4, 4.5 + k * 1.75, 4.6 + k * 1.75, .96, 0xc9ccca);
    for (const [k, y] of [[0, 8.2], [2, 11.7], [3, 11.7], [1, 15.2]]) e.quad(b, s - 3.25 + k * 1.36, s - 2.15 + k * 1.36, y - .1, y + 1.45, .93, LIT, GLOW);
    // Blank sign panel over the front.
    e.bar(b, 3, 12, 19.1, 20.1, 0, .16, 0x5d7486);
  });
  const v = block(L, VENTURE, { rng, floors: 5, fh: 3.5, down: -13, wall: BRICK, band: LIGHT, base: 0x857f76, mod: 3.6, pier: .55, sill: 1.05,
    pick: i => i === 0 ? { band: LIGHT } : i === 1 || i === 3 ? { mod: 4.5, pier: 2.2, band: BRICK } : {} });
  walls(VENTURE, (e, i) => {
    if (i === 0) entrance(L, e, e.len * .3, 6.5, { h: 3.2, down: -5 });
    if (i !== 2) return; // west side stands free of the slope: lower storey windows
    for (let s = 3; s + 4 < e.len; s += 5.5) { e.quad(b, s, s + 4, -3.1, -.9, .03, 0x43545f, GLASS); e.quad(d, s + 1.95, s + 2.05, -3.1, -.9, .06, 0xc9ccca); e.bar(d, s, s + 4, -3.2, -3.1, 0, .14, 0xc9ccca); }
  });
  const a = -.445;
  roofGear(L, [['house', -4, -2, 8, 5], ['house', 14, -28, 7, 6], ['ac', 5, -12, 4], ['ac', 14, -16, 4]], top + .1, a);
  roofGear(L, [['house', -36, 14, 5, 6], ['house', -20, 48, 5, 5]], v + .1, a);
  roofGear(L, [['ac', -30, 24, 4], ['ac', -25, 36, 4]], v + .1, a + Math.PI / 2);
  // Flag poles by the entrance.
  for (let k = 0; k < 3; k++) { const x = 22 + k * 1.7, z = 11 - k * .8; lathe(b, x, z, [[.07, -2], [.05, 8], [.02, 8.1]], 0xc4c8c8, { sides: 5 }); turned(b, x, z, a, .7, .7, -2, .25, 0xa5a197); }
  for (const [x, z, k] of [[-10, 28, 2.6], [6, 18, 5], [18, 24, 4]]) lamp(b, d, x, z, 4.8, { a: k });
  return { L };
}
