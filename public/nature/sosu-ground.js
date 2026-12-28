// The court of the Sosu Museum, Yeongju, and the terrace of the Gyeongnyeomjeong pavilion of Sosuseowon above the stream. Both are level in
//   photographs; the 30 m elevation model tilts the court by 7 m over its 60 m and lets the bank run through the pavilion.
//   Also the bed of the Okgye, the brook of Seonbichon, which that model does not see at all.
//   Pure functions on world metres. app-ext/korea-stream.js calls paint() for these two terrain tiles, scripts/lib/yeongju-houses.mjs uses level()
//   so that the model stands on the same ground. ESTIMATED: the level (the middle of the slope) and the width of the banks around it.
const { min, max, hypot } = Math;
export const COURT = { x: 141573.8, z: 71103.2, a: 19, b: 27, y: 234.6, bank: 14 }, TERRACE = { x: 141375.8, z: 71225, a: 5, b: 5.5, y: 229.2, bank: 5 },
  /** Court of the Jijangjeon hall of Buseoksa, cut into the slope */ JIJANG = { x: 150831, z: 63068, a: 8, b: 9, y: 480.6, bank: 8 },
  /** Foot of the stone wall left of the Anyangnu pavilion of Buseoksa */ WALL = { x: 150811, z: 62988, a: 11, b: 9, y: 483.4, bank: 7 },
  /** Ground round the museum of Buseoksa, west of the temple */ MUSEUM = { x: 150704, z: 62996, a: 18, b: 12, y: 463.4, bank: 8 };
// The Okgye: line from OpenStreetMap (ODbL), the same as on the guide map of the village within 3 m. Metres east and south of BROOK, height of the bed.
//   ESTIMATED: depth (some 2 m under the banks) and the width of the banks. Two roads run over it on culverts, where the ground stays.
export const BROOK = { x: 141550.41, z: 70897.05 }, LINE = [[40, -112, 227.7], [27, -102, 227.3], [8, -94, 227], [-3, -84, 226.8], [-8, -62, 226.4], [-14, -44, 225.9], [-23, -23, 225.3], [-22, -7, 225.1], [-21, 8, 225], [-32, 36, 224.9], [-37, 49, 224.7], [-40, 73, 224.4], [-39.3, 88, 224.1], [-38, 110, 221.9], [-39, 130, 221.1], [-48, 142, 220.4], [-62, 164, 218.6]];
const GAPS = [[-1e3, -113], [86, 101]], FLAT = 5, BANK = 12, CELL = 10;
/** Nearest place on the brook: distance and height of the bed */
export function brook(x, z) {
  let d = 1e9, y = 0; const u = x - BROOK.x, v = z - BROOK.z;
  for (let i = 1; i < LINE.length; i++) { const [a, b, p] = LINE[i - 1], [c, e, q] = LINE[i], t = max(0, min(1, ((u - a) * (c - a) + (v - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2))), m = hypot(u - a - (c - a) * t, v - b - (e - b) * t); if (m < d) { d = m; y = p + (q - p) * t; } }
  return { d, y };
}
const share = (x, z) => { const v = z - BROOK.z, u = x - BROOK.x; if (u < -90 || u > 70 || v < -130 || v > 185 || GAPS.some(g => v > g[0] && v < g[1])) return null; const b = brook(x, z), t = max(0, min(1, (b.d - FLAT) / (BANK - FLAT))); return t < 1 ? [1 - t * t * (3 - 2 * t), b.y] : null; };
// between the 10 m points of the terrain the bed is as straight as the ground the game draws
function cut(x, z, h) {
  const i = Math.floor(x / CELL), j = Math.floor(z / CELL), f = x / CELL - i, k = z / CELL - j; let w = 0, y = 0;
  for (const [a, b, c] of [[0, 0, (1 - f) * (1 - k)], [1, 0, f * (1 - k)], [0, 1, (1 - f) * k], [1, 1, f * k]]) { const s = c && share((i + a) * CELL, (j + b) * CELL); if (s) { w += c * s[0]; y += c * s[0] * s[1]; } }
  return w ? min(h, h * (1 - w) + y) : h;
}
/** Ground height at a world place, from the height h of the elevation model */
export function level(x, z, h) {
  for (const p of [COURT, TERRACE, JIJANG, WALL, MUSEUM]) { const t = min(1, hypot(max(0, Math.abs(x - p.x) - p.a), max(0, Math.abs(z - p.z) - p.b)) / p.bank); h = p.y + (h - p.y) * t * t * (3 - 2 * t); }
  return cut(x, z, h);
}
export const near = (tx, tz) => tx === 141 && (tz === 70 || tz === 71) || tx === 150 && (tz === 62 || tz === 63);
export function paint(x0, z0, n, cell, heights) {
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) heights[j * n + i] = level(x0 + i * cell, z0 + j * cell, heights[j * n + i]);
}
