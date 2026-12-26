// Bare rock on the mountains of the regions: where satellites see rock, the wood goes and the ground stands up as crags and fins that the 30 m elevation
//   model smooths away. Works on the heights and cover of a terrain tile (app-ext/korea-stream.js), so it costs no draw and no triangle.
// Sources: rock on a 10 m grid from Copernicus Sentinel-2, lower beside mapped paths (OpenStreetMap, ODbL): scripts/nature/crags.py.
//   ESTIMATED: how far a crag rises (about 8 m, up to 40 m in the middle of a great face), its notches.
import { hash } from '../nature/kit.js';
const { min, max, floor, sqrt } = Math;
/** name: tiles (1 km) from tx0, tz0 to tx1, tz1 */
export const PLACES = { gayasan: [97, 190, 104, 197], juwangsan: [189, 127, 196, 131], palyeongsan: [37, 324, 42, 330], seoraksan: [122, -73, 136, -55], wolchulsan: [-28, 308, -22, 313], woraksan: [96, 72, 102, 79] };
export const place = (tx, tz) => Object.keys(PLACES).find(k => { const [a, b, c, d] = PLACES[k]; return tx >= a && tz >= b && tx <= c && tz <= d; });
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
/** The rock of a place: { ...file, s: 0 to 7 for each cell }. '!' and two characters stand for a run of characters without rock */
export function decode(d) {
  const s = new Uint8Array(d.nx * d.nz), v = c => ABC.indexOf(c); let q = 0;
  for (let i = 0; i < d.rock.length; i++) { const c = d.rock[i]; if (c === 'A') q += 2; else if (c === '!') { q += (v(d.rock[i + 1]) * 64 + v(d.rock[i + 2])) * 2; i += 2; } else { const n = v(c); s[q++] = n >> 3; s[q++] = n & 7; } }
  if (q !== s.length) throw new Error('crags: ' + q); return { ...d, s };
}
/** Metres a cell of the 10 m grid stands up, and its cover: 12 bare rock, 5 low growth round it (few trees), 0 as it was */
export function crag(D, i, j) {
  const at = (a, b) => D.s[min(D.nz - 1, max(0, b)) * D.nx + min(D.nx - 1, max(0, a))] / 7, v = at(i, j); let round = 0;
  for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) round += at(i + a, j + b);
  round /= 25; // how much rock lies round it: 1 in the middle of a great face
  return [v ? sqrt(v) * (8 + 26 * round) * (.55 + .9 * hash(D.x / 10 + i, D.z / 10 + j, 23)) : 0, v > .15 ? 12 : round > .06 && hash(i, j, 7) < .3 + round * 2 ? 5 : 0];
}
/** Heights and cover of a terrain tile, changed in place. Water, towns and fields keep theirs */
export function paint(D, x0, z0, n, cell, heights, cover) {
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = (x0 + i * cell - D.x) / 10, b = (z0 + j * cell - D.z) / 10, q = j * n + i, k = cover[q]; if (a < 0 || b < 0 || a >= D.nx || b >= D.nz || heights[q] < D.low || k !== 1 && k !== 2 && k !== 12) continue;
    const [up, kind] = crag(D, floor(a), floor(b)); heights[q] += up; if (kind) cover[q] = kind;
  }
}
const got = {};
/** Rock of a place, read once; null when it cannot be read (asked again with the next tile) */
export const load = k => got[k] ||= fetch(new URL(`../data/nature/crags-${k}.json`, import.meta.url)).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(decode).catch(() => { got[k] = null; return null; });
