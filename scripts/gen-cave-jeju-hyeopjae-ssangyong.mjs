// Entrances of Hyeopjaegul and Ssangyonggul, two lava tubes shown together in
// Hallim Park. Published for Hyeopjaegul: about 100 m long, 10 m wide and 5 m
// high, under shell sand whose lime grows dripstone on black lava. The ground
// rises to the south here, so both mouths open north out of that rise. The two
// portals, stairs, terrace, signs and planting are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, shade, startModel, steps, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { LAVA, hareubang, lavaFace, lavaWall } from './lib/jeju-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(236, [.74, .56, .3]), id = 'cave-jeju-hyeopjae-ssangyong', E0 = 11.8;   // y = 0 is 11.8 m above sea level
// Ground heights in metres, x -30..30 and z -30..35, every 5 m (AWS Terrain Tiles).
const DEM = [[14.9, 14.9, 15, 15.1, 15.4, 15.7, 15.9, 16, 16, 16, 16, 16, 15.8], [14.6, 14.7, 14.9, 15.1, 15.4, 15.7, 15.8, 15.9, 16, 16, 16, 15.9, 15.8], [14.4, 14.6, 14.8, 15.1, 15.3, 15.6, 15.8, 15.9, 15.9, 15.9, 15.9, 15.9, 15.7], [14.2, 14.4, 14.6, 14.9, 15.2, 15.4, 15.6, 15.6, 15.6, 15.6, 15.6, 15.6, 15.5], [14.1, 14.3, 14.5, 14.7, 15, 15.2, 15.3, 15.3, 15.3, 15.2, 15.3, 15.4, 15.4], [14, 14.1, 14.3, 14.4, 14.7, 14.9, 15, 14.9, 14.8, 14.7, 14.8, 14.9, 14.9], [13.8, 13.9, 14, 14.2, 14.3, 14.5, 14.5, 14.4, 14.3, 14.2, 14.3, 14.5, 14.6], [13.6, 13.7, 13.9, 14, 14.2, 14.2, 14.1, 14, 13.9, 13.8, 13.9, 14, 14.1], [13.4, 13.6, 13.7, 13.9, 13.8, 13.7, 13.6, 13.5, 13.4, 13.4, 13.4, 13.6, 13.7], [13.3, 13.5, 13.6, 13.7, 13.6, 13.4, 13.2, 13.1, 13, 13, 13.1, 13.1, 13.3], [13.2, 13.4, 13.4, 13.5, 13.3, 13, 12.8, 12.7, 12.7, 12.7, 12.7, 12.7, 12.8], [13.2, 13.2, 13.3, 13.2, 13, 12.7, 12.6, 12.4, 12.4, 12.4, 12.4, 12.4, 12.5], [13, 13.1, 13.1, 13, 12.8, 12.5, 12.3, 12.2, 12.1, 12.1, 12.1, 12.1, 12.2], [13, 13, 13, 12.9, 12.7, 12.4, 12.2, 12, 11.9, 11.8, 11.8, 11.9, 12]];
const cl = (v, a, c) => Math.min(c, Math.max(a, v)), mix = (a, c, t) => a + (c - a) * t, ss = (a, c, v) => { const t = cl((v - a) / (c - a), 0, 1); return t * t * (3 - 2 * t); };
const T = (x, z) => { const u = cl(x / 5 + 6, 0, 11.999), v = cl(z / 5 + 6, 0, 12.999), i = u | 0, j = v | 0, D = (m, n) => DEM[n][m]; return mix(mix(D(i, j), D(i + 1, j), u - i), mix(D(i, j + 1), D(i + 1, j + 1), u - i), v - j) - E0; };
const hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = ss(0, 1, x - i), v = ss(0, 1, z - j); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
const F = 2.12, P = 2.95;                                              // cave floor and terrace
const caves = [{ x: -11.5, w: 5, h: 3.7, name: '협재굴' }, { x: 10.5, w: 4.3, h: 3.2, name: '쌍용굴' }];

// Lava rise: a ragged front broken by two wide, low mouths; scrub on its back.
const zF = x => 11.6 - 3.4 * ss(14, 28, Math.abs(x)) + 1.5 * Math.exp(-(((x + .5) / 3.4) ** 2)) + (noise(x * .5, 3) - .5) * 1.4;
const hold = (x, z) => ss(-29, -17, x) * (1 - ss(17, 29, x)) * ss(-28, -4, z);
const top = (x, z) => { const t = T(x, z) - .35, s = F + 6 + .8 * Math.exp(-(((x + 11.5) / 7) ** 2)) + (noise(x * .22 + 4, z * .22) - .5) * 1.8; return Math.max(t, t + (s - t) * hold(x, z)); };
const arch = x => { for (const c of caves) { const u = Math.abs(x - c.x) / c.w; if (u < 1) return F + c.h * (1 - u ** 2.8) ** .55 * (1 + (noise(x * 1.3, c.x) - .5) * .22); } return -9; };
const N = 100, M = 7, X = i => { const x = mix(-28, 28, i / N); for (const c of caves) for (const s of BOTH) if (Math.abs(x - c.x - s * c.w) < .28) return c.x + s * c.w * .9999; return x; };
const wall = (i, j) => { const x = X(i), t = j / M, lo = Math.max(arch(x), T(x, zF(x) + 1) - .9), hi = top(x, zF(x) - .6), open = arch(x) > 0, y = mix(lo, hi, t), k = Math.min(1, (hi - lo) / 3);
  const g = Math.floor(i / 3), ledge = ((hash(g, Math.floor(j / 2) + 9) - .5) * 1.1 + (hash(i, j) - .5) * .45) * k * (j === M ? .3 : 1);
  return [x + (hash(i, j + 70) - .5) * .25 * (j > 0), y + (j && j < M ? (hash(i, j + 20) - .5) * .35 * k : 0), zF(x) + ledge + (open ? .5 * t : 1.3 * (1 - t)) - 1.1 * t * t]; };
for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const moss = noise(i * .28, j * .55 + 50) + (hash(i, j + 50) - .5) * .25 > (j > 4 ? .52 : .74), edge = arch(X(i)) > 0 && j === 0;
  addQuad(b, wall(i, j), wall(i + 1, j), wall(i + 1, j + 1), wall(i, j + 1), jitter(b, moss ? 0x55593f : edge ? 0x7d786c : [0x5d5a56, 0x4f4d4b, 0x68645d, 0x565350][Math.floor(hash(Math.floor(i / 2), j) * 4)], .14)); }
// Tubes: the arch runs back and sinks into the dark, with flow lines and lamps.
const K = 6, far = [0x5a554f, 0x4b4743, 0x3b3937, 0x2d2c2c, 0x222223, 0x1b1b1d];
for (const c of caves) { const I = []; for (let i = 0; i <= N; i++) if (Math.abs(X(i) - c.x) <= c.w) I.push(i);
  const q = (i, k) => { const p = wall(i, 0), t = k / K; return [c.x + (p[0] - c.x) * (1 - .3 * t) + (k ? Math.sin(k * 1.9 + i) * .1 : 0), F - .05 + (p[1] - F) * (1 - .42 * t) + .7 * t, p[2] - 8.5 * t]; };
  for (let k = 0; k < K; k++) for (let m = 1; m < I.length; m++) addQuad(b, q(I[m], k), q(I[m - 1], k), q(I[m - 1], k + 1), q(I[m], k + 1), jitter(b, m % 5 === 2 && k < 4 ? shade(0x8f8875, 1 - k * .17) : far[k], .15));
  const end = I.map(i => q(i, K)), g = [c.x, F + .8, end[0][2]]; for (let m = 1; m < end.length; m++) addTri(b, g, end[m], end[m - 1], 0x121214);
  for (let k = 0; k < 5; k++) { const z = t => zF(c.x) + 1.6 - 9.6 * t, w = t => c.w * (1 - .3 * t) + .3, y = t => F + .06 + .85 * Math.min(1, t * 1.6), a = k / 5, e = (k + 1) / 5; addQuad(b, [c.x - w(a), y(a), z(a)], [c.x + w(a), y(a), z(a)], [c.x + w(e), y(e), z(e)], [c.x - w(e), y(e), z(e)], shade(0x57534c, 1 - k * .16)); addQuad(b, [c.x - 1.1, y(a) + .05, z(a)], [c.x + 1.1, y(a) + .05, z(a)], [c.x + 1, y(e) + .05, z(e)], [c.x - 1, y(e) + .05, z(e)], shade(0x7e786c, 1 - k * .14)); }
  for (const s of BOTH) for (const t of [.22, .52, .8]) { const x = c.x + s * c.w * (.78 - .24 * t), z = zF(c.x) - 8.6 * t, y = F + .1 + .85 * Math.min(1, t * 1.6); addBox(b, x - .12, x + .12, y, y + .26, z - .1, z + .1, 0xe4b973, GLOW); }
  // Lime dripstone just inside the lip.
  for (let m = 2; m < I.length - 2; m++) for (let r = 0; r < 2; r++) { if (hash(m, r + c.x) > .72) continue; const k = 1 + r * 2, p = q(I[m], k), l = .25 + hash(m, r + 5) * .75, w = .06 + hash(m, r + 8) * .07; addPolyFrustum(b, { cx: p[0], cz: p[2], y0: p[1] - l, y1: p[1] + .12, r0: .015, r1: w, sides: 5, hex: shade(r ? 0x8d8573 : 0xb0a78f, 1) }); }
}
// Back of the rise.
const G = 4, node = (i, j) => { const x = -28 + i * G, z = j === 9 ? zF(x) - 1.8 : -28 + j * G; return [x, top(x, z) + (j === 9 ? .1 : 0), z]; };
for (let i = 0; i < 14; i++) for (let j = 0; j < 9; j++) { const q = [node(i, j + 1), node(i + 1, j + 1), node(i + 1, j), node(i, j)]; if (q.every(p => p[1] < T(p[0], p[2]))) continue; addQuad(b, ...q, jitter(b, [0x4b5634, 0x555c3a, 0x5e5b40, 0x474f31][Math.floor(noise(i * .5, j * .5 + 8) * 3.99)], .06)); }
for (let i = 0; i < N; i++) { const p = wall(i, M), q = wall(i + 1, M), r = v => [v[0], top(v[0], v[2] - 2.6) + .02, v[2] - 2.6], d = v => [v[0], v[1] + .02, v[2] + .25]; addQuad(b, d(p), d(q), r(q), r(p), jitter(b, 0x4f5936, .14)); const h = hash(i, 90) ** 2 * 1.5; if (h > .25) addTri(b, [mix(p[0], q[0], .5), p[1] - h, p[2] + .36], [q[0], q[1] + .06, q[2] + .26], [p[0], p[1] + .06, p[2] + .26], jitter(b, 0x46542d, .2)); }

// Terrace on a lava wall, with stairs down to each mouth and up from the park.
const Z0 = 18.6, Z1 = 27, W = 21, cells = 1.35;
addBox(b, -W, W, 0, P - .05, Z0, Z1, 0x66625b);
for (let i = 0; i < Math.round(2 * W / cells); i++) for (let j = 0; j < 6; j++) { const w = 2 * W / Math.round(2 * W / cells), x = -W + i * w, z = Z0 + j * 1.4; addQuad(b, [x + .02, P, z + 1.38], [x + w - .02, P, z + 1.38], [x + w - .02, P, z + .02], [x + .02, P, z + .02], jitter(b, [0x79756d, 0x6f6b64, 0x837e74][(i * 2 + j) % 3], .08)); }
const front = wallFrame('front', Z1), gap = [-4.2, 4.2];
for (const [a, e] of [[-W, gap[0]], [gap[1], W]]) { lavaFace(b, front, a, e, 0, P, .02, { size: .62, course: .38 }); lavaWall(b, [[a + (a < 0 ? .25 : 0), Z1 - .3], [e - (e > 0 ? .25 : 0), Z1 - .3]], P - .05, .55, { size: .95, course: .3 }); }
for (const s of ['left', 'right']) lavaFace(b, wallFrame(s, W, 0, (Z0 + Z1) / 2), -(Z1 - Z0) / 2, (Z1 - Z0) / 2, 0, P, .02, { size: .55, course: .38 });
steps(b, { u: 0, w: 8.1, edge: Z1, y0: T(0, 30) - .05, y1: P, n: 12, tread: .33, hex: 0x7a766d, cheek: true, base: 0 });
for (const c of caves) { const w = c.w * 1.5, S = 6; for (let k = 0; k < S; k++) addBox(b, c.x - w / 2, c.x + w / 2, F - .6, P - (k + 1) * (P - F) / (S + 1), Z0 - (k + 1) * .34, Z0 - k * .34, jitter(b, 0x7b776e, .06));
  const zb = Z0 - S * .34; addQuad(b, [c.x - c.w - 1.4, F + .02, zb + .02], [c.x + c.w + 1.4, F + .02, zb + .02], [c.x + c.w + 1.4, F + .02, zF(c.x) - .4], [c.x - c.w - 1.4, F + .02, zF(c.x) - .4], 0x625e57);
  for (const s of BOTH) handrail(b, [[c.x + s * w / 2, P, Z0 + .1], [c.x + s * w / 2, F + .02, zb], [c.x + s * w / 2, F + .02, zb - 1.6]], { hex: 0x5d4a37, r: .045, step: 1.5, h: 1.05 });
  // Name stone beside the stairs, an upright slab of lava.
  const x = c.x + (c.x < 0 ? 1 : -1) * (w / 2 + 1.7), z = Z0 + .9, f = wallFrame('front', z + .22, x); addBox(b, x - 1.45, x + 1.45, P - .1, P + .28, z - .45, z + .5, 0x55524e); addBox(b, x - 1.2, x + 1.2, P + .25, P + 1.75, z - .22, z + .22, 0x47464a); addBox(b, x - 1.05, x + .95, P + 1.72, P + 1.9, z - .18, z + .2, 0x504f50); signText(b, f, c.name, 0, P + 1.02, .62, { d: .012, hex: 0xe5ddc8 }); }
for (const [x0, x1] of [[-W, caves[0].x - 4], [caves[0].x + 4, caves[1].x - 3.5], [caves[1].x + 3.5, W]]) { const r = 7, f = wallFrame('back', -Z0); for (let k = 0; k < r; k++) { const x = mix(x0, x1, (k + .5) / r), s = (x1 - x0) / r * .62; addBlob(b, { x, y: F + .55, z: Z0 - .5 - hash(k, x0) * .8, rx: s, ry: .85 + hash(k, 3) * .4, rz: .9, hex: [0x5a5753, 0x4d4b49, 0x656159][k % 3], jit: .22, sub: 0, seed: 200 + k + Math.round(x0) }); } }

// Notice board, benches, lamps and a pair of stone guardians at the steps.
{ const f = wallFrame('front', 19.3, 0); for (const s of BOTH) addBox(b, s * 1.35 - .07, s * 1.35 + .07, P, P + 2.25, 19.1, 19.26, 0x5c4937); bar(b, f, -1.28, 1.28, P + .8, P + 2.05, -.14, 0, 0x5c4937); panel(b, f, -1.18, 1.18, P + .9, P + 1.95, .012, 0xb5b09c); panel(b, f, -1.08, -.02, P + 1, P + 1.55, .02, 0x58685a); panel(b, f, .1, 1.08, P + 1, P + 1.55, .02, 0x716b5e); signText(b, f, '동굴안내', 0, P + 1.76, .24, { d: .022, hex: 0x3c3a36 }); bar(b, f, -1.6, 1.6, P + 2.22, P + 2.34, -.5, .4, 0x4c3c2e); }
for (const x of [-7, 7]) { addBox(b, x - 1, x + 1, P + .36, P + .46, 25.3, 25.8, 0x8a7258); for (const s of BOTH) addBox(b, x + s * .7 - .13, x + s * .7 + .13, P, P + .36, 25.35, 25.75, LAVA); }
for (const s of BOTH) hareubang(b, s * 5.5, 28.3, T(s * 5.5, 28.3), 1.02);
for (const [x, z] of [[-19.4, 25.6], [19.4, 25.6], [-3.6, 25.6], [3.6, 25.6]]) { addBox(b, x - .07, x + .07, P, P + 1, z - .07, z + .07, 0x47474a); addBox(b, x - .11, x + .11, P + 1, P + 1.2, z - .11, z + .11, 0xe6c98f, GLOW); }

// Subtropical planting: two slim fan palms, cycads, ferns and evergreen scrub.
const frond = (o, a, l, lift, droop, w, hex) => { o = o.map(v => v + (hash(a * 7, l) - .5) * .05); const c = Math.cos(a), s = Math.sin(a), at = (t, k) => [o[0] + c * l * t - s * w * k, o[1] + lift * t - droop * t * t - Math.abs(k) * w * .35, o[2] + s * l * t + c * w * k]; for (const [t0, t1, k0, k1] of [[0, .45, .15, 1], [.45, 1, 1, .1]]) for (const m of BOTH) for (const flip of [0, 1]) { const q = [at(t0, 0), at(t1, 0), at(t1, m * k1), at(t0, m * k0)]; addQuad(b, ...(flip ? q.reverse() : q), shade(hex, (flip ? .7 : 1) * (.85 + hash(a * 9, t0 + m) * .3))); } };
for (const [x, z, h] of [[-19.2, 21.4, 6.4], [19, 21.2, 5.8]]) { for (let i = 0; i < 5; i++) addStrut(b, [x + .06 * i * i / 3, P + h * i / 5, z], [x + .06 * (i + 1) ** 2 / 3, P + h * (i + 1) / 5, z], .17 - i * .014, i % 2 ? 0x6d6355 : 0x615749); const o = [x + .5, P + h, z]; for (let k = 0; k < 13; k++) frond(o, k * 2.4, 1.5 + hash(k, 4) * .35, 1.3 - k * .16, 1.1, .36, 0x4d6236); for (let k = 0; k < 6; k++) frond([o[0], o[1] - .1, o[2]], k * 1.05, .75, -.7, .5, .22, 0x7b6a48); }
for (const [x, z] of [[-3, 14.2], [1.6, 14.6], [-18.6, 16.2], [17.2, 16.4], [-20.4, 24], [20.2, 24]]) { const y = Math.abs(x) > 20 ? P : F + 1.1; addPolyFrustum(b, { cx: x, cz: z, y0: y - .5, y1: y + .5, r0: .24, r1: .2, sides: 6, hex: 0x5d5042 }); for (let k = 0; k < 11; k++) frond([x, y + .48, z], k * 2.4, 1.15, .75 - (k % 3) * .3, .75, .17, 0x43592f); }
for (let i = 0, n = 0; n < 44 && i < 500; i++) { const x = mix(-26, 26, hash(i, 811)), z = mix(-20, 12, hash(i, 812)), d = zF(x) - z; if (d < 1.4 || top(x, z) < T(x, z) + .1) continue; if (d > 6 && hash(i, 813) > .4) continue; n++; const s = n % 3 ? .55 + hash(i, 814) * .4 : 1 + hash(i, 814) * .7; addBlob(b, { x, y: top(x, z) + s * .3, z, rx: s * 1.25, ry: s * .85, rz: s * 1.1, hex: [0x40542d, 0x4b5c33, 0x384a29, 0x56603a][i % 4], jit: .2, sub: 0, seed: 60 + i }); }
for (let i = 0; i < 26; i++) { const k = Math.floor(hash(i, 821) * N), p = wall(k, 2 + Math.floor(hash(i, 822) * 5)); if (arch(X(k)) > 0 && hash(i, 823) > .5) continue; for (let m = 0; m < 4; m++) frond([p[0], p[1], p[2] - .1], .5 + m * .7, .55, .22, .5, .09, 0x4f6636); }
addBox(b, -10, -9, 0, .4, 0, 1, 0x4b4a48);   // foundation: the datum lies in the ground
await finishModel(b, id, { fine: 1 });
