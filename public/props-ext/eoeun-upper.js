// Eoeun-ro 48beon-gil. Kakao 1215211314, headings 54 and 100.
// The shop wall runs from the green canopy to the red one. Its right
// return is 16.5 m deep. Keep the bands on the return off the shop glass.
import { S, rgb } from './storefront-kit.js';

const walls = [{ at: [33524.6, 133528.5], face: 325, estimated: true }];
function prepare(site, f) {
  const length = f[8] * f[11];
  // Only the rectangular footprint has this return. A replacement shop
  // mesh must not leave the trim hanging in the adjoining driveway.
  if (Math.abs(length - 9.49) > .08 || Math.hypot(f[0] - 33528.55, f[1] - 133525.81) > .12) return [];
  return [{ a: 0, b: length }];
}
function draw(W, part, end, level) {
  const stone = rgb('#d0c9bb'), grout = rgb('#a49d92'), pipe = rgb('#716c62');
  const side = (from, to, y, top, depth, colour, surface) =>
    W.box(end - .01, end + depth, y, top, -to, -from, colour, surface, 'l');
  side(.02, 16.42, -.35, 1.98, .07, grout, S.tile);
  side(.02, 16.42, 1.98, 2.06, .1, stone, S.stone);
  for (const y of [3.38, 6.88]) {
    side(.02, 16.42, y, y + .58, .045, stone, S.stone);
    side(.02, 16.42, y + .58, y + .65, .07, grout, S.stone);
  }
  W.box(end - .32, end + .09, -.35, 10.42, -.42, .075, stone, S.stone);
  if (!level) return;
  side(.55, .68, .1, 10.44, .2, pipe, S.steel);
  for (let y = .55; y < 10; y += 1.65) side(.52, .71, y, y + .052, .22, grout, S.steel);
}
export const upper = { walls, prepare, draw };
