// Hyeongjeseom, two rock islets 2 km off Sagye on Jeju: Otseom, a block of lava with upright joints, and Bonseom, a low green plateau with a peak of red
//   scoria, a sand beach and shores of black boulders. The 30 m elevation model holds both for a flat of a few metres. Pure functions on world metres:
//   jeju-ground.js calls paint() for the terrain tile, scripts/nature/hyeongjeseom.mjs bakes the rocks from the same outlines, so the two always fit.
// Sources: coast, grass, beach and bare rock OpenStreetMap (ODbL), rock outlines read by eye off a satellite picture (not stored); kind of stone: Economic and
//   Environmental Geology 54 (2021) 187. ESTIMATED: the heights (48 and 31 m), scaled by eye from photographs taken at Sagye and Songaksan; no survey was found.
import { hash } from '../nature/kit.js';
const { hypot, min, max, floor, abs, sqrt } = Math;
const sm = (a, b, t) => { t = max(0, min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
export const HJ = { x: -58536.7, z: 483442.4, r: 300 };
/** Outlines as x, z, ... in metres from the middle: grass, the little sand beach, the shore of black boulders */
export const GRASS = [-108.9, -115.0, -119.3, -105.0, -104.6, -74.5, -85.2, -45.5, -66.7, -23.5, -28.9, -1.5, -21.8, -31.5, 6.6, -61.0, 51.1, -80.0, 61.1, -82.5, 36.9, -94.0, 34.1, -116.0, 16.6, -113.0, 23.7, -126.0, 1.9, -148.5, -62.0, -208.5, -78.6, -213.5, -66.7, -181.5, -63.4, -155.0, -66.3, -132.0, -78.6, -113.5, -102.3, -95.0];
export const SAND = [-88.1, -175.0, -84.3, -154.0, -87.1, -146.0, -94.7, -139.5, -96.6, -127.0, -108.9, -115.0, -108.4, -102.5, -102.3, -95.0, -84.3, -112.0, -66.3, -137.5, -63.4, -155.0, -66.3, -159.5, -69.6, -182.0, -85.7, -210.0, -92.8, -203.5];
export const SHORE = [-74.8, 35.5, -61.1, 41.5, -36.0, 31.5, -17.0, 31.5, 9.0, 33.0, 13.7, 4.0, 11.4, -13.5, 31.7, -21.0, 53.5, -33.5, 81.9, -34.5, 94.2, -41.0, 92.8, -61.0, 83.3, -81.0, 98.9, -106.0, 89.0, -121.0, 77.6, -128.5, 84.7, -142.5, 45.9, -139.0, 30.3, -156.0, -2.8, -191.0, -54.4, -231.0, -92.8, -243.5, -121.2, -246.0, -123.6, -233.5, -102.3, -191.0, -96.6, -168.5, -100.4, -140.5, -115.0, -138.5, -137.8, -121.0, -143.0, -103.5, -131.1, -74.5, -105.6, -16.0];
/** The rocks: name, height of the top (one number, or a list from north to south; the peak has its own rule), how much the walls lean, dye (.5 dark lava, 1 red scoria), outline at the sea */
export const ROCKS = [
  { k: 'islet', top: [44, 48, 47.5, 45, 42, 38, 31, 24, 13], lean: 0.13, dye: 0.5, at: [-17.0, 93.0, -9.9, 100.0, -4.3, 116.5, -4.7, 131.5, -11.4, 144.0, -14.2, 155.0, -27.5, 165.0, -33.1, 175.0, -41.7, 178.0, -52.5, 172.5, -60.6, 162.0, -58.7, 149.0, -64.4, 131.5, -57.8, 116.5, -50.2, 105.5, -36.0, 97.0] },
  { k: 'peak', top: null, lean: 0.3, dye: 1, at: [-22.7, -30.0, -15.1, -27.0, -8.5, -11.0, 1.9, 9.0, 9.5, 25.5, 6.6, 32.0, -5.2, 30.0, -18.0, 27.5, -32.2, 15.0, -33.1, 4.0, -29.4, -13.5] },
  { k: 'lump', top: 9, lean: 0.55, dye: 1, at: [70.5, -78.5, 83.3, -73.0, 92.8, -58.5, 91.8, -42.0, 81.4, -34.5, 68.2, -41.0, 66.3, -58.5] },
  { k: '', top: 4.5, lean: 0.7, dye: 0.5, at: [45.9, -139.0, 72.9, -144.5, 84.7, -142.5, 75.3, -128.5, 68.2, -118.5, 49.2, -126.0] },
  { k: '', top: 5, lean: 0.6, dye: 0.5, at: [77.6, -110.0, 89.0, -121.0, 98.9, -112.0, 95.6, -101.0, 84.7, -91.0, 75.3, -96.0] },
  { k: 'stack', top: 10, lean: 0.22, dye: 0.5, at: [-62.5, 51.5, -58.7, 43.0, -51.1, 42.0, -47.3, 48.0, -53.0, 58.0, -59.6, 59.0] },
  { k: '', top: 3, lean: 0.7, dye: 0.5, at: [123.1, -115.0, 133.5, -113.5, 133.0, -97.0, 125.9, -94.0] },
  { k: '', top: 4.6, lean: 0.5, dye: 0.5, at: [113.1, -4.0, 126.9, -14.0, 137.8, -9.5, 129.7, 11.0, 120.7, 10.0] },
  { k: '', top: 3.6, lean: 0.5, dye: 0.5, at: [154.3, 27.5, 167.6, 23.5, 168.5, 35.0, 158.1, 40.5] },
  { k: '', top: 2.6, lean: 0.6, dye: 0.5, at: [208.3, 32.5, 222.5, 30.5, 218.2, 41.5, 209.2, 44.5] },
];
/** Metres to an outline, below 0 inside */
export function edge(L, x, z) {
  let d = 1e9, c = false; for (let i = 0, j = L.length - 2; i < L.length; j = i, i += 2) {
    const ax = L[j], az = L[j + 1], bx = L[i], bz = L[i + 1], ux = bx - ax, uz = bz - az, t = max(0, min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz)));
    d = min(d, hypot(x - ax - t * ux, z - az - t * uz)); if ((az > z) !== (bz > z) && x < (ax - bx) * (z - bz) / (az - bz) + bx) c = !c;
  } return c ? -d : d;
}
const line = (T, t) => { t = max(0, min(1, t)) * (T.length - 1); const i = min(T.length - 2, floor(t)); return T[i] + (T[i + 1] - T[i]) * (t - i); };
const vn = (x, y, s) => { const i = floor(x), j = floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v; };
/** Height of the top of a rock */
export function top(R, x, z) {
  if (R.k === 'peak') { // climbs from the grass in the north to a crest at the sea in the south, steep to the east, sloping to the west, with a few teeth
    const u = ((x + 24) * .52 + (z + 21) * .854) / 50, side = (x + 24) * .854 - (z + 21) * .52; return line([6, 9, 13, 17, 22, 28, 31, 28], u) - .5 * max(0, -side - 3) + 5 * (vn(x / 7, z / 7, 3) - .5) * sm(.2, .6, u); }
  const n = (vn(x / 9, z / 9, 5) - .5) * (R.k === 'islet' ? 5 : 2);
  return n + (Array.isArray(R.top) ? line(R.top, (z - 93) / 84) : R.top);
}
/** Height of the rock at an offset, -1 where there is none */
export function rock(x, z) { let y = -1; for (const R of ROCKS) { const d = edge(R.at, x, z); if (d < 0) y = max(y, min(top(R, x, z), -d / R.lean)); } return y; }
/** Metres outside the rocks at a point in space; [distance, dye of the nearest rock] */
export function outside(x, y, z) {
  let best = 1e9, dye = 0; for (const R of ROCKS) {
    const e = edge(R.at, x, z); if (e > 40 && e > best) continue; const a = (e + R.lean * y) / sqrt(1 + R.lean * R.lean), b = (y - top(R, x, z)) * .85, h = max(0, 3 - abs(a - b)) / 3, d = max(a, b) + h * h * .75; // a rounded edge
    if (d < best) { best = d; dye = R.dye; } } return [best, dye];
}
/** Height of the ground, h: what the elevation model says */
export function ground(x, z, h) {
  const d = edge(SHORE, x, z); if (d > 0) { const r = rock(x, z); return r > 0 ? min(h, 1) : h; }
  const g = edge(GRASS, x, z), s = edge(SAND, x, z), low = .5 + min(3.4, -d * .22); return s < 0 ? min(low, .5 + -d * .14) : low + 3.2 * sm(0, 45, -g) * sm(-60, 60, z + 60 + x * .3);
}
/** heights and cover of a terrain tile, changed in place: 2 grass, also under the boulders that public/props/beaches.js lays on the shore (bare ground would make the sea take it for sand), 8 sand */
export function paint(x0, z0, n, cell, heights, cover) {
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = x0 + i * cell - HJ.x, z = z0 + j * cell - HJ.z, q = j * n + i; if (abs(x) > HJ.r || abs(z) > HJ.r || cover[q] === 3) continue;
    heights[q] = ground(x, z, heights[q]); cover[q] = edge(SAND, x, z) < 0 ? 8 : 2;
  }
}
/** The tile (1 km) that paint() changes */
export const near = (tx, tz) => tx === -59 && tz === 483;
