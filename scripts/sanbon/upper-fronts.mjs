// Shop facades on the service lane in Sanbon, tile -9,45. Edge coordinates
// run right to left from the street. References and estimates in data/sanbon.
import { wall, rgb } from '../snu-station/upper-fronts.mjs';

const black = rgb('262323'), zinc = rgb('a6a8a6'), edge = rgb('656767');

// A pair of exposed metal ducts. Three faces suggest the curvature of
// each pipe. Collars stop short of the next pipe.
function duct(s, left, right, y) {
  const x = (left + right) / 2, w = right - left;
  s.piece(x, w, y, y + .28, edge, .32, .01);
  s.piece(x, w, y + .06, y + .24, zinc, .34);
  s.piece(x, w, y + .19, y + .23, rgb('e1e2de'), .35);
  for (let u = left + .55; u < right; u += 1.36)
    s.piece(u, .044, y - .02, y + .3, edge, .36, .29);
}

function coffee() {
  const s = wall(24.45);
  s.band(4.23, 4.34, rgb('726158'), .12, -.01);
  // The broad white sign over the fruit stand and coffee shop.
  s.piece(6.1, 12.15, 6.39, 7.54, rgb('e7e5dc'), .21, -.01);
  s.piece(6.1, 12.15, 7.5, 7.58, rgb('456059'), .23);
  duct(s, 14.25, 24.4, 6.56);
  duct(s, 13.85, 24.4, 6.97);
  for (const x of [13.85, 14.25])
    s.piece(x, .27, 6.09, x < 14 ? 7.24 : 6.83, zinc, .32, .01);
  s.piece(14.05, .88, 5.55, 6.12, rgb('d6cabd'), .18, -.01);
  for (let i = 0; i < 5; i++) s.piece(14.05, .61, 5.63 + .085 * i, 5.68 + .085 * i, edge, .19);
  return s.parts;
}

function udon() {
  const s = wall(18);
  s.piece(3.16, 6.3, 4.23, 7.31, rgb('282526'), .08);
  s.piece(3.16, 6.3, 4.23, 4.35, black, .31, -.01);
  s.piece(12.13, 11.68, 6.36, 7.41, rgb('344473'), .19, -.01);
  s.piece(12.13, 11.68, 6.33, 6.39, rgb('a8acc7'), .2);
  s.piece(14.74, 1.45, 4.54, 6.27, rgb('b8242b'), .13, .02);
  duct(s, 5.68, 17.98, 4.26);
  for (const x of [5.8, 6.42, 7.91]) {
    s.piece(x, .3, 4.5, 5.89, edge, .32, .02);
    s.piece(x, .15, 4.52, 5.91, zinc, .34);
    s.piece(x, .37, 5.81, 5.96, edge, .36, .02);
  }
  return s.parts;
}

function soup() {
  const s = wall(25.5);
  s.piece(13.3, 19.4, 4.23, 4.39, rgb('962e34'), .38, -.01);
  s.band(6.4, 7.49, rgb('373435'), .23, -.01);
  for (const x of [3.68, 8.5, 13.33, 18.15, 22.97])
    s.piece(x, .33, 4.39, 6.4, rgb('735957'), .1, -.01);
  return s.parts;
}

export const sanbonFronts = {
  960: { 0: coffee() },
  961: { 1: udon() },
  962: { 3: soup() },
};
