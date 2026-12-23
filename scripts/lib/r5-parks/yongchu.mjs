// Yongchu gorge (first falls) of Juwangsan: a thin fall slides out of a notch between a lichen covered dome and a
// tall tuff cliff into a green pool with a wide gravel beach, with a rubble gully and a second wall behind.
// Forms, colours and arrangement follow the visitor photo shown at https://www.ktriptips.com/kor/tourspot/2932014
// (also https://www.koreatriptips.com/tourist-attractions/126060.html); beach, pool and trail were matched to an aerial
// view (Esri World Imagery, viewed only). The terrain data is too coarse for the slot, so the scene stands about 25 m
// south-west of the real pool, where that data has its hollow. Estimated: heights, rock relief, gully and planting.
import { createLeveled, tube, ribbon, addStrut, addBlob, surface, mulberry32 } from '../leveled-kit.mjs';
import { rail } from './common.mjs';

// Ground of the site in dm above the origin, every 4 m from x -28, z -24 (public elevation data).
const GROUND = 
[[133,123,112,100,91,82,76,70,70,69,74,79,85,90,94,94,89],
[111,101,89,76,66,56,50,45,48,51,61,71,82,91,97,99,93],
[92,83,71,57,45,34,28,24,31,38,54,70,86,99,106,109,104],
[74,65,53,39,26,13,8,4,14,26,48,69,90,107,116,120,115],
[60,52,40,27,14,2,-2,-4,9,24,51,77,100,121,132,137,132],
[47,39,29,17,5,-6,-9,-10,7,25,55,86,112,135,148,155,151],
[40,33,24,14,6,-2,-2,0,19,39,71,103,131,156,170,178,175],
[35,29,22,15,9,5,9,14,35,57,91,124,153,179,194,203,202],
[36,31,26,23,22,23,31,41,65,90,123,155,183,208,224,234,236],
[41,37,35,34,39,45,58,73,99,126,158,189,216,240,256,268,272],
[53,49,50,53,63,75,94,114,142,170,200,229,253,276,292,304,312],
[69,66,70,76,91,108,132,157,186,214,242,269,291,311,327,341,351],
[92,90,96,106,125,146,174,202,231,259,284,308,328,347,362,376,390],
[120,120,128,141,163,187,216,246,274,301,324,346,363,381,395,411,426],
[154,156,167,182,205,231,260,289,315,341,361,380,397,413,428,444,460],
[196,200,211,227,250,274,301,328,352,376,394,412,428,444,460,476,493]];
export const ground = (x, z) => { const u = Math.max(0, Math.min(15.999, (x + 28) / 4)), v = Math.max(0, Math.min(14.999, (z + 24) / 4)), i = u | 0, j = v | 0, p = u - i, q = v - j, R = GROUND; return ((R[j][i] * (1 - p) + R[j][i + 1] * p) * (1 - q) + (R[j + 1][i] * (1 - p) + R[j + 1][i + 1] * p) * q) / 10; };
const LEVEL = 1.5, WET = 1.42;

const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
/** Smooth value noise, 0..1. */
function noise(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), m = (a, b, t) => a + (b - a) * t; const L = q => m(m(hash(i, j, q), hash(i + 1, j, q), u), m(hash(i, j + 1, q), hash(i + 1, j + 1, q), u), v); return m(L(k), L(k + 1), w); }
const mix = (a, b, t) => { const k = Math.max(0, Math.min(1, t)), c = s => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k) << s; return c(16) | c(8) | c(0); };

const TUFF = 0x9a968e, PALE = 0xb7b3a9, DARK = 0x5a545a, WARM = 0x857768, MOSS = 0x646b3c, SOIL = 0x6f6248;
/** Tuff colour at a point: pale lichen, dark water stains that run down the face, moss near the foot and on ledges. */
function tuff(x, y, z, s, { lichen = .5, moss = .3, up = 0 } = {}) {
  let c = mix(TUFF, WARM, noise(x * .3, y * .3, z * .3 + 5) * 1.1 - .3);
  c = mix(c, DARK, (noise(s * .75, y * .07, 3) - .52) * 3.4);
  if (hash(Math.round(x * 3), Math.round(y * 3), Math.round(z * 3)) < lichen) c = mix(c, PALE, .35 + noise(x, y, z) * .5);
  c = mix(c, MOSS, up * 1.5 + (noise(x * .5 + 9, y * .4, z * .5) - .75 + moss * Math.max(0, 1 - (y - LEVEL) / 3)) * 2);
  return c;
}
/** Catmull-Rom point on a foot line, t in 0..1. */
function along(P, t) { const n = P.length - 1, q = Math.min(n - 1e-6, Math.max(0, t * n)), i = q | 0, f = q - i, g = k => P[Math.max(0, Math.min(n, k))], [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; return [0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f)); }
/** Rock wall on a foot line, with the hill on its left. prof = [back, share of height]; the last row runs into the ground. */
function cliff(b, foot, { h, prof, nu, nv, seed, joint = 1, lichen, moss, back = 12, ends = .12, len = 16 }) {
  const base = (u, v) => {
    const [x, z] = along(foot, u), [x0, z0] = along(foot, Math.max(0, u - .02)), [x1, z1] = along(foot, Math.min(1, u + .02)), l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = (z1 - z0) / l, nz = -(x1 - x0) / l;
    const q = v * (prof.length - 1), i = Math.min(prof.length - 2, q | 0), f = q - i, B = prof[i][0] + (prof[i + 1][0] - prof[i][0]) * f, H = prof[i][1] + (prof[i + 1][1] - prof[i][1]) * f;
    const e = Math.min(1, u / ends, (1 - u) / ends), top = h(u) * (.35 + .65 * Math.sqrt(Math.max(0, Math.sin(e * Math.PI / 2)))), s = u * len + seed, y = LEVEL + top * H;
    const crack = Math.abs(((s * .29 + noise(s * .2, y * .12, seed) * 1.6) % 1 + 1) % 1 - .5) * 2, ledge = Math.abs(((y * .24 + noise(s * .3, y * .1, seed + 4) * 1.4) % 1 + 1) % 1 - .5) * 2;
    const face = H > .02 && H < .97 && i < prof.length - 2 ? 1 : .3, push = joint * face * ((noise(s * .45, y * .34, seed) - .5) * 2.4 - (crack > .86 ? (crack - .86) * 3.6 : 0) - (ledge > .88 ? (ledge - .88) * 2.6 : 0));
    const o = B * back - push, px = x + nx * o, pz = z + nz * o; let py = y;
    if (i === prof.length - 2) { const g = ground(px, pz) - .6; py = y + (g - y) * f; }
    return [px, H <= 0 ? Math.min(py, ground(px, pz) - 1) : py, pz];
  };
  surface(b, base, nu, nv, (u, v) => { const p = base(u, v), t = v * (prof.length - 1), top = Math.max(0, (t - (prof.length - 3)) / 2); return mix(tuff(...p, u * len + seed, { lichen, moss, up: top * .35 }), SOIL, top * .5); });
}
function boulder(b, x, z, r, seed, { hex = TUFF, y = Math.max(LEVEL, ground(x, z)), sub = 1 } = {}) { addBlob(b, { x, y: y + r * .25, z, rx: r * (1 + hash(seed, 1, 2) * .4), ry: r * .7, rz: r, hex, shadeHex: mix(hex, 0x3c3836, .5), sunHex: mix(hex, PALE, .5), jit: .2, sub, flattenBottom: 1, skyBias: .1, seed }); }

export function yongchu() {
  const L = createLeveled({ flat: true, matte: { rough: .92, metal: 0 } }), { b, d } = L, rnd = mulberry32(12);
  // Main cliff behind the pool: a tall bulging face with dark stains, then the wooded hill.
  const CLIFF = [[0, -.12], [0, 0], [.02, .12], [-.02, .26], [.03, .4], [.06, .55], [.05, .7], [.12, .84], [.24, .95], [.45, 1], [1, .98]];
  cliff(b, [[6.4, -8.6], [4.6, -6], [3.3, -3.4], [3.2, -.6], [2.4, 2.2], [.4, 4.6], [-.6, 7.6], [1.6, 11]], { h: u => 11.6 + 1.6 * Math.sin(u * 7) - 2.4 * Math.max(0, u - .7) * 3, prof: CLIFF, nu: 34, nv: 17, seed: 11, joint: .75, lichen: .28, moss: .22, back: 11, len: 21 });
  // Second wall across the beach, darker and mossy at its foot.
  cliff(b, [[-4.6, 12.6], [-5.2, 9.4], [-7.6, 7], [-11.4, 5.8], [-15.4, 6.4], [-19.6, 9.4]], { h: u => 10.4 - 3.4 * u + Math.sin(u * 9), prof: CLIFF.map(([p, q]) => [p, q]), nu: 26, nv: 15, seed: 47, joint: .7, lichen: .42, moss: .62, back: 10, len: 18 });
  // Rounded dome in front of the notch, thick with pale lichen.
  { const [cx, cz] = [6.6, -7.4], f = (u, v) => { const a = u * Math.PI * 2, t = v * 1.5, w = Math.sin(Math.min(1.5708, .18 + t)), r = 1 + (noise(Math.cos(a) * 1.4 + 3, v * 3, Math.sin(a) * 1.4) - .5) * .3, y = LEVEL - 1.6 + 8 * (1 - v) ** .72 * 1; const R = [3.5, 2.9].map(q => q * Math.sqrt(1 - Math.max(0, 1 - v - .0) ** 2.2) * r + .02 * w); return [cx + Math.cos(a) * R[0] - (1 - v) * .5, y, cz + Math.sin(a) * R[1] + (1 - v) * .3]; };
    surface(b, (u, v) => f(1 - u, v), 22, 10, (u, v) => { const p = f(1 - u, v); return tuff(...p, u * 20, { lichen: .72, moss: .35, up: v < .12 ? .12 : 0 }); }); }
  // Water chute in the notch and the pool.
  const run = [[7.4, 6.4, -4.4, .8], [5.6, 5.9, -4.6, .55], [4.3, 5.3, -4.7, .45], [3.5, 4.2, -4.75, .5], [3, 2.8, -4.7, .6], [2.6, WET, -4.6, .95]];
  for (let i = 0; i + 1 < run.length; i++) { const [p, q] = [run[i], run[i + 1]], hex = i < 1 ? 0x9fb0ab : 0xdfe4e2; b.pushQuad(0, [p[0], p[1], p[2] - p[3] / 2], [q[0], q[1], q[2] - q[3] / 2], [q[0], q[1], q[2] + q[3] / 2], [p[0], p[1], p[2] + p[3] / 2], hex, [-.8, .6, 0]);
    // Smooth wet rock on both sides of the slide.
    for (const s of [-1, 1]) b.pushQuad(0, [p[0] + .1, p[1] - .06, p[2] + s * p[3] * .5], [q[0] + .1, q[1] - .06, q[2] + s * q[3] * .5], [q[0] + .5, q[1] + .3, q[2] + s * (q[3] * .5 + 1)], [p[0] + .7, p[1] + .5, p[2] + s * (p[3] * .5 + 1.1)], s > 0 ? 0x6a6661 : 0x86817a, [-.8, .5, -s * .3]);
    if (i > 1) for (let k = 0; k < 5; k++) { const t = k / 4 - .5; ribbon(d, [[p[0] - .05, p[1] + .03, p[2] + t * p[3]], [q[0] - .05, q[1] + .03, q[2] + t * q[3] * 1.1]], .04 + (k % 2) * .03, k % 2 ? 0xb6c6c3 : 0xf0f2f0, { across: [0, 0, 1] }); } }
  // Pool edge as a wavy ring: green depth in the middle, amber shallows over gravel at the beach.
  const [px, pz] = [-.4, -1.8], ring = a => { const c = Math.cos(a), s = Math.sin(a); return [px + c * (c > 0 ? 4.4 : 5.4) * (1 + .07 * Math.sin(a * 3 + 1)), pz + s * 5.4 * (1 + .06 * Math.sin(a * 2))]; };
  const inPool = (x, z) => { const [ex, ez] = ring(Math.atan2((z - pz) / 5.4, (x - px) / (x > px ? 4.4 : 5.4))); return Math.hypot(x - px, z - pz) / Math.hypot(ex - px, ez - pz); };
  surface(b, (u, v) => { const [x, z] = ring(-u * Math.PI * 2); const k = .012 + .988 * v; return [px + (x - px) * k, WET, pz + (z - pz) * k]; }, 28, 4, (u, v) => { const [x, z] = ring(-u * Math.PI * 2), beach = Math.max(0, -(x - px) / 5 * .8 + (z - pz) / 9 + .15) * v; return mix(mix(0x35544b, 0x4f6a58, v), 0x8d7c56, beach * 1.25 * v); });
  for (const r of [.5, .95, 1.5]) ribbon(d, Array.from({ length: 10 }, (_, k) => { const a = 1.7 + k * .32; return [2.5 + Math.cos(a) * r, WET + .012, -4.4 + Math.sin(a) * r * .9]; }), .05, 0xa9c0b8, { across: [.5, 0, .85] });
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, q = (i + 1) / 8 * 6.283, r = .75; b.pushTri(0, [2.4, WET + .015, -4.6], [2.4 + Math.cos(a) * r, WET + .015, -4.6 + Math.sin(a) * r], [2.4 + Math.cos(q) * r, WET + .015, -4.6 + Math.sin(q) * r], 0xc9d6d2, [0, 1, 0]); }
  // Gravel beach that fills the hollow and runs out over the ground.
  const X0 = -19, X1 = 5, Z0 = -14.5, Z1 = 11, bed = (u, v) => { const x = X0 + (X1 - X0) * u, z = Z1 + (Z0 - Z1) * v, g = ground(x, z), k = inPool(x, z), e = Math.min(1, u * 9, v * 9, (1 - v) * 9), y = Math.max(LEVEL + (noise(x * .5, 1, z * .5) - .5) * .16, g + .12); return [x, k < 1.02 ? WET - .55 : g - .3 + (y - g + .3) * e, z]; };
  surface(b, bed, 23, 23, (u, v) => { const [x, , z] = bed(u, v), n = hash(x * 5, 2, z * 5), k = inPool(x, z); let c = mix(0xa39d90, n > .6 ? 0xbab4a7 : 0x8b867c, Math.abs(n - .5) * 1.2); if (k < 1.25) c = mix(0x7e7560, c, (k - 1) * 3.4); return mix(c, 0x7f7a4e, (noise(x * .35, 7, z * .35) - .66 + Math.max(0, -z - 9) * .1) * 2.2); });
  for (let i = 0; i < 150; i++) { const x = X0 + 2 + rnd() * 19, z = -11 + rnd() * 17; if (inPool(x, z) < 1.04 || z > 5 - Math.abs(x + 3) * .1) { rnd(); continue; } const y = Math.max(LEVEL, ground(x, z) + .1) + .05, r = .07 + rnd() * .16, a = rnd() * 6; const c = [0xb7b2a6, 0x7f7b75, 0x9b8f80, 0xc4c0b6][i % 4], P = k => [x + Math.cos(a + k * 2.1) * r * 1.3, y - .03, z + Math.sin(a + k * 2.1) * r], T = [x, y + r * .55, z]; for (let k = 0; k < 3; k++) d.pushTri(0, P(k), T, P(k + 1), c); }
  // Rubble gully between the two walls, with the mossy block at its foot.
  for (const [x, z, r, m] of [[-2.6, 6.2, 1.5, 1], [-.9, 5, .7, 0], [-3.9, 7.9, .9, 0], [-1.9, 8.4, .8, 0], [-3, 10, 1.1, 0], [-1.2, 10.8, .9, 0], [-2.4, 12.6, 1, 1], [-4.4, 6.3, .5, 0], [-3.4, 14.6, .9, 0], [-.2, 13, .8, 0]]) boulder(b, x, z, r, Math.round(x * 10 + z * 7 + 200), { hex: m ? 0x666b3f : 0x7d766d, sub: r > 1.2 ? 1 : 0 });
  for (const [x, z, r] of [[-7.6, 5.6, .5], [-13, 4.6, .6], [3, -9.6, .8], [1.6, -8.4, .5], [-16.4, 1, .55], [-9.6, -10.6, .7], [-3.6, -11.6, .5]]) boulder(b, x, z, r, Math.round(x * 9 + z * 5 + 300), { sub: 0 });
  // Grass clumps on the near bank, muted for winter.
  for (const [x, z, r] of [[-2.2, -10.4, 1.1], [-6.6, -9.4, 1.3], [-8.4, -12.2, 1.2], [1, -11.4, 1], [-12.6, -9.6, 1], [-15, -4, .8]]) { const y = Math.max(LEVEL, ground(x, z)); for (let k = 0; k < 16; k++) { const a = rnd() * 6.28, q = Math.sqrt(rnd()) * r, gx = x + Math.cos(a) * q, gz = z + Math.sin(a) * q, h = .45 + rnd() * .4, w = .16; (k < 9 ? b : d).pushTri(0, [gx - w * Math.sin(a), y - .05, gz + w * Math.cos(a)], [gx + Math.cos(a) * .3, y + h, gz + Math.sin(a) * .3], [gx + w * Math.sin(a), y - .05, gz - w * Math.cos(a)], [0x8a8a55, 0x77804a, 0x9a9060][k % 3]); } }
  // Trees that lean out of the gully and shrubs on the ledges.
  const tree = (x, z, y, h, lean, s, hex = 0x5d6a41) => { tube(b, [[x, y - .5, z], [x + lean * .4, y + h * .5, z - .2], [x + lean, y + h, z - .5]], t => .17 - .11 * t, 0x5f5346, { sides: 5 }); for (const [a, v, c, r] of [[-.9, .72, .4, 1.25], [1, .82, -.4, 1.35], [.1, 1, -.1, 1.45]]) addBlob(b, { x: x + lean * v + a, y: y + h * v, z: z - .3 + c, rx: r, ry: r * .6, rz: r, hex, shadeHex: 0x414a30, sunHex: 0x7d8656, sub: 0, jit: .22, seed: s + Math.round(v * 9) }); };
  tree(-2.2, 9.6, 5, 5.6, -.8, 3); tree(-2.8, 14, 8.5, 5, .5, 8); tree(9.6, 2.6, 13, 4.2, -1.2, 13, 0x4d5f3f); tree(8.4, -1.6, 13, 3.8, -1, 17, 0x4d5f3f); tree(-9.4, 11, 10.4, 4, -.6, 21); tree(-14.8, 12, 8.6, 3.6, -.8, 26); tree(7, 7.4, 12.6, 4, -1.2, 31, 0x4d5f3f);
  for (const [x, y, z, r] of [[1.6, 7.2, 4.4, .7], [-7, 5.4, 7.2, .6], [3.6, 9.6, -1.2, .6], [-12.6, 6.6, 6.6, .7], [7.6, 9, -7, .7]]) addBlob(b, { x, y, z, rx: r * 1.2, ry: r * .7, rz: r, hex: 0x6b7345, shadeHex: 0x47502f, sunHex: 0x838a58, sub: 0, jit: .22, seed: Math.round(y * 10) });
  // Timber rail along the trail above the beach.
  { const P = [[-14, -14.6], [-10, -15.2], [-4, -13.6], [1.4, -11.9]]; rail(L, P.map(([x, z]) => [x, ground(x, z) + .02, z]), { hex: 0x6d5843, gap: 1.7, mid: 2, wide: .09, post: .1 }); for (const [x, z] of P) addStrut(b, [x, ground(x, z) - .6, z], [x, ground(x, z) + 1.12, z], .08, 0x6d5843); }
  return L;
}
