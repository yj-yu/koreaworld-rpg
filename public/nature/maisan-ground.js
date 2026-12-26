// The two rock peaks of Maisan in Jinan: Ammaibong (687 m) and Sutmaibong (681 m). The public elevation grid (30 m) smears them: it leaves
//   Sutmaibong more than 100 m too low and gives Ammaibong a needle at the wrong place. Pure functions on world metres. app-ext/korea-stream.js calls
//   paint() for the terrain tiles of these peaks only; scripts/nature/maisan.mjs bakes the rock itself from the same surface, so the two always fit.
// Sources: outlines of the bare rock, summits, stairs and paths from OpenStreetMap (ODbL, read through Overture Maps); edges, terraces, woods and
//   grooves by eye over satellite pictures (none stored); heights at the foot from Copernicus GLO-30. ESTIMATED: heights between foot and summit.
const { hypot, min, max, floor } = Math;
export const sm = (a, b, t) => { t = max(0, min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Middle of both peaks */
export const MA = { x: 38365.6, z: 200464.5, r: 460 };
// outline: metres east and south of the middle, height of the foot, share of the wall that rises straight up, how round the rest is. ridge: east, south, height
const ROCKS = [
  { // Ammaibong
    edge: [-133.2, -253.8, 455, .4, 1.5, -196.1, -212.1, 466, .45, 1.5, -181.3, -164.4, 476, .45, 1.6, -146.5, -147, 486, .4, 1.6, -188.7, -125.8, 480, .4, 1.6, -225.7, -60.6, 476, .4, 1.6, -287.1, -47.7, 470, .45, 1.5, -314.5, 2.3, 462, .4, 1.3,
      -287.1, 45.5, 448, .35, 1.2, -247.9, 111.4, 418, .35, 1.1, -268.6, 162.9, 404, .4, 1.1, -246.4, 187.9, 398, .4, 1.1, -188.7, 187.9, 402, .42, 1.1, -148, 151.5, 414, .42, 1.1, -103.6, 107.6, 428, .4, 1.1, -57.7, 58.3, 440, .35, 1.1, -11.1, 36.4, 450, .28, 1.2,
      40.7, 45.5, 448, .25, 1.3, 103.6, 19.7, 455, .3, 1.5, 122.8, -18.9, 466, .3, 1.6, 131.7, -90.9, 490, .3, 1.7, 134.7, -215.9, 508, .25, 1.7, 99.9, -239.4, 520, .15, 1.4, 66.6, -261.4, 530, .05, 1.2, 55.5, -271.2, 530, .05, 1.2, 14.8, -287.9, 505, .3, 1.4, -51.8, -272.7, 478, .4, 1.5],
    ridge: [-218.3, -63.6, 585, -170.2, -90.9, 648, -114.7, -94.7, 687, -51.8, -122.7, 678, -3.7, -162.1, 655, 35.5, -213.6, 610, 60.7, -253.8, 560] },
  { // Sutmaibong: the south shoulder
    edge: [188.7, -210.6, 508, .4, 2, 222, -225, 512, .4, 2, 267.9, -241.7, 516, .4, 2, 344.1, -240.9, 512, .4, 2, 364.1, -218.2, 514, .4, 2, 375.9, -162.9, 526, .4, 2, 390.7, -137.1, 522, .3, 1.6, 367.8, -106.8, 520, .4, 2, 303.4, -73.5, 496, .42, 2,
      247.9, -47.7, 484, .42, 2, 193.9, .8, 466, .42, 2, 155.4, -9.1, 462, .42, 2, 149.5, -51.5, 470, .42, 2, 162.8, -112.1, 486, .42, 2, 182.8, -131.8, 496, .42, 2],
    ridge: [182, -66.7, 575, 216.1, -95.5, 612, 266.4, -112.1, 632, 321.9, -124.2, 604] },
  { // its summit, an upright thumb behind the shoulder
    edge: [208.7, -162.9, 540, .42, 1.9, 220.5, -187.9, 540, .42, 1.9, 259, -201.5, 540, .42, 1.9, 336.7, -205.3, 540, .42, 1.9, 366.3, -175.8, 540, .42, 1.9, 364.1, -140.2, 540, .42, 1.9, 333, -122.7, 540, .42, 1.9, 281.2, -131.8, 540, .42, 1.9, 216.1, -131.1, 540, .42, 1.9],
    ridge: [262, -163, 655, 303.4, -160.6, 681, 326, -163, 660] },
  { // and the fin on its north side
    edge: [187.2, -202.3, 512, .42, 1.8, 208.7, -228.8, 512, .42, 1.8, 267.9, -240.9, 512, .42, 1.8, 342.6, -239.4, 512, .42, 1.8, 361.1, -218.2, 512, .42, 1.8, 333, -201.5, 512, .42, 1.8, 259, -195.5, 512, .42, 1.8, 222, -180.3, 512, .42, 1.8],
    ridge: [232, -204.5, 590, 281.2, -218, 626, 330, -220, 606] },
];
// trees stand on the rock: the north shoulder of Ammaibong and the terrace over the wall of Tapsa
const WOODS = [[-111, -102.3, -114, -155.3, -81.4, -197, 7.4, -253.8, 37, -261.4, 50.3, -275.8, 75.5, -268.2, 66.6, -236.4, 37, -197, 3.7, -155.3, -22.2, -134.8, -81.4, -104.5],
  [-185, 68.2, -133.2, 26.5, -81.4, 7.6, -22.2, -26.5, 33.3, -31.8, 60.7, -13.6, 18.5, 15.2, -22.2, -7.6, -74, 37.9, -122.1, 68.2, -185, 87.1]];
// points every 9 m along a line with k numbers a point, closed or open, so that the weights below run evenly
const walk = (L, k, closed) => { const o = [], n = L.length / k; for (let i = 0; i < n - (closed ? 0 : 1); i++) { const a = i * k, b = (i + 1) % n * k, m = max(1, Math.round(hypot(L[b] - L[a], L[b + 1] - L[a + 1]) / 9)); for (let s = 0; s < m; s++) for (let j = 0; j < k; j++) o.push(L[a + j] + (L[b + j] - L[a + j]) * s / m); } if (!closed) o.push(...L.slice(-k)); return o; };
const inside = (P, k, x, z) => { let c = false; for (let i = 0, j = P.length - k; i < P.length; j = i, i += k) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
const toLine = (P, k, x, z, closed) => { let d = 1e9; for (let i = closed ? 0 : k, j = closed ? P.length - k : 0; i < P.length; j = i, i += k) { const u = P[i] - P[j], v = P[i + 1] - P[j + 1], t = max(0, min(1, ((x - P[j]) * u + (z - P[j + 1]) * v) / (u * u + v * v || 1))); d = min(d, hypot(x - P[j] - u * t, z - P[j + 1] - v * t)); } return d; };
const FINE = ROCKS.map(r => ({ e: walk(r.edge, 5, true), r: walk(r.ridge, 3, false), x0: min(...r.edge.filter((_, i) => i % 5 === 0)), x1: max(...r.edge.filter((_, i) => i % 5 === 0)), z0: min(...r.edge.filter((_, i) => i % 5 === 1)), z1: max(...r.edge.filter((_, i) => i % 5 === 1)) }));
// what the outline says near a place: foot, share of the straight wall, roundness
const say = (P, k, x, z, pow) => { const o = Array(k - 2).fill(0); let s = 0; for (let i = 0; i < P.length; i += k) { const w = 1 / (((x - P[i]) ** 2 + (z - P[i + 1]) ** 2) ** (pow / 2) + 1); s += w; for (let j = 2; j < k; j++) o[j - 2] += w * P[i + j]; } return o.map(v => v / s); };
function peak(f, src, x, z) {
  if (x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1 || !inside(src.edge, 5, x, z)) return -1;
  const a = toLine(src.edge, 5, x, z, true), b = toLine(src.ridge, 3, x, z, false), t = a / (a + b || 1), [y0, c, k] = say(f.e, 5, x, z, 3), [y1] = say(f.r, 3, x, z, 4);
  return y0 + (y1 - y0) * (c * sm(-.02, .13, t) + (1 - c) * (1 - (1 - t) ** k));
}
/** Height of the rock at a place (metres from the middle MA), -1 beside it. Where two parts of Sutmaibong meet, a groove 4 m wide */
export const rock = (x, z) => { let a = -1, b = -1; ROCKS.forEach((r, i) => { const y = peak(FINE[i], r, x, z); if (y > a) { b = a; a = y; } else if (y > b) b = y; }); return b > 0 && a - b < 8 ? a - 1.6 * (1 - (a - b) / 8) ** 2 : a; };
// the stairs and the path to the summit of Ammaibong
const PATH = [73, -285, 66, -269, 57, -263, 49, -259, 54, -243, 39, -238, 23, -227, 2, -216, 3, -205, 6, -195, 21, -191, 5, -170, -3, -164, -12, -163, -27, -147, -33, -136, -49, -122, -75, -109, -87, -106, -113, -96, -137, -88, -137, -79], PATH2 = [72, -258, 68, -236, 52, -223, 33, -213, 31, -194, 21, -191];
/** 1 where trees stand on the rock */
export const tree = (x, z) => { let w = 0; for (const P of WOODS) { const d = toLine(P, 2, x, z, true); if (inside(P, 2, x, z)) w = max(w, sm(-3, 6, d)); } return w; };
/** 1 where soil, trees or the stairs lie on the rock and the ground shows, 0 on bare stone and outside */
export const soil = (x, z) => max(tree(x, z), 1 - sm(7, 13, min(toLine(PATH, 2, x, z, false), toLine(PATH2, 2, x, z, false))));
/** Metres to the foot of the nearest peak and its height, for a place outside */
export function foot(x, z) { let d = 1e9, y = 0; for (let i = 0; i < 2; i++) { const q = toLine(ROCKS[i].edge, 5, x, z, true); if (q < d) { d = q; y = say(FINE[i].e, 5, x, z, 3)[0]; } } return [d, y]; }
/** heights and cover of a terrain tile (n x n points, cell metres apart, first point x0, z0), changed in place. The bare rock hides the ground under it, woods
 *  and stairs stand on the ground. Cover 1 wood, 12 bare ground without trees */
export function paint(x0, z0, n, cell, heights, cover) {
  const i0 = max(0, floor((MA.x - MA.r - x0) / cell)), i1 = min(n - 1, floor((MA.x + MA.r - x0) / cell)), j0 = max(0, floor((MA.z - MA.r - z0) / cell)), j1 = min(n - 1, floor((MA.z + MA.r - z0) / cell));
  if (i1 < i0 || j1 < j0) return;
  const w = i1 - i0 + 3, Y = new Float32Array(w * (j1 - j0 + 3)), at = (i, j) => (j - j0 + 1) * w + i - i0 + 1, X = i => x0 + i * cell - MA.x, Z = j => z0 + j * cell - MA.z;
  for (let j = j0 - 1; j <= j1 + 1; j++) for (let i = i0 - 1; i <= i1 + 1; i++) Y[at(i, j)] = rock(X(i), Z(j));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const q = j * n + i, x = X(i), z = Z(j), y = Y[at(i, j)]; if (cover[q] === 3) continue; const [d, f] = foot(x, z);
    if (y < 0) { if (d < 70) heights[q] = f + (heights[q] - f) * sm(4, 70, d); continue; }
    let lo = y; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const r = Y[at(i + a, j + b)]; lo = min(lo, r < 0 ? f : r); }
    const s = soil(x, z); heights[q] = max(lo - 5, f - 6) * (1 - s) + (y + .3) * s; cover[q] = tree(x, z) > .5 ? 1 : 12;
  }
}
/** Tiles (1 km) that paint() changes */
export const near = (tx, tz) => (tx === 37 || tx === 38) && (tz === 199 || tz === 200);
