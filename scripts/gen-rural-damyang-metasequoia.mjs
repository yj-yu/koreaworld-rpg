// A 116 m stretch of the metasequoia avenue in Damyang on the mapped line of the
// old national road, now a sand walk. Tree spacing (8.35 m) is measured on
// satellite shadows, row distance (12.2 m) on them and on a visitkorea.or.kr
// photograph, both looked at only. Heights, girth, crown shape and the amount of
// rust foliage left in December are estimated. Trees are trunk and twig geometry:
// every limb is a tapering ribbon whose joints also carry the side twigs.
import { BOTH, finishModel, hexToLinear, shade, startModel } from './lib/honam-kit.mjs';

const b = startModel(1972), id = 'rural-damyang-metasequoia', { PI, cos, sin, min, max, hypot } = Math;
const mix = (a, c, t) => a + (c - a) * t, R = (lo = 0, hi = 1) => mix(lo, hi, b.rng()), blend = (p, q, t) => p.map((v, i) => mix(v, q[i], t)), C = hexToLinear;
// Terrain along the walk (game DEM, metres from the pivot ground), y = 0 of the file is BASE below it. +z = west-south-west.
const BASE = 1.75, DEM = [[-58, .06], [-50, 0], [6, 0], [18, -.05], [24, -.14], [33, -.32], [38, -.49], [43, -.73], [48, -.88], [53, -.96], [58, -1]];
const G = z => { for (let i = 1; i < DEM.length; i++) if (z <= DEM[i][0]) { const [a, p] = DEM[i - 1], [c, q] = DEM[i]; return BASE + mix(p, q, max(0, (z - a) / (c - a))); } return BASE - 1; };
const ROW = 6.1, STEP = 8.35, N = 14, END = 58, LIFT = .2;

// Walk: one coloured grid, pale sand in the middle, needles drifted to the edges, evergreen lilyturf under the trees.
const sand = C(0xb7a585), worn = C(0xa8947a), rustG = C(0x7f654b), turf = C(0x4a5539), dry = C(0x7b7050);
const X = [[8.7, -.75, dry], [8.1, .1, dry], [7, .2, turf], [5.2, .2, turf], [4.72, .13, rustG], [4.1, .01, rustG], [2.9, 0, worn], [1.2, .02, sand]];
const cols = [...X.map(([x, y, c]) => [-x, y, c]), ...X.map(q => [...q]).reverse()], zs = Array.from({ length: 26 }, (_, i) => mix(-END, END, i / 25));
{
  const P = [], Nn = [], K = [], I = [], w = cols.length;
  zs.forEach((z, j) => cols.forEach(([x, y, c], i) => {
    P.push([x + (y > .05 || y < 0 ? 0 : R(-.12, .12)), max(0, G(z) + (y < 0 ? y - .3 : LIFT + y * (y > .15 ? R(.55, 1.35) : 1))), z]); Nn.push(y < 0 ? [Math.sign(x), .4, 0] : [0, 1, 0]); K.push(shade2(blend(c, rustG, Math.abs(x) < 4.5 ? R(0, .3) : R(0, .35)), R(.88, 1.1)));
    if (j && i) { const k = j * w + i; I.push(k - w - 1, k - 1, k, k - w - 1, k, k - w); }
  }));
  b.pushIndexedMesh(0, P, Nn, K, I);
  for (const s of BOTH) for (let i = 1; i < w; i++) { const [p, q] = [i - 1, i].map(k => P[(s < 0 ? 0 : 25) * w + k]), d = v => [v[0], max(0, v[1] - .7), v[2] + s * .02]; b.pushQuad(0, p, q, d(q), d(p), shade2(dry, .8), [0, 0, s]); }
}
function shade2(c, g) { return c.map(v => min(1, v * g)); }

const bark = C(0x6a574b), groove = C(0x362c26), mid = C(0x57483f), high = C(0x605046), twig = C(0x5c4d42), rust = [0x8a6144, 0x77523a, 0x94704c, 0x6c4a35].map(C);
function tree(x, z, h) {
  const g = G(z) + LIFT + .1, turn = R(0, 7), lean = [R(-.25, .25), R(-.25, .25)], fat = R(.9, 1.12);
  const axis = y => { const t = max(0, y / h); return [x + lean[0] * t * t, z + lean[1] * t * t]; };
  const radius = y => fat * (.53 * (1 - max(0, y) / h) ** .85 + .03 + (y < 1.5 ? .3 * (1 - max(0, y) / 1.5) ** 2 : 0));
  const tube = (ys, n, flute) => {
    const P = [], M = [], K = [], I = [];
    ys.forEach((y, j) => { const [cx, cz] = axis(y), f = flute * max(0, 1 - y / 6.8); for (let i = 0; i < n; i++) {
      const a = turn + i * 2 * PI / n, o = i % 2, r = radius(y) * (o ? 1 - f : 1 + f * .6) * (y < .3 ? R(.92, 1.08) : y === 6.8 ? .9 : 1);
      P.push([cx + cos(a) * r, g + y, cz + sin(a) * r]); M.push([cos(a), .08, sin(a)]); K.push(shade2(y > 9 ? high : flute && y < 6 ? (o ? groove : bark) : mid, R(.85, 1.12) * (y < .2 ? .75 : 1)));
      if (j) { const k = (i + 1) % n, q = (j - 1) * n; I.push(q + i, j * n + i, j * n + k, q + i, j * n + k, q + k); }
    } });
    b.pushIndexedMesh(0, P, M, K, I);
  };
  tube([-.3, .4, 1.5, 6.8], 12, .2); tube([6.5, h * .6, h], 6, 0);
  // Limbs: long and level over the walk, short and steep near the top.
  const L = 39, y0 = 3.9; let az = turn;
  for (let i = 0; i < L; i++) {
    const t = i / L, y = mix(y0, h - 1.1, t ** .92) + R(-.25, .25); az += 2.399 + R(-.3, .3);
    const c = cos(az), s = sin(az), reach = mix(4.5, 6.4, c * c) * (t < .1 ? .8 : 1) * (1 - t) ** .64 * R(.78, 1.12) + .5, up = mix(.2, 1.05, t ** .8) + R(-.1, .1), w0 = mix(.17, .06, t) * R(.8, 1.2);
    const [cx, cz] = axis(y), r0 = radius(y) * .7, roll = R(-.9, .9), wx = -s * cos(roll), wy = sin(roll), wz = c * cos(roll);
    const bend = R(-.07, .07), at = u => { const d = r0 + reach * u, k = bend * reach * u * u * 4; return [cx + c * d - s * k, g + y + reach * (up * u * .75 + up * .5 * u * u - .1 * sin(u * PI)), cz + s * d + c * k]; };
    const leafy = R() < .72, tone = R(.75, 1.2), tip = shade2(leafy ? rust[i % 4] : twig, tone), wood = shade2(twig, R(.8, 1.15)), P = [], M = [], K = [], I = [], nrm = [c * .45, .8, s * .45];
    const add = (p, col, m = nrm) => { P.push(p); M.push(m); K.push(col); return P.length - 1; };
    const J = i < 14 ? [0, .36, .62, .84] : [0, .42, .76], m = J.length, pair = J.map((u, k) => { const p = at(u), w = w0 * (1 - u * .72) / 2 + (k && leafy ? .06 : .012); return [1, -1].map(q => add([p[0] + wx * w * q, p[1] + wy * w * q, p[2] + wz * w * q], blend(wood, tip, k ? .25 + u * .4 : 0))); });
    const end = add(at(1), tip);
    for (let k = 1; k < m; k++) I.push(pair[k - 1][0], pair[k][0], pair[k][1], pair[k - 1][0], pair[k][1], pair[k - 1][1]);
    I.push(pair[m - 1][0], end, pair[m - 1][1]);
    for (let k = 1; k < m; k++) for (const q of BOTH) { // side twigs, alternately forward and hanging or rising
      const p = at(J[k]), l = reach * mix(.46, .26, (k - 1) / 2) * R(.7, 1.25), a = q * R(.55, 1.05), d = [c * cos(a) - s * sin(a), s * cos(a) + c * sin(a)];
      const e = add([p[0] + d[0] * l, p[1] + l * (up * .6 + R(-.35, .3)), p[2] + d[1] * l], shade2(tip, R(.85, 1.2)), [d[0] * .5, .75, d[1] * .5]);
      I.push(...pair[k], e);
    }
    // The material is two sided and turns normals over on back faces: most limbs are lit for the walker below, the rest for the view from above.
    const face = R() < .78 ? -1 : 1;
    for (let k = 0; k < I.length; k += 3) { const [p, q, e] = [P[I[k]], P[I[k + 1]], P[I[k + 2]]]; if (((q[2] - p[2]) * (e[0] - p[0]) - (q[0] - p[0]) * (e[2] - p[2])) * face < 0) [I[k + 1], I[k + 2]] = [I[k + 2], I[k + 1]]; }
    b.pushIndexedMesh(0, P, M, K, I);
  }
}
const trees = [];
for (let i = 0; i < N; i++) for (const s of BOTH) { const x = s * ROW + R(-.12, .12), z = (i - (N - 1) / 2) * STEP + R(-.35, .35); trees.push([x, z]); tree(x, z, R(21.5, 25)); }
if (process.env.LIST) console.log(JSON.stringify(trees.map(t => t.map(v => +v.toFixed(2)))));
await finishModel(b, id, { fine: 1, quantum: .002 });
