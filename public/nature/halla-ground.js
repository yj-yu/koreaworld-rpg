// The summit of Hallasan: Baengnokdam, the crater lake at 1,840 m, the dry grass of the crater floor, the bare south and west walls, and above the
//   fir wood the dwarf bamboo and azalea scrub. The land cover the game has gives the whole summit a tall wood, and the 30 m elevation model lays
//   the walls down to a slope. Works on the heights and cover of a terrain tile (app-ext/korea-stream.js): no draw, no triangle.
//   scripts/nature/rock-skin.mjs bakes the rock of the walls from the same heights, so the two fit.
// Sources: public/data/nature/halla-ground.json (scripts/nature/halla-ground.py): what grows where from Copernicus Sentinel-2, the lake, the grass and the
//   rock from mapped outlines (OpenStreetMap, ODbL). ESTIMATED: how far the rock stands up (fins and pinnacles up to about 25 m), their places.
import { hash } from './kit.js';
const { min, max, floor, abs, hypot, atan2, PI } = Math;
/** Middle of the crater in world metres; the tiles (1 km) that paint() changes */
export const HL = { x: -39239, z: 466567 };
export const bounds = [-41, 464, -38, 468];
export const near = (tx, tz) => tx >= bounds[0] && tz >= bounds[1] && tx <= bounds[2] && tz <= bounds[3];
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
/** The file with its grid opened: k class of each cell (0 as it was, 1 scrub, 2 open, 3 lake), r rock 0 to 7 */
export function decode(d) {
  const k = new Uint8Array(d.nx * d.nz), r = new Uint8Array(d.nx * d.nz); let q = 0;
  for (let i = 0; i < d.grid.length; i += 2) { const c = ABC.indexOf(d.grid[i]), n = ABC.indexOf(d.grid[i + 1]) + 1; k.fill(c & 3, q, q + n); r.fill(c >> 2, q, q + n); q += n; }
  if (q !== k.length) throw new Error('halla-ground: ' + q); return { ...d, k, r };
}
const vn = (x, y, s) => { const i = floor(x), j = floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v; };
const wave = v => 1 - abs(2 * (v - floor(v)) - 1);
/** Fins of rock that run down the walls away from the crater, broken into pinnacles: 0 to 1 at an offset from the middle */
export function fins(x, z) {
  const r = hypot(x, z), b = (atan2(z, -x) * 180 / PI + 360) % 360 * max(1, r / 380); // degrees round the crater from east by way of north; the walls lie west and south
  return .78 * wave(b / 4.6 + .5 * vn(r / 70, b / 11, 1)) ** 2.4 * (.5 + .5 * vn(r / 24, b / 3.1, 3)) + .22 * wave(b / 1.9 + .8 * vn(r / 30, b / 5, 2));
}
/** Rock of the grid at world metres, 0 to 1, smooth between its points */
export function rock(D, x, z) {
  const u = (x - D.x) / 10, v = (z - D.z) / 10, i = floor(u), j = floor(v); if (i < 0 || j < 0 || i >= D.nx - 1 || j >= D.nz - 1) return 0;
  const a = u - i, b = v - j, q = j * D.nx + i; return ((D.r[q] * (1 - a) + D.r[q + 1] * a) * (1 - b) + (D.r[q + D.nx] * (1 - a) + D.r[q + D.nx + 1] * a) * b) / 7;
}
/** Metres the rock stands above (or below) the smooth ground of height h: the slope breaks into walls about 60 m high with shoulders between.
 *  The fins stand on it in the baked rock only (fin = 1); the terrain lies a little under it, so that it never shows through */
export function rise(D, x, z, h, fin = 0) {
  const s = rock(D, x, z); if (!s) return 0; const t = h / 62 + .35 * vn((x - HL.x) / 90, (z - HL.z) / 90, 5), u = t - floor(t), e = min(1, max(0, (u - .3) / .4));
  return s * (62 * (e * e * (3 - 2 * e) - u) + (fin ? 30 * fins(x - HL.x, z - HL.z) : -7));
}
/** Height of the baked rock where the elevation model has h, for scripts/nature/rock-skin.mjs */
export const skin = (D, x, z, h) => h + rise(D, x, z, h, 1);
export const MID = HL;
/** Heights and cover of a terrain tile, changed in place. Roads and anything built keep their ground */
export function paint(D, x0, z0, n, cell, heights, cover) {
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = x0 + i * cell, z = z0 + j * cell, a = floor((x - D.x) / 10), b = floor((z - D.z) / 10), q = j * n + i, c = cover[q]; if (a < 0 || b < 0 || a >= D.nx || b >= D.nz || c !== 1 && c !== 2 && c !== 12 && c !== 5 && c !== 6 && c !== 3) continue;
    const k = D.k[b * D.nx + a], up = D.r[b * D.nx + a] ? rise(D, x, z, heights[q]) : 0;
    if (k === 3) { cover[q] = 3; heights[q] = D.water; continue; }
    if (c === 3) continue; // a stream of the map
    heights[q] += up; if (D.r[b * D.nx + a] > 2) cover[q] = 12; else if (k) cover[q] = k === 1 ? 5 : 2;
  }
}
export async function load(signal) {
  const response = await fetch(new URL('../data/nature/halla-ground.json', import.meta.url), { signal });
  if (!response.ok || signal?.aborted) return null;
  const data = await response.json();
  return signal?.aborted ? null : decode(data);
}
