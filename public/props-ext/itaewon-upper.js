// Upper elevations along 이태원로27가길. The wall and opening dimensions
// below are rounded measurements of c_2_6 and c_2_7 in this game (see
// tests/itaewon-street.mjs, wallFaces and faceWindows). All sun breakers,
// hoods, cladding and colours are estimates, not surveys of restaurants.
// Keep the existing glass, night windows, signs, flags and terrace stairs.
import { S, rgb } from './storefront-kit.js';
import { atSill, onSlope } from './upper-grid.js';

// Midpoint, bearing, length, ground datum, number of upper windows across,
// jamb width, finish, then pairs of sill and head heights over the shop base.
// A masonry arches, C cedar fins, T patinated copper, B recessed brick piers,
// H hotel-side pressed metal. Leave the bottom rows over flagpoles untouched.
const row = (x, z, face, length, base, n, jamb, kind, ...bands) =>
  ({ at: [x, z], face, length, base, n, jamb, kind, bands, estimated: true });
// onSlope adds the raised shop base, then sill/head pairs above it.
const walls = [
  onSlope(row(1217.7, 3504.2, 82, 8.29, 61.26, 2, .07, 'T', 5.10, 7.19),
    61.636, 5.005, 6.893),
  onSlope(row(1219.4, 3519.8, 81, 10.42, 59.03, 3, .30, 'B', 5.02, 7.68, 8.92, 10.86),
    59.527, 4.916, 7.260, 8.421, 10.361),
  onSlope(row(1226.5, 3517.2, 266, 6.01, 59.26, 2, .26, 'C', 4.60, 5.95),
    59.497, 4.558, 5.754),
  row(1227.5, 3502.7, 207, 4.16, 61.34, 1, .28, 'B', 4.41, 5.43),
  { ...row(1232.3, 3503.5, 177, 5.91, 61.21, 2, .20, 'B', 4.43, 5.54), rightGap: .14 },
  // The live facade has a downspout centred .316 m from the left return.
  { ...row(1244.1, 3501.2, 175, 12.04, 61.70, 4, .05, 'T', 7.60, 9.39, 10.82, 12.61), leftGap: .41 },
  onSlope(row(1249.7, 3499.0, 77, 3.49, 62.04, 1, .06, 'T', 4.74, 6.02, 7.26, 9.05, 10.48, 12.27),
    62.114, 4.723, 5.965, 7.185, 8.976, 10.406, 12.197),
  onSlope(row(1253.7, 3497.2, 260, 9.03, 62.30, 3, .05, 'T', 4.69, 5.87),
    62.703, 4.597, 5.549),
  row(1263.0, 3509.0, 355, 4.82, 60.36, 2, .21, 'A', 4.50, 5.51),
  { ...row(1274.9, 3499.5, 174, 6.84, 61.97, 2, .23, 'C', 4.53, 6.10), short: true },
  onSlope(row(1325.7, 3495.1, 176, 21.25, 61.81, 7, .63, 'A', 6.57, 8.25),
    62.078, 5.193, 7.697),
  // The bar sign at the stair of F20 in itaewon-hill.js spans two lights.
  { ...row(1373.6, 3490.1, 175, 28.51, 61.36, 9, .21, 'H', 6.35, 8.41, 9.11, 11.17), raisedSign: [5, 6] },
  row(1390.5, 3489.8, 176, 5.31, 60.83, 2, .18, 'H', 6.88, 8.94, 9.64, 11.70),
  row(1411.3, 3490.3, 175, 35.82, 60.45, 11, .22, 'H', 7.26, 9.32, 10.02, 12.08),
  onSlope({ ...row(1438.4, 3490.2, 175, 12.95, 58.33, 3, .38, 'C', 5.00, 7.62), ties: true },
    58.831, 4.903, 7.205),
  row(1454.5, 3503.2, 263, 5.54, 57.38, 1, .66, 'A', 5.32, 6.46, 8.32, 9.72),
  row(1455.0, 3499.2, 304, 3.02, 57.46, 1, .35, 'A', 5.28, 6.40, 8.24, 9.64),
];

function prepare(site, f, signs) {
  site = atSill(site, f[6]);
  const [x, z, rx, rz, nx, nz, y, h, width, , , count] = f;
  const { n, jamb, kind, bands } = site, L = width * count;
  if (Math.abs(L - site.length) > .05 || Math.abs(y - site.base) > .08 || Math.abs(h - 4.2) > .08) return [];
  // Changes to the sign list rerun this pass. Project the current boards
  // and projecting signs onto the wall, in metres from its left corner.
  const obstacles = [];
  for (const data of [signs?.rects, signs?.blades]) {
    if (!data) continue;
    const flat = data === signs.rects;
    for (let i = 0; i < data.length; i += flat ? 7 : 4) {
      if (data[i + 3] < y + 4.10) continue;
      const u = data[i] - x, v = data[i + 1] - z;
      const d = u * nx + v * nz, t = u * rx + v * rz;
      const gap = flat ? data[i + 4] + .14 : .51;
      if (Math.abs(d) < 1.2 && t + gap > 0 && t - gap < L)
        obstacles.push([t - gap, t + gap, data[i + 2] - y - .08, data[i + 3] - y + .08, !flat]);
    }
  }
  const parts = [];
  for (let i = 0; i < n; i++) {
    const a = L * i / n, b = L * (i + 1) / n;
    for (let j = 0; j < bands.length; j += 2) {
      const lo = bands[j], hi = bands[j + 1];
      const rise = kind === 'A' ? .51 : kind === 'C' ? .14 : .205;
      // A projecting sign astride a mullion can touch two adjacent
      // lengths of flashing. End both at its sides. Keep full arches
      // and other indivisible parts out of the sign's way.
      let start = !i ? site.leftGap || 0 : 0;
      let gap = i === n - 1 ? site.rightGap || 0 : 0;
      for (const [p, q, low, high, blade] of obstacles) {
        if (p >= b || q <= a || low >= hi + rise || high <= lo - .17) continue;
        if (kind === 'T' && blade && p <= a) start = Math.max(start, q - a);
        else if (kind === 'T' && blade && q >= b) gap = Math.max(gap, b - p);
        else { gap = b - a; break; }
      }
      if (b - a - start - gap < .75) continue;
      const signAbove = obstacles.some(([p, q, low]) => p < b && q > a && low > hi && low < hi + .62);
      const raised = !j && site.raisedSign?.includes(i);
      parts.push({ a, b, lo, hi, i, j, jamb, kind, start, gap, signAbove, raised, short: site.short, ties: site.ties });
    }
  }
  return parts;
}

const clay = rgb(0x995947), oxide = rgb(0x874431), lime = rgb(0xd1bc9c);
const brass = rgb(0xb48a55), cedar = rgb(0xa36a45), smoke = rgb(0x384044);
const copper = rgb(0x557e73), zinc = rgb(0x788285), dark = rgb(0x2c3337);

// Segmental brick arches. Each block has a radial bed joint, an intrados
// and a sloping top. Their silhouettes and the key stay at every range.
function voussoirs(W, a, b, h, level) {
  const n = level === 2 ? 13 : 9, mid = (b + a) / 2, half = (b - a) / 2;
  const rise = .29, R = (half * half + rise * rise) / (2 * rise), span = Math.asin(half / R);
  const at = (i, r, d) => {
    const p = (i / n * 2 - 1) * span;
    return [mid + Math.sin(p) * (R + r), h + rise + (R + r) * Math.cos(p) - R, d];
  };
  const face = (p, n, c) => W.quad(p, n, c, S.stucco, [[0, 0], [.25, 0], [.25, .16], [0, .16]]);
  for (let i = 0; i < n; i++) {
    const key = i === (n - 1) / 2, r = key ? .189 : .142, d = key ? .214 : .165;
    const color = key ? lime : i & 1 ? clay : oxide, t = ((i + .5) / n * 2 - 1) * span;
    const u = Math.sin(t), v = Math.cos(t);
    face([at(i, 0, d), at(i + 1, 0, d), at(i + 1, r, d), at(i, r, d)], [0, 0, 1], color);
    face([at(i, 0, 0), at(i + 1, 0, 0), at(i + 1, 0, d), at(i, 0, d)], [-u, -v, 0], color);
    face([at(i, r, d), at(i + 1, r, d), at(i + 1, r, 0), at(i, r, 0)], [u, v, 0], color);
    if (key || !(i && i < n - 1)) for (const s of [-1, 1]) {
      if (!key && (s < 0 ? i > 0 : i < n - 1)) continue;
      const k = s < 0 ? i : i + 1, p = s < 0 ? 0 : d, q = d - p;
      face([at(k, 0, p), at(k, 0, q), at(k, r, q), at(k, r, p)], [s * v, -s * u, 0], color);
    }
  }
}

function draw(W, part, length, level) {
  const { a, b, lo, hi, i, j, kind, jamb, ties, short, gap } = part;
  const x = a + .018 + part.start, y = b - .018 - gap, l = a + jamb - .026, r = b - jamb + .026;
  const edge = kind === 'A' || kind === 'B' ? lime : kind === 'T' ? copper : kind === 'C' ? cedar : smoke;
  if (!part.raised) {
    W.box(x, y, lo - .155, lo - .069, 0, .187, edge, S.stone);
    if (level) W.box(x, y, lo - .08, lo - .052, .041, .215, kind === 'T' ? brass : zinc, S.steel, 'b');
  }
  if (kind === 'T') {
    // Long ribbon windows. Even thin side strips would cover their glass.
    W.slope(x, y, hi + .194, 0, hi + .117, .35, .058, copper, S.steel);
    W.box(x, y, hi + .044, hi + .116, .302, .354, smoke, S.steel);
    if (level) for (const t of [x + .12, y - .17]) W.box(t, t + .05, hi + .032, hi + .12, 0, .285, brass, S.steel);
    return;
  }
  for (const [p, q] of [[x, l], [r, y]]) {
    if (kind === 'A' || kind === 'B') {
      W.box(p, q, lo - .065, hi + .034, 0, .108, kind === 'A' ? clay : oxide, S.brick);
      W.box(p - .008, q + .008, hi - .038, hi + .049, 0, .164, lime, S.stone, 't');
    } else if (kind === 'C') {
      // Paired cedar fins. On the downhill facade, leave space below the
      // high window head for the original wall-to-wall strings of lights.
      const base = ties ? hi - .74 : lo - .064;
      W.box(p, q, base, hi + .033, 0, .094, dark, S.steel);
      for (const u of [p + .014, q - .059]) W.box(u, u + .045, base, hi + .033, .094, .197, cedar, S.wood);
    } else {
      // Paired hotel piers share a finish across all three wall segments.
      const base = part.raised ? lo + .45 : lo - .065;
      W.box(p, q, base, hi + .029, 0, .091, smoke, S.steel);
      W.box(p + .032, q - .032, base, hi + .029, .09, .179, zinc, S.steel);
      if (level && i % 3 === 1) W.box(p + .047, p + .069, base + .095, hi, .179, .193, brass, S.steel, 'bt');
    }
  }
  if (kind === 'A') voussoirs(W, l, r, hi + .028, level);
  if (kind === 'B') {
    W.box(x, y, hi + .035, hi + .177, 0, part.signAbove ? .09 : .181, clay, S.brick);
    W.box(x, y, hi + .176, hi + .2, 0, part.signAbove ? .103 : .193, lime, S.stone, 'b');
  }
  if (kind === 'C') W.slope(x, y, hi + .133, 0, hi + .095, short ? .183 : .33, .059, cedar, S.wood);
  if (kind === 'H') {
    const long = (i + Math.round(length)) % 3 === 1 && !j;
    W.box(x, y, hi + .028, hi + .178, 0, long ? .393 : .207, dark, S.steel);
    W.box(x, y, hi + .147, hi + .198, .01, long ? .421 : .233, long ? brass : zinc, S.steel);
    if (level && long) for (const t of [.18, .42, .66]) W.box(x + t, x + t + .095, hi + .041, hi + .131, .393, .402, brass, S.steel);
  }
}

export const upper = { walls, prepare, draw };
