// Outer walls of the twelve blocks of 힐스테이트 등촌역 (redevelopment zone Deungchon 1), laid over the plain towers of the map so that they are known from afar:
//   beige stone on the lowest storeys, white grooved end walls with the number of the block, grey stair towers, two shafts of blue glass, red lines between the windows.
//   Which wall is which: by eye after the road view of Kakao Map, 30 July 2026 (no picture stored). Sizes, shades and the walls no street shows are ESTIMATES.
//   Large things seen from afar, so they have a mesh of their own (OWN, see index.js): one draw near the estate. The outlines are those of scripts/lib/seoul-new-estates.json.
import { hash, tint, UNWORN } from './kit.js';
const { atan2, hypot, max, min, round } = Math;
export const id = 'deungchon-walls', R = 620, FINE = 10, OWN = true;
// n: number (102 and 104 have a high and a low part), h: height, base: storeys of stone, face: what the wall from corner i to the next one is, p: outline x, z
export const BLOCKS = [
  { n: '110', h: 49, base: 4, face: { 14: 'gable', 9: 'gable', 1: 'core', 3: 'stripes', 5: 'shaft' }, p: [-10542, 1881.5, -10534, 1883, -10534, 1880.5, -10525.5, 1882.5, -10525.5, 1886, -10515, 1888, -10515, 1886, -10507, 1888, -10507, 1890, -10501, 1891.5, -10503.5, 1902.5, -10512, 1900.5, -10522, 1898, -10532, 1895, -10544.5, 1892] },
  { n: '111', h: 49, base: 4, face: { 14: 'gable', 9: 'gable', 2: 'core', 4: 'stripes', 6: 'core' }, p: [-10492.5, 1894, -10487, 1895, -10487, 1892, -10479, 1893.5, -10479, 1896.5, -10467, 1899, -10467, 1897.5, -10458, 1900, -10458, 1902, -10452, 1903.5, -10454.5, 1914, -10463, 1911.5, -10477, 1908, -10485, 1905.5, -10494.5, 1903] },
  { n: '112', h: 45, base: 4, face: { 0: 'gable', 9: 'gable', 6: 'gable', 3: 'core' }, p: [-10445, 1909.5, -10437, 1905.5, -10430.5, 1913.5, -10430, 1918, -10424, 1918, -10425, 1916, -10413, 1911.5, -10409, 1919, -10414, 1922.5, -10411, 1932, -10421, 1940.5, -10429, 1937.5, -10441, 1934, -10439, 1921] },
  { n: '101', h: 39.5, base: 4, face: { 14: 'gable', 9: 'gable', 2: 'core', 1: 'stripes', 6: 'core' }, p: [-10402, 1916, -10399, 1913, -10390, 1914, -10383, 1917, -10383, 1918.5, -10371, 1921, -10369, 1919, -10361, 1921, -10361, 1923.5, -10353.5, 1928, -10356.5, 1939, -10368, 1935, -10370, 1931.5, -10386, 1928, -10404, 1925] },
  { n: '102a', h: 41, base: 3, face: { 7: 'gable', 0: 'shaft', 1: 'stripes', 2: 'stripes' }, p: [-10348, 1929, -10339, 1928, -10330, 1932, -10319, 1935, -10316.5, 1946, -10330, 1944, -10336, 1942, -10349, 1939] },
  { n: '102b', h: 31, base: 3, face: { 0: 'gable' }, p: [-10315, 1928, -10304, 1930, -10303.5, 1938, -10307, 1949.5, -10316.5, 1948, -10318.5, 1935] },
  { n: '103', h: 34, base: 3, face: { 6: 'gable', 10: 'gable', 3: 'core' }, p: [-10406, 1953, -10399, 1951, -10392, 1955, -10380, 1957, -10371, 1959.5, -10371, 1961.5, -10362, 1964, -10365, 1976, -10377, 1972.5, -10392, 1968, -10408.5, 1963] },
  { n: '104a', h: 33, base: 3, face: { 7: 'gable', 2: 'core' }, p: [-10355, 1970, -10350, 1968.5, -10340, 1971, -10330, 1974, -10321, 1977, -10324, 1988, -10340, 1984.5, -10357.5, 1980] },
  { n: '104b', h: 21.5, base: 3, face: {  }, p: [-10317, 1966, -10308.8, 1968, -10311.8, 1985, -10315.8, 1988.7, -10324, 1987, -10321, 1977] },
  { n: '105', h: 25, base: 2, face: { 7: 'gable', 13: 'gable', 2: 'core' }, p: [-10373, 2012, -10360, 2005, -10356, 2011, -10359, 2014, -10353, 2018, -10345, 2012, -10346, 2010, -10335, 2005, -10330, 2014, -10347, 2025, -10351, 2024, -10351, 2028, -10358, 2032, -10364, 2025] },
  { n: '106', h: 24, base: 2, face: { 8: 'gable', 13: 'gable', 5: 'core' }, p: [-10425, 1983, -10417, 1980, -10416, 1982, -10411, 1984, -10402, 1990, -10397, 1997, -10390, 1998.5, -10389, 2002, -10381, 2008.5, -10388, 2017, -10398, 2012, -10410, 2003, -10421, 1995, -10430, 1990] },
  { n: '107', h: 27, base: 2, face: { 6: 'gable', 11: 'gable', 3: 'core' }, p: [-10466, 1950.5, -10456, 1953, -10447, 1959, -10440, 1962, -10436, 1966, -10431, 1971, -10424.5, 1979, -10433, 1987, -10440, 1980, -10455, 1972, -10465, 1964, -10472, 1959] },
  { n: '108', h: 30, base: 3, face: { 9: 'gable', 15: 'gable', 2: 'core' }, p: [-10517, 1928, -10510, 1930, -10509, 1926.5, -10503, 1928, -10502, 1930, -10491, 1933, -10483, 1936, -10477, 1938, -10477, 1943, -10471.5, 1946, -10475, 1955, -10485, 1951, -10498, 1947, -10508, 1942, -10510, 1940, -10520, 1937] },
  { n: '109', h: 41.5, base: 4, face: { 12: 'gable', 18: 'gable', 3: 'core' }, p: [-10568, 1906, -10557, 1899, -10554.5, 1902, -10551, 1902, -10550, 1905.5, -10553, 1909, -10550.5, 1915, -10550, 1921, -10542, 1922, -10541.5, 1918.5, -10534, 1921, -10534, 1925, -10527.5, 1929.5, -10531, 1938, -10542, 1934, -10554, 1929, -10551.5, 1923, -10558, 1924, -10563, 1914] },
];
const WHITE = [.84, .84, .83], GROOVE = [.60, .60, .60], STONE = [.70, .655, .58], JOINT = [.56, .52, .455], GREY = [.63, .635, .65], RED = [.70, .30, .35], PANE = [.29, .315, .34], BLUE = [.34, .50, .63], MULLION = [.14, .20, .28], INK = [.16, .165, .18], WARM = [1, .86, .62];
const FLOOR = 2.9, OUT = .17;
// strokes of the digits in a field of 1 x 2: x, y, width, height
const A = [0, 1.76, 1, .24], M = [0, .88, 1, .24], D = [0, 0, 1, .24], TL = [0, .88, .24, 1.12], TR = [.76, .88, .24, 1.12], BL = [0, 0, .24, 1.12], BR = [.76, 0, .24, 1.12];
const DIGIT = { 0: [A, D, TL, TR, BL, BR], 1: [[.38, 0, .26, 2], [.16, 1.58, .3, .22]], 2: [A, M, D, TR, BL], 3: [A, M, D, TR, BR], 4: [M, TL, TR, BR], 5: [A, M, D, TL, BR], 6: [A, M, D, TL, BL, BR], 7: [A, TR, BR], 8: [A, M, D, TL, TR, BL, BR], 9: [A, M, D, TL, TR, BR] };

const SITES = BLOCKS.map((b, i) => { const n = b.p.length / 2, x = b.p.reduce((s, v, j) => s + (j % 2 ? 0 : v), 0) / n, z = b.p.reduce((s, v, j) => s + (j % 2 ? v : 0), 0) / n; return { k: 'dcw.' + b.n, x, z, r: max(...b.p.map((v, j) => j % 2 ? 0 : hypot(v - x, b.p[j + 1] - z))) + .5, i }; });
export const load = () => SITES;
export const sites = (all, x, z, r) => all.filter(s => hypot(s.x - x, s.z - z) < r + s.r);

export function* build(s, { H }, { far: f }) {
  const { n, h, base, face, p } = BLOCKS[s.i], N = p.length / 2, at = i => [p[i % N * 2], p[i % N * 2 + 1]], G = Array.from({ length: N }, (_, i) => H(...at(i))), mid = H(s.x, s.z);
  const datum = min(G.reduce((a, b) => a + b, 0) / N, mid), top = max(datum + h, max(...G) + 2.6), storey = (top - .9 - mid) / max(1, round((top - .9 - mid) / FLOOR)), low = min(...G) - .6, line = mid + base * storey;
  let turn = 0; for (let i = 0; i < N; i++) { const [a, b] = at(i), [c, d] = at(i + 1); turn += a * d - c * b; }
  f.mark(0, UNWORN);
  for (let i = 0; i < N; i++) {
    // +x runs along the wall, +z out of it
    const a = at(i), b = at(i + 1), L = hypot(b[0] - a[0], b[1] - a[1]), k = turn > 0 ? 1 : -1, nx = k * (b[1] - a[1]) / L, nz = -k * (b[0] - a[0]) / L, yaw = atan2(nx, nz), w = L / 2 + OUT, kind = face[i], foot = min(G[i], G[(i + 1) % N]);
    f.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, yaw);
    const panel = (x0, x1, y0, y1, z, c) => f.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], c);
    const lit = (u, v) => { f.mark(0, hash(s.i * 40 + i, u, v) < .3 ? .9 : UNWORN); };
    if (L < .8) { panel(-w, w, low, line, OUT, STONE); continue; }
    panel(-w, w, low, line, OUT, STONE);
    for (let y = line - .02, j = 0; y > foot + .5; y -= storey, j++) panel(-w, w, y - .05, y, OUT + .02, j ? JOINT : tint(STONE, 1.12));
    if (kind === 'gable') {
      panel(-w, w, line, top, OUT, WHITE); const m = round(L / 1.25);
      for (let j = 1; j < m; j++) { const x = -w + 2 * w * j / m; panel(x - .07, x + .07, line, top - 2.2, OUT + .02, GROOVE); if (j % 2) panel(x - .07, x + .07, max(low, foot + .3), line - .1, OUT + .03, JOINT); }
      const text = n.slice(0, 3), q = .98, y = h > 28 ? line + 3 : line + 1.6, wide = 3 * q + 2 * .3;
      [...text].forEach((c, j) => { for (const [u, v, l, t] of DIGIT[c]) { const x = -wide / 2 + j * (q + .3) + u * q; panel(x, x + l * q, y + v * q, y + (v + t) * q, OUT + .08, INK); } });
    } else {
      if (kind === 'core') {
        panel(-w, w, line, top, OUT, GREY);
        for (let y = line + .9, j = 0; y < top - 1.6; y += storey, j++) { lit(j, 1); panel(-.35, .35, y, y + 1.15, OUT + .02, PANE); f.mark(0, UNWORN); panel(-w, w, y - .92, y - .88, OUT + .02, tint(GREY, .8)); }
      }
      if (kind === 'shaft') {
        // the glass stands a hand's breadth before the wall and rises over the roof
        const up = top + 2.4, o = .55, v = w - .3, cols = max(2, round(v * 2 / 1.7)), rows = round((up - line) / (storey / 2)); f.box(0, line, o / 2, v * 2, up - line, o, tint(BLUE, .8), { bottom: true, top: GREY }); f.box(0, top - .2, -1.5, v * 2, 2.6, 3.1, GREY);
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x0 = -v + 2 * v * c / cols, x1 = x0 + 2 * v / cols, y0 = line + (up - line) * r / rows, y1 = y0 + (up - line) / rows; panel(x0 + .04, x1 - .04, y0 + .04, y1 - .04, o + .03, tint(BLUE, .82 + .5 * hash(r, c, s.i) ** 2)); }
        panel(-v, v, line, up, o + .012, MULLION);
      }
      if (kind === 'stripes') for (const e of L > 9 ? [-.3, -.1, .1, .3] : [-.2, .2]) panel(e * L - .17, e * L + .17, line, top - .9, OUT, RED);
      // windows of the stone storeys
      const bays = kind === 'core' ? 1 : max(1, round(L / 3.1));
      if (L > 2.2) for (let j = 0; j < base; j++) for (let c = 0; c < bays; c++) { const y = mid + j * storey + .95, x = -L / 2 + L * (c + .5) / bays, q = min(.85, L / bays * .3); if (y < foot + .7) continue; panel(x - q - .09, x + q + .09, y - .09, y + 1.44, OUT + .012, GROOVE); lit(j, c); panel(x - q, x + q, y, y + 1.35, OUT + .025, tint(PANE, .8 + .5 * hash(c, j, i))); f.mark(0, UNWORN); panel(x - .03, x + .03, y, y + 1.35, OUT + .04, GROOVE); }
    }
    if (i % 5 === 4) yield;
  }
}
