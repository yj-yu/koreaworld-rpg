// Cheonjiyeon Waterfall, Seogwipo. Published: about 22 m high and 12 m wide,
// with a deep plunge pool, warm-temperate forest and a viewing deck in front.
// Terrain cannot be cut here, so the gorge wall rises from the ground and its
// back is a wooded slope. The fall stands where the aerial picture shows its foam,
// facing down the gorge to the south-east; the pool is held by a boulder bank and
// spills down the real slope. Cliff plan, planting and terrace are estimated.
import { BOTH, GLOW, addBox, addQuad, addTri, finishModel, handrail, jitter, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { LAVA, lavaFace, oldTree } from './lib/jeju-kit.mjs';

const b = startModel(379, [.7, .62, .42]), id = 'waterfall-seogwipo-cheonjiyeon', g = 1.5;   // real ground is y = 1.5
const mix = (a, c, t) => a + (c - a) * t, ease = (a, c, t) => { t = Math.min(1, Math.max(0, (t - a) / (c - a))); return t * t * (3 - 2 * t); };
const hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v) - .5; };
// Horseshoe wall: a = 0 behind the fall, +-2 at the open front corners.
const N = 88, CZ = -1.5, ang = i => mix(-1.95, 1.95, i / N);
const side = a => ease(.5, 1.95, Math.abs(a)), R = a => 11.2 + 1.3 * side(a) + Math.sin(a * 5 + 1) * .35;
const top = a => g + mix(22, 2.6, side(a) ** 1.15) + Math.sin(a * 9 + 2) * .5 * Math.min(1, Math.abs(a)) + 2.2 * ease(.52, .68, Math.abs(a)) * (1 - side(a)) - .5 * (1 - ease(.5, .6, Math.abs(a)));
const at = (a, r, y) => [Math.sin(a) * r, y, CZ - Math.cos(a) * r];
const M = 12, wall = (i, j) => {
  const a = ang(i), t = j / M, h = top(a) - g, col = Math.floor(i / 2);
  const step = (hash(col, 3) * .7 + hash(col, Math.floor(j / 4) + 9) * .9 + hash(i, j) * .3) * (j === M ? .4 : 1);
  return at(a, R(a) + step + t * 1.3 - (t > .8 ? .5 : 0), g - .1 + h * t + (j % 4 === 0 && j && j < M ? hash(col, j) * .8 : 0));
};
for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
  const wet = Math.abs(ang(i)) < .75, moss = hash(i, j + 60) > (j > 9 ? .12 : .34);
  addQuad(b, wall(i, j), wall(i + 1, j), wall(i + 1, j + 1), wall(i, j + 1), jitter(b, moss ? 0x56643c : wet ? (j % 4 ? 0x4a4a48 : 0x3e3f3e) : j % 4 ? 0x66635d : 0x575550, .2));
}
// Wooded back slope.
const L = 9, out = a => mix(9.2, 5, side(a)), slope = (i, j) => { const a = ang(i), t = j / L; if (!j) return wall(i, M);
  const h = top(a) - g; return at(a, R(a) + 1 + out(a) * t, j === L ? -3 : g + h * (1 - t ** 2.3) + hash(i, j + 90) * .9 * Math.min(1, h / 8)); };
for (let i = 0; i < N; i += 2) for (let j = 0; j < L; j++)
  addQuad(b, slope(i + 2, j), slope(i, j), slope(i, j + 1), slope(i + 2, j + 1), jitter(b, hash(i, j + 130) > .34 ? 0x605e58 : [0x47572f, 0x3f5130, 0x52603a][(i / 2 + j) % 3], .16));
for (const i of [0, N]) for (let j = 0; j < M; j++) { const p = wall(i, j), q = wall(i, j + 1), c = at(ang(i), R(ang(i)) + 3.4, g + (p[1] - g) * .2); addTri(b, ...(i ? [p, c, q] : [c, p, q]), jitter(b, 0x5a5a4c, .12)); } // horn ends
for (const i of [0, N]) { const p = at(ang(i), R(ang(i)) - .4, 0), c = at(ang(i), R(ang(i)) + 6, 0), t = g + 1.2; for (const o of [0, 1]) { const q = [[p[0], -3.4, p[2]], [c[0], -3.4, c[2]], [c[0], t - 1.6, c[2]], [p[0], t, p[2]]]; if (o) q.reverse(); addQuad(b, ...q, 0x55534e); } }
const surface = (a, t) => at(a, R(a) + 1 + out(a) * t, g + (top(a) - g) * (1 - t ** 2.3));

// The fall: a broad sheet of strands, brighter where it breaks on ledges.
const K = 26, J = 12, W = 6, lip = g + 21.4;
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
addQuad(b, [-5.6, lip + .3, CZ - 9.6], [5.6, lip + .3, CZ - 9.6], [4.4, lip + .5, CZ - 14.5], [-4.4, lip + .5, CZ - 14.5], 0x7f9698);

// Terrain in front, fitted to the elevation model (it falls about 5 m over the terrace width).
const gr = (x, z) => 1.74 - .118 * x - .27 * z;
// Dark plunge pool filling the horseshoe and open to the gorge in front.
const PZ = -1.2, pool = (k, t) => { const a = k / 48 * Math.PI * 2, s = Math.sin(a), q = 1 + .035 * Math.sin(a * 5); return [Math.cos(a) * 11 * q * t, g + .1 + (t > .99 ? 0 : hash(k % 48, Math.round(t * 10)) * .04), PZ + s * (s > 0 ? 10.4 : 9.6) * q * t]; };
for (let k = 0; k < 48; k++) for (let r = 0; r < 5; r++) { const near = Math.sin((k + .5) / 48 * Math.PI * 2) < -.5 && r > 3; addQuad(b, pool(k, r / 5), pool(k + 1, r / 5), pool(k + 1, (r + 1) / 5), pool(k, (r + 1) / 5), jitter(b, near ? 0x7d9798 : [0x24443f, 0x223f3e, 0x264644, 0x2b4d49, 0x3b5d55][r], .07)); }
for (let i = 0; i < 26; i++) { const x = mix(-6.2, 6.2, i / 25), s = .4 + b.rng() * .55; addBlob(b, { x, y: g + .12, z: CZ - 9.1 + Math.abs(x) * .16 + b.rng() * 1.3, rx: s * 1.3, ry: s * .5, rz: s, hex: 0xb9c4c6, jit: .2, sub: 0, seed: 900 + i }); }
const rock = (x, z, s, y = g) => addBlob(b, { x, y: y + s * .25, z, rx: s, ry: s * .66, rz: s * .85, hex: 0x5a5854, jit: .22, sub: 0, seed: Math.round(x * 71 + z * 31) + 500 });
for (const [x, z, s] of [[-7.6, -8.6, 1.5], [-9.4, -6.2, 1.2], [-10.6, -3.6, 1], [7.8, -8.4, 1.4], [9.6, -5.6, 1.6], [10.8, -2.6, 1], [-5.6, -9.4, .9], [5.4, -9.2, .8], [-10.4, .2, .8], [10.2, .6, .7], [-2.6, -7.2, .55], [3.4, -6.7, .5]]) rock(x, z, s);
// Boulder bank round the open side of the pool, down to the falling ground.
const spill = a => a > .42 && a < .78;
for (let k = 0; k < 40; k++) { const a = mix(-.12, 3.26, k / 40), a1 = mix(-.12, 3.26, (k + 1) / 40), e = (q, m) => { const [x, , z] = [Math.cos(q) * (11.1 + m * 4.2), 0, PZ + Math.sin(q) * (10.5 + m * 4.2)]; return [x, m ? Math.min(g, gr(x, z) - .5) : g + .12, z]; };
  const n = 4, p = (q, i, kk) => { const u = e(q, 0), v = e(q, 1), t = i / n; return [mix(u[0], v[0], t) + (i && i < n ? hash(kk, i) * .9 : 0), mix(u[1], v[1], t ** 1.4) + (i && i < n ? hash(kk, i + 9) * .7 : 0), mix(u[2], v[2], t) + (i && i < n ? hash(kk + 5, i) * .9 : 0)]; };
  for (let i = 0; i < n; i++) addQuad(b, p(a1, i, k + 1), p(a, i, k), p(a, i + 1, k), p(a1, i + 1, k + 1), jitter(b, hash(k, i + 33) > .22 ? 0x4b5638 : [0x5d5a55, 0x676259, 0x524f4b][(k + i) % 3], .18)); }
for (let k = 0; k < 34; k++) { const a = mix(-.1, 2.1, k / 33) + hash(k, 3) * .05, m = (k % 3) * .32, x = Math.cos(a) * (11 + m * 4.2), z = PZ + Math.sin(a) * (10.4 + m * 4.2); if (spill(a) && k % 2) continue; rock(x, z, .55 + (hash(k, 4) + .5) * .7, mix(g + .05, Math.min(g, gr(x, z)), m ** 1.4) + .1); }
// Spill over the boulders and stream down the gorge.
const run = j => { const t = j / 13, x = mix(7.9, 21, t) + Math.sin(j * 1.1) * .7, z = PZ + mix(8, 24.5, t); const d = Math.min(1, Math.hypot(x - 7.9, z - PZ - 8) / 4.4); return [x, j ? mix(g + .1, gr(x, z), d ** 1.4) + .5 : g + .14, z]; };
for (let j = 0; j < 13; j++) { const p = run(j), q = run(j + 1), steep = p[1] - q[1] > .5; for (let m = 0; m < 3; m++) { const u = -1.5 + m, o = (e, v) => [e[0] + v * .8, e[1] + hash(j, m) * .04, e[2] - v * .6]; addQuad(b, o(q, u), o(q, u + 1), o(p, u + 1), o(p, u), jitter(b, steep || (j + m) % 3 === 0 ? 0xa9b8ba : m === 1 ? 0x3b5d58 : 0x4c6e68, .12)); } for (const s of BOTH) rock(p[0] + s * 1.75, p[2] - s * 1.3, .5 + (hash(j, s + 7) + .5) * .5, p[1] - .15); }

// Viewing terrace on the west bank: lava retaining wall, slabs, rail, benches, board.
const T = g + .3, X0 = -16, X1 = .6, Z0 = 10.2, Z1 = 14.8;
addBox(b, X0 + .2, X1 - .2, -4, T, Z0 + .1, Z1 - .2, 0x55524d);
{ const w = wallFrame('front', Z1), e = wallFrame('right', X1); lavaFace(b, w, X0, X1, -2.6, T, 0, { size: 1, course: .58 }); lavaFace(b, e, -Z1, -Z0, -2.6, T, 0, { size: 1, course: .58 }); }
paving(b, X0 + .1, X1, Z0, Z1, T + .015, { size: 1.55, hex: 0x8b867c });
addBox(b, -10.5, -.4, T - .1, T + .12, 8.7, Z0 + .1, 0x6b563f); for (let x = -10.5; x < -.5; x += .32) addQuad(b, [x + .015, T + .14, Z0 + .1], [x + .305, T + .14, Z0 + .1], [x + .305, T + .14, 8.7], [x + .015, T + .14, 8.7], [0x86704f, 0x7c6748, 0x8d7655][Math.round(x * 10 + 105) % 3]);
for (const x of [-10.3, -5.4, -.6]) addBox(b, x - .1, x + .1, -.5, T, 8.8, 9, 0x5c4a36);
handrail(b, [[X0 + 1, T, Z0 + .1], [-10.4, T, Z0 + .1], [-10.4, T + .1, 8.8], [-.5, T + .1, 8.8], [-.5, T + .1, Z0 + .1], [X1 - .12, T, Z0 + .1], [X1 - .12, T, Z1 - .15], [X0 + .4, T, Z1 - .15]], { hex: 0x5c4a36, r: .045, step: 1.75 });
for (const x of [-12.6, -7.6, -2.8]) { addBox(b, x - .95, x + .95, T + .4, T + .48, 13.4, 13.88, 0x8a7150); for (const s of BOTH) addBox(b, x + s * .7 - .1, x + s * .7 + .1, T, T + .4, 13.44, 13.84, LAVA); }
addBox(b, -15.75, -14.25, T + .85, T + 1.95, 10.5, 10.7, 0x5f4d3a); for (const s of BOTH) addBox(b, -15 + s * .6 - .07, -15 + s * .6 + .07, T, T + .85, 10.52, 10.66, 0x5f4d3a);
signText(b, wallFrame('front', 10.7, -15), '천지연폭포', 0, T + 1.28, .24, { d: .02, hex: 0xe8e1d0, w: .12 });
for (const x of [-13.6, -10.8, .2]) { addBox(b, x - .08, x + .08, T, T + 1.05, 10.5, 10.66, 0x4d4c4a); addBox(b, x - .1, x + .1, T + 1.05, T + 1.22, 10.48, 10.68, 0xe6c288, GLOW); }
for (const [x, z] of [[-7.4, -5.2], [-8.8, -2.4], [7.6, -5.2], [8.9, -2.2]]) addBox(b, x - .16, x + .16, g + .1, g + .34, z - .12, z + .12, 0xcfd2be, GLOW);   // low floodlights on the rocks

// Warm-temperate forest: crowns on the rim and slopes, bushes and ferns on ledges.
for (const [a, t, h, sp, l] of [[-.66, .06, 5.2, 3.2, 1], [.7, .08, 5.4, 3.3, 1], [-1.12, .1, 5.4, 3.3, 1], [1.16, .12, 5.2, 3.2, 1], [0, .5, 5.8, 3.6, 0], [-1.55, .3, 4.8, 2.9, 1], [1.6, .3, 4.8, 2.9, 1],]) {
  const p = surface(a, t); oldTree(b, p[0], p[2], p[1] - .4, { h, spread: sp, lean: [Math.sin(a) * -1.1 * l, Math.cos(a) * 1.1 * l], leaves: 46, blobs: 5, hex: [0x3f5a34, 0x486339, 0x3a5432][Math.round(Math.abs(a) * 10) % 3] });
}
for (let i = 0; i < 72; i++) { const a = mix(-1.8, 1.8, (i * 29 % 72) / 71), p = surface(a, .08 + (hash(i, 8) + .5) ** .8 * .88), s = .9 + (hash(i, 9) + .5) * 1; addBlob(b, { x: p[0], y: p[1] + s * .25, z: p[2], rx: s * 1.2, ry: s * .85, rz: s * 1.1, hex: [0x445c34, 0x506639, 0x3b5430][i % 3], jit: .2, sub: 0, seed: 90 + i }); }
for (let i = 0; i < 34; i++) { const q = Math.floor(i / 34 * N), a = ang(q); if (Math.abs(a) < .62) continue; const p = wall(q, 3 + (i * 5) % 11), s = .35 + b.rng() * .55; addBlob(b, { x: p[0], y: p[1], z: p[2], rx: s * 1.2, ry: s * .75, rz: s, hex: [0x55693d, 0x486036, 0x607344][i % 3], jit: .2, sub: 0, seed: 300 + i }); }
for (let i = 0; i < 60; i++) { const q = Math.floor(b.rng() * N), a = ang(q); if (Math.abs(a) < .6) continue; const p = wall(q, M), l = .8 + b.rng() ** 2 * 3.4, c = Math.cos(a) * .16, s = Math.sin(a) * .16, x = p[0] - Math.sin(a) * .5, z = p[2] + Math.cos(a) * .5; addQuad(b, [x - c * .3, p[1] - l, z - s * .3], [x + c * .3, p[1] - l, z + s * .3], [x + c, p[1] + .1, z + s], [x - c, p[1] + .1, z - s], jitter(b, 0x4b6436, .25)); }
await finishModel(b, id);
