// Yongjangseong, Jindo: the terraced palace site of the Sambyeolcho (1270 to
// 1271). Only its stone terraces, building bases and column stones remain on a
// north-facing slope. The terrace edges follow the mapped outline of the site,
// which steps nine times over 137 m; the ground is read from public elevation
// tiles. Surveys report more than twenty buildings: their exact plans, the
// stairs and the height of each wall are estimated here.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1270), id = 'fort-jindo-yongjangseong';
const Y0 = 7.3; // model height of the ground at the pivot, y = 0 is buried
const stone = 0x8d877b, base = 0x9c9587, grass = 0x7e7750, sand = 0x9b8d70, soil = 0x6f6350;
// Ground relative to the pivot on a 5 m grid: x -40 to 40, rows from z -75 to 75.
const DEM = `8.6 8.4 8.4 8.6 9.1 9.6 10 10.6 11.2 11.8 12.5 13.1 13.6 14 14.4 15 15.7
7.9 7.7 7.8 7.9 8.4 8.8 9.3 9.8 10.4 11.1 12 12.8 13.3 13.8 14.2 14.9 15.6
7.1 7 7.1 7.2 7.6 7.9 8.3 8.8 9.5 10.3 11.3 12.1 12.9 13.5 14.1 14.8 15.7
6.4 6.4 6.4 6.5 6.7 7 7.4 7.7 8.4 9.3 10.3 11.4 12.4 13.2 14 14.8 15.8
5.7 5.6 5.6 5.7 5.9 6.1 6.5 6.9 7.6 8.4 9.4 10.6 11.8 12.9 13.9 14.8 15.9
5 4.9 4.8 4.8 5 5.3 5.7 6.2 6.8 7.6 8.6 9.9 11.3 12.6 13.8 14.8 15.9
4.4 4.3 4.2 4.2 4.4 4.7 5.1 5.6 6.2 6.9 8 9.2 10.7 12.1 13.3 14.5 15.7
3.7 3.7 3.7 3.7 3.8 4.1 4.5 5 5.5 6.2 7.3 8.5 9.9 11.4 12.8 14.1 15.2
3.3 3.2 3.2 3.2 3.3 3.4 3.7 4.2 4.8 5.5 6.5 7.8 9.1 10.5 12 13.5 14.6
2.9 2.9 2.9 2.8 2.7 2.7 3 3.4 4 4.8 5.8 6.9 8.3 9.6 11.2 12.7 13.9
2.8 2.6 2.5 2.3 2.2 2.1 2.3 2.7 3.2 4 5 6.1 7.4 8.8 10.3 11.7 13
2.6 2.4 2.2 2 1.7 1.6 1.7 2 2.5 3.3 4.2 5.2 6.4 7.8 9.2 10.6 11.9
2.2 1.9 1.7 1.5 1.3 1.2 1.2 1.3 1.8 2.5 3.4 4.4 5.5 6.8 8.2 9.5 10.8
1.8 1.4 1.2 1 0.8 0.7 0.6 0.6 1 1.7 2.7 3.6 4.7 5.9 7.2 8.5 9.8
1.2 0.7 0.4 0.3 0.2 0.1 0.1 0.1 0.5 1.2 2 2.9 3.9 5 6.3 7.6 9
0.6 0.1 -0.2 -0.4 -0.5 -0.5 -0.4 -0.3 0 0.7 1.5 2.4 3.3 4.2 5.5 6.9 8.3
0 -0.5 -0.8 -1 -1 -0.9 -0.9 -0.6 -0.3 0.3 1 1.8 2.7 3.7 4.9 6.3 7.7
-0.4 -1 -1.2 -1.4 -1.4 -1.4 -1.2 -0.9 -0.5 0 0.7 1.4 2.2 3.3 4.4 5.8 7.1
-1.1 -1.5 -1.7 -1.7 -1.8 -1.7 -1.5 -1.2 -0.8 -0.3 0.3 1 1.8 2.9 4 5.3 6.6
-1.8 -2 -2.2 -2.2 -2.1 -2 -1.7 -1.4 -1 -0.5 0 0.6 1.5 2.5 3.6 4.8 6
-2.5 -2.7 -2.8 -2.7 -2.6 -2.4 -2.1 -1.7 -1.3 -0.8 -0.3 0.3 1.2 2.1 3.2 4.3 5.5
-3.2 -3.4 -3.4 -3.4 -3.2 -2.9 -2.5 -2.1 -1.6 -1.1 -0.6 -0.1 0.8 1.8 2.9 4 5.1
-3.8 -3.9 -3.9 -3.9 -3.8 -3.5 -3.1 -2.6 -2.1 -1.6 -1.1 -0.5 0.4 1.4 2.5 3.7 4.8
-4.4 -4.4 -4.4 -4.4 -4.2 -3.9 -3.5 -3 -2.6 -2.1 -1.6 -0.9 -0.1 0.9 2 3.2 4.4
-4.9 -4.8 -4.8 -4.7 -4.5 -4.3 -3.9 -3.4 -2.9 -2.4 -2 -1.4 -0.6 0.4 1.5 2.6 3.9
-5.4 -5.3 -5.1 -5 -4.8 -4.5 -4.1 -3.6 -3.1 -2.7 -2.2 -1.6 -0.9 0 1 2 3.2
-6 -5.7 -5.5 -5.3 -5 -4.7 -4.3 -3.8 -3.2 -2.6 -2.1 -1.6 -1.1 -0.3 0.6 1.7 2.9
-6.5 -6.2 -5.9 -5.6 -5.3 -4.9 -4.5 -3.9 -3.3 -2.7 -2.1 -1.5 -1.1 -0.4 0.5 1.5 2.7
-6.9 -6.6 -6.3 -5.9 -5.5 -5.1 -4.7 -4.1 -3.5 -2.8 -2.3 -1.7 -1.3 -0.5 0.4 1.5 2.7
-7.3 -7 -6.7 -6.3 -5.8 -5.4 -4.9 -4.4 -3.8 -3.2 -2.5 -2 -1.3 -0.6 0.4 1.5 2.8
-7.7 -7.4 -7.1 -6.7 -6.2 -5.7 -5.2 -4.7 -4.2 -3.6 -2.9 -2.2 -1.5 -0.6 0.4 1.5 2.7`.split(/\s+/).map(Number);
const ground = (x, z) => {
  const p = Math.max(0, Math.min(15.999, (x + 40) / 5)), q = Math.max(0, Math.min(29.999, (z + 75) / 5)), i = p | 0, j = q | 0, u = p - i, v = q - j, at = (m, n) => DEM[n * 17 + m];
  return Y0 + (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
};
const SX = [-9, -9, -9, -9, -3, -3, 6, 2, 9]; // stair positions, on the axis below, shifted above
// Terraces from the front (north, +z) to the back: [z front, z back, x left, x right, height above pivot].
const T = [
  [69, 56.1, -33, 7, -3], [56.1, 42.2, -34, 11, -1.4], [42.2, 28.2, -36, 15.2, .1], [28.2, 16, -35.5, 19.2, 1.6],
  [16, -2, -33.5, 24.5, 3.3], [-2, -18.5, -32.3, 29.4, 5.1], [-18.5, -31, -14, 35.8, 7], [-31, -47.5, -12.5, 37, 9.2], [-47.5, -68, -11, 35, 11.6],
];
const jag = (u, k) => Math.sin(u * 1.7 + k) * .03;
// Dry-laid field stones along a wall line; lo(u) is the foot, top the terrace edge.
function rubble(f, u0, u1, lo, top, { size = 1.08, hex = stone, h: hh = .49, k = 0, lean = .1 } = {}) {
  const at = (u, y, d) => f(u, y, d + (top - y) * lean);
  for (let u = u0; u < u1 - .1; u += 4) { const v = Math.min(u1, u + 4), l = Math.min(lo(u), lo(v)) - .45; if (l < top) addQuad(b, at(u, l, -.05), at(v, l, -.05), at(v, top - .05, -.05), at(u, top - .05, -.05), shade(soil, .62)); }
  let y = top, row = 0;
  const deep = Math.min(...Array.from({ length: 9 }, (_, i) => lo(u0 + (u1 - u0) * i / 8)));
  while (y > deep - .1) {
    const h = (row ? hh : .3) * (.8 + b.rng() * .5) * (1 + row * .06); let u = u0;
    while (u < u1 - .05) {
      let w = size * (.6 + b.rng() * .9) * (row ? 1 : 1.35); if (u1 - u - w < .35) w = u1 - u;
      if (lo(u + w / 2) < y + .02) { const d = b.rng() * .08 + (row ? 0 : .05), g = .02 + b.rng() * .03, t = jag(u, row + k); addQuad(b, at(u + g, y - h + g + t, d), at(u + w - g, y - h + g - t, d), at(u + w - g, y - g * .6, d), at(u + g, y - g * .6, d), jitter(b, row ? hex : base, .2)); }
      u += w;
    }
    y -= h; row++;
  }
}
const line = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], f = (u, y, d = 0) => [p[0] + t[0] * u - t[1] * d, y, p[1] + t[1] * u + t[0] * d]; f.L = l; f.at = u => [p[0] + t[0] * u, p[1] + t[1] * u]; return f; };

T.forEach(([z0, z1, x0, x1, h], i) => {
  const top = Y0 + h, prev = T[i - 1], foot = (x, z) => { const g = ground(x, z); return prev && x > prev[2] && x < prev[3] ? Math.max(g, Y0 + prev[4]) : g; };
  // Lawn: winter grass in patches, bare earth along the axis.
  const nx = Math.round((x1 - x0) / 5), nz = Math.max(2, Math.round((z0 - z1) / 5)), dx = (x1 - x0) / nx, dz = (z0 - z1) / nz;
  for (let a = 0; a < nx; a++) for (let c = 0; c < nz; c++) {
    const x = x0 + a * dx, z = z1 + c * dz; if (Math.min(ground(x, z), ground(x + dx, z), ground(x, z + dz), ground(x + dx, z + dz)) > top + .1) continue;
    addQuad(b, [x, top, z + dz], [x + dx, top, z + dz], [x + dx, top, z], [x, top, z], jitter(b, grass, .045));
  }
  // Front wall, broken by the stair on the axis, and the two flanks.
  const f = line([x0, z0], [x1, z0]), g = u => foot(x0 + u, z0 + .7);
  const sx = SX[i] - x0, sw = i < 6 ? 2.1 : 1.6;
  rubble(f, 0, sx - sw, g, top, { k: i }); rubble(f, sx + sw, f.L, g, top, { k: i + 3 });
  stairs(SX[i], z0, sw, foot(SX[i], z0 + 1.5), top);
  for (const [p, q] of [[[x0, z1], [x0, z0]], [[x1, z0], [x1, z1]]]) { const s = line(p, q); rubble(s, 0, s.L, u => { const v = s.at(u), o = p[0] === x0 ? -.6 : .6; return ground(v[0] + o, v[1]); }, top, { size: 1.8, h: .72, k: i + 7 }); }
});
// Broad stone steps between low cheek stones, cut back into the terrace.
function stairs(x, z, w, y0, y1) {
  const n = Math.max(1, Math.round((y1 - y0) / .21)), t = .34, back = z - .2;
  for (let i = 0; i < n; i++) { const y = y1 - i * (y1 - y0) / n, zf = back + (i + 1) * t; const cut = [-w, w * (i % 2 ? .22 : -.25) + jag(i, 2) * 9, w]; for (let k = 0; k < 2; k++) addBox(b, x + cut[k] + .012, x + cut[k + 1] - .012, y - .5, y, i ? zf - t : zf - t - .3, zf, jitter(b, base, .12)); }
  for (const s of BOTH) { const a = Math.min(s * w, s * (w + .42)), c = Math.max(s * w, s * (w + .42)), zf = back + n * t + .1; const p = (u, y, q) => [x + u, y, q];
    addQuad(b, p(a, y0 - .3, zf), p(c, y0 - .3, zf), p(c, y0 + .3, zf), p(a, y0 + .3, zf), shade(base, .95)); addQuad(b, p(a, y0 + .3, zf), p(c, y0 + .3, zf), p(c, y1 + .1, back), p(a, y1 + .1, back), shade(base, 1.08));
    for (const [u, k] of [[c, 1], [a, -1]]) { const q = [p(u, y0 - .3, zf), p(u, y0 - .3, back), p(u, y1 + .1, back), p(u, y0 + .3, zf)]; addQuad(b, ...(k > 0 ? q : q.reverse()), shade(base, .85)); } }
}
// A building base: dressed kerb stones round a sandy floor with column stones on a grid.
function hall(t, cx, cz, X, Z, nx, nz, h = .45, step = true) {
  const y = Y0 + T[t][4], top = y + h; addQuad(b, [cx - X, top - .04, cz + Z], [cx + X, top - .04, cz + Z], [cx + X, top - .04, cz - Z], [cx - X, top - .04, cz - Z], jitter(b, sand, .06));
  for (const [side, d, L] of [['front', Z, X], ['back', Z, X], ['left', X, Z], ['right', X, Z]]) {
    const f = wallFrame(side, d, cx, cz); let u = -L; while (u < L - .05) { let w = 1 + b.rng() * .8; if (L - u - w < .6) w = L - u; const c = jitter(b, base, .15), g = .015;
      panel(b, f, u + g, u + w - g, y - .1, top, .02 + b.rng() * .03, c); addQuad(b, f(u + g, top, .05), f(u + w - g, top, .05), f(u + w - g, top, -.42), f(u + g, top, -.42), shade(base, 1 + b.rng() * .16)); u += w; }
  }
  for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) { if (nz > 1 && i && i < nx && k && k < nz && nx > 4 && i % 2) continue; const x = cx - X + .9 + i * (2 * X - 1.8) / nx, z = cz - Z + .9 + k * (2 * Z - 1.8) / nz; addPolyFrustum(b, { cx: x + jag(i, k) * 2, cz: z + jag(k, i) * 2, y0: top - .06, y1: top + .13, r0: .46, r1: .36, sides: 6, hex: jitter(b, 0xa9a294, .12), angleOff: i * 1.3 + k }); }
  if (step) for (let i = 0; i < 2; i++) addBox(b, cx - 1.2, cx + 1.2, y - .1, top - (i + 1) * h / 3, cz + Z + i * .34, cz + Z + (i + 1) * .34 + .04, jitter(b, base, .1));
}
const HALLS = [
  [0, -22, 62.5, 7, 3, 5, 1], [0, 1.5, 62, 3.2, 2.8, 2, 1],
  [1, -25, 49, 6.6, 3.2, 5, 2], [1, 4, 49.5, 5, 3, 3, 1],
  [2, -26, 35, 7.5, 3.4, 5, 2], [2, 6.5, 35, 6, 3.2, 4, 2],
  [3, -9, 23, 9.6, 3.2, 7, 2, .6],
  [4, -27, 7, 3, 7, 1, 5], [4, 8.6, 7, 2.8, 6.8, 1, 5], [4, -9, 8.6, 8.4, 3.6, 5, 2, .6],
  [5, -23, -11, 6.5, 3.6, 4, 2], [5, -2, -9.6, 9.5, 4.2, 7, 3, .75], [5, 14.6, -11, 5.4, 3.4, 3, 2],
  [6, 6, -23.6, 9, 2.9, 6, 2, .6],
  [7, -5, -40.5, 5.2, 3.2, 3, 2], [7, 12, -40, 7.6, 3.8, 5, 2, .6],
  [8, 6, -57.5, 8.5, 4, 5, 2, .6], [8, -5.8, -57, 2.7, 4.5, 1, 3],
];
for (const h of HALLS) hall(...h);
// Loose stones and a stone-lined drain; a site board and a name stone at the front.
for (let i = 0; i < 46; i++) { const t = i % 9, [z0, z1, x0, x1, h] = T[t], x = x0 + 1 + b.rng() * (x1 - x0 - 2), z = z1 + 1.2 + b.rng() * 1.6; if (ground(x, z) > Y0 + h || HALLS.some(q => q[0] === t && Math.abs(x - q[1]) < q[3] + .6 && Math.abs(z - q[2]) < q[4] + .6)) continue; const r = .2 + b.rng() * .3; addPolyFrustum(b, { cx: x, cz: z, y0: Y0 + h - .1, y1: Y0 + h + r * .8, r0: r, r1: r * .6, sides: 5, hex: jitter(b, stone, .2), angleOff: i }); }
{
  const x = -17, z = 71.6, g = ground(x, z), f = wallFrame('front', .28, x, z);
  addBox(b, x - 2.9, x + 2.9, g - .6, g + .3, z - .55, z + .55, 0x85806f); addBox(b, x - 2.5, x + 2.5, g + .3, g + 1.75, z - .28, z + .28, 0xa19a8b); signText(b, f, '진도 용장성', 0, g + .66, .74, { d: .015, hex: 0x38352f, gap: .24 });
  const u = 4.4, w = 71.4, k = ground(u, w), e = wallFrame('front', .06, u, w); for (const s of BOTH) addStrut(b, [u + s * 1.15, k - .4, w], [u + s * 1.15, k + 2.1, w], .07, 0x54412f);
  addBox(b, u - 1.1, u + 1.1, k + .85, k + 2, w - .05, w + .05, 0x5b4936); panel(b, e, -1.02, 1.02, k + .92, k + 1.93, 0, 0xb9b09a); signText(b, e, '왕궁지', 0, k + 1.5, .3, { d: .012, hex: 0x4a3423, gap: .3 });
  // A small site plan on the board: nine terraces.
  T.forEach((t, i) => panel(b, e, t[2] / 75 * .8 + .02, t[3] / 75 * .8 + .02, k + 1.34 - i * .042, k + 1.372 - i * .042, .012, i % 2 ? 0x8d8a5c : 0x9a7e5a));
}
// Low path lights beside the lower stairs, estimated.
for (const [t, s] of [[0, -1], [0, 1], [2, -1], [4, 1], [6, -1], [8, 1]]) { const [z0] = T[t], x = SX[t] + s * 3.4, z = z0 + (t ? 1.4 : 3), y = Math.max(ground(x, z), t ? Y0 + T[t - 1][4] : 0); addBox(b, x - .09, x + .09, y - .4, y + .62, z - .09, z + .09, 0x4c4a45); addBox(b, x - .08, x + .08, y + .62, y + .76, z - .08, z + .08, 0xe6d3a4, GLOW); addBox(b, x - .11, x + .11, y + .76, y + .82, z - .11, z + .11, 0x4c4a45); }
await finishModel(b, id, { quantum: .004, fine: 1 });
