// Tomb of King Heungdeok, Angang: round mound 20.8 m across and 6 m high (centre and width
// also in the map footprint), slabs with zodiac struts and cap stones round the foot, paving
// stones set radially, railing posts without their lost rails, a lion at each corner, a pair
// of civil and a pair of military officials, and front left the tortoise base of the lost
// stele. Number of posts, all figure sizes and their spacing are estimated.
import { addTaperedBox, addBox } from '../leveled-kit.mjs';
import { altar, ball, bank, block, both, groundOf, guardStones, kit, postRing, ring, shades, turfMound } from './parts.mjs';
import { form, lion, pillar, standing } from './figures.mjs';

// Ground under the site from the terrain model, 8 m apart. The platform is at y = 0.
export const ground = groundOf({ x0: -32, z0: -24, step: 8, lift: .8, rows: [[2.3, 2.7, 2.9, 3.2, 3.1, 2.5, 1.6, 0.4, -0.9], [1.3, 1.7, 1.9, 2.2, 2, 1.3, 0.4, -0.6, -1.8], [0.4, 0.7, 0.9, 1.2, 0.9, 0.3, -0.6, -1.5, -2.6], [-0.5, -0.1, 0.1, 0.2, 0, -0.5, -1.3, -2.2, -3.3], [-1.1, -0.6, -0.4, -0.4, -0.7, -1.1, -1.8, -2.6, -3.7], [-1.5, -1.1, -0.9, -1, -1.3, -1.6, -1.8, -2.5, -3.6], [-1.9, -1.5, -1.4, -1.6, -2, -2, -1.9, -2.4, -3.4], [-2.3, -2, -1.9, -2.1, -2.4, -2.5, -2.5, -2.6, -3.2], [-2.8, -2.5, -2.5, -2.5, -2.6, -2.7, -2.7, -2.7, -3.1], [-3.2, -3, -2.9, -2.8, -2.7, -2.7, -2.7, -2.7, -3], [-3.8, -3.6, -3.2, -2.9, -2.7, -2.7, -2.7, -2.7, -3], [-4.5, -4.1, -3.5, -3, -2.8, -2.7, -2.7, -2.7, -2.9]] });
export const CIVIL = 44, WARRIOR = 51, POST = 61, TORTOISE = [27, 56];
export const LIONS = [[-12.6, -12.6], [12.6, -12.6], [-12.6, 12.6], [12.6, 12.6]];

function tortoise({ b }, hex, dark, stone) {
  block(b, 0, -1.2, 0, 3.0, 1.4, 3.7, stone);
  form(b, [[.2, 1.25, 1.55], [.5, 1.32, 1.65], [.85, 1.05, 1.3], [1.08, .55, .75]], hex, { nu: 11, nv: 5 });
  addTaperedBox(b, -.62, .62, -.42, .42, -.56, .56, -.36, .36, .95, 1.32, hex);
  addBox(b, -.4, .4, 1.32, 1.325, -.17, .17, dark);
  form(b, [[.35, .27, .4, 0, 1.7], [.72, .3, .48, 0, 1.88], [.98, .18, .3, 0, 2]], hex, { nu: 8, nv: 3 });
  for (const x of [-1, 1]) for (const z of [-1.1, 1.1]) ball(b, x * 1.15, .32, z, .32, .2, .42, hex, 0);
}

export function build() {
  const L = kit({ matte: { rough: .94, metal: 0 }, seed: 12 }), { b } = L, S = shades(37);
  const R = 10.2, n = 40, from = Math.PI / 2 - Math.PI / n;
  const top = guardStones(L, { r: R, h: 1.0, bays: 24, seed: 21 });
  turfMound(b, R + .14, top - .02, 6 - top, { nu: 26, nv: 6, pow: 2.2, seed: 15 });
  ring(b, R + .3, 12.7, -.5, .08, 36, () => S.stone(), { inner: false });
  postRing(L, { r: 12.35, n, h: 1.55, y: .04, seed: 23, from, gap: i => i === 0, w: .28 });
  altar(both(L, { y: -.6 }), 0, 14.3, 0, S);
  const hex = [0xada697, 0xa39c8d, 0xb2ab9c], dark = 0x857e70;
  bank(b, 12.68, 17, .05, ground, 26, i => S.vary(0x6c7a4d, .012));
  LIONS.forEach(([x, z], i) => lion(both(L, { x, z, y: ground(x, z), ry: [Math.PI, Math.PI / 2, -Math.PI / 2, 0][i] }), hex[i % 3], [.5, -.4, .4, -.5][i], dark, S.stone()));
  for (const s of [-1, 1]) {
    const at = z => both(L, { x: s * 8.5, z, y: ground(s * 8.5, z), ry: -s * Math.PI / 2 });
    for (const [spot, h, kind] of [[CIVIL, 2.45, 'civil'], [WARRIOR, 2.6, 'warrior']]) {
      const P = at(spot); block(P.b, 0, -1, 0, 1.3, 1.2, 1.1, S.stone());
      standing(both(P, { y: .2 }), h, hex[s > 0 ? 0 : 2], { kind, dark });
    }
    pillar(at(POST), hex[1], S.stone(), 2.7);
  }
  const [x, z] = TORTOISE;
  tortoise(both(L, { x, z, y: ground(x, z) }), 0xa69f90, 0x8d8677, S.stone());
  return L;
}
