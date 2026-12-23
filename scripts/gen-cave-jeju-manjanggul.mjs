// Manjanggul lava tube, Jeju: visitor hall of three flat-roofed blocks on the
// mapped plan (front faces the lane from the west), the white-roofed stair house
// behind it and the small collapse pit with the tube mouth in the wood beyond.
// Terrain cannot be cut here, so the pit floor sits on the ground inside a low
// basalt rim. Heights and facades are estimated.
import { BOTH, GLOW, addBox, addQuad, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, paving, startModel, steps, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { LAVA, hareubang, lavaFace, lavaWall } from './lib/jeju-kit.mjs';

const b = startModel(1946, [.7, .56, .32]), id = 'cave-jeju-manjanggul', g = 1.5;   // real ground is y = 1.5
const F = g + .15, STONE = 0x65625d, RENDER = 0xbab3a4, ROOF = 0x7c776d, COPING = 0x9f9a8e, DARK = 0x4a4d4f, BLUE = 0x2f4f86;

// ---- visitor hall: blocks [x0, x1, z0, z1, roof]
const N = [-25.4, -13.2, -5.9, 12.6, g + 7.4], M = [-13.2, 6, -2.2, 15, g + 6], S = [6, 29.8, -3.1, 12.5, g + 4.1];
function block([x0, x1, z0, z1, top], { roof = ROOF, para = .55 } = {}) {
  addBox(b, x0 + .02, x1 - .02, -2.6, F, z0 + .02, z1 - .02, 0x5a5752);
  addBox(b, x0 + .1, x1 - .1, F, top - .12, z0 + .1, z1 - .1, RENDER);
  addBox(b, x0 + .1, x1 - .1, top - .12, top, z0 + .1, z1 - .1, roof);
  for (const [a, c, d, e] of [[x0 - .12, x1 + .12, z1 - .2, z1 + .12], [x0 - .12, x1 + .12, z0 - .12, z0 + .2], [x0 - .12, x0 + .2, z0 + .2, z1 - .2], [x1 - .2, x1 + .12, z0 + .2, z1 - .2]])
    addBox(b, a, c, top - .3, top + para, d, e, COPING, 0, { bottom: true });
}
block(N); block(M, { para: .35 }); block(S, { para: .4 });
const at = (side, k, c) => ({ front: (u, y, d = 0) => [u, y, k + d], back: (u, y, d = 0) => [-u, y, k - d], left: (u, y, d = 0) => [k - d, y, u], right: (u, y, d = 0) => [k + d, y, -u] }[side]);
const win = (f, u0, u1, y0, y1, cols, lit = .4) => curtainWall(b, f, u0, u1, y0, y1, { cols, rows: 1, lit, glass: 0x456070, frame: DARK, d: .02, depth: .08 });

// North block: two storeys, tall blue glazing on the lane, lava stone below.
let f = at('front', N[3]);
lavaFace(b, f, N[0], N[1], g - 1.9, g + 1.2, .06); 
curtainWall(b, f, -23.6, -16.2, g + 1.3, g + 6.7, { cols: 6, rows: 4, glass: BLUE, frame: 0x9aa3ab, lit: 0, d: .03 });
bar(b, f, -24, -15.8, g + 6.7, g + 6.95, 0, .5, DARK);
f = at('left', N[0]);
lavaFace(b, f, N[2], N[3], g - 2, g + 1.2, .06, { size: .6, course: .4 });
for (const y of [1.7, 4.7]) for (const u of [-4.6, -.4, 3.8, 8]) win(f, u, u + 2.8, g + y, g + y + 1.5, 2);
f = at('back', N[2]);
for (const y of [1.7, 4.7]) for (const u of [14.6, 18.6, 22]) win(f, u, u + 2.4, g + y, g + y + 1.4, 2);

// Middle block: glazed entrance hall under a flat canopy, name on the fascia.
f = at('front', M[3]);
lavaFace(b, f, M[0], -9.4, g - .9, g + 4.3, .07); lavaFace(b, f, 3.2, M[1], g - .5, g + 4.3, .07);
curtainWall(b, f, -9.3, 3.1, F, g + 3.1, { cols: 9, rows: 1, lit: .55, glass: 0x496675, frame: DARK, d: .02 });
for (const u of [-3.8, -2.4]) { bar(b, f, u - .03, u + .03, F + .9, F + 1.5, .1, .16, 0xb8bdbf); }
bar(b, f, M[0], M[1], g + 4.3, g + 5.75, -.05, .1, 0xa39a88);
addBox(b, -10.2, 4, g + 3.15, g + 3.5, M[3] - .1, M[3] + 3.2, DARK, 0, { bottom: true });
for (const x of [-9.8, -3.1, 3.6]) addBox(b, x - .11, x + .11, g - .6, g + 3.15, M[3] + 2.7, M[3] + 2.92, 0x6d7374);
for (const x of [-6.6, .4]) addBox(b, x - .5, x + .5, g + 3.12, g + 3.15, M[3] + 1.2, M[3] + 1.5, 0xf0d6a4, GLOW, { bottom: true });
signText(b, f, '만장굴', -3.1, g + 4.5, 1.05, { d: .13, hex: 0x33302c, w: .13 });
f = at('right', M[1]); win(f, -14, -13, g + 4.4, g + 5.3, 1);
f = at('back', M[2]);
for (const u of [-2, 2.6, 7.2]) win(f, u, u + 3.2, g + 1.2, g + 2.9, 3);
bar(b, f, 4.8 - .55, 4.8 + .55, F, g + 2.5, .02, .08, 0x5a4a3a);
// Stair nib at the back and the way through to the cave.
addBox(b, -1, 3.8, -1.2, g + 3.4, -4.9, -2.2, RENDER); addBox(b, -1.15, 3.95, g + 3.4, g + 3.62, -5.05, -2.2, COPING, 0, { bottom: true });
f = at('back', -4.9); curtainWall(b, f, -3, -.2, F, g + 2.6, { cols: 3, rows: 1, lit: .6, frame: DARK, d: .02 });
// Roof terrace: green strip and rail along the back, plant, hatch.
addBox(b, -12.7, 5.6, M[4], M[4] + .1, M[2] + .3, 1.4, 0x4f7a62);
handrail(b, [[-12.9, M[4] + .3, -1.95], [5.75, M[4] + .3, -1.95], [5.75, M[4] + .3, 14.7]], { h: .8, step: 2.4, rails: 2, hex: 0xc4c6c2 });
for (let i = 0; i < 9; i++) addBlob(b, { x: -11.6 + i * 2, y: M[4] + .35, z: -.7 + (i % 3) * .5, rx: .7, ry: .4, rz: .6, hex: [0x4b6338, 0x55693d][i % 2], jit: .2, sub: 0, seed: 60 + i });
const unit = (x, z, y, w = 1, d = .8, h = 1) => { addBox(b, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, 0xa7aaa8); addBox(b, x - w / 2 + .12, x + w / 2 - .12, y + h, y + h + .03, z - d / 2 + .1, z + d / 2 - .1, 0x5a5d5e); };
for (const x of [-10.6, -9.2, -7.8]) unit(x, 5.2, M[4]);
addBox(b, -1.2, 2.4, M[4], M[4] + 2.2, 4, 7.2, RENDER); addBox(b, -1.35, 2.55, M[4] + 2.2, M[4] + 2.38, 3.85, 7.35, COPING, 0, { bottom: true }); f = at('front', 7.2); bar(b, f, .1, 1.1, M[4] + .05, M[4] + 2, 0, .05, 0x586066);
for (const [x, z] of [[-22.6, -2.6], [-21, -2.6], [-16.6, 2]]) unit(x, z, N[4], 1.3, 1, 1.1);
for (const [x, z] of [[14, 0], [15.6, 0], [24, -.6]]) unit(x, z, S[4]);

// South wing: one storey, covered walk with a pale roof along the lane.
f = at('front', S[3]);
lavaFace(b, f, S[0], S[1], g - .5, g + .9, .05, { size: .55, course: .35 });
for (let i = 0; i < 6; i++) { const u = 7.2 + i * 3.75; win(f, u, u + 2.9, g + .98, g + 3.1, 3, .45); }
f = at('right', S[1]); lavaFace(b, f, -S[3], -S[2], g - 1.5, g + .9, .05); for (const u of [-11, -6, -1]) win(f, u, u + 3, g + 1.2, g + 2.9, 3);
f = at('back', S[2]); for (let i = 0; i < 5; i++) win(f, -28.6 + i * 4.5, -26 + i * 4.5, g + 1.3, g + 2.9, 2);
addBox(b, 6.6, 28.4, g + 2.95, g + 3.13, S[3] + .1, S[3] + 3.7, 0xb9b9b2, 0, { bottom: true });
for (let x = 7.2; x < 28.5; x += 4.16) addBox(b, x - .08, x + .08, -.2, g + 2.95, S[3] + 3.2, S[3] + 3.36, 0x6d7374);
addBox(b, 6.1, 28.6, -1.2, g + .02, S[3], S[3] + 3.9, 0x77736b);

// Forecourt steps, planter wall and guardians at the entrance.
paving(b, -10.4, 4.2, M[3], M[3] + 3.4, F, { size: 1.4, hex: 0x827d74 });
steps(b, { u: -3.1, w: 14.6, edge: M[3] + 3.4, y0: g - .55, y1: F, n: 3, hex: 0x827d74, base: -1.4 });
addBox(b, -10.4, 4.2, -1.4, F - .02, M[3], M[3] + 3.38, 0x6a665f);
lavaWall(b, [[-25, 14.4], [-13.4, 14.8]], -.9, 1.7);
for (let i = 0; i < 7; i++) addBlob(b, { x: -24.2 + i * 1.7, y: .6 - i * -.05, z: 13.5, rx: .9, ry: .7, rz: .6, hex: 0x4b6338, jit: .2, sub: 0, seed: 90 + i });
for (const s of BOTH) hareubang(b, -3.1 + s * 6.4, M[3] + 2.6, F, .95);

// ---- stair house over the way down: white sheet roof on lava walls
const H = [-5.6, 6.8, -14.6, -8.2], hy = g + 2.7, r = 1.1, hm = (H[2] + H[3]) / 2;
for (const s of ['back', 'front']) { const w = s === 'back' ? at(s, H[2]) : at(s, H[3]), k = s === 'back' ? -1 : 1, [a, c] = k < 0 ? [-H[1], -H[0]] : [H[0], H[1]];
  for (const [p, q] of k < 0 ? [[a, -3.2], [.2, c]] : [[a, -.6], [2.9, c]]) { lavaFace(b, w, p, q, g - .7, g + 1.1, .05); win(w, p + .2, q - .2, g + 1.15, hy - .1, 4, .3); addBox(b, ...(k < 0 ? [-q, -p] : [p, q]), hy - .12, hy, k < 0 ? H[2] : H[3] - .15, k < 0 ? H[2] + .15 : H[3], 0x8d9499); }
}
for (const x of [H[0], H[1]]) { const w = at(x < 0 ? 'left' : 'right', x), z = x < 0 ? [H[2], H[3]] : [-H[3], -H[2]]; lavaFace(b, w, ...z, g - .7, g + 1.1, .05); win(w, z[0] + .1, z[1] - .1, g + 1.15, hy - .1, 4, .3); const t = [w(z[0], hy, 0), w(z[1], hy, 0), w((z[0] + z[1]) / 2, hy + r - .05, 0)]; addTri(b, ...t, 0x9ca2a4); addTri(b, t[1], t[0], t[2], 0x5d6163); }
for (const s of BOTH) { const e = s > 0 ? H[3] + .45 : H[2] - .45, y = hy - .12, n = 14;
  for (let i = 0; i < n; i++) { const x0 = H[0] - .4 + (H[1] - H[0] + .8) * i / n, x1 = H[0] - .4 + (H[1] - H[0] + .8) * (i + 1) / n, q = [[x0, y, e], [x1, y, e], [x1, hy + r, hm], [x0, hy + r, hm]]; if (s < 0) q.reverse(); addQuad(b, ...q, i % 2 ? 0xd2d3cf : 0xc6c8c5); addQuad(b, ...q.map(p => [p[0], p[1] - .06, p[2]]).reverse(), 0x7d8183); } }
addBox(b, H[0], H[1], -1.2, g + .06, H[2], H[3], 0x4c4a48); for (let i = 0; i < 6; i++) addQuad(b, [-.4, g + .08, H[2] + .3 + i], [2.9, g + .08, H[2] + .3 + i], [2.9, g + .08, H[2] - .45 + i], [-.4, g + .08, H[2] - .45 + i], 0x5c5a57);
f = at('front', H[3]); bar(b, f, -.6, 2.9, g + 2.3, hy + .25, -.05, .55, 0x55482f); signText(b, f, '동굴 입구', 1.15, g + 2.45, .34, { d: .57, hex: 0xe6e0d0, w: .13 });
addBox(b, -.4, 2.8, -1, g + .1, -8.4, -4.9, 0x77736b);

// ---- collapse pit in the wood
const K = 48, CX = 1.5, CZ = -21.6, mix = (a, c, t) => a + (c - a) * t, ease = (a, c, t) => { t = Math.min(1, Math.max(0, (t - a) / (c - a))); return t * t * (3 - 2 * t); };
const hash = (i, j) => { const v = Math.sin(((i % K) + K) % K * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v) - .5; };
const ang = i => i / K * Math.PI * 2, back = a => (1 - Math.cos(a)) / 2, R = a => 5 + Math.sin(a * 3 + 1) * .3 + Math.sin(a * 7) * .15;
const rimY = a => g + .05 + (3.3 + Math.sin(a * 5) * .25) * ease(.05, .6, back(a)), out = a => mix(1.6, 5.6, ease(.05, .85, back(a)));
const pol = (a, q, y) => [CX + Math.sin(a) * q, y, CZ + Math.cos(a) * q], HALF = .62, arch = a => { const u = Math.abs(a - Math.PI) / HALF; return u < 1 ? g + .1 + 2.35 * (1 - u ** 2.6) ** .5 : g - .1; };
const W = 5, wp = (i, j) => { const a = ang(i), t = j / W, k = ease(.1, .6, back(a)); return pol(a, R(a) + (hash(i >> 1, j) * .6 + hash(i, j) * .3) * k * (j === W ? .4 : 1) - k * .7 * t * t, mix(arch(a), rimY(a), t) + (j && j < W ? hash(i, j + 20) * .2 * k : 0)); };
for (let i = 0; i < K; i++) for (let j = 0; j < W; j++) { if (rimY(ang(i)) < g + .25) continue; const d = .55 + .45 * j / W; addQuad(b, wp(i + 1, j), wp(i, j), wp(i, j + 1), wp(i + 1, j + 1), jitter(b, j > 3 && hash(i, j + 50) > .1 ? 0x505a3a : [0x3f3e3c, 0x4b4a47, 0x575551, 0x5f5c58, 0x64605b][j], .2)); }
const L = 5, soil = (i, j) => { const a = ang(i), t = j / L, h = rimY(a) - g; if (!j) return wp(i, W); return pol(a, R(a) - .7 * ease(.1, .6, back(a)) + out(a) * t, j === L ? -.4 : g + h * (1 - t * t) + hash(i, j + 80) * .35 * Math.min(1, h / 2)); };
for (let i = 0; i < K; i++) if (rimY(ang(i)) > g + .25) for (let j = 0; j < L; j++) addQuad(b, soil(i + 1, j), soil(i, j), soil(i, j + 1), soil(i + 1, j + 1), jitter(b, hash(i, j + 120) > .3 ? 0x605e59 : [0x4c5a35, 0x546339, 0x5b5a3c][(i + j) % 3], .16));
const i0 = Math.ceil((Math.PI - HALF) / (2 * Math.PI) * K), i1 = K - i0, tube = (i, k) => { const p = wp(i, 0), t = k / 4; return [CX + (p[0] - CX) * (1 - .25 * t), g + .1 + (p[1] - g - .1) * (1 - .5 * t), p[2] - 3.4 * t]; };
for (let k = 0; k < 4; k++) for (let i = i0 - 1; i <= i1; i++) addQuad(b, tube(i + 1, k + 1), tube(i, k + 1), tube(i, k), tube(i + 1, k), jitter(b, [0x3f3c3a, 0x302e2d, 0x232222, 0x1b1b1c][k], .12));
for (let i = i0 - 1; i <= i1; i++) addTri(b, [CX, g + .1, tube(i, 4)[2]], tube(i + 1, 4), tube(i, 4), 0x151516);
for (let i = 0; i < 24; i++) { const A = ang(i * 2), B = ang(i * 2 + 2); addTri(b, [CX, g + .06, CZ], pol(A, 3, g + .06), pol(B, 3, g + .06), jitter(b, 0x3f3d3a, .12)); addQuad(b, pol(A, 3, g + .06), pol(A, 5.6, g + .06), pol(B, 5.6, g + .06), pol(B, 3, g + .06), jitter(b, 0x37352f, .14)); }
addQuad(b, [CX - 2.8, g + .065, -26], [CX + 2.8, g + .065, -26], [CX + 2.2, g + .065, -30], [CX - 2.2, g + .065, -30], 0x252423);
// Steel way in, as renewed in 2026, with low lamps.
addBox(b, CX - 1.1, CX + 1.1, -.8, g + .16, -28.6, H[2], 0x868c8d);
for (const s of BOTH) { handrail(b, [[CX + s * 1.05, g + .16, H[2] - .1], [CX + s * 1.05, g + .16, -28.4]], { step: 1.9, hex: 0x9aa0a1 }); for (const z of [-24.5, -27.4]) addBox(b, CX + s * 1.35 - .06, CX + s * 1.35 + .06, g + .1, g + .5, z - .06, z + .06, 0xe0b878, GLOW); }
for (const [x, z, s] of [[-2.2, -23, .7], [-1.6, -24.6, .85], [4.8, -23.6, .65], [5.2, -21.4, .5], [-2.4, -20.6, .45]]) addBlob(b, { x, y: g + s * .3, z, rx: s, ry: s * .62, rz: s * .85, hex: LAVA, jit: .22, sub: 0, seed: Math.round(x * 9) + 400 });
for (let i = 0; i < 34; i++) { const a = mix(.95, 5.35, (i * 13 % 34) / 33), t = .1 + (hash(i, 8) + .5) * .75, h = rimY(a) - g, p = pol(a, R(a) - .5 + out(a) * t, g + h * (1 - t * t)), s = .45 + (hash(i, 9) + .5) * .6; addBlob(b, { x: p[0], y: p[1] + s * .25, z: p[2], rx: s * 1.2, ry: s * .75, rz: s, hex: [0x4b6338, 0x55693d, 0x415a33][i % 3], jit: .2, sub: i % 5 ? 0 : 1, seed: 90 + i }); }
await finishModel(b, id, { quantum: .002 });
