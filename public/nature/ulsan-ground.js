// Ulsanbawi in Seoraksan: a ridge of bare granite 2 km long, six domes between deep clefts, with walls 100 to 200 m high on both sides.
//   The 30 m elevation model smears it into a hump under the wood. Works on the heights and cover of a terrain tile (app-ext/korea-stream.js):
//   no draw, no triangle. scripts/nature/rock-skin.mjs bakes the rock from the same surface, so the two fit.
// Sources: public/data/nature/ulsan-ground.json (scripts/nature/ulsan-ground.py): outline of the rock, paths, viewpoints and the heights of the
//   three peaks from OpenStreetMap (ODbL), foot and crest from the elevation the game reads. ESTIMATED: the profile of the walls, the places and
//   depths of the clefts between the domes, the joints.
import { hash } from './kit.js';
const { min, max, floor, abs, sin } = Math;
/** Middle of the ridge in world metres, the way it runs (west peak to east peak), the tiles (1 km) that paint() changes */
export const MID = { x: 131664, z: -69934, ux: .8061, uz: .5917 };
export const bounds = [130, -71, 132, -70];
export const near = (tx, tz) => tx >= bounds[0] && tz >= bounds[1] && tx <= bounds[2] && tz <= bounds[3];
const bytes = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
/** The file with its three grids opened */
export function decode(d) { const e = bytes(d.edge), b = bytes(d.foot), t = bytes(d.crest); if (e.length !== d.nx * d.nz || b.length !== e.length || t.length !== e.length) throw new Error('ulsan-ground: ' + e.length); return { ...d, e, b, t }; }
const sm = (a, b, t) => { t = max(0, min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
const vn = (x, y, s) => { const i = floor(x), j = floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v; };
/** At world metres: [metres inside the outline (0 outside), foot, crest, 1 where people walk], smooth between the points of the grid */
export function at(D, x, z) {
  const u = (x - D.x) / 10, v = (z - D.z) / 10, i = floor(u), j = floor(v); if (i < 0 || j < 0 || i >= D.nx - 1 || j >= D.nz - 1) return [0, 0, 0, 0];
  const a = u - i, b = v - j, q = j * D.nx + i, w = [(1 - a) * (1 - b), a * (1 - b), (1 - a) * b, a * b], Q = [q, q + 1, q + D.nx, q + D.nx + 1]; let d = 0, f = 0, c = 0, n = 0, walk = 0;
  for (let k = 0; k < 4; k++) { const e = D.e[Q[k]]; d += w[k] * (e >> 1); walk = max(walk, e & 1 ? w[k] : 0); if (e > 1) { f += w[k] * D.b[Q[k]]; c += w[k] * D.t[Q[k]]; n += w[k]; } }
  return n ? [d, D.low + 3 * f / n, D.low + 3 * c / n, walk > .2 ? 1 : 0] : [0, 0, 0, 0];
}
/** How much of the wall is left at a place: 1 on a dome, less in the clefts that cut the ridge across, and in the joints between */
export function domes(x, z) {
  const s = (x - MID.x) * MID.ux + (z - MID.z) * MID.uz, c = (z - MID.z) * MID.ux - (x - MID.x) * MID.uz, u = (s + 20 * sin(c / 45) + 30 * (vn(s / 160, c / 70, 4) - .5)) / 112, k = Math.round(u);
  const g = abs(u - k - (hash(k, 3, 9) - .5) * .5) * 112, cleft = (.16 + .5 * hash(k, 5, 9)) * (1 - sm(4, 26 + 22 * hash(k, 7, 9), g));
  const v = (s + 9 * sin(c / 17)) / 21, joint = .05 * (1 - sm(.04, .22, abs(v - Math.round(v))));
  return 1 - cleft - joint + .05 * (vn(x / 31, z / 31, 6) - .5);
}
/** Height of the rock at world metres, 0 outside the outline: walls stand up within 30 m of it, domes round off above */
export function skin(D, x, z) {
  const [d, f, c] = at(D, x, z); if (d <= 0) return 0; const q = min(1, d / 30);
  return f + (c - f) * (.8 * (1 - (1 - q) ** 2.4) + .2 * sm(30, 110, d)) * domes(x, z);
}
/** 1 where the baked rock covers the terrain: inside the outline, away from where people walk */
export const rock = (D, x, z) => { const [d, , , walk] = at(D, x, z); return walk ? 0 : sm(1, 9, d); };
/** Heights and cover of a terrain tile, changed in place: bare rock at the height of the skin, 14 m under it where the baked rock lies (the thinned rock cuts corners) */
export function paint(D, x0, z0, n, cell, heights, cover) {
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = x0 + i * cell, z = z0 + j * cell, a = floor((x - D.x) / 10), b = floor((z - D.z) / 10), q = j * n + i; if (a < 0 || b < 0 || a >= D.nx || b >= D.nz || D.e[b * D.nx + a] < 2 || cover[q] === 3) continue;
    const d = D.e[b * D.nx + a] >> 1, k = sm(4, 16, d); heights[q] += (skin(D, x, z) - 14 * rock(D, x, z) * sm(2, 12, d) - heights[q]) * k; cover[q] = 12;
  }
}
export async function load(signal) {
  const response = await fetch(new URL('../data/nature/ulsan-ground.json', import.meta.url), { signal });
  if (!response.ok || signal?.aborted) return null;
  const data = await response.json();
  return signal?.aborted ? null : decode(data);
}
