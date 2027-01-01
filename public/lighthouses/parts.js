// Parts that the towers share, on the sculpting kit of public/nature/kit.js: shafts, galleries with railings, lanterns, doors and windows.
import { tint } from '../nature/kit.js';

const { sin, cos, PI, max } = Math;
export const WHITE = [.93, .93, .90];
export const TRIM = [.80, .81, .80];
export const STONE = [.60, .59, .56];
export const GLASS = [.20, .27, .31];
export const METAL = [.70, .72, .72];
const LENS = [1, .95, .80];
const DOOR = [.30, .38, .42];

const spot = (r, a, y) => [sin(a) * r, y, cos(a) * r];

/** Upright body of rings [height, radius, colour of the band below it], n sided, closed on top */
export function shaft(S, rings, n, turn = 0) {
  const smooth = n > 8;
  for (let k = 1; k < rings.length; k++) {
    const [[y0, r0], [y1, r1, col]] = [rings[k - 1], rings[k]];
    for (let i = 0; i < n; i++) {
      const [a, b] = [i, i + 1].map(j => turn + j / n * 2 * PI);
      const slope = (r0 - r1) / max(.01, y1 - y0);
      const normals = smooth && [a, b, b, a].map(q => [sin(q), slope, cos(q)]);
      S.quad(spot(r0, a, y0), spot(r0, b, y0), spot(r1, b, y1), spot(r1, a, y1), col, normals || null);
    }
  }
  const [y, r, col] = rings.at(-1);
  for (let i = 0; i < n; i++) S.tri(spot(r, turn + i / n * 2 * PI, y), spot(r, turn + (i + 1) / n * 2 * PI, y), [0, y, 0], tint(col, 1.04));
  return S;
}

/** Walk round the tower: slab, posts and two rails */
export function gallery(S, y, r, n, { thick = .22, col = WHITE, posts = 16 } = {}) {
  shaft(S, [[y - thick - .25, r * .86], [y - thick, r, col], [y, r, col]], n);
  for (let i = 0; i < posts; i++) {
    const a = i / posts * 2 * PI;
    S.bar(spot(r - .07, a, y), spot(r - .07, a, y + 1.1), .028, .028, 4, METAL);
    for (const h of [.55, 1.1]) S.bar(spot(r - .07, a, y + h), spot(r - .07, a + 2 * PI / posts, y + h), .025, .025, 4, METAL);
  }
  return S;
}

/** Glazed room of the lamp on y with its dome, up to the tip at top */
export function lantern(S, y, r, top, { roof = WHITE, n = 12 } = {}) {
  const tall = top - y;
  const [glass0, glass1, dome] = [y + tall * .16, y + tall * .56, y + tall * .80];
  shaft(S, [[y, r], [glass0, r, WHITE]], n);
  S.mark(0, 1);
  S.bar([0, glass0, 0], [0, glass1, 0], r * .34, r * .34, 8, LENS);
  S.mark(0, .10);
  shaft(S, [[glass0, r * .95], [glass1, r * .95, GLASS]], n);
  S.mark();
  for (let i = 0; i < n; i++) S.bar(spot(r * .97, i / n * 2 * PI, glass0), spot(r * .97, i / n * 2 * PI, glass1), .03, .03, 4, WHITE);
  shaft(S, [[glass1, r * 1.12], [glass1 + tall * .05, r * 1.12, roof], [dome - tall * .06, r * .72, roof], [dome, r * .16, roof]], n);
  S.bar([0, dome, 0], [0, top, 0], .05, .02, 5, METAL, 1);
  return S;
}

/** Door with its frame and step in the wall that stands r from the axis, at the angle a */
export function door(S, r, a, { w = .95, h = 2.1 } = {}) {
  const at = (side, out, y) => [sin(a) * (r + out) + cos(a) * side, y, cos(a) * (r + out) - sin(a) * side];
  const leaf = (x, y0, y1, out, col) => S.quad(at(-x, out, y0), at(x, out, y0), at(x, out, y1), at(-x, out, y1), col);
  leaf(w / 2 + .14, 0, h + .16, .05, TRIM);
  leaf(w / 2, .06, h, .08, DOOR);
  const [x, , z] = at(0, .45, 0);
  S.box(x, -.5, z, w + .7, .62, .9, STONE, { yaw: a });
  return S;
}

/** Windows one above the other: [height, radius of the wall there] */
export function windows(S, list, a, { w = .55, h = .95, lit = .5 } = {}) {
  for (const [y, r] of list) {
    const at = (side, out, up) => [sin(a) * (r + out) + cos(a) * side, y + up, cos(a) * (r + out) - sin(a) * side];
    const pane = (k, out, col) => S.quad(at(-w / 2 * k, out, -h / 2 * k), at(w / 2 * k, out, -h / 2 * k), at(w / 2 * k, out - .02, h / 2 * k), at(-w / 2 * k, out - .02, h / 2 * k), col);
    pane(1.3, .06, TRIM);
    S.mark(0, lit);
    pane(1, .10, GLASS);
    S.mark();
  }
  return S;
}
