// Cheonjeyeon second fall on the Jungmun stream, Seogwipo. Published: about 30 m
// high, always running, a steep narrow cascade into a round pool under evergreen
// forest. It stands where the aerial picture shows the white water, with the gravel
// bar south of the pool. y = 0 is the pool. scripts/bake-river-ground.py keeps the
// stream above the fall on its upper level; the elevation grid leaves 18 m between
// the two waters, so the fall is lower than the real one. Cliff plan, planting and
// the lookout on the east bank are estimated. Made after the Cheonjiyeon generator.
import { BOTH, GLOW, addBox, addQuad, addTri, finishModel, handrail, jitter, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { LAVA, oldTree } from './lib/jeju-kit.mjs';

const b = startModel(527, [.7, .62, .42]), id = 'waterfall-seogwipo-cheonjeyeon', g = 0, LIP = 17.9;
const mix = (a, c, t) => a + (c - a) * t, ease = (a, c, t) => { t = Math.min(1, Math.max(0, (t - a) / (c - a))); return t * t * (3 - 2 * t); };
const hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v) - .5; };
// Ground after the cut in metres over the pool, x -46..54 and z -57..83 from the foot of the fall, every 10 m.
const CUT = [[47.9, 42.1, 35.3, 28.8, 23.5, 17.9, 17.9, 17.9, 17.9, 17.9, 23.2], [45.2, 39.4, 32.6, 25.8, 27.2, 17.9, 17.9, 17.9, 17.9, 21.2, 23.7], [42.1, 36, 29, 22.5, 17.9, 17.9, 17.9, 17.9, 17.9, 21.7, 24.7], [39.5, 33.5, 26.8, 20.6, 17.9, 17.9, 17.9, 17.9, 19.1, 21.9, 25.4], [37.8, 32, 25.7, 19.8, 17.9, 17.9, 17.9, 18.7, 18.7, 21.7, 25.4], [37.8, 32, 26, 20.4, 0, 0, 0, 18.7, 18.7, 20.9, 24.3], [38.9, 33.7, 28.3, 23, 0, 0, 0, 12.6, 15.7, 19.7, 22.9], [41.2, 36.8, 32.1, 27.2, 0, 0, 0, 11.6, 14.2, 18.1, 21], [44.2, 40.7, 36.6, 0, 0, 0, 0, 11.4, 13, 16.4, 18.5], [47.2, 44.4, 40.8, 0, 0, 0, 0, 12, 12.4, 14.8, 16], [49.6, 47.6, 44.2, -0.1, -0.1, -0.1, -0.1, -0.1, -0.1, 13.6, 14], [50.9, 49.3, 46, 43.8, -0.2, -0.2, -0.2, -0.2, -0.2, -0.2, 12.5], [51.2, 49.7, 46.2, 41.1, -0.3, -0.3, -0.3, -0.3, -0.3, -0.3, -0.3], [50.3, 48.1, 44.3, 39.2, 33, 26.5, -0.6, 0.5, 0.2, -0.2, -0.6], [48.7, 46, 41.9, 36.8, 30.9, 25.1, 19.8, 15.6, -0.2, -1.2, -1.6]];
const world = (x, z) => [x, z + 11];
const T1 = (x, z) => { const [p, q] = world(x, z), u = Math.min(9.999, Math.max(0, (p + 46) / 10)), v = Math.min(13.999, Math.max(0, (q + 57) / 10)), i = u | 0, j = v | 0, D = (m, n) => CUT[n][m]; return mix(mix(D(i, j), D(i + 1, j), u - i), mix(D(i, j + 1), D(i + 1, j + 1), u - i), v - j); };
// Horseshoe wall: a = 0 behind the fall, +-2 at the open front corners.
const N = 88, CZ = -1.5, ang = i => mix(-1.95, 1.95, i / N);
const side = a => ease(.5, 1.95, Math.abs(a)), R = a => 11.2 + 1.3 * side(a) + Math.sin(a * 5 + 1) * .35;
const top = a => g + mix(LIP + .9, 6, side(a) ** 1.15) + Math.sin(a * 9 + 2) * .5 * Math.min(1, Math.abs(a)) + 2.2 * ease(.52, .68, Math.abs(a)) * (1 - side(a)) - .5 * (1 - ease(.5, .6, Math.abs(a)));
const at = (a, r, y) => [Math.sin(a) * r, y, CZ - Math.cos(a) * r];
const M = 12, wall = (i, j) => {
  const a = ang(i), t = j / M, h = top(a) - g, col = Math.floor(i / 2);
  const step = (hash(col, 3) * .7 + hash(col, Math.floor(j / 4) + 9) * .9 + hash(i, j) * .3) * (j === M ? .4 : 1);
  return at(a, R(a) + step + t * 1.3 - 4 * Math.exp(-((a / .3) ** 2)) * (1 - t) ** .8 - (t > .8 ? .5 : 0), g - (j ? .1 : 2.2) + h * t + (j % 4 === 0 && j && j < M ? hash(col, j) * .8 : 0));
};
for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
  const wet = Math.abs(ang(i)) < .75, moss = hash(i, j + 60) > (j > 9 ? .12 : .34);
  addQuad(b, wall(i, j), wall(i + 1, j), wall(i + 1, j + 1), wall(i, j + 1), jitter(b, moss ? 0x56643c : wet ? (j % 4 ? 0x4a4a48 : 0x3e3f3e) : j % 4 ? 0x66635d : 0x575550, .2));
}
// Wooded ground from the rim back to the real plateau.
const L = 9, out = a => mix(13.5, 6, ease(.9, 1.9, Math.abs(a))), back = (a, t) => { const q = at(a, R(a) + 1 + out(a) * t, 0), e = at(a, R(a) + 1 + out(a), 0); return [q[0], Math.max(T1(q[0], q[2]) + .12, mix(top(a), T1(e[0], e[2]), t * t * (3 - 2 * t))), q[2]]; };
const slope = (i, j) => { const a = ang(i), t = j / L; if (!j) return wall(i, M); const p = back(a, t); return [p[0], j === L ? T1(p[0], p[2]) - .5 : p[1] + hash(i, j + 90) * .35, p[2]]; };
for (let i = 0; i < N; i += 2) for (let j = 0; j < L; j++)
  addQuad(b, slope(i + 2, j), slope(i, j), slope(i, j + 1), slope(i + 2, j + 1), jitter(b, hash(i, j + 130) > .34 ? 0x605e58 : [0x47572f, 0x3f5130, 0x52603a][(i / 2 + j) % 3], .16));
for (const i of [0, N]) for (let j = 0; j < M; j++) { const p = wall(i, j), q = wall(i, j + 1), c = at(ang(i), R(ang(i)) + 3.4, g + (p[1] - g) * .2); addTri(b, ...(i ? [p, c, q] : [c, p, q]), jitter(b, 0x5a5a4c, .12)); } // horn ends
for (const i of [0, N]) { const p = at(ang(i), R(ang(i)) - .4, 0), c = at(ang(i), R(ang(i)) + 6, 0), t = g + 1.2; for (const o of [0, 1]) { const q = [[p[0], -3.4, p[2]], [c[0], -3.4, c[2]], [c[0], t - 1.6, c[2]], [p[0], t, p[2]]]; if (o) q.reverse(); addQuad(b, ...q, 0x55534e); } }
for (const i of [0, N]) for (let j = 0; j < L; j++) for (let k = 0; k < 4; k++) { const v = (m, h) => { const p = slope(i, m), lo = Math.min(p[1], T1(p[0], p[2])) - 1.2, o = h % 4 && m % L ? hash(m + i, h + 50) * 1.1 : 0; return [p[0] + o * .4, mix(lo, p[1], h / 4), p[2] + o]; }, f = [v(j, k), v(j + 1, k), v(j + 1, k + 1), v(j, k + 1)]; addQuad(b, ...(i ? f : f.reverse()), jitter(b, hash(j, k + 70) > .1 ? 0x43503a : [0x4d4b45, 0x3f3e3a][(j + k) % 2], .16)); }   // closed ends, so the bank does not hang over the water
const surface = (a, t) => back(a, t);

// The fall: a broad sheet of strands, brighter where it breaks on ledges.
const K = 13, J = 14, W = 2.6, lip = g + LIP;
const sheet = (i, j, d = 0) => { const u = mix(-W, W, i / K), t = j / J, z = CZ - Math.sqrt(Math.max(1, 11 ** 2 - u * u));
  return [u * (.75 + .5 * t) + hash(i, j) * .16, mix(lip + (j ? 0 : .35), g + .15, t) + (j && j < J ? hash(i, j + 40) * .5 : 0), z - .4 + 1.1 * Math.sqrt(t) + 4 * (1 - (1 - t) ** .8) + .35 * Math.sin(t * 19) * t + hash(i, 5) * .5 + d]; };
for (let i = 0; i < K; i++) {
  const gap = hash(i, 71) > .32, short = gap ? 3 + Math.floor((hash(i, 72) + .5) * 5) : J;   // rock shows between strands
  for (let j = 0; j < short; j++) { const c = [0xaab9be, 0xbdc7c9, 0x9aabb1, 0xc6cccc][Math.floor((hash(i, Math.floor((j + i) / 4) + 150) + .5) * 3.99)]; addQuad(b, sheet(i, j + 1), sheet(i + 1, j + 1), sheet(i + 1, j), sheet(i, j), shade(c, j > J - 3 ? 1.08 : .92 + .1 * hash(i, 8))); }
}
for (const [a, w, y] of [[-.74, .35, .84], [-.86, .2, .7], [.72, .28, .8]]) for (let j = 0; j < 8; j++) { // side trickles
  const p = k => { const q = at(a + hash(j + k, a * 9) * .012, R(a) - .65, mix(g + .1, g + (top(a) - g) * y, 1 - (j + k) / 8)); return q; }, c = p(0), d = p(1), s = [Math.cos(a) * w / 2, Math.sin(a) * w / 2];
  addQuad(b, [d[0] - s[0], d[1], d[2] - s[1]], [d[0] + s[0], d[1], d[2] + s[1]], [c[0] + s[0], c[1], c[2] + s[1]], [c[0] - s[0], c[1], c[2] - s[1]], j % 2 ? 0xb4c1c5 : 0xa1b1b6);
}
// Stream above the lip.
for (let k = 0; k < 7; k++) { const e = (m, u) => { const z = CZ - 10.2 - m * 2.3, x = u * (2.9 + m * .2); return [x, Math.max(lip + .2, back(Math.atan2(x, CZ - z), Math.min(1, Math.max(0, (Math.hypot(x, z - CZ) - 12.2) / 13.5)))[1] + .3), z]; }; for (const [u, v] of [[-1, 0], [0, 1]]) addQuad(b, e(k, u), e(k, v), e(k + 1, v), e(k + 1, u), jitter(b, k ? 0x4c6263 : 0x7f9698, .1)); }

// Foam and fallen rocks at the foot; the pool is the game's own water.
for (let i = 0; i < 26; i++) { const x = mix(-3.6, 3.6, i / 25), s = .4 + b.rng() * .55; addBlob(b, { x, y: g + .12, z: CZ - 5.4 + Math.abs(x) * .16 + b.rng() * 1.3, rx: s * 1.3, ry: s * .5, rz: s, hex: 0xb9c4c6, jit: .2, sub: 0, seed: 900 + i }); }
const rock = (x, z, s, y = g) => addBlob(b, { x, y: y + s * .25, z, rx: s, ry: s * .66, rz: s * .85, hex: 0x5a5854, jit: .22, sub: 0, seed: Math.round(x * 71 + z * 31) + 500 });
for (const [x, z, s] of [[-7.6, -8.6, 1.5], [-9.4, -6.2, 1.2], [-10.6, -3.6, 1], [7.8, -8.4, 1.4], [9.6, -5.6, 1.6], [10.8, -2.6, 1], [-5.6, -9.4, .9], [5.4, -9.2, .8], [-10.4, .2, .8], [10.2, .6, .7], [-4.4, -5.4, 1.1], [4.6, -5.8, 1.2]]) rock(x, z, s);
// Gravel and boulder bar that holds the pool on its south side; the stream leaves at the east end.
for (let i = 0; i < 46; i++) { const x = mix(-15, 13, hash(i, 61) + .5), z = 27 + (hash(i, 62) + .5) * 8 - x * .1, s = .7 + (hash(i, 63) + .5) ** 2 * 1.7; addBlob(b, { x, y: -.1 + s * .08, z, rx: s * 1.4, ry: s * .5, rz: s * 1.1, hex: [0x6f665b, 0x5d5751, 0x7b7061, 0x50504c][i % 4], jit: .2, sub: 0, seed: 700 + i }); }

// Timber lookout on the east bank: posts down to the slope, slats, rail, bench, board.
const T = 12.2, X0 = 17, X1 = 25, Z0 = 10, Z1 = 17;
addBox(b, X0, X1, T - .3, T - .05, Z0, Z1, 0x4f4136);
for (let x = X0; x < X1 - .1; x += .4) addQuad(b, [x + .015, T, Z1], [x + .385, T, Z1], [x + .385, T, Z0], [x + .015, T, Z0], [0x86704f, 0x7c6748, 0x8d7655][Math.round(x * 10) % 3]);
for (const x of [X0 + .3, 20.8]) for (const z of [Z0 + .3, (Z0 + Z1) / 2, Z1 - .3]) addBox(b, x - .13, x + .13, T1(x, z) - .8, T - .3, z - .13, z + .13, 0x5a4a3c);
handrail(b, [[X1 - .3, T, Z0 + .1], [X0 + .1, T, Z0 + .1], [X0 + .1, T, Z1 - .1], [X1 - .3, T, Z1 - .1]], { hex: 0x5c4a36, r: .045, step: 1.9 });
for (const z of [11.8, 15.2]) { addBox(b, 21.2, 21.7, T + .4, T + .48, z - .95, z + .95, 0x8a7150); for (const s of BOTH) addBox(b, 21.25, 21.65, T, T + .4, z + s * .7 - .1, z + s * .7 + .1, LAVA); }
addBox(b, 24.5, 24.7, T + .85, T + 1.95, 12.6, 14.4, 0x5f4d3a); for (const s of BOTH) addBox(b, 24.53, 24.67, T, T + .85, 13.5 + s * .7 - .07, 13.5 + s * .7 + .07, 0x5f4d3a);
signText(b, wallFrame('left', -24.5), '천제연폭포', 13.5, T + 1.28, .3, { d: .02, hex: 0xe8e1d0, w: .12 });
for (const z of [10.7, 16.3]) { addBox(b, 24.6, 24.76, T, T + 1.05, z - .08, z + .08, 0x4d4c4a); addBox(b, 24.58, 24.78, T + 1.05, T + 1.22, z - .1, z + .1, 0xe6c288, GLOW); }
for (const [x, z] of [[-7.4, -5.2], [-8.8, -2.4], [7.6, -5.2], [8.9, -2.2]]) addBox(b, x - .16, x + .16, g - .1, g + .34, z - .12, z + .12, 0xcfd2be, GLOW);   // low floodlights on the rocks

// Warm-temperate forest: crowns on the rim and slopes, bushes and ferns on ledges.
for (const [a, t, h, sp, l] of [[-.66, .06, 5.2, 3.2, 1], [.7, .08, 5.4, 3.3, 1], [-1.12, .1, 5.4, 3.3, 1], [1.16, .12, 5.2, 3.2, 1], [0, .5, 5.8, 3.6, 0], [-1.55, .3, 4.8, 2.9, 1], [1.6, .3, 4.8, 2.9, 1],]) {
  const p = surface(a, t); oldTree(b, p[0], p[2], p[1] - .4, { h, spread: sp, lean: [Math.sin(a) * -1.1 * l, Math.cos(a) * 1.1 * l], leaves: 46, blobs: 5, hex: [0x3f5a34, 0x486339, 0x3a5432][Math.round(Math.abs(a) * 10) % 3] });
}
for (let i = 0; i < 72; i++) { const a = mix(-1.8, 1.8, (i * 29 % 72) / 71), p = surface(a, .08 + (hash(i, 8) + .5) ** .8 * .88), s = .9 + (hash(i, 9) + .5) * 1; addBlob(b, { x: p[0], y: p[1] + s * .25, z: p[2], rx: s * 1.2, ry: s * .85, rz: s * 1.1, hex: [0x445c34, 0x506639, 0x3b5430][i % 3], jit: .2, sub: 0, seed: 90 + i }); }
for (let i = 0; i < 34; i++) { const q = Math.floor(i / 34 * N), a = ang(q); if (Math.abs(a) < .62) continue; const p = wall(q, 3 + (i * 5) % 11), s = .35 + b.rng() * .55; addBlob(b, { x: p[0], y: p[1], z: p[2], rx: s * 1.2, ry: s * .75, rz: s, hex: [0x55693d, 0x486036, 0x607344][i % 3], jit: .2, sub: 0, seed: 300 + i }); }
for (let i = 0; i < 60; i++) { const q = Math.floor(b.rng() * N), a = ang(q); if (Math.abs(a) < .6) continue; const p = wall(q, M), l = .8 + b.rng() ** 2 * 3.4, c = Math.cos(a) * .16, s = Math.sin(a) * .16, x = p[0] - Math.sin(a) * .5, z = p[2] + Math.cos(a) * .5; addQuad(b, [x - c * .3, p[1] - l, z - s * .3], [x + c * .3, p[1] - l, z + s * .3], [x + c, p[1] + .1, z + s], [x - c, p[1] + .1, z - s], jitter(b, 0x4b6436, .25)); }
if (process.env.COLL) {
  const { writeFileSync } = await import('node:fs'), r2 = v => Math.round(v * 100) / 100, C = [], K2 = 15;
  for (let i = 0; i < K2; i++) { const e = (a, k) => { const p = at(a, k, 0); return [r2(p[0]), r2(p[2])]; }, a = mix(-1.95, 1.95, i / K2), c = mix(-1.95, 1.95, (i + 1) / K2), m = (a + c) / 2;
    for (const [t0, t1] of [[0, .5], [.5, 1]]) { const q = (v, t) => R(v) - (t ? 0 : .6) + (1 + out(v)) * t; C.push({ pts: [e(a, q(a, t0)), e(c, q(c, t0)), e(c, q(c, t1)), e(a, q(a, t1))], h: r2(back(m, (t0 + t1) / 2)[1]) }); } }
  C.push([X0, X1, Z0, Z1, r2(T)], [X0, X1, Z0, Z0 + .25, r2(T + 1.1)], [X0, X1, Z1 - .25, Z1, r2(T + 1.1)], [X0, X0 + .25, Z0, Z1, r2(T + 1.1)]);
  writeFileSync(process.env.COLL, JSON.stringify(C));
}
await finishModel(b, id, { quantum: .0015 });
