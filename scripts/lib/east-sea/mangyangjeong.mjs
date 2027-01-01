// Mangyangjeong, Sanpo-ri, Uljin: one of the eight views of Gwandong, moved to this hill in 1860
// (https://www.ktriptips.com/kor/tourspot/126219). Three bays seen from the entrance, clustered brackets on and between the
// columns, dark red posts beside unpainted replaced ones, pierced rail boards, tilted name board: visitor photo
// https://tong.visitkorea.or.kr/cms/resource/28/4102028_image2_1.jpg (viewed only). Place on the paved loop of the hill top,
// bearing and the 14.4 by 11 m roof with its ridge north to south: aerial view (viewed only).
// Estimated: three bays in depth, floor and column heights, stone base, steps, paving outline.
import { createLeveled, addBox, addPolyFrustum, slab, walls, GLOW } from '../leveled-kit.mjs';
import { place, rail } from './common.mjs';
import { pavilion, STONE, STONE2 } from '../r8-eastsea/pavilion.mjs';

export const FRAME = { ry: -1.457 };
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .82, metal: 0 }, emissive: [1, .82, .55], seed: 9 });
  place(L, FRAME, L => {
    const { b, d } = L, ring = [[-8.3, -6.6], [8, -6.6], [8, 6.7], [-8.3, 6.7]];
    // Paved ground round the pavilion on a stone edge.
    walls(ring, e => { e.quad(b, 0, e.len, -4, .02, 0, STONE2); e.bar(b, 0, e.len, -.08, .08, 0, .14, STONE); }); slab(b, ring, .05, 0xb09a82);
    for (let x = -7; x < 8; x += 1.4) d.pushQuad(0, [x, .056, -6.5], [x, .056, 6.2], [x + .03, .056, 6.2], [x + .03, .056, -6.5], 0x8f7c68, [0, 1, 0]);
    for (let z = -5.6; z < 6; z += 1.4) d.pushQuad(0, [-8.2, .056, z], [-8.2, .056, z + .03], [7.9, .056, z + .03], [7.9, .056, z], 0x8f7c68, [0, 1, 0]);
    addBox(b, -5.7, 5.7, 0, .38, -4.3, 4.3, STONE2); addBox(b, -5.8, 5.8, .38, .5, -4.4, 4.4, STONE);
    for (let x = -5; x < 5.6; x += 1.3) for (const s of [-1, 1]) d.pushQuad(0, [x, .05, s * 4.306], [x + .03, .05, s * 4.306], [x + .03, .38, s * 4.306], [x, .38, s * 4.306], 0x77726a, [0, 0, s]);
    const WOOD = 0xb08a5e, DARK = 0x7d3c30;
    pavilion(L, { xs: [-4.65, -1.6, 1.6, 4.65], zs: [-3.15, -1.15, 1.15, 3.15], base: .5, F: 1.75, T: 4.3, ex: 7.2, ez: 5.5, y0: 6.05, y1: 8.55, gx: 4.1, lift: .7, r: .21, rl: .24, out: .85, red: 0x8a4334, red2: 0x6f3429, post: (i, k) => (i === 3 || k === 0 && i > 0 || i === 0 && k === 1) ? WOOD : DARK, slots: true, tiers: 3, mid: 1, lower: 'stone', gate: 1.35, plaque: 2.2, bh: 1.25, ends: 0xa9683f });
    // Wooden steps up to the opening in the rail.
    for (let k = 0; k < 6; k++) addBox(b, -1.2, 1.2, k ? .5 + (k - 1) * .22 : .06, .28 + k * .245, 4 + (5 - k) * .3, 4 + (6 - k) * .3, k % 2 ? 0x8a6b52 : 0x937358);
    for (const s of [-1, 1]) addBox(b, s * 1.32 - .1, s * 1.32 + .1, .06, 1, 5.6, 5.8, 0x8a4334);
    rail(L, [[-8.15, .05, 6.3], [-8.15, .05, -6.45], [7.85, .05, -6.45], [7.85, .05, 6.1]], { h: 1, gap: 1.9, hex: 0x8b7b69, wide: .08 });
    addBox(b, 5.4, 6.6, .05, .3, 5.75, 6.35, 0x8f897f); addBox(b, 5.6, 6.4, .3, 1.6, 5.9, 6.2, STONE);
    for (const s of [-1, 1]) { addPolyFrustum(b, { cx: s * 3.4, cz: 6.3, y0: 0, y1: .5, r0: .1, r1: .1, sides: 6, hex: 0x54585a, capTop: false }); addBox(b, s * 3.4 - .12, s * 3.4 + .12, .5, .68, 6.18, 6.42, 0xc9bc98, GLOW); }
  });
  return L;
}
