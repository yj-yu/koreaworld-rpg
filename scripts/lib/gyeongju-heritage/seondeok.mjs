// Tomb of Queen Seondeok on Nangsan: round grass mound 23.6 m across and 6.8 m high with two
// to three courses of field stones 30 to 60 cm long round its foot. The stone table and the
// marker stone in front are later; their sizes, larger leaning stones and turf bank are estimated.
import { altar, bank, block, both, groundOf, kit, place, rough, shades, turfMound } from './parts.mjs';

export const ground = groundOf({ x0: -24, z0: -24, step: 6, lift: .9, rows: [
  [2.3, 2.7, 3.2, 3.7, 4.2, 4.5, 4.4, 3.7, 2.8], [1.6, 1.9, 2.2, 2.7, 3.1, 3.5, 3.4, 2.8, 2], [.8, 1.1, 1.6, 2, 2.3, 2.5, 2.3, 1.8, 1.1],
  [0, .3, .8, 1.1, 1.2, 1.3, 1.1, .8, .3], [-.7, -.5, -.2, -.1, 0, 0, -.1, -.2, -.5], [-1.5, -1.3, -1.2, -1.2, -1.2, -1.2, -1.2, -1.1, -1.4],
  [-2.3, -2.1, -2, -2, -2.1, -2.2, -2.2, -2.1, -2.2], [-3.2, -2.7, -2.5, -2.4, -2.5, -2.8, -3, -3, -3], [-4.1, -3.4, -3, -2.8, -3, -3.4, -3.7, -3.7, -3.7]] });
const WALL = 11.8, TILT = .1; // the hilltop falls to the south, and the foot of the mound with it

const tilted = b => {
  const p = a => [a[0], a[1] - TILT * a[2], a[2]];
  return { ...b, pushTri: (k, a, q, c, h, n) => b.pushTri(k, p(a), p(q), p(c), h, n), pushQuad: (k, a, q, c, e, h, n) => b.pushQuad(k, p(a), p(q), p(c), p(e), h, n),
    pushIndexedMesh: (k, pos, n, c, i) => b.pushIndexedMesh(k, pos.map(p), n, c, i) };
};

export function build() {
  const L = kit({ matte: { rough: .95, metal: 0 }, seed: 6 }), S = shades(63), b = tilted(L.b), d = tilted(L.d);
  const tone = () => S.vary(S.pick([0x9a9182, 0x8c8576, 0xa39a89, 0x857b6b, 0x958a78]), .05);
  turfMound(b, WALL - .2, .62, 6.8 - .62, { nu: 48, nv: 10, pow: 2.05, seed: 31 });
  bank(b, WALL - .3, 17.5, -.02, (x, z) => ground(x, z) + TILT * z, 40, () => S.vary(0x6c7a4d, .012));
  let y = -.35;
  [[.62, .5, .02], [.42, .42, -.1], [.3, .34, -.24]].forEach(([h, w, o], row) => {
    for (let a = 0; a < Math.PI * 2;) {
      const l = w * (.8 + S.r() * 1.1), m = a + l / WALL / 2; a += l / WALL;
      if (row === 2 && S.r() < .45) continue;
      rough(place(row < 2 ? b : d, { x: Math.cos(m) * (WALL + o), z: Math.sin(m) * (WALL + o), ry: Math.PI / 2 - m }), S, 0, y, -.05, l * 1.04, h, .55, tone());
    }
    y += h - .04;
  });
  // Bigger stones leaning on the ring at uneven distances.
  for (let i = 0; i < 9; i++) { const m = i / 9 * Math.PI * 2 + S.r() * .25 + .2; rough(place(b, { x: Math.cos(m) * (WALL + .5), z: Math.sin(m) * (WALL + .5), ry: Math.PI / 2 - m }), S, 0, -.4, 0, .45 + S.r() * .4, .85 + S.r() * .35, .4, tone(), .28); }
  const lawn = r => { const t = (r - 11.5) / 6; return (ground(0, 17.5) + TILT * 17.5 - .35) * t - TILT * r + .06; }, z = 14, g = lawn(z);
  altar(both(L, { y: g }), 0, z, 0, S);
  block(L.b, 0, g - .5, z + 1.5, .5, .75, .5, S.stone());
  // Marker stone with the name side to the south.
  const M = both(L, { x: 4.6, y: lawn(15.6), z: 15 });
  block(M.b, 0, -.6, 0, 1, .8, .6, S.stone()); block(M.b, 0, .2, 0, .52, 1.35, .24, 0xa49d8e); block(M.d, 0, 1.55, 0, .44, .06, .18, 0xa49d8e);
  for (let i = 0; i < 6; i++) for (const x of [-.05, .05]) M.d.pushQuad(0, [x - .05, 1.38 - i * .19, .126], [x + .05, 1.38 - i * .19, .126], [x + .05, 1.26 - i * .19, .126], [x - .05, 1.26 - i * .19, .126], x < 0 ? 0x6c675d : 0x746f64, [0, 0, 1]);
  return L;
}
