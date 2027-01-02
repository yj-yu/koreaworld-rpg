// Hull of a steel ship from tables along its length, with its deck and the outline a walker needs. Water line at y = 0, bow towards +z.
import { along, skin } from '../forms.js';

const GAP = .9; // half an opening in the rail

/** lines: { deck, wide, water, keel }: tables of [share of the length from the stern, metres]: height of the deck edge, half breadth of the deck, of the water line, depth of the keel.
 *  paint: { hull, boot, below, deck }. -> { z(t), t(z), deck(z), wide(z) } */
export function hull(S, length, lines, paint, { steps = 26 } = {}) {
  const z = t => (t - .5) * length, t = v => v / length + .5, ts = Array.from({ length: steps + 1 }, (_, i) => { const u = i / steps; return u < .7 ? u : 1 - (1 - u) ** 1.35 * .3 ** -.35; }); // closer towards the bow
  const rows = ts.map(u => {
    const top = along(lines.deck, u), wide = along(lines.wide, u), water = along(lines.water, u), keel = along(lines.keel, u), at = (x, y) => [x, y, z(u)];
    return [at(0, keel), at(water * .72, keel), at(water * .97, keel * .55), at(water, -.25), at(water + (wide - water) * .12, .45), at(water + (wide - water) * .6, top * .6), at(wide, top)];
  });
  const col = (i, j) => (j < 3 ? paint.below : j === 3 ? paint.boot : paint.hull);
  skin(S, rows, col);
  skin(S, rows.map(r => r.map(([x, y, w]) => [-x, y, w])), col, { flip: true });
  const [aft] = rows; // the transom
  for (let j = 1; j < aft.length; j++) {
    const [[x0, y0, w], [x1, y1]] = [aft[j - 1], aft[j]], c = col(0, j - 1);
    S.quad([-x0, y0, w], [-x1, y1, w], [x1, y1, w], [x0, y0, w], c);
  }
  for (let i = 0; i < steps; i++) {
    const [[a, ay, az]] = [rows[i].at(-1)], [b, by, bz] = rows[i + 1].at(-1);
    S.quad([a, ay, az], [-a, ay, az], [-b, by, bz], [b, by, bz], paint.deck);
  }
  return { z, t, deck: v => along(lines.deck, t(v)), wide: v => along(lines.wide, t(v)) };
}

/** Outline of the deck between z0 and z1 as convex prisms for a walker: { low, top, pts } at the height of the deck, sloping with it */
export function deckSolids(length, lines, z0, z1, step = 12) {
  const out = [], n = Math.max(1, Math.round((z1 - z0) / step)), at = (table, z) => along(table, z / length + .5);
  for (let i = 0; i < n; i++) {
    const a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n, [wa, wb, ya, yb] = [at(lines.wide, a), at(lines.wide, b), at(lines.deck, a), at(lines.deck, b)];
    out.push({ low: -9, top: Math.max(ya, yb), rise: [a, ya, b, yb], pts: [[-wa, a], [wa, a], [wb, b], [-wb, b]] });
  }
  return out;
}
/** Rails along both edges of a deck, with openings [z0, z1, side] */
export function edgeSolids(length, lines, z0, z1, gaps = [], step = 6) {
  const out = [], n = Math.max(1, Math.round((z1 - z0) / step)), at = (table, z) => along(table, z / length + .5);
  for (const s of [-1, 1]) {
    const cuts = gaps.filter(g => g[2] === s).flatMap(([a, b]) => [a, b]), marks = [...Array.from({ length: n + 1 }, (_, i) => z0 + (z1 - z0) * i / n), ...cuts].sort((a, b) => a - b);
    for (let i = 0; i + 1 < marks.length; i++) {
      const [a, b] = [marks[i], marks[i + 1]], mid = (a + b) / 2;
      if (b - a < .05 || gaps.some(g => g[2] === s && mid > g[0] && mid < g[1])) continue;
      const [wa, wb, y] = [at(lines.wide, a), at(lines.wide, b), Math.max(at(lines.deck, a), at(lines.deck, b))];
      const p = [[s * wa, a], [s * (wa - .12), a], [s * (wb - .12), b], [s * wb, b]];
      out.push({ low: y - 1, top: y + 1.05, pts: s > 0 ? p.reverse() : p, in: true, see: true, guard: .5 });
    }
  }
  return out;
}
/** gates: [[z along the ship, side], ...], where a gangway comes on board. -> openings of edgeSolids */
export const openings = gates => gates.map(([z, s]) => [z - GAP, z + GAP, s]);
/** Runs [from, to] of an edge on side s that are left between the gates */
export function runs(z0, z1, gates, s) {
  const out = [];
  let a = z0;
  for (const [z] of gates.filter(g => g[1] === s).sort((p, q) => p[0] - q[0])) { out.push([a, z - GAP]); a = z + GAP; }
  return [...out, [a, z1]];
}
/** Block standing on a deck, for walkers */
export const block = (x, z, w, d, low, top, more) => ({ low, top, pts: [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]], ...more });
