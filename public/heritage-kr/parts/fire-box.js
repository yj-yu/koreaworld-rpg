// The upper half of a stone lantern: the fire box (hwasaseok) with its openings, the roof stone and the finial. The hollow inside shows a
// warm dim glow at night, as if an oil lamp stood in it; by day it is only a dark opening.
import { tint } from '../../nature/kit.js';
import { worn } from '../stone.js';
import { faceOf, facePlane, finial, flatOf, prism, roofStone, stack } from './polygon.js';
import { guardian } from './relief.js';

const HOLLOW = [.4, .29, .17];
export const GLOW = .3;

// A wall of the box with an opening w x h whose sill is at s: four pieces of wall and four reveals.
function windowWall(S, plane, y, whole, height, s, w, h, deep, col) {
  const a = whole / 2, b = w / 2, lo = y + s, hi = lo + h, top = y + height, dark = tint(col, .72), q = (u0, v0, u1, v1) => S.quad(plane(u0, v0), plane(u1, v0), plane(u1, v1), plane(u0, v1), col);
  q(-a, y, a, lo); q(-a, hi, a, top); q(-a, lo, -b, hi); q(b, lo, a, hi);
  S.quad(plane(-b, lo), plane(b, lo), plane(b, lo, -deep), plane(-b, lo, -deep), dark);
  S.quad(plane(-b, hi, -deep), plane(b, hi, -deep), plane(b, hi), plane(-b, hi), dark);
  S.quad(plane(-b, lo), plane(-b, lo, -deep), plane(-b, hi, -deep), plane(-b, hi), dark);
  S.quad(plane(b, lo, -deep), plane(b, lo), plane(b, hi), plane(b, hi, -deep), dark);
}

/** Fire box from y up, corner radius r. windows: open every nth face; kings: guardian kings on the closed faces. Returns the top. */
export function fireBox(far, near, { sides = 8, y, r, h, every = 2, kings = false, col, seed }) {
  const d = flatOf(sides, r), w = faceOf(sides, r), deep = d * .22;
  for (let i = 0; i < sides; i++) {
    const plane = facePlane(sides, i, d), c = worn(col, seed, 50 + i);
    if (i % every === 0) { windowWall(far, plane, y, w, h, h * .17, w * .58, h * .62, deep, c); continue; }
    far.quad(plane(-w / 2, y), plane(w / 2, y), plane(w / 2, y + h), plane(-w / 2, y + h), c);
    if (kings) guardian(near, plane, y + h * .05, h * .88, col, i < sides / 2 ? 1 : -1);
  }
  hollow(far, sides, r * .8, y, h);
  return y + h;
}

/** Open fire box of square lanterns: four corner posts and nothing between them but the lamp. Returns the top. */
export function openBox(far, { y, half, h, col, seed }) {
  const p = half * .42;
  for (const a of [-1, 1]) for (const b of [-1, 1]) far.box(a * (half - p / 2), y, b * (half - p / 2), p, h, p, worn(col, seed, 50 + a + 2 * b));
  far.mark(0, GLOW); far.box(0, y, 0, half * .5, h * .3, half * .5, HOLLOW, { taper: .7 }); far.mark();
  return y + h;
}

function hollow(S, sides, r, y, h) {
  S.mark(0, GLOW);
  prism(S, sides, r, y + .01, h - .02, HOLLOW);
  S.mark();
}

/** Roof stone and bud over a box of corner radius r. ears: height of the flowers on the corners, rich: finial with rings. Returns the top. */
export function cover(far, near, { sides = 8, y, r, over = 1.85, steep = .5, ears = 0, rich = false, col, seed }) {
  stack(far, sides, [[r * .98, y], [r * 1.25, y + r * .16]], tint(col, .92));
  const eave = r * over, top = roofStone(far, { sides, y: y + r * .16, r: eave, inner: eave * .28, h: eave * steep, lip: eave * .09, lift: eave * .1, neck: r * 1.2, div: sides === 4 ? 4 : 2, ridge: eave * .07, curl: ears, col, seed });
  return finial(near, top, eave * .2, col, { rich, sides: 8 });
}
