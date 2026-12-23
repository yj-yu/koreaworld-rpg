// Entrance 2 of Manjanggul lava tube, Jeju: the pit left by a fallen ceiling,
// a stair down to the dark mouth, forest on the rim and a low ticket office.
// Terrain cannot be cut here, so the pit floor sits on the ground inside a
// raised basalt rim. Every dimension is estimated.
import { BOTH, GLOW, HUE, addBox, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { LAVA, hareubang, lavaFace, lavaWall, oldTree } from './lib/jeju-kit.mjs';

const b = startModel(1946, [.7, .56, .32]), id = 'cave-jeju-manjanggul', g = 1.5;   // real ground is y = 1.5
const N = 120, CX = 1, CZ = -4, mix = (a, c, t) => a + (c - a) * t;
const ease = (a, c, t) => { t = Math.min(1, Math.max(0, (t - a) / (c - a))); return t * t * (3 - 2 * t); };
const hash = (i, j) => { const v = Math.sin((i % N) * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v) - .5; };
const ang = i => i / N * Math.PI * 2;                       // 0 is the front (+Z)
const back = a => (1 - Math.cos(a)) / 2;
const wob = a => Math.sin(a * 3 + 1) * .4 + Math.sin(a * 7) * .25;
const R = a => 7.9 + wob(a), rimY = a => g + .12 + (6.1 + Math.sin(a * 5) * .35) * ease(.05, .8, back(a));
const out = a => mix(3.4, 10.2, ease(.05, .85, back(a)));
const at = (a, r, y) => [CX + Math.sin(a) * r, y, CZ + Math.cos(a) * r];
const HALF = .62, arch = a => { const u = Math.abs(a - Math.PI) / HALF; return u < 1 ? g + .2 + 4.1 * (1 - u ** 2.6) ** .5 : g; };

// Pit wall in ledged, broken basalt, overhanging above the mouth.
const M = 9, wallPt = (i, j) => {
  const a = ang(i), lo = arch(a), t = j / M, y = mix(lo, rimY(a), t), k = ease(.1, .6, back(a));
  const ledge = (hash(Math.floor(i / 3), j) * .75 + hash(i, j) * .35) * k * (j === M ? .5 : 1);
  return at(a, R(a) + ledge - k * 1.1 * t ** 2 + (t < .25 ? .25 : 0), y + (j && j < M ? hash(i, j + 20) * .22 * k : 0));
};
for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
  if (rimY(ang(i)) < g + .3) continue;
  const moss = j > 5 && hash(i, j + 50) > .1;
  addQuad(b, wallPt(i + 1, j), wallPt(i, j), wallPt(i, j + 1), wallPt(i + 1, j + 1), jitter(b, moss ? 0x57603f : j % 3 ? 0x5d5b58 : 0x6b6762, .22));
}
// The tube: the arch swept back and down into the dark, with flow ledges.
const deep = 6, tube = (i, k) => { const p = wallPt(i, 0), t = k / deep, flow = Math.sin(k * 1.9 + i * .3) * .12;
  return [CX + (p[0] - CX) * (1 - .26 * t) + (k ? flow : 0), g + .2 + (p[1] - g - .2) * (1 - .55 * t), p[2] - 6.2 * t]; };
const i0 = Math.ceil((Math.PI - HALF) / (2 * Math.PI) * N), i1 = N - i0;
for (let k = 0; k < deep; k++) for (let i = i0 - 1; i <= i1; i++)
  addQuad(b, tube(i + 1, k + 1), tube(i, k + 1), tube(i, k), tube(i + 1, k), jitter(b, [0x4f4b47, 0x423f3d, 0x363433, 0x2b2a2a, 0x222122, 0x1b1b1c][k], .16));
for (let i = i0 - 1; i <= i1; i++) addTri(b, [CX, g + .2, tube(i, deep)[2]], tube(i + 1, deep), tube(i, deep), 0x151516);
for (const s of BOTH) for (let k = 1; k < 5; k++) { const p = tube(s < 0 ? i0 + 1 : i1 - 1, k); addBox(b, p[0] + s * .5 - .07, p[0] + s * .5 + .07, g + .75, g + .87, p[2] - .16, p[2] + .16, 0xe0b878, GLOW); addBox(b, p[0] + s * .5 - .04, p[0] + s * .5 + .04, g, g + .75, p[2] - .04, p[2] + .04, 0x4a4b4b); }

// Rim and outer slope: soil, moss and low scrub over lava.
const L = 10, soil = (i, j) => { const a = ang(i), t = j / L, top = wallPt(i, M); if (!j) return top;
  const h = rimY(a) - g; return at(a, R(a) - 1.1 * ease(.1, .6, back(a)) + out(a) * t, j === L ? 0 : g + h * (1 - t * t) + (hash(i, j + 80) * .5 + (j === 1 ? .15 : 0)) * Math.min(1, h / 2)); };
for (let i = 0; i < N; i++) if (rimY(ang(i)) > g + .3) for (let j = 0; j < L; j++) {
  const rock = hash(i, j + 120) > .36;
  addQuad(b, soil(i + 1, j), soil(i, j), soil(i, j + 1), soil(i + 1, j + 1), jitter(b, rock ? 0x605e59 : [0x4c5a35, 0x546339, 0x5b5a3c, 0x4a5733][(i + j * 3) % 4], .16));
}
const surface = (a, t) => { const h = rimY(a) - g; return at(a, R(a) - .6 + out(a) * t, g + h * (1 - t * t)); };

// Pit floor with rubble, and the steel walkway into the tube.
const F = g + .2;
const ground = (i, j) => { const e = j * 1.72, a = ang(i * 3) + (j % 2 ? .04 : 0) + hash(i * 3, j + 200) * .05; return at(a, j === 5 ? 8.75 : e + hash(i * 3, j + 210) * .5 * (j ? 1 : 0), F + (j && j < 5 ? hash(i * 3, j + 220) * .12 : 0)); };
for (let i = 0; i < 40; i++) { addTri(b, [CX, F, CZ], ground(i, 1), ground(i + 1, 1), jitter(b, 0x5a5650, .1)); for (let j = 1; j < 5; j++) addQuad(b, ground(i, j), ground(i, j + 1), ground(i + 1, j + 1), ground(i + 1, j), jitter(b, (i + j) % 3 ? 0x5a5650 : 0x635e55, .14)); }
// Lava kerb and gravel between the pit floor and the court.
addQuad(b, [-6.8, g + .05, 5.6], [8.4, g + .05, 5.6], [8.6, g + .05, .4], [-6.6, g + .05, .4], 0x6d685f);
for (let i = -10; i <= 10; i++) { const a = ang(i) * 1.35; if (Math.abs(i) > 2) { const p = at(a, 8.9, g); addBlob(b, { x: p[0], y: g + .16, z: p[2], rx: .42, ry: .3 + b.rng() * .12, rz: .34, hex: 0x605d59, jit: .2, sub: 0, seed: 700 + i }); } }
addQuad(b, [CX - 4.2, F + .005, -11], [CX + 4.2, F + .005, -11], [CX + 3.4, F + .005, -18], [CX - 3.4, F + .005, -18], 0x33312f);
const rock = (x, z, y, s) => addBlob(b, { x, y: y + s * .3, z, rx: s, ry: s * .62, rz: s * .85, hex: 0x5e5b57, jit: .22, sub: 0, seed: Math.round(x * 91 + z * 37) + 400 });
for (const [x, z, s] of [[-5.4, -6.4, .9], [-4.6, -8.3, 1.15], [-6, -4, .7], [-3.7, -9.7, .7], [6.7, -9.2, .8], [5.8, -7.6, .55], [-5.7, -1.4, .5], [7.4, -4.4, .45], [-3.4, -7.4, .4]]) rock(x, z, F, s);
const steel = 0x9aa0a1;
addBox(b, CX - 1.2, CX + 1.2, F, F + .16, -17, -6.2, 0x7f8586);
for (let z = -16.9; z < -6.3; z += .45) addBox(b, CX - 1.16, CX + 1.16, F + .16, F + .175, z, z + .38, 0x8c9293);
for (const s of BOTH) handrail(b, [[CX + s * 1.15, F + .16, -6.3], [CX + s * 1.15, F + .16, -16.5]], { step: 1.7, hex: steel });

// Open stair: up from the court to a landing on the rim, then down inside.
function flight(p, q, w, n) {
  const l = Math.hypot(q[0] - p[0], q[2] - p[2]), d = [(q[0] - p[0]) / l, (q[2] - p[2]) / l], s = [-d[1], d[0]];
  const pt = (t, k, y) => [mix(p[0], q[0], t) + s[0] * k * w / 2, y, mix(p[2], q[2], t) + s[1] * k * w / 2];
  for (let i = 0; i < n; i++) {
    const y = mix(p[1], q[1], (i + 1) / n), a = i / n, c = (i + 1.05) / n;
    addQuad(b, pt(a, 1, y), pt(c, 1, y), pt(c, -1, y), pt(a, -1, y), i % 2 ? 0x8b9091 : 0x949a9b);
    addQuad(b, pt(a, -1, y - .06), pt(a, 1, y - .06), pt(a, 1, y), pt(a, -1, y), 0x6d7273);
  }
  for (const k of BOTH) {
    addQuad(b, pt(0, k, p[1] - .22), pt(1, k, q[1] - .22), pt(1, k, q[1] + .1), pt(0, k, p[1] + .1), 0x6f7677);
    handrail(b, [pt(0, k, p[1]), pt(1, k, q[1])], { step: 1.6, hex: steel });
  }
}
const D = g + 4.7, deck = [[8.2, 11.2], [-3.6, .4]];
flight([9.8, g + .05, 12.2], [9.8, D, .4], 2.2, 28);
addBox(b, ...deck[0], D - .18, D, ...deck[1], 0x8b9091, 0, { bottom: true });
for (const [x, z] of [[8.4, .2], [11, .2], [11, -3.4], [9.8, 5], [9.8, 8.4]]) addBox(b, x - .09, x + .09, 0, z > 1 ? g + (12.2 - z) / 11.8 * 4.5 : D - .1, z - .09, z + .09, 0x757c7d);
handrail(b, [[10.95, D, .35], [11.15, D, .35], [11.15, D, -3.55], [8.25, D, -3.55]], { hex: steel, step: 1.5 });
handrail(b, [[8.65, D, .35], [8.25, D, .35], [8.25, D, -.1]], { hex: steel });
flight([8.2, D, -1.4], [3.1, F, -6.9], 2, 26);
// Safety rail round the rest of the rim.
for (let i = 0; i < N; i += 3) { const a = ang(i); if (back(a) < .22 || (a > 1.0 && a < 2.05)) continue; const p = surface(a, .1), q = surface(ang(i + 3), .1); for (const h of [.55, 1.05]) addStrut(b, [p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]], .03, 0x6b5a45); addStrut(b, [p[0], p[1] - .3, p[2]], [p[0], p[1] + 1.12, p[2]], .055, 0x5f4d3a); }

// Evergreen forest on the rim, ferns and hanging creepers at its edge.
for (const [a, t, h, sp] of [[2.35, .36, 5.5, 3.5], [3.3, .42, 5.8, 3.8], [4.05, .32, 5.3, 3.5], [4.75, .52, 5, 3.1], [2.8, .74, 5.2, 3.4], [3.8, .78, 5, 3.4], [1.75, .7, 4.2, 2.6]]) {
  const p = surface(a, t); oldTree(b, p[0], p[2], p[1] - .3, { h, spread: sp, lean: [-Math.sin(a) * .8, -Math.cos(a) * .8], leaves: 175, blobs: 8, hex: [0x3f5a34, 0x486339, 0x3a5432][Math.round(a * 10) % 3] });
}
for (let i = 0; i < 44; i++) { const a = mix(1.15, 5.2, (i * 17 % 44) / 43) + hash(i, 7) * .1, p = surface(a, .12 + (hash(i, 8) + .5) * .72), s = .5 + (hash(i, 9) + .5) * .6;
  addBlob(b, { x: p[0], y: p[1] + s * .3, z: p[2], rx: s * 1.2, ry: s * .75, rz: s, hex: [0x4b6338, 0x55693d, 0x415a33][i % 3], jit: .2, sub: i % 4 ? 0 : 1, seed: 90 + i }); }
const frond = (p, l, a, up, hex) => { const d = [Math.sin(a), Math.cos(a)], w = l * .2, m = [p[0] + d[0] * l * .55, p[1] + up, p[2] + d[1] * l * .55], e = [p[0] + d[0] * l, p[1] + up * .2, p[2] + d[1] * l];
  addQuad(b, p, [m[0] + d[1] * w, m[1], m[2] - d[0] * w], e, [m[0] - d[1] * w, m[1], m[2] + d[0] * w], hex); };
for (let i = 0; i < 74; i++) { const a = mix(1.2, 5.15, i / 73), p = i % 3 ? surface(a, .03 + (hash(i, 31) + .5) * .3) : wallPt(Math.round(a / 2 / Math.PI * N), 5 + i % 4); for (let k = 0; k < 5; k++) frond(p, .55 + b.rng() * .5, k * 1.26 + i, .3, jitter(b, 0x5b7a3c, .25)); }
for (let i = 0; i < 44; i++) { const a = mix(1.7, 4.6, i / 43) + (b.rng() - .5) * .16, p = at(a, R(a) - 1.2 + b.rng() * .15, rimY(a) + .1), l = .3 + b.rng() ** 2.2 * 2.3, c = Math.cos(a) * .13, s = -Math.sin(a) * .13; addQuad(b, [p[0] - c, p[1], p[2] - s], [p[0] + c, p[1], p[2] + s], [p[0] + c * .4, p[1] - l, p[2] + s * .4], [p[0] - c * .4, p[1] - l, p[2] - s * .4], jitter(b, 0x4b6436, .25)); }

// Court: slabs, dry-stone walls, guardians, blank map board, lamps.
paving(b, -6.8, 8.4, 5.6, 17.4, g + .06, { size: 1.18, hex: 0x827d74 });
addBox(b, -6.9, 8.5, 0, g + .04, 5.5, 17.5, 0x6a665f);
lavaWall(b, [[-7.2, 6.4], [-7.2, 9]], g - .3, 1.15); lavaWall(b, [[11.8, 5.6], [12.4, 12.6]], g - .3, 1.15);
for (const s of BOTH) hareubang(b, CX + s * 4.7, 6.4, g + .08, .95);
const f = wallFrame('front', 13.4, 5.9);
for (const s of BOTH) addBox(b, 5.9 + s * 1.35 - .08, 5.9 + s * 1.35 + .08, g, g + 2.35, 13.2, 13.36, 0x5f4d3a);
bar(b, f, -1.27, 1.27, g + .8, g + 2.15, -.14, 0, 0x5f4d3a); panel(b, f, -1.15, 1.15, g + .9, g + 2.05, .012, 0x8f9a86); panel(b, f, -1, -.1, g + 1, g + 1.95, .02, 0x59705a); panel(b, f, .1, 1, g + 1.5, g + 1.95, .02, 0xb7b09b);
bar(b, f, -1.6, 1.6, g + 2.3, g + 2.42, -.45, .35, 0x4c3e30);
for (const [x, z] of [[-6.2, 16.6], [7.8, 16.6], [-6.2, 10]]) { addBox(b, x - .09, x + .09, g, g + .95, z - .09, z + .09, 0x4d4c4a); addBox(b, x - .1, x + .1, g + .95, g + 1.1, z - .1, z + .1, 0xe6c288, GLOW); }

// Low ticket office: lava plinth, pale render, flat roof with a deep canopy.
const OX = -13.4, OZ = 11.2, U = 4.6, V = 2.7, T = g + 3.3;
addBox(b, OX - U - .3, OX + U + .3, 0, g + .12, OZ - V - .3, OZ + V + 2.2, 0x77736b);
addBox(b, OX - U + .06, OX + U - .06, g, T, OZ - V + .06, OZ + V - .06, 0x3a3835);
for (const [side, w, d] of [['front', U, V], ['back', U, V], ['left', V, U], ['right', V, U]]) {
  const q = wallFrame(side, d, OX, OZ), front = side === 'front';
  if (!front) { lavaFace(b, q, -w, w, g + .1, g + 1.05); bar(b, q, -w, w, g + 1.05, T, -.1, .02, 0xbdb6a6); for (const u of side === 'back' ? [-2.6, 0, 2.6] : [0]) { bar(b, q, u - .75, u + .75, g + 1.5, g + 2.6, 0, .05, 0x555b5e); panel(b, q, u - .68, u + .68, g + 1.57, g + 2.53, .06, 0x6d8b99, GLOW); } continue; }
  lavaFace(b, q, -w, 1.7, g + .1, g + 1.05); bar(b, q, -w, 1.7, g + 2.5, T, -.1, .02, 0xbdb6a6);
  for (const [a, c] of [[-w, -4], [-1.55, -1.2], [1.25, 1.7], [3.9, w]]) bar(b, q, a, c, g + (a < 1.7 ? 1.05 : .1), T, -.1, .03, 0xbdb6a6);
  curtainWall(b, q, -4, -1.55, g + 1.05, g + 2.5, { cols: 2, rows: 1, lit: 1 }); curtainWall(b, q, -1.2, 1.25, g + 1.05, g + 2.5, { cols: 2, rows: 1, lit: 1 });
  bar(b, q, -4.1, 1.35, g + 1.02, g + 1.1, 0, .42, 0x8b8478);
  curtainWall(b, q, 1.7, 3.9, g + .12, g + 2.5, { cols: 2, rows: 1, lit: .5 }); bar(b, q, 1.7, 3.9, g + 2.5, T, -.1, .02, 0xbdb6a6);
  bar(b, q, -3.4, 3.4, T + .08, T + .5, 2.0, 2.08, 0x4f5a4c);   // unlettered fascia
}
addBox(b, OX - U - .5, OX + U + .5, T, T + .28, OZ - V - .5, OZ + V + 2, 0x8f8a80, 0, { bottom: true });
addBox(b, OX - U - .55, OX + U + .55, T + .28, T + .36, OZ - V - .55, OZ + V + 2.05, 0x5c5f5f);
for (const x of [OX - U + .1, OX, OX + U - .1]) { addBox(b, x - .08, x + .08, g + .1, T, OZ + V + 1.6, OZ + V + 1.76, 0x6d7374); addBox(b, x + .9, x + 1.5, T - .05, T - .01, OZ + V + .8, OZ + V + 1, 0xf0d6a4, GLOW, { bottom: true }); }
addBox(b, OX + 1.6, OX + 3, T + .36, T + 1.05, OZ - 1.6, OZ - .8, 0x9b9e9d);
await finishModel(b, id, { skirt: { boxes: [[-13.4, 13.4, -19, 0]], depth: 3, hex: 0x4a4b4d } });
