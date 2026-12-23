// Cheonjiyeon Waterfall, Seogwipo. Published: about 22 m high and 12 m wide,
// with a deep plunge pool, warm-temperate forest and a viewing deck in front.
// Terrain cannot be cut here, so the gorge wall rises from the ground and its
// back is a wooded slope. The cliff plan, planting and court are estimated.
import { BOTH, GLOW, HUE, addBox, addQuad, addTri, bar, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { LAVA, lavaWall, oldTree } from './lib/jeju-kit.mjs';

const b = startModel(379, [.7, .62, .42]), id = 'waterfall-seogwipo-cheonjiyeon', g = 1.5;   // real ground is y = 1.5
const mix = (a, c, t) => a + (c - a) * t, ease = (a, c, t) => { t = Math.min(1, Math.max(0, (t - a) / (c - a))); return t * t * (3 - 2 * t); };
const hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v) - .5; };
// Horseshoe wall: a = 0 behind the fall, +-2 at the open front corners.
const N = 128, CZ = -1.5, ang = i => mix(-1.95, 1.95, i / N);
const side = a => ease(.5, 1.95, Math.abs(a)), R = a => 11.2 + 1.3 * side(a) + Math.sin(a * 5 + 1) * .35;
const top = a => g + mix(22, 2.6, side(a) ** 1.15) + Math.sin(a * 9 + 2) * .5 * Math.min(1, Math.abs(a)) + 2.2 * ease(.52, .68, Math.abs(a)) * (1 - side(a)) - .5 * (1 - ease(.5, .6, Math.abs(a)));
const at = (a, r, y) => [Math.sin(a) * r, y, CZ - Math.cos(a) * r];
const M = 15, wall = (i, j) => {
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
  const h = top(a) - g; return at(a, R(a) + 1 + out(a) * t, j === L ? 0 : g + h * (1 - t ** 2.3) + hash(i, j + 90) * .9 * Math.min(1, h / 8)); };
for (let i = 0; i < N; i += 2) for (let j = 0; j < L; j++)
  addQuad(b, slope(i + 2, j), slope(i, j), slope(i, j + 1), slope(i + 2, j + 1), jitter(b, hash(i, j + 130) > .34 ? 0x605e58 : [0x47572f, 0x3f5130, 0x52603a][(i / 2 + j) % 3], .16));
for (const i of [0, N]) for (let j = 0; j < M; j++) { const p = wall(i, j), q = wall(i, j + 1), c = at(ang(i), R(ang(i)) + 3.4, g + (p[1] - g) * .2); addTri(b, ...(i ? [p, c, q] : [c, p, q]), jitter(b, 0x5a5a4c, .12)); addTri(b, ...(i ? [p, [c[0], 0, c[2]], c] : [[c[0], 0, c[2]], p, c]), 0x55534e); }
const surface = (a, t) => at(a, R(a) + 1 + out(a) * t, g + (top(a) - g) * (1 - t ** 2.3));

// The fall: a broad sheet of strands, brighter where it breaks on ledges.
const K = 34, J = 14, W = 6, lip = g + 21.4;
const sheet = (i, j, d = 0) => { const u = mix(-W, W, i / K), t = j / J, z = CZ - Math.sqrt(Math.max(1, 11 ** 2 - u * u));
  return [u * (1 - .05 * t) + hash(i, j) * .16, mix(lip + (j ? 0 : .35), g + .15, t) + (j && j < J ? hash(i, j + 40) * .5 : 0), z - .5 + Math.sqrt(t) * 1.5 + hash(i, 5) * .5 + d]; };
for (let i = 0; i < K; i++) {
  const gap = hash(i, 71) > .36, short = gap ? 3 + Math.floor((hash(i, 72) + .5) * 5) : J;   // rock shows between strands
  for (let j = 0; j < short; j++) { const c = [0xaab9be, 0xbdc7c9, 0x9aabb1, 0xc6cccc][Math.floor((hash(i, Math.floor((j + i) / 4) + 150) + .5) * 3.99)]; addQuad(b, sheet(i, j + 1), sheet(i + 1, j + 1), sheet(i + 1, j), sheet(i, j), shade(c, j > J - 3 ? 1.08 : .92 + .1 * hash(i, 8))); }
}
for (const [a, w, y] of [[-.74, .35, .84], [-.86, .2, .7], [.72, .28, .8]]) for (let j = 0; j < 8; j++) { // side trickles
  const p = k => { const q = at(a + hash(j + k, a * 9) * .012, R(a) - .65, mix(g + .1, g + (top(a) - g) * y, 1 - (j + k) / 8)); return q; }, c = p(0), d = p(1), s = [Math.cos(a) * w / 2, Math.sin(a) * w / 2];
  addQuad(b, [d[0] - s[0], d[1], d[2] - s[1]], [d[0] + s[0], d[1], d[2] + s[1]], [c[0] + s[0], c[1], c[2] + s[1]], [c[0] - s[0], c[1], c[2] - s[1]], j % 2 ? 0xb4c1c5 : 0xa1b1b6);
}
// Stream above the lip.
addQuad(b, [-5.6, lip + .3, CZ - 9.6], [5.6, lip + .3, CZ - 9.6], [4.4, lip + .5, CZ - 14.5], [-4.4, lip + .5, CZ - 14.5], 0x7f9698);

// Plunge pool, foam rings, and the stream leaving to the right front.
const pool = (k, t) => { const a = k / 48 * Math.PI * 2, r = 1 + .04 * Math.sin(a * 5); return [Math.cos(a) * 10.4 * r * t, g + .1 + (t > .99 ? 0 : hash(k % 48, Math.round(t * 10)) * .05), CZ - 2.6 + Math.sin(a) * 8.2 * r * t]; };
for (let k = 0; k < 48; k++) for (let r = 0; r < 6; r++) { const near = Math.sin((k + .5) / 48 * Math.PI * 2) < -.35 && r > 2; addQuad(b, pool(k, r / 6), pool(k + 1, r / 6), pool(k + 1, (r + 1) / 6), pool(k, (r + 1) / 6), jitter(b, near ? 0x86a09f : [0x33584f, 0x31564f, 0x35594f, 0x3a5f55, 0x426659, 0x506f60][r], .07)); }
for (let j = 0; j < 9; j++) { const e = v => [8.6 + v * 1.05 + Math.sin(v * .9) * .7, 3.6 + v * 1.5]; const [x0, z0] = e(j), [x1, z1] = e(j + 1); for (let m = 0; m < 3; m++) addQuad(b, [x0 - 2 + m * 1.3, g + .09, z0], [x1 - 2 + m * 1.3, g + .09, z1], [x1 - .7 + m * 1.3, g + .09, z1], [x0 - .7 + m * 1.3, g + .09, z0], jitter(b, m === 1 ? 0x3f665f : 0x567a70, .14)); }
for (let i = 0; i < 26; i++) { const x = mix(-6.2, 6.2, i / 25), s = .4 + b.rng() * .55; addBlob(b, { x, y: g + .12, z: CZ - 9.1 + Math.abs(x) * .16 + b.rng() * 1.3, rx: s * 1.3, ry: s * .5, rz: s, hex: 0xb9c4c6, jit: .2, sub: 0, seed: 900 + i }); }
const rock = (x, z, s, y = g) => addBlob(b, { x, y: y + s * .25, z, rx: s, ry: s * .66, rz: s * .85, hex: 0x5a5854, jit: .22, sub: 0, seed: Math.round(x * 71 + z * 31) + 500 });
for (const [x, z, s] of [[-7.6, -8.6, 1.5], [-9.4, -6.2, 1.2], [-10.6, -3.6, 1], [7.8, -8.4, 1.4], [9.6, -5.6, 1.6], [10.8, -2.6, 1], [-5.6, -9.4, .9], [5.4, -9.2, .8], [-10.4, .2, .8], [10.2, .6, .7], [6.3, 4.6, .8], [7, 7.2, .6], [12.4, 5.6, .9], [13.8, 9, .8], [9, 11.4, .6], [16.2, 13.2, .8], [11.8, 15, .7], [-2.6, -7.2, .55], [3.4, -6.7, .5]]) rock(x, z, s);
for (let i = 0; i < 5; i++) rock(8.6 + i * 1.02, 9.4 - i * .28, .52, g + .08);   // stepping stones over the stream

// Viewing court on the left bank: slabs, railing, benches, blank board, lamps.
addBox(b, -14.6, 6, 0, g + .22, 7.2, 17.8, 0x67635b);
paving(b, -14.4, 5.8, 7.4, 17.6, g + .235, { size: 1.25, hex: 0x8b867c });
addBox(b, -9.2, 5, g - .2, g + .5, 4.6, 7.4, 0x6b563f);
for (let x = -9.2; x < 4.95; x += .3) addBox(b, x + .01, x + .28, g + .5, g + .53, 4.55, 7.45, [0x86704f, 0x7c6748, 0x8d7655][Math.round(x * 10 + 92) % 3]);
handrail(b, [[-9.1, g + .53, 7.2], [-9.1, g + .53, 4.7], [4.9, g + .53, 4.7], [4.9, g + .53, 7.2]], { hex: 0x5c4a36, r: .045, step: 1.75 });
for (const x of [-9.2, 3.4]) addBox(b, x, x + 1.6, g + .2, g + .36, 7.4, 7.8, 0x7d6a4f);
for (const [x, z] of [[-12, 10], [-6, 12.4], [1, 12.4]]) { addBox(b, x - .95, x + .95, g + .6, g + .68, z - .24, z + .24, 0x8a7150); for (const s of BOTH) addBox(b, x + s * .7 - .1, x + s * .7 + .1, g + .2, g + .6, z - .2, z + .2, LAVA); }
const f = wallFrame('front', 15.4, -11);
for (const s of BOTH) addBox(b, -11 + s * 1.2 - .08, -11 + s * 1.2 + .08, g, g + 2.4, 15.2, 15.36, 0x5f4d3a);
bar(b, f, -1.12, 1.12, g + .9, g + 2.15, -.14, 0, 0x5f4d3a); panel(b, f, -1, 1, g + 1, g + 2.05, .012, 0x8f9a86); panel(b, f, -.88, -.05, g + 1.1, g + 1.95, .02, 0x55707a); panel(b, f, .1, .88, g + 1.5, g + 1.95, .02, 0xb7b09b);
bar(b, f, -1.45, 1.45, g + 2.35, g + 2.47, -.45, .35, 0x4c3e30);
for (const [x, z] of [[-14, 8], [-14, 13], [5.4, 9], [5.4, 14], [-4, 17.2]]) { addBox(b, x - .08, x + .08, g, g + 1.05, z - .08, z + .08, 0x4d4c4a); addBox(b, x - .1, x + .1, g + 1.05, g + 1.22, z - .1, z + .1, 0xe6c288, GLOW); }
for (const [x, z] of [[-7.4, -5.2], [-8.8, -2.4], [7.6, -5.2], [8.9, -2.2]]) addBox(b, x - .16, x + .16, g + .1, g + .34, z - .12, z + .12, 0xcfd2be, GLOW);   // low floodlights on the rocks
lavaWall(b, [[-15.4, 6.8], [-15.6, 13.4]], g - .3, 1.1, { size: .5, course: .32 });

// Warm-temperate forest: crowns on the rim and slopes, bushes and ferns on ledges.
for (const [a, t, h, sp, l] of [[-.66, .06, 5.2, 3.2, 1], [.7, .08, 5.4, 3.3, 1], [-1.12, .1, 5.4, 3.3, 1], [1.16, .12, 5.2, 3.2, 1], [0, .5, 5.8, 3.6, 0], [-1.55, .3, 4.8, 2.9, 1], [1.6, .3, 4.8, 2.9, 1], [-.5, .66, 5.4, 3.4, 0], [.55, .68, 5.2, 3.4, 0]]) {
  const p = surface(a, t); oldTree(b, p[0], p[2], p[1] - .4, { h, spread: sp, lean: [Math.sin(a) * -1.1 * l, Math.cos(a) * 1.1 * l], leaves: 110, blobs: 6, hex: [0x3f5a34, 0x486339, 0x3a5432][Math.round(Math.abs(a) * 10) % 3] });
}
for (let i = 0; i < 118; i++) { const a = mix(-1.8, 1.8, (i * 29 % 118) / 117), p = surface(a, .08 + (hash(i, 8) + .5) ** .8 * .88), s = .9 + (hash(i, 9) + .5) * 1; addBlob(b, { x: p[0], y: p[1] + s * .25, z: p[2], rx: s * 1.2, ry: s * .85, rz: s * 1.1, hex: [0x445c34, 0x506639, 0x3b5430][i % 3], jit: .2, sub: 0, seed: 90 + i }); }
for (let i = 0; i < 46; i++) { const q = Math.floor(i / 46 * N), a = ang(q); if (Math.abs(a) < .62) continue; const p = wall(q, 3 + (i * 5) % 11), s = .35 + b.rng() * .55; addBlob(b, { x: p[0], y: p[1], z: p[2], rx: s * 1.2, ry: s * .75, rz: s, hex: [0x55693d, 0x486036, 0x607344][i % 3], jit: .2, sub: 0, seed: 300 + i }); }
for (let i = 0; i < 60; i++) { const q = Math.floor(b.rng() * N), a = ang(q); if (Math.abs(a) < .6) continue; const p = wall(q, M), l = .8 + b.rng() ** 2 * 3.4, c = Math.cos(a) * .16, s = Math.sin(a) * .16, x = p[0] - Math.sin(a) * .5, z = p[2] + Math.cos(a) * .5; addQuad(b, [x - c * .3, p[1] - l, z - s * .3], [x + c * .3, p[1] - l, z + s * .3], [x + c, p[1] + .1, z + s], [x - c, p[1] + .1, z - s], jitter(b, 0x4b6436, .25)); }
await finishModel(b, id, { skirt: { boxes: [[-19, 19, -20, 3]], depth: 3, hex: 0x4a4b4d } });
