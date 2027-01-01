// Brick building without mortar lines for every brick: walls in bands of a few courses, single bricks picked out in another tone, squared
// granite facing, and the ledges that step out and in again, one course at a time, which make the roofs of a brick pagoda.
import { hash, tint } from '../../nature/kit.js';
import { worn } from '../stone.js';
import { facePlane, plate, rect } from './polygon.js';
const { max, min, round } = Math;

/** One square course: four sides and the one cap that shows, the lower one when it hangs out, the upper one when it steps back. */
export function ledge(S, y, h, w, col, hanging) {
  const a = w / 2, corners = [[-a, a], [a, a], [a, -a], [-a, -a]], at = (i, v) => [corners[i % 4][0], v, corners[i % 4][1]];
  for (let i = 0; i < 4; i++) S.quad(at(i, y), at(i + 1, y), at(i + 1, y + h), at(i, y + h), col);
  if (hanging) S.quad(at(3, y), at(2, y), at(1, y), at(0, y), tint(col, .85));
  else S.quad(at(0, y + h), at(1, y + h), at(2, y + h), at(3, y + h), tint(col, 1.08));
  return S;
}

/** Plain wall on a square plan, in bands that differ a little in tone. */
export function wall(S, y, h, w, bands, col, seed) {
  const a = w / 2;
  for (let b = 0; b < bands; b++) for (let f = 0; f < 4; f++) {
    const at = facePlane(4, f, a), y0 = y + h * b / bands, y1 = y + h * (b + 1) / bands;
    S.quad(at(-a, y0), at(a, y0), at(a, y1), at(-a, y1), worn(col, seed, b * 4 + f));
  }
  return S;
}

/** Single bricks of another tone in their courses, n on every face. clear: half width in the middle that stays free (a door). */
export function flecks(S, y, h, w, n, col, seed, { course = .065, brick = .27, clear = 0 } = {}) {
  for (let f = 0; f < 4; f++) for (let i = 0; i < n; i++) {
    const row = Math.floor(hash(seed, i, 60 + f) * (h / course)), shift = row % 2 ? .5 : 0, slots = max(1, round(w / brick) - 1);
    const u = (Math.floor(hash(seed, i, 70 + f) * slots) + .5 + shift - slots / 2) * brick;
    if (Math.abs(u) < clear + brick / 2 || Math.abs(u) > (w - brick) / 2) continue;
    plate(S, facePlane(4, f, w / 2), rect(u, y + row * course + .008, brick * .94, course * .8), .005, tint(col, hash(seed, i, 80 + f) < .5 ? .78 : 1.2), false);
  }
  return S;
}

/** Squared stones as a facing round a square plan: rows of blocks with open joints. clear as in flecks. */
export function ashlar(S, y, h, w, rows, across, col, seed, clear = 0) {
  for (let f = 0; f < 4; f++) for (let r = 0; r < rows; r++) {
    const plane = facePlane(4, f, w / 2), cut = Array.from({ length: across - 1 }, (_, i) => ((i + 1 + (hash(seed, r * 9 + i, 90 + f) - .5) * .6) / across - .5) * w), edge = [-w / 2, ...cut, w / 2];
    for (let i = 0; i < across; i++) {
      const u0 = edge[i] + .012, u1 = edge[i + 1] - .012, parts = clear && u0 < clear && u1 > -clear && f % 2 === 0 ? [[u0, min(u1, -clear)], [max(u0, clear), u1]] : [[u0, u1]];
      for (const [a, b] of parts) if (b - a > .05) plate(S, plane, rect((a + b) / 2, y + h * r / rows + .012, b - a, h / rows - .024), .014, worn(col, seed, 100 + f * 31 + r * 7 + i), false);
    }
  }
  return S;
}

/** Roof of brick from the wall top at y: courses stepping out from width w, then back to width next. Returns its top. */
export function steppedRoof(S, { y, w, next, out, under, over, course, col, seed }) {
  let v = y;
  const wide = w + 2 * out;
  for (let i = 0; i < under; i++) { ledge(S, v, course, w + 2 * out * (i + 1) / under, worn(col, seed, i), true); v += course; }
  ledge(S, v, course * .9, wide + .03, worn(tint(col, 1.05), seed, 20), false); v += course * .9;
  for (let i = 1; i <= over; i++) { ledge(S, v, course, wide + (next - wide) * i / (over + 1), worn(col, seed, 20 + i), false); v += course; }
  return v;
}
