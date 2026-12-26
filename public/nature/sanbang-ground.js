// Sanbangsan on Jeju: a lava dome (395 m) with a ring of upright cliffs between a wooded crown and wooded screes. The 30 m elevation model lays the cliffs
//   down to a slope. Pure functions on world metres: jeju-ground.js calls paint() for the terrain tiles of the mountain, scripts/nature/sanbangsan.mjs
//   bakes the cliffs from the same ring, so the two always fit.
// Sources: summit OpenStreetMap (ODbL); heights and the steep band every 15 degrees from Copernicus GLO-30, checked by eye with satellite pictures (none
//   stored). ESTIMATED: how upright the wall stands inside that band, its ribs and gullies.
import { hash } from './kit.js';
const { hypot, atan2, sin, cos, PI, min, max, floor, abs } = Math;
const sm = (a, b, t) => { t = max(0, min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
export const SB = { x: -58642.6, z: 479892, r: 760, kx: .9478 }; // kx: world metres for a metre to the east down here
// every 15 degrees from north: radius and height of the upper edge, radius and height of the foot
const RING = [525, 168, 560, 126, 330, 236, 372, 176, 560, 224, 606, 160, 600, 210, 655, 150, 366, 284, 412, 196, 366, 246, 416, 112, 298, 262, 344, 112, 238, 276, 292, 98, 222, 286, 278, 92, 216, 278, 272, 90,
  212, 270, 276, 114, 238, 262, 304, 122, 262, 284, 316, 144, 274, 304, 326, 136, 242, 300, 312, 156, 306, 282, 362, 148, 304, 284, 360, 152, 292, 302, 346, 174, 296, 308, 342, 182, 314, 304, 364, 160, 344, 268, 400, 160, 396, 188, 430, 150, 308, 272, 360, 186, 420, 204, 452, 164];
// the crown at a quarter, half and three quarters of the way to the edge, seen from afar only
const CROWN = [368, 292, 239, 388, 344, 295, 353, 264, 231, 337, 287, 276, 372, 314, 307, 368, 300, 261, 377, 338, 280, 378, 356, 319, 372, 349, 316, 369, 345, 306, 371, 342, 300, 373, 337, 291, 376, 347, 303, 381, 354, 317, 386, 368, 336, 381, 357, 297, 378, 357, 303, 372, 358, 316, 365, 355, 324, 355, 347, 324, 351, 321, 298, 345, 292, 249, 364, 327, 296, 365, 336, 270];
// the screes 100, 200 and 320 m below the foot, seen from afar only
const SCREE = [98, 87, 66, 157, 145, 119, 119, 90, 70, 110, 77, 63, 152, 101, 80, 88, 59, 34, 75, 23, 25, 60, 18, 16, 49, 17, 7, 44, 14, 1, 61, 13, 0, 67, 15, 10, 109, 55, 21, 77, 47, 26, 104, 52, 26, 82, 47, 29, 88, 55, 37, 109, 72, 49, 144, 77, 50, 130, 73, 54, 106, 63, 57, 92, 70, 62, 133, 96, 72, 114, 79, 64];
const vn = (x, s) => { const i = floor(x), t = x - i, u = t * t * (3 - 2 * t); return hash(i, s, 71) * (1 - u) + hash(i + 1, s, 71) * u; };
const lin = (b, k) => { b = ((b % 360) + 360) % 360 / 15; const i = floor(b), t = b - i, u = t * t * (3 - 2 * t); return RING[i * 4 + k] * (1 - u) + RING[(i + 1) % 24 * 4 + k] * u; };
/** Bearing in degrees like a compass and metres from the middle, for an offset in world metres */
export const polar = (x, z) => [((atan2(x / SB.kx, -z) * 180 / PI) + 360) % 360, hypot(x / SB.kx, z)];
export const onto = (b, r) => [sin(b * PI / 180) * r * SB.kx, -cos(b * PI / 180) * r];
/** The cliff at a bearing: [upper radius, its height, foot radius, its height]; ribs and gullies run the whole height */
export function cliff(b) {
  const s = b * 5.6, wave = v => 1 - abs(2 * (v - floor(v)) - 1), rib = 15 * (vn(s / 67, 1) - .5) + 9 * (wave(s / 41 + 1.3 * vn(s / 90, 2)) - .5) + 5 * (wave(s / 17 + 1.1 * vn(s / 30, 3)) - .5), fade = sm(0, 6, b) * sm(360, 354, b), q = rib * fade;
  return [lin(b, 0) + q, lin(b, 1) + 12 * (vn(s / 48, 4) - .5) * fade, lin(b, 2) + q * .75, lin(b, 3)];
}
/** Height of the rock at an offset, -1 outside the foot. Above the edge it is level with it: the crown itself is ground */
export function rock(x, z) {
  const [b, r] = polar(x, z); if (r > 700) return -1; const [r0, y0, r1, y1] = cliff(b); if (r >= r1) return -1; if (r <= r0) return y0 + min(4, (r0 - r) * .3);
  const t = (r1 - r) / (r1 - r0); return y1 + (y0 - y1) * (.62 * (1 - (1 - min(1, t / .55)) ** 2.2) + .38 * sm(.25, 1, t)); // upright below, a rounded shoulder on top
}
/** 1 where the ground of the crown covers the rock */
export const soil = (x, z) => { const [b, r] = polar(x, z); return sm(-3, 8, cliff(b)[0] - r); };
/** The whole mountain with its screes as one body, a little under the trees, for places too far away for the ground of the tile */
export function whole(x, z) {
  const y = rock(x, z), [b, r] = polar(x, z), [r0, y0, r1, y1] = cliff(b), i = floor(b / 15) % 24, t = b / 15 - floor(b / 15);
  if (y < 0) { const d = r - r1, v = k => SCREE[i * 3 + k] * (1 - t) + SCREE[(i + 1) % 24 * 3 + k] * t, w = d < 100 ? y1 + (v(0) - y1) * d / 100 : d < 200 ? v(0) + (v(1) - v(0)) * (d - 100) / 100 : v(1) + (v(2) - v(1)) * (d - 200) / 120; return d > 420 ? -1 : w - 8 * sm(0, 30, d) - max(0, d - 300) * .3; }
  if (r >= r0) return y; const c = k => k > 3 ? y0 : k < 1 ? 393 : CROWN[i * 3 + k - 1] * (1 - t) + CROWN[(i + 1) % 24 * 3 + k - 1] * t;
  const u = r / r0 * 4, k = min(3, floor(u)); return c(k) + (c(k + 1) - c(k)) * (u - k) - 7 * sm(0, 25, r0 - r);
}
/** Metres to the foot along the bearing, and its height */
export const foot = (x, z) => { const [b, r] = polar(x, z), c = cliff(b); return [r - c[2], c[3]]; };
/** Height of the ground, h: what the elevation model says */
export function ground(x, z, h) {
  const [b, r] = polar(x, z); if (r > SB.r) return h; const [r0, y0, r1, y1] = cliff(b);
  if (r >= r1) { const d = r - r1; return d > 90 ? h : (y1 - d * .45) + (h - y1 + d * .45) * sm(10, 90, d); }
  if (r <= r0 - 4) { const e = r0 - r, y = y0 + min(e * .35, 24); return max(y0, y + (h - y) * sm(12, 95, e)); }
  const [u, v] = onto(b, r + 12), q = rock(u, v); return max(y1 - 6, (q < 0 ? y1 : q) - 5); // hidden by the wall
}
/** heights and cover of a terrain tile, changed in place. Cover 1 wood, 12 bare ground without trees */
export function paint(x0, z0, n, cell, heights, cover) {
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = x0 + i * cell - SB.x, z = z0 + j * cell - SB.z, q = j * n + i; if (abs(x) > SB.r || abs(z) > SB.r || cover[q] === 3) continue;
    heights[q] = ground(x, z, heights[q]); if (rock(x, z) > 0 && soil(x, z) < .9 || abs(foot(x, z)[0]) < 5) cover[q] = 12;
  }
}
/** Tiles (1 km) that paint() changes */
export const near = (tx, tz) => tx >= -60 && tx <= -58 && (tz === 479 || tz === 480);
