// Wolsongjeong, Pyeonghae, Uljin: one of the eight views of Gwandong, in the pine wood behind the beach. The building of 1980
// follows Goryeo forms and replaced a concrete one of 1964 (https://www.ktriptips.com/kor/tourspot/126220).
// Front of five bays on tall red posts, two inner stairs, rail, painted brackets, name board and roof form: visitor photo
// https://tong.visitkorea.or.kr/cms/resource/24/3500524_image2_1.jpg (viewed only). Place, bearing and the 18 by 12.5 m roof:
// aerial view (viewed only). Estimated: three bays in depth, heights scaled from the photo, small parts.
import { createLeveled, addBox, slab, walls } from '../leveled-kit.mjs';
import { place } from './common.mjs';
import { pavilion, STONE } from '../r8-eastsea/pavilion.mjs';

export const FRAME = { ry: -Math.PI / 2 };
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .82, metal: 0 }, emissive: [1, .82, .55], seed: 10 });
  place(L, FRAME, L => {
    const { b, d } = L, X = 9.3, Z = 6.4, ring = [[-X, -Z], [X, -Z], [X, Z], [-X, Z]];
    // Stone flags flush with the ground and a boardwalk along the front.
    walls(ring, e => e.quad(b, 0, e.len, -1.6, .1, 0, 0x99938a)); slab(b, ring, .1, 0xaaa294);
    for (let i = -5; i <= 5; i++) d.pushQuad(0, [i * 1.7, .106, -Z], [i * 1.7, .106, Z], [i * 1.7 + .03, .106, Z], [i * 1.7 + .03, .106, -Z], 0x847d72, [0, 1, 0]);
    for (let i = -3; i <= 3; i++) d.pushQuad(0, [-X, .106, i * 1.8], [-X, .106, i * 1.8 + .03], [X, .106, i * 1.8 + .03], [X, .106, i * 1.8], 0x847d72, [0, 1, 0]);
    addBox(b, -X - 1, X + 1, -1.2, .16, Z, Z + 2.2, 0x7d6857); for (let i = 1; i < 6; i++) d.pushQuad(0, [-X - 1, .166, Z + i * .37], [-X - 1, .166, Z + i * .37 + .03], [X + 1, .166, Z + i * .37 + .03], [X + 1, .166, Z + i * .37], 0x54463b, [0, 1, 0]);
    for (const s of [-1, 1]) addBox(b, s * 2.1 - .25, s * 2.1 + .25, -1, .3, Z + 2.2, Z + 3.4, STONE);
    addBox(b, -1.85, 1.85, -1, .02, Z + 2.2, Z + 3.2, 0x7d6857);
    pavilion(L, { xs: [-6.8, -4.45, -1.45, 1.45, 4.45, 6.8], zs: [-3.95, -1.3, 1.3, 3.95], base: .1, F: 2.95, T: 5.15, ex: 9.05, ez: 6.2, y0: 6.75, y1: 9.45, gx: 5, lift: .78, plaque: 1.75, stairs: [{ x: -5.6, z0: .4, z1: -2.7 }, { x: 5.6, z0: .4, z1: -2.7 }] });
  });
  return L;
}
