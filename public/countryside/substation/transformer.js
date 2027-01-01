// A main transformer in its pit: tank, radiators, conservator, high and low voltage bushings, cooling fans, and the fire wall to the next one.
// ESTIMATED: sizes, from photographs of the type in general. The high voltage side looks along +z.
import { GREY, GLAZE, conductor, string } from './apparatus.js';

const TANK = [.5, .56, .53];
const FIN = [.56, .61, .58];
const WALL = [.7, .69, .66];
const STONE = [.42, .42, .41];
const BLACK = [.16, .17, .17];

export function transformer(S, k, wall, lod) {
  const w = 5.6 * k, d = 2.7 * k, h = 3.3 * k, y = .55;
  S.box(0, -.1, 0, w + 3.4 * k, .3, d + 4.2 * k, WALL, { top: STONE });
  S.box(0, y - .4, 0, w * .92, .4, d * .8, WALL);
  S.box(0, y, 0, w, h, d, TANK);
  if (wall) S.box(wall, -.1, 0, .4 * k ** .5, h + 2.6 * k, d + 4.6 * k, WALL);
  if (!lod) return S.box(0, y + h, -.5 * k, w * .7, 1.5 * k, .9 * k, FIN);
  S.box(0, y + h, 0, w + .25, .14, d + .25, FIN, { bottom: true });
  // conservator on two brackets
  S.bar([-w * .4, y + h + 1.35 * k, -.7 * k], [w * .32, y + h + 1.35 * k, -.7 * k], .5 * k, .5 * k, lod > 1 ? 10 : 6, FIN, 2);
  for (const e of [-.3, .22]) S.box(e * w, y + h, -.7 * k, .18, .95 * k, .5 * k, TANK);
  // banks of radiators at the back
  for (const e of [-1, 1]) {
    const x = e * w * .26, z = -d / 2 - .85 * k, q = w * .4;
    if (lod > 1) {
      for (let i = 0; i < 9; i++) S.box(x - q / 2 + (i + .5) * q / 9, y + .3, z, .07 * k, h * .82, 1.3 * k, FIN, { bottom: true });
      for (const t of [.12, .82]) S.bar([x - q / 2, y + h * t + .1, z], [x + q / 2, y + h * t + .1, z], .09 * k, .09 * k, 5, TANK, 2);
      for (const t of [-.5, .5]) S.bar([x + t * q * .55, y + h * .45, z - .66 * k], [x + t * q * .55, y + h * .45, z - .78 * k], .42 * k, .42 * k, 10, BLACK, 1);
    } else S.box(x, y + .3, z, q, h * .82, 1.3 * k, FIN);
  }
  for (const e of [-1, 0, 1]) {
    const a = [e * 1.65 * k, y + h, .55 * k], b = [e * 2.1 * k, y + h + 2.5 * k, 1.25 * k];
    S.bar([a[0], a[1] - .1, a[2]], [a[0] + e * .06 * k, a[1] + .4 * k, a[2] + .1 * k], .27 * k, .24 * k, lod > 1 ? 8 : 4, TANK);
    string(S, a, b, .21 * k, lod, GLAZE);
    string(S, [e * .75 * k, y + h, -.05 * k], [e * .75 * k, y + h + 1.1 * k, -.05 * k], .13 * k, lod, GREY);
  }
  if (lod > 1) {
    S.box(w / 2 + .25 * k, y + .5, .2 * k, .45 * k, 1.5 * k, 1 * k, GREY); // control cubicle
    S.bar([-w / 2 - .12, y, .4 * k], [-w / 2 - .12, y + h + .5 * k, .4 * k], .07 * k, .07 * k, 5, FIN);
    for (let i = -3; i < 4; i++) S.box(i * w / 7.4, y + .1, d / 2, .1, h - .2, .16, FIN);
  }
  return S;
}
/** Conductors from the bushings to the tubes of a bus at (x, y, z) in the frame of the transformer */
export function leads(S, k, to) {
  for (const e of [-1, 0, 1]) conductor(S, [e * 2.1 * k, .55 + 5.8 * k, 1.25 * k], [to[0] + e * 1.5 * k, to[1], to[2]], .035 * k);
  return S;
}
