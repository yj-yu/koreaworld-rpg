// The plaza before Sungnyemun: a wide yard of pale sand, granite tiles to the south, low shrubs on open lawn, no trees.
//   Edges: OpenStreetMap (ways 765960508, 767854833, 767856631, 769629897). Shrubs: read from aerial photographs of the Korea Tourism
//   Organization on Wikimedia Commons (category Namdaemun, looked at only), good to about 2 m. Colours are estimates.
const { sin, cos, floor, min, max, hypot, ceil } = Math;
/** the gate: middle of its base and its bearing; it looks south-west (scripts/fit-sungnyemun.mjs) */
export const GATE = { x: -233.3, z: 728.1, yaw: -.709 };
// Things around the arch are laid out as if the gate looked due south from this spot.
export const PLAN = { x: -238.2, z: 723.4 };
const C = cos(GATE.yaw), S = sin(GATE.yaw);
/** from the plan to the world */
export const world = (x, z) => { const a = x - PLAN.x, b = z - PLAN.z; return [GATE.x + a * C + b * S, GATE.z - a * S + b * C]; };

// Corners on whole metres of z: the bands below are one metre deep.
export const SAND = [[-249, 723], [-253, 719], [-263, 722], [-266, 722], [-266, 726], [-262, 729], [-262, 732], [-280, 754], [-281, 755], [-284, 766], [-266, 778], [-239, 745], [-236, 744], [-234, 747], [-234, 793], [-227, 794], [-227, 743], [-233, 738]];
export const REAR = [[-219, 721], [-226, 714], [-235, 706], [-236, 705], [-225, 694], [-220, 696], [-214, 702], [-212, 705], [-212, 709], [-211, 712]];
export const TILES = [
  [[-284, 766], [-266, 778], [-250, 791], [-255, 798], [-264, 792], [-263, 789], [-274, 781], [-277, 781], [-284, 805], [-290, 807], [-296, 803], [-293, 790], [-285, 768]],
  [[-236, 803], [-243, 796], [-252, 800], [-255, 798], [-264, 792], [-266, 791], [-272, 801], [-263, 806], [-252, 814], [-251, 817]],
  [[-227, 794], [-221, 796], [-219, 801], [-221, 804], [-240, 826], [-245, 834], [-290, 807], [-284, 805], [-249, 827], [-245, 821], [-227, 801]],
];
export const SHRUBS = [
  [[-275, 733], [-272, 728], [-267, 729], [-265, 732], [-269, 738]],
  [[-274, 734], [-278, 743], [-277, 744], [-272, 736]],
  [[-278, 743], [-282, 754], [-281, 754], [-277, 744]],
  [[-245, 756], [-243, 752], [-236, 750], [-235, 755], [-236, 760], [-241, 759]],
  [[-262, 776], [-259, 771], [-256, 772], [-256, 775], [-259, 779]],
  [[-262, 776], [-259, 777], [-253, 781], [-253, 785], [-257, 783]],
  [[-251, 787], [-250, 784], [-244, 786], [-244, 789], [-249, 790]],
  [[-237, 775], [-235, 776], [-235, 785], [-237, 784]],
];

/** cut a polygon into quads: bands of one metre in z, at most `wide` metres in x, split where the picture repeats */
export function bands(P, wide = 4) {
  const out = [], z0 = min(...P.map(p => p[1])), z1 = max(...P.map(p => p[1]));
  for (let z = z0; z < z1; z++) {
    const E = [];
    for (const [i, [x, y]] of P.entries()) { const [u, v] = P[(i + 1) % P.length]; if (min(y, v) <= z && max(y, v) >= z + 1) { const at = q => x + (u - x) * (q - y) / (v - y); E.push([at(z), at(z + 1)]); } }
    E.sort((a, b) => a[0] + a[1] - b[0] - b[1]);
    for (let i = 0; i + 1 < E.length; i += 2) {
      const [a, b] = [E[i], E[i + 1]], n = max(1, ceil(max(b[0] - a[0], b[1] - a[1]) / wide - 1e-6)), f = (e, t) => a[e] + (b[e] - a[e]) * t;
      for (let k = 0; k < n; k++) out.push([z, f(0, k / n), f(0, (k + 1) / n), f(1, k / n), f(1, (k + 1) / n)]); // z, north edge left and right, south edge left and right
    }
  }
  return out;
}

/** lay the plaza into a shape; cells: { sand, tile, leaf }; gy: height of the ground */
export function* plaza(s, cells, gy) {
  const lay = (P, cell, size, lift, color) => {
    const [u0, v0, u1, v1] = cell, fr = (v, base) => max(0, min(1, (v - base) / size));
    const slab = (z, a, b, c, d) => {
      // halve a piece that would sink into a fold of the ground
      const sag = [.25, .5, .75].some(t => gy(a + (b - a) * t, z) - gy(a, z) * (1 - t) - gy(b, z) * t > .03 || gy(c + (d - c) * t, z + 1) - gy(c, z + 1) * (1 - t) - gy(d, z + 1) * t > .03);
      if (sag && max(b - a, d - c) > .6) { const m = (a + b) / 2, n = (c + d) / 2; slab(z, a, m, c, n); slab(z, m, b, n, d); return; }
      const k = s.p.length / 3, base = floor(min(a, c) / size + 1e-6) * size, over = max(b, d) - base > size + 1e-6 ? min(a, c) : base, row = ((z % size) + size) % size;
      s.quad([c, gy(c, z + 1) + lift, z + 1], [d, gy(d, z + 1) + lift, z + 1], [b, gy(b, z) + lift, z], [a, gy(a, z) + lift, z], { cell, normal: [0, 1, 0], color });
      [[c, 1], [d, 1], [b, 0], [a, 0]].forEach(([x, e], j) => { s.u[(k + j) * 2] = u0 + (u1 - u0) * fr(x, over); s.u[(k + j) * 2 + 1] = v1 - (v1 - v0) * (row + e) / size; });
    };
    for (const q of bands(P, size)) slab(...q);
  };
  lay(SAND, cells.sand, 4, .07, 0xffffff); lay(REAR, cells.sand, 4, .07, 0xe6dfd2); yield;
  for (const [i, P] of TILES.entries()) { lay(P, cells.tile, 4, .08 + i * .005, 0xffffff); yield; }
  // shrubs: a rounded bed of clipped azaleas and boxwood, knee high
  for (const [j, P] of SHRUBS.entries()) {
    const u = cells.leaf[2] - cells.leaf[0], v = cells.leaf[3] - cells.leaf[1], cx = P.reduce((a, p) => a + p[0], 0) / P.length, cz = P.reduce((a, p) => a + p[1], 0) / P.length, R = [];
    for (const [i, [x, z]] of P.entries()) { const [u, v] = P[(i + 1) % P.length], n = max(1, ceil(hypot(u - x, v - z) / 1.6)); for (let k = 0; k < n; k++) R.push([x + (u - x) * k / n, z + (v - z) * k / n]); }
    for (const [i, p] of R.map((p, i) => [0, 1].map(e => p[e] * .5 + (R.at(i - 1)[e] + R[(i + 1) % R.length][e]) * .25)).entries()) R[i] = p; // rounded corners
    let around = 0; for (const [i, [x, z]] of R.entries()) { const [u, v] = R[(i + 1) % R.length]; around += x * v - u * z; } if (around > 0) R.reverse(); // counter clockwise from above
    const ring = (t, h) => R.map(([x, z], i) => { const w = .9 + .2 * (sin(i * 7.3 + j * 3) * .5 + .5), a = cx + (x - cx) * t, b = cz + (z - cz) * t; return [a, gy(a, b) + h * w, b]; });
    const rows = [ring(1.02, -.1), ring(1, .38), ring(.86, .62), ring(.45, .72)], shade = [0xa9b07e, 0xe2e6b8, 0xf6f4cc], o = { cell: [cells.leaf[0] + u * .1, cells.leaf[1] + v * .1, cells.leaf[2] - u * .1, cells.leaf[3] - v * .1] };
    for (let r = 0; r < 3; r++) for (let i = 0; i < R.length; i++) { const n = (i + 1) % R.length; s.quad(rows[r][i], rows[r][n], rows[r + 1][n], rows[r + 1][i], { ...o, color: shade[r], normal: r ? [0, 1, 0] : undefined }); }
    for (let i = 1; i < R.length - 1; i += 2) { const q = rows[3]; s.quad(q[0], q[i], q[i + 1], q[min(i + 2, R.length - 1)], { ...o, color: 0xfaf8d2, normal: [0, 1, 0] }); }
    yield;
  }
}
/** turn everything laid out on the plan since vertex `from` onto the real gate */
export function turn(s, from) {
  for (let i = from * 3; i < s.p.length; i += 3) { [s.p[i], s.p[i + 2]] = world(s.p[i], s.p[i + 2]); const a = s.n[i], b = s.n[i + 2]; s.n[i] = a * C + b * S; s.n[i + 2] = b * C - a * S; }
}
