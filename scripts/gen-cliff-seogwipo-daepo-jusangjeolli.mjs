// Daepo columnar-jointed basalt coast, Seogwipo. Published: cliffs of 30 to
// 40 m, single columns up to about 20 m, mostly four to six sided, seen from a
// wooden walkway and deck on the cliff top. The game terrain is a soft slope
// here and cannot be cut, so the plateau is carried out level from the high
// ground and breaks off at the shore. The cove plan, column width, deck plan
// and planting are estimated.
import { BOTH, GLOW, addBox, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(443, [.7, .6, .4]), id = 'cliff-seogwipo-daepo-jusangjeolli', E0 = 6.5;   // y = 0 is 6.5 m above sea level
// Ground heights in metres, x -60..60 and z -50..70, every 10 m (AWS Terrain Tiles).
const DEM = [[21.7, 22.3, 23.3, 24, 24.5, 24.8, 25.1, 25.4, 25.5, 26, 26.5, 26.8, 26.6], [20.3, 20.9, 21.9, 22.6, 23, 23.2, 23.6, 24, 24.4, 25, 25.8, 26.4, 26.2], [18.2, 18.9, 19.6, 20.2, 20.6, 20.9, 21.3, 21.9, 22.6, 23.5, 24.7, 25.5, 25.6], [15.9, 16.4, 16.8, 17.4, 17.9, 18.3, 18.8, 19.6, 20.7, 21.9, 23.1, 24.2, 24.5], [13.7, 14, 14.2, 14.6, 15.1, 15.6, 16.3, 17.3, 18.6, 20.1, 21.5, 22.6, 23.3], [12, 12.1, 12.1, 12.3, 12.5, 12.9, 13.7, 15, 16.7, 18.4, 20, 21.2, 22], [10.8, 10.8, 10.8, 10.7, 10.5, 10.8, 11.6, 12.9, 14.8, 16.7, 18.4, 19.7, 20.5], [10.1, 10, 9.9, 9.5, 9.1, 9.3, 9.9, 11.2, 13.1, 15, 16.6, 18, 18.8], [9.4, 9.3, 8.9, 8.3, 7.9, 8, 8.6, 9.8, 11.6, 13.3, 14.9, 16.4, 17.1], [8.8, 8.6, 8.1, 7.6, 7.2, 7.3, 7.8, 8.9, 10.4, 11.8, 13.4, 14.8, 15.3], [8.2, 8.2, 8, 7.5, 7.1, 7.2, 7.7, 8.5, 9.4, 10.5, 11.9, 13, 13.4], [7.8, 8.1, 8.2, 7.9, 7.5, 7.6, 7.8, 8.2, 8.7, 9.3, 10.1, 10.9, 11.3], [7.7, 8.2, 8.6, 8.4, 8.1, 8, 8, 8, 8, 8.2, 8.5, 9, 9.4]];
const cl = (v, a, c) => Math.min(c, Math.max(a, v)), mix = (a, c, t) => a + (c - a) * t, ss = (a, c, v) => { const t = cl((v - a) / (c - a), 0, 1); return t * t * (3 - 2 * t); };
const T = (x, z) => { const u = cl(x / 10 + 6, 0, 11.999), v = cl(z / 10 + 5, 0, 11.999), i = u | 0, j = v | 0, D = (m, n) => DEM[n][m]; return mix(mix(D(i, j), D(i + 1, j), u - i), mix(D(i, j + 1), D(i + 1, j + 1), u - i), v - j) - E0; };
const hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = ss(0, 1, x - i), v = ss(0, 1, z - j); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };

// Cliff edge from west to east: a cove, then a spur that carries the deck.
const edge = [[-70, 20], [-58, 27], [-49, 33], [-40, 30], [-31, 23], [-20, 20], [-8, 21], [3, 26], [10, 35], [16, 44], [24, 50], [33, 50], [41, 44], [47, 34], [51, 20]];
const sd = (x, z) => { let m = 1e9, s = 1; for (let i = 1; i < edge.length; i++) { const [ax, az] = edge[i - 1], [cx, cz] = edge[i], dx = cx - ax, dz = cz - az, t = cl(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < m - 1e-6) { m = d; s = dx * (z - az) - dz * (x - ax) > 0 ? 1 : -1; } } return m * s; };
const S = (x, z) => 24.6 - E0 - 2.2 * ss(24, 54, z) * ss(0, 24, x) + .35 * Math.sin(x * .13 + z * .09);
const hold = (x, z) => ss(-63, -50, x) * (1 - ss(50, 60, x)) * ss(-50, -36, z);
const top = (x, z) => { const t = T(x, z) - .4; return Math.max(t, t + (S(x, z) - t) * hold(x, z)); };

// Columns: an uneven six-sided tiling. Every cell only draws the faces that
// stand above its neighbours, so the cliff reads as packed prisms with steps.
const W = 1.56, RZ = W * Math.sqrt(3) / 2, cells = new Map();
const cen = (i, j) => [(i + (j & 1 ? .5 : 0)) * W, j * RZ];
for (let j = -4; j < 48; j++) for (let i = -44; i < 38; i++) {
  const [x, z] = cen(i, j), d = sd(x, z); if (d < -3.2 || x < -61 || x > 54) continue;
  const foot = T(x, z), H = top(x, z), full = H - foot; if (full < .8) continue;
  const reach = 4 + 7 * noise(x * .11 + 7, z * .11) + 2 * Math.exp(-(((x + 25) / 14) ** 2)); if (d > reach) continue;
  const t = d / reach, clump = noise(x * .34, z * .34 + 31), own = hash(i, j);
  let k = d < 0 ? 1 : t < .3 ? .95 - clump * .07 : t < .52 ? .55 + (clump - .5) * .7 : mix(.3, .04, (t - .52) / .48) + (clump - .5) * .22;
  k = cl(k, .03, 1); if (d > 0) k = Math.round(k * 9) / 9;
  const h = foot + full * k + (own - .5) * (d < 0 ? .3 : .55);
  if (h < foot + .25) continue;
  cells.set(i + ',' + j, { i, j, x, z, d, h, foot, rim: d < .2, low: d > .2 && k < .8 || d < -1.35 });
}
const near = (i, j) => j & 1 ? [[i + 1, j], [i + 1, j + 1], [i, j + 1], [i - 1, j], [i, j - 1], [i + 1, j - 1]] : [[i + 1, j], [i, j + 1], [i - 1, j + 1], [i - 1, j], [i - 1, j - 1], [i, j - 1]];
const corner = (x, z, k) => { const a = (k - .5) * Math.PI / 3, r = W / Math.sqrt(3), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, q = Math.round(px * 20), w = Math.round(pz * 20); return [px + (hash(Math.round(q / 4), Math.round(w / 4)) - .5) * .5, pz + (hash(Math.round(w / 4), Math.round(q / 4) + 9) - .5) * .5]; };
const ROCK = [0x525252, 0x494a4b, 0x5a5958, 0x605e5a, 0x4d4d4e];
for (const c of cells.values()) {
  const P = Array.from({ length: 6 }, (_, k) => corner(c.x, c.z, k)), tone = ROCK[Math.floor(hash(c.i, c.j + 50) * 5)], tilt = (hash(c.i + 3, c.j) - .5) * .5;
  const y = (p) => c.h + (p[0] - c.x) * tilt * .3, V = P.map(p => [p[0], y(p), p[1]]);
  const turf = c.rim ? (hash(c.i, c.j + 70) > .2 ? [0x5a5b39, 0x55573a, 0x625f42][c.i & 1 ? 0 : c.j % 3 ? 1 : 2] : 0x57524a) : shade(tone, c.h < c.foot + 3 ? .8 : 1.22), cap = Array.isArray(turf) ? turf : jitter(b, turf, .12);
  const up = c.low ? .007 : 0, lift = v => [v[0], v[1] + up, v[2]];   // steps in the sea are loose parts, left out past 420 m
  addQuad(b, V[0], V[5], V[4], V[3], cap); addQuad(b, lift(V[0]), lift(V[3]), V[2], V[1], cap);
  near(c.i, c.j).forEach((n, k) => {
    const o = cells.get(n.join()), lo = o ? (o.low && !c.low && o.d > 0 ? Math.min(o.h, o.foot) : o.h) : c.d < -1.5 ? c.h : Math.max(0, c.foot - .7); if (o && o.h > c.h - .06 || lo > c.h - .06) return;
    const e0 = c.low ? .005 + k * .003 : 0, out = v => [v[0] + (c.x - v[0]) * e0, v[1] + (c.z - v[1]) * e0], p = out(P[k]), q = out(P[(k + 1) % 6]), face = (a, e, col) => { const v = [[q[0], a, q[1]], [p[0], a, p[1]], [p[0], Math.min(e, y(p)), p[1]], [q[0], Math.min(e, y(q)), q[1]]];
      if (!c.low) return addQuad(b, ...v, col); addTri(b, v[0], v[1], v[2], col); addTri(b, [v[0][0], v[0][1] + .007, v[0][2]], [v[2][0], v[2][1] - .007, v[2][2]], v[3], col); };
    // Clinker under the turf, dry stone, and the wet dark band of the waves.
    const cuts = [lo - .12]; if (lo < c.foot + 2.2 && c.h > c.foot + 3.6) cuts.push(c.foot + 2.2 + hash(c.i, 5) * .8); const mid = c.rim ? c.h - 1.9 - hash(c.i, c.j + 8) * .9 : 0; if (c.rim && mid > cuts.at(-1) + 5 && hash(c.i, c.j + 33) > .75) cuts.push(mix(cuts.at(-1), mid, .35 + hash(c.i, c.j + 21) * .3)); if (c.rim && mid > cuts.at(-1) + .3) cuts.push(mid);
    const flat = .9 + .2 * hash(c.i * 7 + k, c.j);
    cuts.forEach((a, m) => { const e = cuts[m + 1] ?? c.h + 1; face(a, e, shade(c.rim && m === cuts.length - 1 ? 0x57514a : tone, flat * (a < c.foot + 1 && e < c.foot + 4 ? .62 : m % 2 ? 1.14 : .98))); });
  });
}
// Plateau: turf over the lava, sloping back into the real ground.
const G = 5, node = (i, j) => { let x = -65 + i * G, z = -50 + j * G; for (let n = 0, d; n < 6 && (d = sd(x, z)) > -1.1; n++) { const e = .05, gx = (sd(x + e, z) - d) / e, gz = (sd(x, z + e) - d) / e; x -= gx * (d + 1.2); z -= gz * (d + 1.2); } return [x, top(x, z) - (sd(x, z) > -3 ? .25 : 0), z]; };
for (let i = 0; i < 25; i++) for (let j = 0; j < 21; j++) {
  const q = [node(i, j + 1), node(i + 1, j + 1), node(i + 1, j), node(i, j)]; if ([[0, 0], [1, 0], [0, 1], [1, 1]].every(([m, n]) => sd(-65 + (i + m) * G, -50 + (j + n) * G) > -1.1) || q.some(p => sd(p[0], p[2]) > -.9)) continue;
  if (q.every(p => p[1] < T(p[0], p[2]) + .02)) continue;
  addQuad(b, ...q, jitter(b, [0x5b5b3b, 0x5f5e3e, 0x625f40, 0x595a3a][Math.floor(noise(i * .3, j * .3) * 3.99)], .035));
}

// Timber walk along the edge with two bays and a deck over the cove.
const wood = [0x7a6650, 0x86705a, 0x6f5d49], D = (x, z) => top(x, z) + .42;
const walk = [[-44, 4], [-34, 10], [-22, 9], [-8, 10], [4, 14], [14, 22], [21, 31], [24, 38]], half = 1.6;
const dirs = walk.map((p, i) => { const a = walk[Math.max(0, i - 1)], c = walk[Math.min(walk.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [(c[0] - a[0]) / l, (c[1] - a[1]) / l]; });
const rail = [[], []];
for (let i = 0; i < walk.length; i++) for (const s of [0, 1]) { const k = s ? half : -half, x = walk[i][0] - dirs[i][1] * k, z = walk[i][1] + dirs[i][0] * k; rail[s].push([x, D(...walk[i]), z]); }
for (let i = 1; i < walk.length; i++) { const L = Math.hypot(walk[i][0] - walk[i - 1][0], walk[i][1] - walk[i - 1][1]), n = Math.round(L / .62);
  const at = (s, t) => rail[s][i - 1].map((v, e) => mix(v, rail[s][i][e], t));
  for (let k = 0; k < n; k++) addQuad(b, at(1, k / n), at(1, (k + .94) / n), at(0, (k + .94) / n), at(0, k / n), jitter(b, wood[k % 3], .08));
  for (const s of [0, 1]) { const p = at(s, 0), q = at(s, 1), dn = v => [v[0], v[1] - .62, v[2]]; addQuad(b, ...(s ? [dn(p), dn(q), q, p] : [dn(q), dn(p), p, q]), 0x54453a); } }
const railing = pts => handrail(b, pts, { hex: 0x5b4937, r: .05, step: 2.2, h: 1.15 });
const gate = t => rail[0][3].map((v, e) => mix(v, rail[0][4][e], t));   // rail[0] is the landward side, open where the path arrives
railing([...rail[0].slice(0, 4), gate(.2)]); railing([gate(.6), ...rail[0].slice(4, 7)]); railing(rail[1].slice(0, 6));
// The deck at the end of the walk.
const dy = D(24, 40), K = [16.5, 33, 34, 45.5];
for (let z = K[2]; z < K[3] - .1; z += .5) addBox(b, K[0], K[1], dy - .02, dy + .04, z, z + .47, wood[Math.round(z * 2) % 3]);
addBox(b, K[0] + .1, K[1] - .1, dy - .34, dy - .02, K[2] + .1, K[3] - .1, 0x4f4136);
for (const x of [16.9, 22, 27.3, 32.6]) for (const z of [34.4, 39.6, 45.1]) addBox(b, x - .14, x + .14, dy - 3.2, dy - .3, z - .14, z + .14, 0x5a4a3c);
railing([[27, dy, K[2]], [K[1], dy, K[2]], [K[1], dy, K[3]], [K[0], dy, K[3]], [K[0], dy, K[2] + .2]]);
for (const x of [20, 24.8, 29.6]) { addStrut(b, [x, dy, 44.6], [x, dy + 1.25, 44.6], .05, 0x4f5557); addBox(b, x - .2, x + .2, dy + 1.25, dy + 1.5, 44.35, 44.95, 0x5e7078); }   // pay binoculars
for (const [x, z] of [[22, 37], [29, 37]]) { addBox(b, x - .9, x + .9, dy + .42, dy + .5, z - .22, z + .22, 0x8b745a); for (const s of BOTH) addBox(b, x + s * .7 - .07, x + s * .7 + .07, dy, dy + .42, z - .18, z + .18, 0x4d4c4a); }
// Approach path from the north, and the name stone where it meets the walk.
const path = [[-4, -46], [-3, -32], [-4, -18], [-3, -5], [-2, 9]];
for (let i = 1; i < path.length; i++) for (let k = 0; k < 4; k++) { const e = t => [mix(path[i - 1][0], path[i][0], t), mix(path[i - 1][1], path[i][1], t)], p = e(k / 4), q = e((k + 1) / 4), v = (r, s) => [r[0] + s * 1.7, Math.max(top(...r), T(...r)) + .12, r[1]]; addQuad(b, v(q, -1), v(q, 1), v(p, 1), v(p, -1), jitter(b, 0x7f7a70, .07)); }
{ const x = 3.4, z = 6.4, y = top(x, z), c = Math.cos(-.0), f = (u, v, d = 0) => [x - u, y + v, z - d * c];   // reads from the path, on the way in
  addBox(b, x - 2.3, x + 2.3, y - 1, y + .35, z - .55, z + .55, 0x5d5b58);
  addBox(b, x - 2, x + 2, y + .3, y + 1.75, z - .28, z + .28, 0x6c6964);
  signText(b, f, '대포주상절리대', 0, 1.03, .5, { d: .285, hex: 0xe6e0d0, bucket: 0, gap: .06 }); }
for (const [x, z] of [[-30, 6.6], [-15, 6.4], [9, 13.4], [17.4, 34.6], [32.4, 34.6]]) { const y = z > 34 ? dy : D(x, z) - .4; addBox(b, x - .07, x + .07, y, y + .95, z - .07, z + .07, 0x4b4a48); addBox(b, x - .1, x + .1, y + .95, y + 1.1, z - .1, z + .1, 0xe4c287, GLOW); }

// Wind-pruned scrub on the plateau and its flanks.
for (let n = 0, i = 0; n < 66 && i < 900; i++) { const x = mix(-61, 57, hash(i, 801)), z = mix(-40, 46, hash(i, 802)), d = sd(x, z); if (d > -1.6) continue; if (walk.some(([a, c], m) => m && (() => { const [p, q] = walk[m - 1], dx = a - p, dz = c - q, t = cl(((x - p) * dx + (z - q) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - p - dx * t, z - q - dz * t) < 2.9; })()) || Math.abs(x + 3) < 3.6 || (x > 0 && x < 7 && z > 3 && z < 9) || (x > K[0] - 1.5 && x < K[1] + 1.5 && z > K[2] - 1.5)) continue;
  const flank = x < -47 || x > 47; if (!flank && d < -14 && hash(i, 803) > .35) continue; if (top(x, z) < T(x, z) - .1) continue; n++; const s = n % 5 ? .24 + hash(i, 804) * .09 : .8 + hash(i, 804) * (flank ? 1 : .5);
  addBlob(b, { x, y: top(x, z) + s * .02, z, rx: s * 1.35, ry: s * .72, rz: s * 1.15, hex: [0x424f2f, 0x4b5836, 0x5a5a38, 0x3b4a2f][i % 4], jit: .2, sub: 0, seed: 40 + i }); }
// Wet lava shelf between the outer columns and the mapped water.
for (let i = 0; i < 22; i++) for (let j = 0; j < 11; j++) { const v = (m, n) => { const x = -62 + m * 3.6 + hash(m, n) * 1.6, z = 24 + n * 3.4 + hash(n, m + 40) * 1.6; return [x, T(x, z) + .1 + hash(m, n + 60) * .22, z]; }, q = [v(i, j + 1), v(i + 1, j + 1), v(i + 1, j), v(i, j)], d = sd(q[0][0], q[0][2]);
  if (d < 2 || d > 5 + 11 * noise(i * .45, j * .45 + 9) || q[0][1] + E0 < 7.75) continue; addQuad(b, ...q, jitter(b, [0x414443, 0x4a4c49, 0x383c3d][Math.floor(hash(i, j + 90) * 3)], .08)); }
// Surf where the outer columns meet the sea.
for (const c of cells.values()) near(c.i, c.j).forEach((n, k) => { if (cells.has(n.join()) || c.d < 2 || T(c.x, c.z) > 10.4 - E0 || hash(c.i * 3 + k, c.j) > .5) return; const [x, z] = cen(...n), r = .8 + hash(c.i, c.j + k) * 1.1, v = m => { const a = m * Math.PI / 3 + hash(c.i, k), q = r * (.7 + hash(c.i + m, c.j) * .7), px = x + Math.cos(a) * q * 1.3, pz = z + Math.sin(a) * q; return [px, T(px, pz) + .16, pz]; }; addQuad(b, v(0), v(5), v(4), v(3), 0x9fb0b2); addQuad(b, v(0), v(3), v(2), v(1), 0xb3bfbf); });
addBox(b, -30, -29, 0, .5, 26, 27, 0x4b4a48);   // foundation: the datum lies in the ground
await finishModel(b, id, { fine: 1, quantum: .002 });
