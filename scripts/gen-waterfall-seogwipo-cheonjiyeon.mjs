// Cheonjiyeon Waterfall, Seogwipo. Published: about 22 m high and 12 m wide,
// with a deep plunge pool, warm-temperate forest and a viewing deck in front.
// y = 0 is the water of the pool. scripts/bake-river-ground.py puts the stream
// above the fall back on the plateau, 17.4 m up in the game (published: 22 m), and
// the drop between the two waters stands behind this horseshoe. The fall stands
// where the aerial picture shows its foam, facing down the gorge; the viewing place
// and the islet follow the same picture. Cliff plan, planting and paving are estimated.
import { BOTH, GLOW, addBox, addQuad, addTri, finishModel, handrail, jitter, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { LAVA, lavaFace, oldTree } from './lib/jeju-kit.mjs';

const b = startModel(379, [.7, .62, .42]), id = 'waterfall-seogwipo-cheonjiyeon', g = 0, LIP = 17.4;
const mix = (a, c, t) => a + (c - a) * t, ease = (a, c, t) => { t = Math.min(1, Math.max(0, (t - a) / (c - a))); return t * t * (3 - 2 * t); };
const hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v) - .5; };
// Ground after the cut in metres over the pool, x -92..88 and z -94..86 from the mapped point, every 10 m; the model is turned by .25.
const CUT = [[29.9, 29.5, 28.8, 28.2, 27.3, 26.3, 24.8, 22.9, 22.4, 17.5, 17.5, 17.5, 17.5, 23.1, 24.9, 26.3, 27.1, 27.6, 28.3], [29.6, 29.4, 28.8, 28.2, 27.4, 26.6, 25.5, 23.9, 17.5, 17.5, 17.5, 17.5, 21.2, 23.4, 24.9, 25.9, 26.4, 26.5, 26.9], [29.6, 29.4, 28.8, 28.2, 27.4, 26.3, 25.3, 24.1, 17.5, 17.5, 17.5, 17.5, 21, 23, 24.4, 25.1, 25.3, 25.3, 25.5], [29.3, 29.1, 28.5, 27.7, 26.8, 25.7, 24.8, 17.4, 17.4, 17.4, 17.4, 19.2, 20.3, 21.9, 23.4, 24, 24, 24, 24.1], [28.8, 28.5, 27.8, 26.8, 25.7, 24.9, 23.9, 17.4, 17.4, 17.4, 17.4, 18.6, 19.2, 20.3, 22, 22.7, 22.7, 22.7, 22.7], [28.3, 27.8, 26.8, 25.9, 24.9, 23.9, 22.9, 17.4, 17.4, 17.4, 18.1, 18.2, 18.2, 18.8, 20, 20.8, 21, 21, 21], [27.9, 27.1, 25.9, 24.9, 24, 22.9, 22, 17.3, 17.3, 17.3, 18.1, 18.1, 18.1, 18.1, 17.8, 18.4, 18.9, 19.1, 19.1], [27.3, 26.5, 25.2, 24, 22.9, 22.1, 21, 17.3, 17.3, 17.3, 18.1, 17.9, 16.8, 15.7, 15.4, 15.9, 16.5, 17.1, 17], [26.7, 25.8, 24.6, 23.4, 22.4, 21.5, 20.5, 19.3, 0.6, -1.1, -1.1, 17.8, 15.9, 13.5, 12.6, 13, 13.7, 14.6, 14.7], [26, 25.2, 24.1, 23.2, 22.3, 21.2, 20.3, 19.3, -1.1, -1.1, -1.1, 4.3, 15, 11, 9.6, 10, 10.8, 11.9, 12], [25.1, 24.7, 23.8, 23.2, 22.4, 21.5, 20.5, 8.4, -1.1, -1.1, -1.1, -1.1, 14.1, 8.9, 7, 7.4, 8.1, 9, 9], [24.5, 24.3, 24, 23.7, 23.3, 22.6, 21.4, 8.6, -1.1, -1.1, -1.1, -1.1, -0.6, 3.7, 5.1, 5.3, 5.8, 6.1, 5.9], [24.2, 24, 24.4, 24.9, 25, 24.4, 23, 9, -1.1, -1.1, -1.1, -1.1, -1.1, 0.6, 3.1, 3.9, 3.8, 3.4, 2.7], [24.4, 24.4, 25.4, 26.2, 26.4, 25.8, 24.3, 9.4, 0.6, -1.1, -1.1, -1.1, -1.1, -0.6, 1.2, 1.2, 1.2, 1.1, -0.3], [25, 25.3, 26.4, 27.3, 27.7, 27.1, 25.7, 23.4, 8.7, 7.3, 3.8, -1.1, -1.1, -1.1, 1.2, 1.2, 1.2, -0.9, -3], [26.1, 26.4, 27.2, 28.2, 28.9, 28.3, 27.1, 25, 21.4, 17.2, 12.8, -0.6, -1.1, -1.1, -1.1, 1.2, 1.2, 0.4, -5.2], [27.6, 27.9, 28.4, 29.2, 29.8, 29.2, 28.3, 26.5, 23.1, 19, 6.9, 11.4, 4.2, -1.1, -1.1, -1.1, -0.6, 0.2, -2.4], [29, 29.4, 29.6, 30.1, 30.4, 29.8, 29.1, 27.8, 24.9, 21.3, 17.5, 14.3, 11.5, 6.2, -1.1, -1.1, -1.1, -1.1, -1.1], [29.8, 30.2, 30.3, 30.7, 31, 30.5, 29.8, 28.8, 26.9, 23.9, 20.7, 18.1, 15.6, 6.2, 9.3, 4, -0.6, -1.1, -1.1]];
const RY = .25, world = (x, z) => [x * Math.cos(RY) + z * Math.sin(RY) + .6, z * Math.cos(RY) - x * Math.sin(RY) + 3.3];
const T1 = (x, z) => { const [p, q] = world(x, z), u = Math.min(17.999, Math.max(0, (p + 92) / 10)), v = Math.min(17.999, Math.max(0, (q + 94) / 10)), i = u | 0, j = v | 0, D = (m, n) => CUT[n][m]; return mix(mix(D(i, j), D(i + 1, j), u - i), mix(D(i, j + 1), D(i + 1, j + 1), u - i), v - j); };
// Horseshoe wall: a = 0 behind the fall, +-2 at the open front corners.
const N = 88, CZ = -1.5, ang = i => mix(-1.95, 1.95, i / N);
const side = a => ease(.5, 1.95, Math.abs(a)), R = a => 11.2 + 1.3 * side(a) + Math.sin(a * 5 + 1) * .35;
const top = a => g + mix(LIP + .7, 4.5, side(a) ** 1.15) + Math.sin(a * 9 + 2) * .5 * Math.min(1, Math.abs(a)) + 2.2 * ease(.52, .68, Math.abs(a)) * (1 - side(a)) - .5 * (1 - ease(.5, .6, Math.abs(a)));
const at = (a, r, y) => [Math.sin(a) * r, y, CZ - Math.cos(a) * r];
const M = 12, wall = (i, j) => {
  const a = ang(i), t = j / M, h = top(a) - g, col = Math.floor(i / 2);
  const step = (hash(col, 3) * .7 + hash(col, Math.floor(j / 4) + 9) * .9 + hash(i, j) * .3) * (j === M ? .4 : 1);
  return at(a, R(a) + step + t * 1.3 - (t > .8 ? .5 : 0), g - (j ? .1 : 2.2) + h * t + (j % 4 === 0 && j && j < M ? hash(col, j) * .8 : 0));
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
const K = 26, J = 12, W = 6, lip = g + LIP;
const sheet = (i, j, d = 0) => { const u = mix(-W, W, i / K), t = j / J, z = CZ - Math.sqrt(Math.max(1, 11 ** 2 - u * u));
  return [u * (1 - .05 * t) + hash(i, j) * .16, mix(lip + (j ? 0 : .35), g + .15, t) + (j && j < J ? hash(i, j + 40) * .5 : 0), z - .5 + Math.sqrt(t) * 1.5 + hash(i, 5) * .5 + d]; };
for (let i = 0; i < K; i++) {
  const gap = hash(i, 71) > .32, short = gap ? 3 + Math.floor((hash(i, 72) + .5) * 5) : J;   // rock shows between strands
  for (let j = 0; j < short; j++) { const c = [0xaab9be, 0xbdc7c9, 0x9aabb1, 0xc6cccc][Math.floor((hash(i, Math.floor((j + i) / 4) + 150) + .5) * 3.99)]; addQuad(b, sheet(i, j + 1), sheet(i + 1, j + 1), sheet(i + 1, j), sheet(i, j), shade(c, j > J - 3 ? 1.08 : .92 + .1 * hash(i, 8))); }
}
for (const [a, w, y] of [[-.74, .35, .84], [-.86, .2, .7], [.72, .28, .8]]) for (let j = 0; j < 8; j++) { // side trickles
  const p = k => { const q = at(a + hash(j + k, a * 9) * .012, R(a) - .65, mix(g + .1, g + (top(a) - g) * y, 1 - (j + k) / 8)); return q; }, c = p(0), d = p(1), s = [Math.cos(a) * w / 2, Math.sin(a) * w / 2];
  addQuad(b, [d[0] - s[0], d[1], d[2] - s[1]], [d[0] + s[0], d[1], d[2] + s[1]], [c[0] + s[0], c[1], c[2] + s[1]], [c[0] - s[0], c[1], c[2] - s[1]], j % 2 ? 0xb4c1c5 : 0xa1b1b6);
}
// Stream above the lip.
for (let k = 0; k < 7; k++) { const e = (m, u) => { const z = CZ - 10.2 - m * 2.3, x = u * (5.5 - m * .12); return [x, Math.max(lip + .2, back(Math.atan2(x, CZ - z), Math.min(1, Math.max(0, (Math.hypot(x, z - CZ) - 12.2) / 13.5)))[1] + .3), z]; }; for (const [u, v] of [[-1, 0], [0, 1]]) addQuad(b, e(k, u), e(k, v), e(k + 1, v), e(k + 1, u), jitter(b, k ? 0x4c6263 : 0x7f9698, .1)); }

// Foam and fallen rocks at the foot; the pool is the game's own water.
for (let i = 0; i < 26; i++) { const x = mix(-6.2, 6.2, i / 25), s = .4 + b.rng() * .55; addBlob(b, { x, y: g + .12, z: CZ - 9.1 + Math.abs(x) * .16 + b.rng() * 1.3, rx: s * 1.3, ry: s * .5, rz: s, hex: 0xb9c4c6, jit: .2, sub: 0, seed: 900 + i }); }
const rock = (x, z, s, y = g) => addBlob(b, { x, y: y + s * .25, z, rx: s, ry: s * .66, rz: s * .85, hex: 0x5a5854, jit: .22, sub: 0, seed: Math.round(x * 71 + z * 31) + 500 });
for (const [x, z, s] of [[-7.6, -8.6, 1.5], [-9.4, -6.2, 1.2], [-10.6, -3.6, 1], [7.8, -8.4, 1.4], [9.6, -5.6, 1.6], [10.8, -2.6, 1], [-5.6, -9.4, .9], [5.4, -9.2, .8], [-10.4, .2, .8], [10.2, .6, .7], [-2.6, -7.2, .55], [3.4, -6.7, .5]]) rock(x, z, s);
// Low gravel islet in the pool.
for (let i = 0; i < 15; i++) { const a = i * 2.4, q = Math.sqrt(i / 15) * 3.9, s = 1.7 - q * .22 + (hash(i, 61) + .5) * .5; addBlob(b, { x: -3 + Math.cos(a) * q * 1.15, y: -.15, z: 29.9 + Math.sin(a) * q * .9, rx: s * 1.35, ry: s * .42, rz: s * 1.1, hex: [0x7a7162, 0x6b645a, 0x847a68][i % 3], jit: .18, sub: 0, seed: 700 + i }); }
for (let i = 0; i < 7; i++) { const a = i * 2.1, s = .45 + (hash(i, 63) + .5) * .4; addBlob(b, { x: -3 + Math.cos(a) * 2, y: .5, z: 29.9 + Math.sin(a) * 1.5, rx: s * 1.2, ry: s * .8, rz: s, hex: 0x4b6136, jit: .2, sub: 0, seed: 730 + i }); }

// Viewing place on the east bank: lava retaining wall, slabs, rail, benches, board.
const T = g + 1.5, X0 = 32, X1 = 42, Z0 = 41, Z1 = 58;
addBox(b, X0 + .2, X1, -2.2, T, Z0 + .2, Z1 - .2, 0x55524d);
{ const w = wallFrame('left', -X0), f = wallFrame('front', Z1), k = wallFrame('back', -Z0); lavaFace(b, w, Z0, Z1, -1.4, T, 0, { size: 1, course: .58 }); lavaFace(b, f, X0, X1, -1.4, T, 0, { size: 1, course: .58 }); lavaFace(b, k, -X1, -X0, -1.4, T, 0, { size: 1, course: .58 }); }
paving(b, X0, X1, Z0, Z1, T + .015, { size: 1.55, hex: 0x8b867c });
handrail(b, [[X1 - .5, T, Z0 + .15], [X0 + .15, T, Z0 + .15], [X0 + .15, T, Z1 - .15], [X1 - .5, T, Z1 - .15]], { hex: 0x5c4a36, r: .045, step: 1.9 });
for (const z of [44.5, 49.5, 54.5]) { addBox(b, 38.2, 38.7, T + .4, T + .48, z - .95, z + .95, 0x8a7150); for (const s of BOTH) addBox(b, 38.25, 38.65, T, T + .4, z + s * .7 - .1, z + s * .7 + .1, LAVA); }
addBox(b, 40.9, 41.1, T + .85, T + 1.95, 46.1, 47.9, 0x5f4d3a); for (const s of BOTH) addBox(b, 40.93, 41.07, T, T + .85, 47 + s * .7 - .07, 47 + s * .7 + .07, 0x5f4d3a);
signText(b, wallFrame('left', -40.9), '천지연폭포', 47, T + 1.28, .3, { d: .02, hex: 0xe8e1d0, w: .12 });
for (const z of [41.8, 49.5, 57.2]) { addBox(b, 41.3, 41.46, T, T + 1.05, z - .08, z + .08, 0x4d4c4a); addBox(b, 41.28, 41.48, T + 1.05, T + 1.22, z - .1, z + .1, 0xe6c288, GLOW); }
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
  C.push([X0, X1, Z0, Z1, r2(T)], [X0, X1, Z0, Z0 + .25, r2(T + 1.1)], [X0, X1, Z1 - .25, Z1, r2(T + 1.1)], [X0, X0 + .25, Z0, Z1, r2(T + 1.1)], [-7, 1, 26.5, 33.3, .5]);
  writeFileSync(process.env.COLL, JSON.stringify(C));
}
await finishModel(b, id, { quantum: .002 });
