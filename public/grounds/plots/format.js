// Rows of the plots tiles (public/data/grounds/plots_*.bin), written by scripts/bake-grounds-plots.mjs. After its middle every row has its kind, its yaw in
// steps of a circle (golf/format.js) and:
//   beds, vines, nursery   length (dm), number of rows, look      rose, shrubs, path   length (dm), look
//   flowers                look, edges of the outline with a kerb (one bit each), outline      lawn   look, outline
//   tree                   look, height (dm)                                                   all others   look
import { STEPS, toSteps } from '../golf/format.js';
import { packPoints, unpackPoints } from '../format.js';

export const KINDS = ['beds', 'vines', 'nursery', 'flowers', 'lawn', 'rose', 'shrubs', 'path', 'bench', 'pergola', 'tree', 'shed', 'butt', 'board', 'compost'];
/** Metres from row to row. Grapes: 2.7 m is the standard distance (JAKO201521059282522). Beds of 1.1 m with a furrow and nursery rows: ESTIMATED */
export const PITCH = { beds: 1.5, vines: 2.7, nursery: 1.2 };
/** Length along u and width along v of the things that always have the same size, and width of those of which only the length differs */
export const SIZE = {
  bench: [1.7, .7], pergola: [4.2, 3.6], shed: [3, 2.4], butt: [1, 1], board: [1.2, .4], compost: [1.4, 1.2], tree: [1, 1],
  rose: [0, 1.4], shrubs: [0, 1.1], path: [0, 1.3],
};
const ROWS = new Set(Object.keys(PITCH));
const LONG = new Set(['rose', 'shrubs', 'path']);
export const yawOf = steps => steps * 2 * Math.PI / STEPS;

const dm = v => Math.round(v * 10);

/** Numbers of a site after its middle. ring: outline in metres of the world */
export function encode({ kind, x, z, yaw = 0, look = 0, long, rows, ring, kerb = 0, high }) {
  const head = [KINDS.indexOf(kind), toSteps(yaw)];
  if (ROWS.has(kind)) return [...head, dm(long), rows, look];
  if (LONG.has(kind)) return [...head, dm(long), look];
  if (kind === 'flowers') return [...head, look, kerb, ...packPoints(ring, x, z)];
  if (kind === 'lawn') return [...head, look, ...packPoints(ring, x, z)];
  return kind === 'tree' ? [...head, look, dm(high)] : [...head, look];
}

export function validRow(row) {
  const kind = KINDS[row[2]];
  if (!kind) return false;
  if (kind === 'lawn' || kind === 'flowers') {
    const coords = row.length - (kind === 'lawn' ? 5 : 6);
    return coords >= 6 && coords % 2 === 0;
  }
  if (ROWS.has(kind)) return row.length === 7;
  return row.length === (kind === 'tree' || LONG.has(kind) ? 6 : 5);
}

function outline(row, from, x, z, yaw) {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const P = unpackPoints(row, from, (row.length - from) / 2, x, z).map(([a, b]) => [c * (a - x) - s * (b - z), s * (a - x) + c * (b - z)]);
  return { P, r: Math.max(...P.map(p => Math.hypot(...p))) + .3 };
}

/** A site from a row. P: outline in the frame of the site */
export function decode(row, x, z) {
  const kind = KINDS[row[2]];
  const yaw = yawOf(row[3]);
  const site = { kind, x, z, yaw, k: `${kind},${Math.round(x * 10)},${Math.round(z * 10)}`, seed: Math.abs(Math.round(x * 7) ^ Math.round(z * 13)) % 1e6 };
  if (kind === 'flowers') return { ...site, look: row[4], kerb: row[5], ...outline(row, 6, x, z, yaw) };
  if (kind === 'lawn') return { ...site, look: row[4], ...outline(row, 5, x, z, yaw) };
  if (kind === 'tree') return { ...site, look: row[4], high: row[5] / 10, r: 1 };
  if (ROWS.has(kind)) {
    const [long, rows] = [row[4] / 10, row[5]];
    return { ...site, long, rows, wide: rows * PITCH[kind], look: row[6], r: Math.hypot(long, rows * PITCH[kind]) / 2 };
  }
  const long = LONG.has(kind) ? row[4] / 10 : SIZE[kind][0];
  return { ...site, long, wide: SIZE[kind][1], look: row[LONG.has(kind) ? 5 : 4], r: Math.hypot(long, SIZE[kind][1]) / 2 };
}
