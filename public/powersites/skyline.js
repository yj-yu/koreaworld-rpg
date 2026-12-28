// A nuclear station as anyone sees it from the coast road: pale domed cylinders on the skyline and a long low roof before them, nothing else.
//   dome [height, width]. The outline is the same at every distance on purpose: it shows no doors, no fittings, no fences and says nothing about what is where.
//   ESTIMATED: height and width, one size for all; the row is a drawing of the published number of units, not of their places.
import { C, dome as cap, drum } from '../industry/kit.js';
export function dome(S, [h, d]) {
  const r = d / 2;
  drum(S, 0, 0, r, r, -3, h - r * 0.8, 18, C.pale, 0);
  cap(S, 0, h - r * 0.8, 0, r, r * 0.8, 18, 4, C.pale);
  return S;
}
export function lowroof(S, [l, w, h]) {
  return S.box(0, -2, 0, w, h + 2, l, C.pale);
}
