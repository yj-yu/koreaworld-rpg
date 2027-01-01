// Jeongbang Falls, Seogwipo: a stream that drops straight to the sea over a
// jointed trachyandesite cliff. Published: 23 m high, 8 to 10 m wide, a small
// pool below, fallen blocks along the cliff. The cliff line follows the mapped
// OpenStreetMap coast and stands about 12 m in front of the mapped foot of the
// fall, clear of the stream the game draws on the plateau. The slope of the
// elevation grid is cut back behind the face by scripts/bake-river-ground.py
// (same line there). Axes are the world's, +Z south, y = 0 the sea. The face, the
// stair, the lookout and the planting are estimated.
import { BOTH, GLOW, addBox, addQuad, addStrut, addTri, finishModel, handrail, jitter, shade, startModel } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(238, [.7, .6, .4]), id = 'waterfall-seogwipo-jeongbang';   // y = 0 is the sea
// Ground heights in metres after the cut, x -73..87 and z -41..79, every 10 m (AWS Terrain Tiles; the sea is 0).
const DEM = [[32.2, 30.9, 29.6, 28.3, 27.1, 27.5, 27, 27, 26.4, 26.6, 27, 27.7, 28.6, 29.5, 30.4, 31.2, 31.9], [31.5, 30.2, 28.9, 27.6, 26.4, 25.6, 25.3, 26.6, 25.1, 25.1, 25.2, 25.3, 25.7, 26.7, 27.3, 27.6, 28.2], [30.4, 29.1, 27.7, 26.6, 25.6, 24.6, 25.4, 25.4, 23.9, 23, 23.4, 23, 23, 23.4, 23.7, 23.9, 24.8], [29, 27.8, 26.4, 25.1, 24.3, 23.2, 22.4, 23.8, 23.8, 22, 21.4, 20.6, 20, 19.7, 19.7, 20.3, 21.6], [27.3, 26.4, 24.8, 23.2, 22, 21.1, 20.4, 20, 20, 1.6, 1.6, 17.8, 16.7, 15.6, 15.7, 16.6, 18.3], [25.3, 24.3, 22.6, 20.8, 19.5, 18.7, 1.6, 1.6, 1.6, 1.6, 0, 0, 1.6, 2.9, 12.7, 14.2, 16], [23.2, 21.7, 19.9, 18.2, 17, 1.6, 1.6, 1.5, 0, 0, 0, 0, 0, 0, 0, 12.3, 14.2], [20.6, 18.8, 16.9, 15.3, 14.4, 1.6, 1.6, 1.1, 0, 0, 0, 0, 0, 0, 0, 0, 0], [18.3, 16.1, 14.2, 1.6, 1.6, 1.6, 1.4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [16.3, 13.8, 2.9, 1.6, 1.6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [14.3, 11.7, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]];
const cl = (v, a, c) => Math.min(c, Math.max(a, v)), mix = (a, c, t) => a + (c - a) * t, ss = (a, c, v) => { const t = cl((v - a) / (c - a), 0, 1); return t * t * (3 - 2 * t); };
const T = (x, z) => { const u = cl((x + 73) / 10, 0, 15.999), v = cl((z + 41) / 10, 0, 11.999), i = u | 0, j = v | 0, D = (m, n) => DEM[n][m]; return mix(mix(D(i, j), D(i + 1, j), u - i), mix(D(i, j + 1), D(i + 1, j + 1), u - i), v - j); };
const hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = ss(0, 1, x - i), v = ss(0, 1, z - j); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };

// Cliff edge from the west arm over the fall to the east arm.
const pts = [[-61, 62.5], [-48, 56], [-36, 47], [-24, 38], [-17, 26], [-12, 16], [-7, 10.6], [-3, 9], [1, 8.5], [7, 8.6], [13, 8.6], [22, 9], [32, 11], [42, 13.6], [52, 16.4], [62, 19.4]], P0 = [];
for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 8; k++) { const a = pts[Math.max(0, i - 1)], p = pts[i], q = pts[i + 1], c = pts[Math.min(pts.length - 1, i + 2)], t = k / 8; P0.push([0, 1].map(e => .5 * (2 * p[e] + (q[e] - a[e]) * t + (2 * a[e] - 5 * p[e] + 4 * q[e] - c[e]) * t * t + (3 * p[e] - a[e] - 3 * q[e] + c[e]) * t ** 3))); }
P0.push(pts.at(-1));
const run = [0]; for (let i = 1; i < P0.length; i++) run.push(run[i - 1] + Math.hypot(P0[i][0] - P0[i - 1][0], P0[i][1] - P0[i - 1][1]));
const LEN = run.at(-1), along = s => { s = cl(s, 0, LEN); let i = 1; while (i < run.length - 1 && run[i] < s) i++; const t = (s - run[i - 1]) / (run[i] - run[i - 1]), a = P0[i - 1], c = P0[i], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [mix(a[0], c[0], t), mix(a[1], c[1], t), -(c[1] - a[1]) / l, (c[0] - a[0]) / l]; };
const sd = (x, z) => { let m = 1e9, s = 1; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [cx, cz] = pts[i], dx = cx - ax, dz = cz - az, t = cl(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < m - 1e-6) { m = d; s = dx * (z - az) - dz * (x - ax) > 0 ? 1 : -1; } } return m * s; };
const POOL = 1, LIP = POOL + 22.6;
const S = (x, z) => LIP + 1.1 * ss(5, 16, Math.abs(x - 1)) - (x < 0 ? 5.5 : 3) * ss(26, 60, Math.abs(x)) + .5 * Math.sin(x * .17 + z * .1);
const hold = (x, z) => ss(-67, -55, x) * (1 - ss(58, 70, x)) * ss(-30, -19, sd(x, z));   // level for about 20 m behind the edge, then the real ground
const top = (x, z) => { const t = T(x, z) - .4; return Math.max(t, t + (S(x, z) - t) * hold(x, z)); };

// Jointed face: tall strips of uneven depth, broken at ledges, moss on the shelves.
const N = Math.round(LEN / 1.24), M = 5, fallAt = run[P0.reduce((m, p, i) => Math.hypot(p[0] - 1, p[1] - 8.5) < Math.hypot(P0[m][0] - 1, P0[m][1] - 8.5) ? i : m, 0)];
const ds = i => i / N * LEN - fallAt, near = i => Math.exp(-((ds(i + .5) / 6.5) ** 2));
const depth = (i, j) => { const g = Math.floor(i / 3), t = j / M; return -.2 + (1 - t) * 2.1 + (hash(i, 3) - .5) * 1.05 + (noise(i * .23, 5) - .5) * 1.7 + (hash(g, Math.floor(j / 2.3 + hash(g, 9) * 2)) - .5) * 1.7 + (hash(i, j + 20) - .5) * .35 - near(i) * .8 * t; };
const yAt = (i, j) => { const [x, z] = along(i / N * LEN), lo = T(x, z + 1) - 1.4, hi = top(x, z); return mix(lo, hi, j / M) + (j && j < M ? (hash(Math.floor(i / 3), j + 40) - .5) * 2.4 : 0); };
const pt = (i, j, d) => { const [x, z, nx, nz] = along(i / N * LEN); return [x + nx * d, yAt(i, j), z + nz * d]; };
const dim = (c, k) => typeof c === 'number' ? shade(c, k) : c.map(v => v * k), off = (p, k) => [p[0] + k, p[1] + k, p[2] - k], ret = (v, c, w) => { if (w > .75) return addQuad(b, ...v, c); addTri(b, off(v[0], .007), off(v[1], .007), off(v[2], .007), c); addTri(b, off(v[0], .014), off(v[2], .014), off(v[3], .014), c); };   // small returns are loose parts, left out far away
const rock = [0x4b4b4b, 0x555451, 0x43444a, 0x5e5b55, 0x4f4d49];
for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
  const d = depth(i, j), wet = near(i) > .3, tone = shade(rock[Math.floor(hash(i, 60) * 5)], 1.12 - .2 * hash(Math.floor(i / 3), Math.floor(j / 3) + 77)), moss = !wet && j === M - 1 && hash(Math.floor(i / 2), 80) > .6;
  addQuad(b, pt(i, j, d), pt(i + 1, j, d), pt(i + 1, j + 1, d), pt(i, j + 1, d), jitter(b, moss ? 0x535a40 : wet ? dim(tone, .66) : j < 1 ? dim(tone, .72) : tone, .07));
  if (i < N - 1) { const e = depth(i + 1, j); if (Math.abs(e - d) > .04) { const v = [pt(i + 1, j, d), pt(i + 1, j, e), pt(i + 1, j + 1, e), pt(i + 1, j + 1, d)]; ret((e > d ? v.reverse() : v).reverse(), dim(tone, .72), Math.abs(e - d)); } }
  if (j < M - 1) { const e = depth(i, j + 1); if (Math.abs(e - d) > .04) { const v = [pt(i, j + 1, d), pt(i + 1, j + 1, d), pt(i + 1, j + 1, e), pt(i, j + 1, e)]; ret(e > d ? v.reverse() : v, jitter(b, e < d && !wet && hash(i, j + 90) > .3 ? 0x56603d : 0x5f5d57, .12), Math.abs(e - d)); } }
}
const mixv = (p, q, t) => p.map((v, e) => mix(v, q[e], t));
// Turf plateau, sloping back into the real ground on three sides.
const G = 6, snap = (x, z) => { for (let n = 0, d; n < 6 && (d = sd(x, z)) > -.4; n++) { const e = .05, gx = (sd(x + e, z) - d) / e, gz = (sd(x, z + e) - d) / e; x -= gx * (d + .5); z -= gz * (d + .5); } return [x, top(x, z) + .05, z]; };
for (let i = 0; i < 24; i++) for (let j = 0; j < 18; j++) {
  const raw = [[0, 1], [1, 1], [1, 0], [0, 0]].map(([m, n]) => [-70 + (i + m) * G, -38 + (j + n) * G]); if (raw.every(p => sd(...p) > -.4)) continue;
  if (raw.some(p => (p[0] > 61 || p[0] < -61) && p[1] > (p[0] > 0 ? 6 : 50))) continue;   // no loose flap past the ends of the face
  const q = raw.map(p => snap(...p)); if (q.some(p => sd(p[0], p[2]) > -.2) || q.every(p => p[1] < T(p[0], p[2]) + .02)) continue;
  addQuad(b, ...q, jitter(b, [0x515735, 0x555b37, 0x5a5c3a, 0x4e5533][Math.floor(noise(i * .4, j * .4) * 3.99)], .03));
}
// Overhanging rim: a ragged strip of turf closes the joint with the face.
for (let i = 0; i < N; i++) { const a = pt(i, M, -3.4), c = pt(i + 1, M, -3.4), d = .35 + hash(i, 7) * .7, e = pt(i + 1, M, d), f = pt(i, M, d); for (const v of [e, f]) v[1] += .12; for (const v of [a, c]) v[1] = top(v[0], v[2]) - .12; addQuad(b, f, e, c, a, jitter(b, 0x515a35, .12)); const h = .3 + hash(i, 8) ** 3 * 2.6; if (h > .4) addTri(b, [mix(f[0], e[0], hash(i, 11)), f[1] - h * 1.3, mix(f[2], e[2], hash(i, 11))], off(e, .01), off(f, .01), jitter(b, 0x48542f, .15)), addTri(b, [f[0], f[1] - h * .6, f[2]], off(mixv(f, e, .6), .018), off(f, .018), jitter(b, 0x4d5832, .15)); }

// The fall: twin strands from a notched lip, merging and breaking up below.
const K = 24, J = 13, W = 4.6;
const sheet = (i, j) => { const u = mix(-W, W, i / K), t = j / J; return [1 + u * (1 + .1 * t) + (hash(i, j) - .5) * .16, mix(LIP + (j ? 0 : .3), POOL + .15, t) + (j && j < J ? (hash(i, j + 40) - .5) * .5 : 0), 9.9 + Math.sqrt(t) * 3.1 + (hash(i, 5) - .5) * .45 + (hash(i, Math.floor(j / 3)) - .5) * .25]; };
for (let i = 0; i < K; i++) { const mid = Math.abs(i - 10.5) < 2.4, from = mid ? 4 + Math.floor(hash(i, 74) * 4) : 0, len = hash(i, 71) > .84 ? 6 : J;
  for (let j = from; j < len; j++) addQuad(b, sheet(i, j + 1), sheet(i + 1, j + 1), sheet(i + 1, j), sheet(i, j), shade([0xaab9be, 0xbdc7c9, 0x9cadb3, 0xc4cacb][Math.floor(hash(i, Math.floor((j + i) / 4) + 150) * 3.99)], j > J - 4 ? 1.08 : .96)); }
for (const [x0, w] of [[-3.6, 2.6], [1, 4.4]]) for (let k = 0; k < 5; k++) { const z = 9.9 - k * 3, h = (x, v) => v > 7 ? LIP + .3 : top(x, v) + .2; addQuad(b, [x0, h(x0, z), z], [x0 + w, h(x0 + w, z), z], [x0 + w, h(x0 + w, z - 3), z - 3], [x0, h(x0, z - 3), z - 3], jitter(b, 0x7f9698, .08)); }   // stream above the lip


// Pool on the shore, foam where the water lands, and the run into the sea.
const pool = (k, t) => { const a = k / 30 * Math.PI * 2, r = 1 + .07 * Math.sin(a * 4 + 1); return [1 + Math.cos(a) * 9.6 * r * t, POOL + (t > .99 ? -.12 : hash(k % 30, Math.round(t * 9)) * .05), 18.4 + Math.sin(a) * 7.6 * r * t]; };
for (let k = 0; k < 30; k++) for (let r = 0; r < 5; r++) { const land = Math.sin((k + .5) / 30 * Math.PI * 2) < -.3 && Math.abs(Math.cos((k + .5) / 30 * Math.PI * 2)) < .75 && r > 2; addQuad(b, pool(k, r / 5), pool(k + 1, r / 5), pool(k + 1, (r + 1) / 5), pool(k, (r + 1) / 5), jitter(b, land ? 0x93a8a8 : [0x3b615c, 0x3a5f5b, 0x406762, 0x4c716a, 0x5f817a][r], .07)); }
for (let k = 0; k < 30; k++) { const p = pool(k, 1), q = pool(k + 1, 1), o = v => [1 + (v[0] - 1) * 1.16, Math.min(v[1] - .5, T(1 + (v[0] - 1) * 1.16, 18.4 + (v[2] - 18.4) * 1.16) - .8), 18.4 + (v[2] - 18.4) * 1.16]; addQuad(b, p, q, o(q), o(p), jitter(b, 0x494a49, .12)); }
for (let j = 0; j < 5; j++) { const e = v => { const x = 2 + Math.sin(v * .8) * .9 + v * .3, z = 25.4 + v * 2.3; return [x, Math.max(T(x, z) + .14, POOL - .1 - Math.max(0, v - .3) * 1.7), z]; }, p = e(j), q = e(j + 1); for (let m = 0; m < 3; m++) addQuad(b, [q[0] - 1.65 + m * 1.1, q[1], q[2]], [q[0] - .55 + m * 1.1, q[1], q[2]], [p[0] - .55 + m * 1.1, p[1], p[2]], [p[0] - 1.65 + m * 1.1, p[1], p[2]], jitter(b, m === 1 ? 0x9fb0b2 : 0x6f8d8b, .12)); }
for (let i = 0; i < 11; i++) { const x = mix(-4, 6, i / 10), s = .65 + b.rng() * .5; addBlob(b, { x, y: POOL + .1, z: 13.2 + b.rng() * 1.5, rx: s * 1.3, ry: s * .55, rz: s, hex: 0xb9c4c6, jit: .2, sub: 0, seed: 900 + i }); }

// Fallen blocks and rounded boulders along the shore.
const stone = (x, z, s, c = 0x4c4c4c) => addBlob(b, { x, y: Math.max(T(x, z), Math.hypot((x - 1) / 9.8, (z - 18.4) / 7.8) < 1 ? POOL - .2 : -9) + s * .26, z, rx: s * 1.1, ry: s * .7, rz: s * .9, hex: c, jit: .22, sub: 0, seed: Math.round(x * 71 + z * 31) + 5000 });
for (let i = 0, n = 0; n < 30 && i < 1400; i++) { const x = mix(-50, 60, hash(i, 501)), z = mix(9, 66, hash(i, 502)), d = sd(x, z), inPool = Math.hypot((x - 1) / 9.4, (z - 18.4) / 7.4) < 1; if (d < 2 || d > 17 || inPool && d > 4.4 || Math.abs(x - 1) < 5.6 && z < 18 || Math.abs(x - 3) < 3.6 && z > 27) continue; if (x < -9 && d < 8) continue; n++; stone(x, z, d < 6 ? .9 + hash(i, 503) * 1.5 : .6 + hash(i, 503) * .9, [0x4c4c4c, 0x57554f, 0x434447][i % 3]); }

for (let k = 0; k < 11; k++) { const a = mix(-.35, 3.5, k / 10); if (Math.abs(a - 1.45) < .2) continue; stone(1 + Math.cos(a) * 10.3, 18.4 + Math.sin(a) * 8.2, 1.35 + hash(k, 520) * .8, [0x4c4c4c, 0x57554f, 0x434447][k % 3]); }   // blocks that hold the pool

// Smaller angular blocks between them, loose parts that drop out far away.
for (let i = 0, n = 0; n < 120 && i < 1800; i++) { const x = mix(-48, 60, hash(i, 531)), z = mix(9, 64, hash(i, 532)), d = sd(x, z); if (d < 1.9 || d > 10 + 5 * hash(i, 535) || Math.hypot((x - 1) / 10.6, (z - 18.4) / 8.8) < 1 || Math.abs(x - 3) < 2.4 && z > 24 || Math.abs(x - 1) < 6 && z < 14 || x < -9 && d < 7.6) continue; n++;
  const s = .45 + hash(i, 533) * .75, y = T(x, z) - .1, c = [0x4c4c4c, 0x5a5751, 0x434447][i % 3], ring = (k, h, m) => { const a = (k % 5) * 1.2566 + hash(i, 534) * 6, q = s * m * (.8 + hash(i, 540 + (k % 5)) * .45); return [x + Math.cos(a) * q * 1.15, y + h * s * (.8 + .4 * hash(i, 550 + (k % 5))), z + Math.sin(a) * q]; }, up = [x, y + s * 1.02, z]; let e = 0;
  const tri = (p, q, u, g) => { e += .004; addTri(b, off(p, e), off(q, e), off(u, e), jitter(b, dim(c, g), .1)); };
  for (let k = 0; k < 5; k++) { tri(ring(k + 1, .72, .78), ring(k, .72, .78), up, 1.15); tri(ring(k + 1, 0, 1), ring(k, 0, 1), ring(k, .72, .78), .85); tri(ring(k + 1, 0, 1), ring(k, .72, .78), ring(k + 1, .72, .78), .95); } }

// Stair down the west flank, a lookout half way and an apron on the shore.
const by = (o, k) => { const [x, z, nx, nz] = along(fallAt + o); return [x + nx * k, z + nz * k]; };
const way = [by(-73, 2.6), by(-60, 4.7), by(-53, 4.7), by(-42, 4.9), by(-31, 5), by(-20, 5.4), by(-15, 6)], O = 13.6, ys = [top(...by(-73, -2)) + .25, O, O, mix(O, 2.3, .34), mix(O, 2.3, .68), 2.3, 2.3], hw = 1.3;
const rs = (i, s) => { const a = way[Math.max(0, i - 1)], c = way[Math.min(way.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [way[i][0] - (c[1] - a[1]) / l * s * hw, way[i][1] + (c[0] - a[0]) / l * s * hw]; };
for (let i = 1; i < way.length; i++) { const y0 = ys[i - 1], y1 = ys[i], n = Math.max(1, Math.round(Math.abs(y0 - y1) / .3)), at = (s, t) => { const p = rs(i - 1, s), q = rs(i, s); return [mix(p[0], q[0], t), mix(p[1], q[1], t)]; };
  for (let k = 0; k < n; k++) { const y = n === 1 ? y0 : mix(y0, y1, (k + 1) / n), a = k / n, c = (k + 1) / n, v = (s, t, h) => { const p = at(s, t); return [p[0], h, p[1]]; }, col = jitter(b, 0x7d7970, .07);
    addQuad(b, v(1, a, y), v(1, c, y), v(-1, c, y), v(-1, a, y), col); if (n > 1) addQuad(b, v(1, c, y + (y1 - y0) / n), v(1, c, y), v(-1, c, y), v(-1, c, y + (y1 - y0) / n), shade(0x7d7970, .7));
  }
  for (let k = 0; k < 11; k++) { const y = t => mix(y0, y1, t) - .02, v = (t, h) => { const p = at(1, t); return [p[0], h, p[1]]; }, g = v(0, 0), lo = t => T(...at(1, t)) - .6; for (let m = 0; m < 2; m++) { const a = k / 11, c = (k + 1) / 11, h = (t, e) => mix(lo(t), y(t), e / 2); addQuad(b, v(a, h(a, m)), v(c, h(c, m)), v(c, h(c, m + 1)), v(a, h(a, m + 1)), jitter(b, 0x4f4d4a, .3)); } } }
{ const p = rs(6, 1), q = rs(6, -1); addQuad(b, [p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], ys[6], q[1]], [p[0], ys[6], p[1]], 0x5c5a56); }
const rl = (s, i0, i1) => way.slice(i0, i1 + 1).map((_, k) => { const p = rs(i0 + k, s * .92); return [p[0], ys[i0 + k], p[1]]; });
const railing = q => handrail(b, q, { hex: 0x6d6f6c, r: .045, step: 2.2, h: 1.1 }); railing(rl(1, 0, 1)); railing(rl(1, 2, 5));
// Lookout: a timber bay carried out from the landing.
const e0 = rs(1, 1), e1 = rs(2, 1), el = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]), en = [-(e1[1] - e0[1]) / el * 4.8, (e1[0] - e0[0]) / el * 4.8], bay = [e0, e1, [e1[0] + en[0], e1[1] + en[1]], [e0[0] + en[0], e0[1] + en[1]]], lerp2 = (p, q, t) => [mix(p[0], q[0], t), mix(p[1], q[1], t)];
for (let k = 0; k < 10; k++) { const c = [bay[0], bay[3]].map(p => p), v = (t, s) => { const p = lerp2(lerp2(bay[0], bay[1], s), lerp2(bay[3], bay[2], s), t); return [p[0], O + .04, p[1]]; }; addQuad(b, v((k + .95) / 10, 0), v((k + .95) / 10, 1), v(k / 10, 1), v(k / 10, 0), jitter(b, 0x7f6b54, .1)); }
{ const v = ([x, z], y) => [x, y, z]; for (const [p, q] of [[bay[3], bay[2]], [bay[2], bay[1]], [bay[0], bay[3]]]) addQuad(b, v(p, O - .5), v(q, O - .5), v(q, O + .04), v(p, O + .04), 0x5a4a3c); addQuad(b, v(bay[0], O - .5), v(bay[1], O - .5), v(bay[2], O - .5), v(bay[3], O - .5), 0x4a3d32); }
railing([bay[0], bay[3], bay[2], bay[1]].map(([x, z]) => [x, O + .04, z]));
for (const t of [.06, .5, .94]) { const p = lerp2(lerp2(bay[3], bay[2], t), lerp2(bay[0], bay[1], t), .14), y = T(...p) - .5; addBox(b, p[0] - .22, p[0] + .22, y, O - .4, p[1] - .22, p[1] + .22, 0x63605a); }
for (let i = 0; i < 16; i++) { const a = hash(i, 610) * 6.28, r = Math.sqrt(hash(i, 611)) * 5, [fx, fz] = by(-12, 8.5), x = fx + Math.cos(a) * r, z = fz + Math.sin(a) * r * .9; addBox(b, x - 1.15, x + 1.15, T(x, z) - .6, Math.max(T(x, z), 1.3) + .3 + hash(i, 612) * .3, z - .7, z + .7, jitter(b, 0x615f5a, .12)); }   // flat blocks to stand on
for (const [x, y, z] of [[...lerp2(bay[3], bay[1], .08), O + .04], [...lerp2(bay[2], bay[0], .08), O + .04], [...by(-74.5, -.6), ys[0] - .3]].map(([x, z, y]) => [x, y, z])) { addBox(b, x - .07, x + .07, y, y + .95, z - .07, z + .07, 0x4b4a48); addBox(b, x - .11, x + .11, y + .95, y + 1.12, z - .11, z + .11, 0xe4c287, GLOW); }
for (const [x, z] of [[-7, 17.5], [9.4, 18]]) addBox(b, x - .2, x + .2, POOL, POOL + .4, z - .15, z + .15, 0xcfd2be, GLOW);   // floodlights on the rocks
// Path and name stone at the stair head.
const path = [[-26, -27], [-29, -14], [-34, 2], [-40, 18], [-46, 34], [-50, 46], by(-73, .8)];
for (let i = 1; i < path.length; i++) for (let k = 0; k < 4; k++) { const e = t => lerp2(path[i - 1], path[i], t), v = (r, s) => [r[0] + s * 1.5, Math.max(top(...r), T(...r)) + .16, r[1]], p = e(k / 4), q = e((k + 1) / 4); addQuad(b, v(q, -1), v(q, 1), v(p, 1), v(p, -1), jitter(b, 0x7f7a70, .06)); }
{ const x = -30.5, z = 3.4, y = top(x, z), f = (u, v, d = 0) => [x - u, y + v, z - d]; addBox(b, x - 1.7, x + 1.7, y - 1, y + .3, z - .5, z + .5, 0x5d5b58); addBox(b, x - 1.45, x + 1.45, y + .25, y + 1.7, z - .26, z + .26, 0x6c6964); signText(b, f, '정방폭포', 0, .98, .56, { d: .265, hex: 0xe6e0d0 }); }

// Small wind-bent evergreen: bowed trunk, flat crowns and loose leaf cards.
const tree = (x, z, h, sp, lx, lz, k) => { const y = top(x, z) - .4, at = t => [x + lx * t * t, y + h * .8 * t, z + lz * t * t], hex = [0x3f5a34, 0x486339, 0x3a5432][Math.abs(k) % 3];
  for (let i = 0; i < 3; i++) addStrut(b, at(i / 3), at((i + 1) / 3 + .02), .19 - i * .045, 0x5b5147);
  for (let i = 0; i < 3; i++) { const a = i * 2.4 + k, c = at(i ? .82 : 1), q = [c[0] + Math.cos(a) * sp * .42 * (i > 0), c[1] + (i ? hash(k, i) * .5 - .2 : .3), c[2] + Math.sin(a) * sp * .42 * (i > 0)], s = sp * (.42 + hash(k, i + 9) * .1); if (i) addStrut(b, at(.62), q, .07, 0x5b5147);
    addBlob(b, { x: q[0], y: q[1], z: q[2], rx: s, ry: s * .5, rz: s, hex, jit: .2, sub: 0, seed: 70 + i * 7 + k });
    for (let m = 0; m < 26; m++) { const u = hash(m, k + i * 31) * 6.283, v = hash(m, k + i * 37) * 1.5 - .5, w = Math.sqrt(Math.max(0, 1 - v * v)), o = [q[0] + Math.cos(u) * w * s, q[1] + v * s * .52, q[2] + Math.sin(u) * w * s], g = .22 + hash(m, i) * .16, t = hash(m, i + 5) * 6.283; addTri(b, [o[0] - Math.cos(t) * g, o[1], o[2] - Math.sin(t) * g], [o[0] + Math.cos(t) * g, o[1] + g * .3, o[2] + Math.sin(t) * g], [o[0] - Math.sin(t) * g, o[1] + g * .8, o[2] + Math.cos(t) * g], shade(hex, .8 + hash(m, i + 8) * .8)); } } };
// Evergreen scrub and a few small trees leaning over the rim.
for (const [o, r, h, sp] of [[-13, 2.4, 5, 3], [12.5, 2.6, 5.2, 3.1], [22, 3, 4.6, 2.8], [-24, 3, 4.6, 2.8]]) { const [x, z, nx, nz] = along(fallAt + o); tree(x - nx * r, z - nz * r, h, sp, nx * 1.4, nz * 1.4, Math.round(o)); }
for (let i = 0, n = 0; n < 36 && i < 900; i++) { const x = mix(-58, 58, hash(i, 801)), z = mix(-10, 58, hash(i, 802)), d = sd(x, z); if (d > -1.2 || d < -19 || Math.abs(x - 1) < 5.5 && d > -13 || path.some(p => Math.hypot(x - p[0], z - p[1]) < 5)) continue; if (d < -9 && hash(i, 805) > .5 || top(x, z) < T(x, z)) continue; n++; const s = n % 2 ? 1 + hash(i, 803) * 1.2 : .3; addBlob(b, { x, y: top(x, z) + s * .15, z, rx: s * 1.3, ry: s * .85, rz: s * 1.15, hex: [0x42542f, 0x4b5b36, 0x394a2b, 0x565a37][i % 4], jit: .2, sub: 0, seed: 40 + i }); }
if (process.env.TERRAIN) for (let x = -70; x < 85; x += 5) for (let z = -40; z < 75; z += 5) addQuad(b, [x, T(x, z + 5), z + 5], [x + 5, T(x + 5, z + 5), z + 5], [x + 5, T(x + 5, z), z], [x, T(x, z), z], 0x6f7350);
addBox(b, -9, -8, -.2, .4, 0, 1, 0x4b4a48);   // foundation: the datum lies in the ground
// COLL=file writes the collision boxes of the plateau, the cliff edge, the stair and the lookout for scripts/patches/honam-overrides.json.
if (process.env.COLL) {
  const { writeFileSync } = await import('node:fs'), r2 = v => Math.round(v * 100) / 100, C = [];
  for (let z = -30; z < 58; z += 4) for (let x = -66, run = null; x <= 70; x += 4) {
    const h = top(x + 2, z + 2), on = x < 70 && sd(x + 2, z + 2) < -5.5 && sd(x, z + 4) < -4 && sd(x + 4, z + 4) < -4 && h > T(x + 2, z + 2) + .25;
    if (run && (!on || Math.abs(run[4] - h) > .45)) { C.push(run.map(r2)); run = null; }
    if (on) run ? (run[1] = x + 4) : run = [x, x + 4, z, z + 4, h];
  }
  const quad = (P, h) => C.push({ pts: P.map(p => p.map(r2)), h: r2(h) });
  for (let s = 0; s < LEN - 1; s += LEN / 18) { const a = along(s), c = along(s + LEN / 18), e = ([x, z, nx, nz], k) => [x + nx * k, z + nz * k]; quad([e(a, .6), e(c, .6), e(c, -6.5), e(a, -6.5)], top(...e(along(s + LEN / 36), -2))); }
  for (let i = 1; i < way.length; i++) { const l = Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]), n = Math.abs(ys[i] - ys[i - 1]) < .1 ? 1 : Math.ceil(l / 1.1), at = (s, t) => lerp2(rs(i - 1, s), rs(i, s), t); for (let k = 0; k < n; k++) quad([at(1, k / n), at(1, (k + 1) / n), at(-1, (k + 1) / n), at(-1, k / n)], mix(ys[i - 1], ys[i], n < 2 ? 0 : (k + 1) / n)); }
  quad(bay, O + .04);
  writeFileSync(process.env.COLL, JSON.stringify(C));
}
await finishModel(b, id, { fine: .62, quantum: .004 });
