// The rocks people come to Jeju for, as meshes on the ground of jeju-ground.js: the tuff ring of Seongsan Ilchulbong with its crown of teeth.
//   One mesh and one draw call per place, no shadow pass, only the nearest place is built. Fine within 1.3 km, a third of it beyond.
//   Stone, beds and gullies are drawn by the material from one picture made here (512 x 512, no photograph). ESTIMATED: every tooth, gully and tone.
import { hash } from './kit.js';
import { IL, YD, DECK, rim, top, foot, wall, onto, notch, bowl, sm, vn } from './jeju-ground.js';
const { hypot, sin, cos, PI, max, min, floor, abs } = Math, SIZE = 512;
const vp = (x, y, nx, ny, s) => { const i = floor(x), j = floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), h = (p, q) => hash((i + p + nx) % nx, (j + q + ny) % ny, s); return (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v; };
/** Bedded tuff that repeats every 40 m: r light and dark beds, g and b slopes of the relief, a patches */
export function* picture() {
  const n = SIZE, F = new Float32Array(n * n), o = new Uint8Array(n * n * 4), by = v => Math.round(127.5 + 127.5 * max(-1, min(1, v)));
  for (let y = 0; y < n; y++) { const v = y / n; for (let x = 0; x < n; x++) {
    const u = x / n, wob = (vp(u * 5, v * 5, 5, 5, 1) - .5) * .05 + (vp(u * 17, v * 17, 17, 17, 2) - .5) * .012, t = v + wob;
    const bed = .5 * vp(u * 2, t * 26 + 26, 2, 26, 3) + .3 * vp(u * 4, t * 71 + 71, 4, 71, 4) + .2 * vp(u * 9, t * 160 + 160, 9, 160, 5);
    const rough = .55 * vp(u * 22, v * 30, 22, 30, 6) + .3 * vp(u * 60, v * 70, 60, 70, 7) + .15 * vp(u * 150, v * 150, 150, 150, 8), hole = sm(.7, .86, vp(u * 46, v * 60, 46, 60, 9)) * sm(.45, .7, vp(u * 6, v * 8, 6, 8, 10));
    const patch = .6 * vp(u * 6, v * 7, 6, 7, 11) + .4 * vp(u * 15, v * 17, 15, 17, 12), q = (y * n + x) * 4;
    F[y * n + x] = 1.25 * bed + .7 * rough - .8 * hole; o[q] = 255 * max(0, min(1, .15 + .7 * bed + .3 * (rough - .5) - .5 * hole)); o[q + 3] = 255 * patch;
  } if (y % 4 === 3) yield; }
  const w = (i, j) => F[((j + n) % n) * n + (i + n) % n];
  for (let y = 0; y < n; y++) { for (let x = 0; x < n; x++) { const q = (y * n + x) * 4; o[q + 1] = by((w(x + 1, y) - w(x - 1, y)) * 1.6); o[q + 2] = by((w(x, y + 1) - w(x, y - 1)) * 1.6); } if (y % 16 === 15) yield; }
  return o;
}
// ---- Seongsan Ilchulbong
const K = [1, .94, .87, .8, .72, .64, .56, .48, .4, .32, .24, .17, .11, .06, .02, -.03], KF = [1, .87, .72, .56, .4, .24, .11, -.03];
/** Height of the crown above the smooth rim: 99 peaks in the round, low by the sunrise deck */
export function teeth(b) {
  b = ((b % 360) + 360) % 360; const c = b * 99 / 360, i = floor(c), f = c - i, h = k => 3 + 15 * hash(((k % 99) + 99) % 99, 5, 21) ** 1.5, l = hash(i, 6, 21) * .4 + .3, a = f < l ? f / l : (1 - f) / (1 - l);
  const saddle = 1 + 3 * (hash(i, 7, 21) + hash(i + (f > .5 ? 1 : 98), 7, 21)) * .5, d = abs(((b - DECK.b + 540) % 360) - 180); return (saddle + (h(i) - saddle) * a ** .8) * sm(4, 7.5, d) - 5 * (1 - sm(3.2, 5.5, d));
}
// gullies: how far the wall stands out (m) at a bearing and a share k of its height
function relief(b, k, R) {
  const s = b * PI / 180 * R, A = v => { const q = v - floor(v); return 1 - abs(2 * q - 1); }, bend = 5 * (vn(s / 23, k * 3, 31) - .5);
  const big = A(s / 47 + .35 * vn(s / 60, 1, 32) + bend * .02), rib = A((s + bend * 1.6) / 15.7 + .4 * vn(s / 21, 2 + k * 2.2, 33)), small = A((s + bend * 1.4) / 6.3 + .5 * vn(s / 9, k * 7, 34));
  return [12 * (big - .5) * sm(1, .7, k) + 5.5 * (rib - .45) * sm(1.02, .8, k) * sm(-.05, .3, k) + 1.6 * (small - .5) * sm(1, .9, k) + 3 * (vn(s / 11, k * 9, 35) - .5), .35 * big + .45 * rib + .2 * small];
}
const out = [[1, 0], [.86, .05], [.7, .12], [.5, .2], [.32, .33], [.17, .56], [.06, .84], [-.03, 1.02]];
const spread = k => { let i = 1; while (i < out.length - 1 && out[i][0] > k) i++; const [a, p] = out[i - 1], [b, q] = out[i], t = (a - k) / (a - b); return p + (q - p) * t; };
/** One upright line of the ring at bearing b: [x, y, z, shade, green] from inside over the crest to the foot */
export function line(b, ks) {
  const R = rim(b) + 5 * (vn(b * .21, 1, 41) - .5), T = top(b), w = wall(b), crest = T + teeth(b), F = foot(b), P = [], d = abs(((b - DECK.b + 540) % 360) - 180), flat = 1 - sm(3.5, 6, d);
  const put = (r, y, a, g) => { const [x, z] = onto(r, b); P.push([x, y, z, a, g]); };
  const yi = bowl(R - 22, b); put(R - 22, yi - 3, .7, 1); put(R - 13, max(yi + 1, T - 14) - flat * 8, .7, .75); put(R - 5, (T + crest) / 2 - 2.5 - flat * 6, .8, .35);
  const low = T - 12 - 40 * (1 - notch(b));
  for (const k of ks) {
    const [e, a] = relief(b, k, R), D = max(24, F - R), talus = sm(.42, .1, k), o = D * spread(k) + e * (.45 + .55 * min(1, D / 45)), y = k * crest - (k < 0 ? 2 : 0), W = [R + o, y];
    const q = 1 - max(0, k), N = [R + 19 * q ** .7 + (9 * (a - .5) + e * .4) * sin(PI * min(1, q)), crest - (crest - low) * q ** .8]; // the crown over the grass of the west slope
    const g = sm(.75, 1.3, talus + (vn(b * .33, k * 4, 42) - .35) * .9) * (.95 - .55 * sm(20, 45, (b + 360) % 360) * sm(165, 140, (b + 360) % 360)) + .25 * sm(.93, 1, k);
    put(N[0] + (W[0] - N[0]) * w, N[1] + (W[1] - N[1]) * w, .32 + .68 * sm(.12, .62, a), g * w + (1 - w) * .3 * sm(.4, 1, q));
  }
  return P;
}
// lone tuff pillars beside the stairs (Deunggyeongdol and its neighbours) and blocks shed by the crown on the slope: x, z, height, half width
const PILLARS = [[-3499, 455531, 7.5, 2.1], [-3484, 455584, 10.5, 2.5], [-3476, 455596, 6, 3.2], [-3466, 455636, 9, 3], [-3441, 455640, 12, 3.6], [-3428, 455606, 8, 3.4], [-3400, 455612, 13, 5], [-3412, 455652, 11, 4.6], [-3455, 455664, 5, 3.6], [-3452, 455575, 4.5, 3.5], [-3486, 455640, 3.2, 2.6], [-3440, 455690, 7, 4.4]];
/** One pillar as a grid of [x, y, z, shade, green], sides round and rows up */
export function pillar([x, z, H, w], i, sides, rows, h) {
  const g = h(x, z) - 1.5, V = []; for (let s = 0; s < sides; s++) { const a = s / sides * 2 * PI, L = []; for (let r = 0; r <= rows; r++) { const t = 1 - r / rows, k = (1.08 - .5 * t ** 2.2 - .55 * sm(.8, 1, t)) * (.78 + .5 * hash(i * 31 + s, floor(r / 2), 51)) * (1 + .22 * sin(t * 9 + i)); L.push([x + sin(a) * w * k + t * t * w * .5 * sin(i * 2.4), g + (H + 1.5) * (t - .04 * hash(s, r, i)), z - cos(a) * w * k * .8 + t * t * w * .4 * cos(i * 2.4), .55 + .45 * hash(i * 7 + s, r, 52), .25 * sm(.85, 1, t) + .4 * sm(.12, 0, t)]); } V.push(L); }
  return V;
}
export function* ring(cols, ks, h, fine = true) {
  const A = yield* skin(Array.from({ length: cols }, (_, i) => () => line(i * 360 / cols, ks))), L = []; if (fine) for (const [i, q] of PILLARS.entries()) { L.push(yield* skin(pillar(q, i, 11, 9, h))); yield; }
  return join([A, ...L]);
}
const join = L => { const c = (k, T) => { const o = new T(L.reduce((a, q) => a + q[k].length, 0)); let n = 0; for (const q of L) { o.set(q[k], n); n += q[k].length; } return o; }, i = c('i', Uint16Array); let n = 0, b = 0; for (const q of L) { for (let j = 0; j < q.i.length; j++) i[n++] += b; b += q.p.length / 3; } return { p: c('p', Float32Array), a: c('a', Int8Array), k: c('k', Uint8Array), i }; };
// smooth skin over upright lines set in a round
function* skin(V) {
  const cols = V.length; for (let i = 0; i < cols; i++) { if (typeof V[i] === 'function') V[i] = V[i](); if (i % 12 === 11) yield; }
  const m = V[0].length, n = cols * m, p = new Float32Array(n * 3), a = new Int8Array(n * 4), k = new Uint8Array(n * 4), I = [];
  for (let i = 0; i < cols; i++) { for (let j = 0; j < m; j++) {
    const o = i * m + j, c = V[i][j], l = V[(i + cols - 1) % cols][j], r = V[(i + 1) % cols][j], u = V[i][max(0, j - 1)], d = V[i][min(m - 1, j + 1)], s = [0, 1, 2].map(e => r[e] - l[e]), t = [0, 1, 2].map(e => d[e] - u[e]);
    const q = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]], L = hypot(...q) || 1; for (let e = 0; e < 3; e++) { p[o * 3 + e] = c[e]; a[o * 4 + e] = -q[e] / L * 127; } k[o * 4] = 255 * c[3]; k[o * 4 + 1] = 255 * min(1, c[4]); k[o * 4 + 2] = c[5] ? 255 : 0;
    if (j + 1 < m) { const e = ((i + 1) % cols) * m + j; (i + j) & 1 ? I.push(o, e, o + 1, e, e + 1, o + 1) : I.push(o, e + 1, o + 1, o, e, e + 1); }
  } if (i % 24 === 23) yield; }
  return { p, a, k, i: new Uint16Array(I) };
}
/** What stops a walker or a car at the foot of the wall: pieces of 9 degrees, never across the west slope */
export function solids() {
  const L = []; for (let b = 0; b < 360; b += 9) { if (wall(b) < .9 || wall(b + 9) < .9) continue; const P = []; for (const [r, e] of [[rim(b) + 2, b], [rim(b + 9) + 2, b + 9], [rim(b + 9) + .62 * (foot(b + 9) - rim(b + 9)), b + 9], [rim(b) + .62 * (foot(b) - rim(b)), b]]) P.push(...onto(r, e)); L.push([P, top(b) * .5]); } return L;
}
// ---- Yongduam, the dragon's head: black clinker lava some 10 m high that rears out of the shore. Its outline follows the look of the place from the west by eye
/** A rough bar through [along, up, half height, half width] steps, first step = the tip. dir: heading of `along` */
export function tube(S, o, dir, sides, seed, sub = 1) {
  const c = cos(dir), s = sin(dir), Q = [], V = [], N = S.length; for (let i = 0; i < N - 1; i++) for (let k = 0; k < sub; k++) { const t = k / sub, w = [-.5 * t + t * t - .5 * t ** 3, 1 - 2.5 * t * t + 1.5 * t ** 3, .5 * t + 2 * t * t - 1.5 * t ** 3, .5 * (t ** 3 - t * t)], P = [S[max(0, i - 1)], S[i], S[i + 1], S[min(N - 1, i + 2)]]; Q.push([0, 1, 2, 3].map(j => w[0] * P[0][j] + w[1] * P[1][j] + w[2] * P[2][j] + w[3] * P[3][j])); } Q.push(S[N - 1]);
  for (let a = 0; a < sides; a++) { const t = -a / sides * 2 * PI, L = []; Q.forEach(([u, y, h, w], i) => {
    const p = Q[max(0, i - 1)], q = Q[min(Q.length - 1, i + 1)], l = hypot(q[0] - p[0], q[1] - p[1]) || 1, nu = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l, ct = cos(t), st = sin(t), X = ct * 1.7 + seed, Y0 = st * 1.7 + i / sub * .8, big = vn(X * 1.3, Y0 * 1.6, 71), small = vn(X * 3.1, Y0 * 4.2, 72), chip = hash(seed + a, i, 73), r = .62 + .42 * big + .42 * small + .13 * chip, k = -ct * h * r, m = st * w * r, U = u + nu * k, Y = y + ny * k;
    L.push([o[0] + c * U - s * m, o[1] + Y, o[2] + s * U + c * m, min(1, .1 + .75 * small + .3 * big), 0, 1]); }); V.push(L); } return V;
}
/** Black shelf over the drawn ground, high and broken in the middle, under it at the rim */
function shelf(cx, cz, r, cols, h, lift, seed) { return Array.from({ length: cols }, (_, i) => { const a = i / cols * 2 * PI, R = r * (.75 + .4 * vn(i * 6 / cols, 1, seed)); return [0, .12, .24, .36, .48, .6, .72, .84, .93, 1].map((t, j) => { const x = cx + sin(a) * R * t, z = cz - cos(a) * R * t, n = vn(x / 3.1, z / 3.1, seed) * .6 + vn(x / 1.3, z / 1.3, seed + 1) * .4; return [x, max(-.6, h(x, z)) + (t === 1 ? -1.2 : lift * (.1 + 2.4 * (n - .3) * (1 - t * .4))), z, .35 + .65 * n, 0, 1]; }); }); }
const HEAD = [[6.6, 9.5, .25, .3], [5.9, 9.35, .6, .6], [4.7, 9.2, .85, .95], [3.4, 9.5, 1.15, 1.2], [2.1, 9.4, 1.7, 1.6], [.7, 8.6, 2.1, 1.9], [-.7, 7, 2.4, 2.1], [-1.9, 5.2, 2.6, 2.4], [-3.4, 3.7, 2.8, 2.8], [-5.6, 2.7, 2.8, 3.2], [-8.4, 2, 2.6, 3.5], [-11.5, 1.2, 2.3, 3.4], [-15, .2, 1.8, 3]];
const JAW = [[5, 7.1, .2, .3], [4.3, 7, .45, .6], [3.2, 7, .7, .85], [1.9, 7.2, .9, 1.1], [.6, 7.2, 1, 1.2]], HORN = [[-.9, 11.9, .12, .12], [-.4, 11.2, .35, .3], [.4, 10.4, .6, .55], [1.3, 9.8, .7, .7]], MANE = [[-2.9, 8.6, .15, .15], [-2.3, 7.9, .5, .4], [-1.4, 7, .8, .7]], BROW = [[3.2, 11, .15, .2], [2.9, 10.6, .4, .5], [2.3, 10.2, .6, .8]];
const SHORE = [[-41135, 449386], [-41141, 449406], [-41155, 449417], [-41170, 449433]]; // the waterline west of the rock (OpenStreetMap coastline)
function* yongduam(h) {
  const o = [YD.x, 1.2, YD.z], d = -2.35, T = []; for (const [S, n, e] of [[HEAD, 24, 1], [JAW, 12, 2], [HORN, 8, 3], [MANE, 8, 4], [BROW, 8, 5]]) T.push(tube(S, o, d, n, e * 40, 3)); yield;
  if (h) for (let i = 0; i < 34; i++) { const a = hash(i, 1, 73) * 6.3, r = 4 + 21 * hash(i, 2, 73), x = YD.x + sin(a) * r, z = YD.z + cos(a) * r * .9 - 4, k = .7 + 2.4 * hash(i, 3, 73) ** 3; T.push(tube([[0, k * 1.1, .15, .15], [0, k * .8, k * .7, k * .6], [.1, k * .3, k, k * .9], [.2, -k * .5, k * 1.15, k]], [x, max(0, h(x, z)), z], a, 9, i * 9, 2)); }
  if (h) for (let i = 0; i < 26; i++) { const t = hash(i, 4, 73) * 3, n = min(2, t | 0), a = SHORE[n], b = SHORE[n + 1], x = a[0] + (b[0] - a[0]) * (t - n) + (hash(i, 5, 73) - .3) * 7, z = a[1] + (b[1] - a[1]) * (t - n) + (hash(i, 6, 73) - .3) * 7, y = h(x, z), k = .6 + 1.9 * hash(i, 7, 73) ** 2.5; if (y < 4) T.push(tube([[0, k * .9, .15, .15], [0, k * .7, k * .7, k * .6], [.1, k * .3, k, k * .9], [.2, -k * .6, k * 1.15, k]], [x, max(-.3, y), z], hash(i, 8, 73) * 6, 8, i * 9 + 5)); }
  if (h) T.push(shelf(YD.x, YD.z - 6, 25, 44, h, 1.7, 81)); const L = []; for (const v of T) { L.push(yield* skin(v)); yield; } return join(L);
}
const SITES = [{ k: 'yongduam', x: YD.x, z: YD.z, r: 25, seen: 1500, fine: 1500, solid: 200, solids: () => [[[-13, -1.5, 5, -2.5, 5, 2.5, -13, 3].flatMap((v, i, A) => i & 1 ? [] : (c => [YD.x + c[0] * v - c[1] * A[i + 1], YD.z + c[1] * v + c[0] * A[i + 1]])([cos(-2.35), sin(-2.35)])), 9]], ready: h => { const y = h(YD.x, YD.z); return y > -1 && y < 2.6; }, near: yongduam, far: () => yongduam(null) }, { k: 'ilchul', x: IL.x, z: IL.z, r: 380, seen: 9000, fine: 1300, solid: 500, solids,
  ready: h => abs(h(DECK.x, DECK.z) - DECK.y) < 2, near: h => ring(360, K, h), far: () => ring(150, KF, null, false) }];
export function createJejuRocks(env, scene) {
  const { THREE } = env, BA = THREE.BufferAttribute, U = { uJej: { value: null }, uJejFill: { value: new THREE.Color(0) }, uJejWin: { value: 0 }, uJejSnow: { value: 0 } }, live = new Map(); let mat = null, tex = null, dead = 0, pic = 0;
  function material() {
    const m = new THREE.MeshLambertMaterial();
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = 'attribute vec4 aRock;\nvarying vec4 vJ;\nvarying vec3 vJP, vJN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvJ = aRock; vJP = position; vJN = normal;');
      s.fragmentShader = `uniform sampler2D uJej;
uniform vec3 uJejFill;
uniform float uJejWin, uJejSnow;
varying vec4 vJ;
varying vec3 vJP, vJN;
vec3 jejG = vec3(0.);
// upright faces from two sides, tops from above. beds dip a little
vec4 jejAt(vec3 p, vec3 w, float k, out vec3 g) {
  vec4 a = texture2D(uJej, vec2(p.x, p.y + p.x * .12) / 40. * k), b = texture2D(uJej, vec2(p.z + 11., p.y - p.z * .1) / 40. * k), c = texture2D(uJej, p.xz / 40. * k + .37);
  g = vec3(a.g - .5, a.b - .5, 0.) * w.z + vec3(0., b.b - .5, b.g - .5) * w.x + vec3(c.g - .5, 0., c.b - .5) * w.y; return a * w.z + b * w.x + c * w.y; }
` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 n = normalize(vJN), w = pow(abs(n), vec3(4.)); w /= w.x + w.y + w.z; vec3 g1, g2, g3;
  float dist = length(vViewPosition), near = 1. - smoothstep(25., 160., dist);
  vec4 a = jejAt(vJP, w, 1., g1), b = near > .01 ? jejAt(vJP.zyx + 7., w.zyx, 6.3, g2) : vec4(.5), c = jejAt(vJP + 3., w, .21, g3);
  if (vJ.z > .5) { // clinker lava: black, holed, rusty where it broke, pale with salt and lichen on top
    vec3 lava = mix(vec3(.03, .029, .029), vec3(.15, .142, .134), smoothstep(.25, .8, .5 * a.a + .3 * c.r + .2 * a.r)); lava = mix(lava, vec3(.16, .10, .065), .5 * smoothstep(.6, .8, c.a)); lava = mix(lava, vec3(.25, .24, .215), .45 * smoothstep(.5, .95, n.y) * smoothstep(.4, .7, b.a)); lava *= .7 + .75 * near * b.r;
    lava *= mix(.3, 1.1, vJ.x) * (1. - .5 * smoothstep(2.2, .4, vJP.y)); diffuseColor.rgb = mix(lava, vec3(.72, .76, .82), uJejSnow * smoothstep(.45, .8, n.y)); jejG = g1 * 2.2; if (near > .01) jejG += g2.zyx * 1.6 * near;
  } else {
  float tone = .45 * a.r + .35 * c.r + .2 * a.a;
  vec3 tuff = mix(vec3(.066, .058, .047), vec3(.275, .232, .17), smoothstep(.2, .72, tone));
  tuff = mix(tuff, vec3(.28, .20, .12), .25 * smoothstep(.55, .8, c.a)); // rust in the beds
  tuff *= .85 + .3 * near * (b.r - .5) * 2.;
  float grow = smoothstep(.32, .62, vJ.y + .55 * (a.a - .5) + .5 * (c.a - .5) + .55 * smoothstep(.45, .85, n.y));
  vec3 bush = mix(vec3(.022, .034, .014), vec3(.07, .085, .03), b.a * .5 + a.a * .5), straw = mix(vec3(.13, .10, .05), vec3(.24, .19, .10), a.a), leaf = mix(vec3(.05, .085, .02), vec3(.12, .17, .045), a.a);
  vec3 grass = mix(leaf, straw, uJejWin);
  vec3 col = mix(tuff, mix(grass, bush, smoothstep(.42, .6, .6 * c.a + .4 * a.a)), grow);
  col *= mix(.38, 1.06, vJ.x);
  col *= 1. - .35 * smoothstep(5., .5, vJP.y); // wet and black by the waterline
  diffuseColor.rgb = mix(col, vec3(.72, .76, .82), uJejSnow * smoothstep(.45, .8, n.y + .3 * (a.a - .5)));
  jejG = (g1 * 1.5 + g3 * .9) * (1. - .6 * grow); if (near > .01) jejG += g2.zyx * near; }
}`).replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
{ vec3 n = normalize(vJN); normal = normalize(normal - mat3(viewMatrix) * (jejG - n * dot(jejG, n)) * 1.3); }`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uJejFill;');
    };
    m.customProgramCacheKey = () => 'jeju-rocks-2'; return m;
  }
  const geo = (d, r) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new BA(d.p, 3)); g.setAttribute('normal', new BA(d.a, 4, true)); g.setAttribute('aRock', new BA(d.k, 4, true)); g.setIndex(new BA(d.i, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(r.x, 80, r.z), r.r + 60); return g; };
  const run = (gen, done) => { const step = () => { if (dead) return; const t0 = performance.now(); let r; do r = gen.next(); while (!r.done && performance.now() - t0 < 2); r.done ? done(r.value) : requestAnimationFrame(step); }; requestAnimationFrame(step); };
  const drop = v => { if (!v.B) return; const ex = globalThis.__game?.streamer?.collider?.extra, s = new Set(v.B); v.B = null; if (ex) { let n = 0; for (let i = 0; i < ex.length; i++) if (!s.has(ex[i])) ex[n++] = ex[i]; ex.length = n; } };
  const box = ([L, t]) => { const xs = L.filter((_, i) => !(i & 1)), zs = L.filter((_, i) => i & 1); return { pts: new Float32Array(L), x0: min(...xs), x1: max(...xs), z0: min(...zs), z1: max(...zs), top: t, walkableRoof: true }; };
  return {
    live, SITES,
    tick(px, pz, ready, lamp) {
      if (pz < 43e4 && !live.size) return;
      for (const q of SITES) {
        const d = hypot(q.x - px, q.z - pz) - q.r; let v = live.get(q.k);
        if (d > q.seen) { if (v?.mesh) v.mesh.visible = false; if (v) drop(v); continue; }
        if (!pic) { pic = 1; run(picture(), px => { tex = new THREE.DataTexture(px, SIZE, SIZE, THREE.RGBAFormat); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.anisotropy = 4; tex.needsUpdate = true; U.uJej.value = tex; mat = material(); pic = 2; }); }
        if (pic < 2) continue;
        if (!v) { live.set(q.k, v = { g: {} }); run(q.far(), r => { v.g.far = geo(r, q); const m = v.mesh = new THREE.Mesh(v.g.far, mat); m.name = 'jeju-' + q.k; m.castShadow = false; m.receiveShadow = true; scene.add(m); }); continue; }
        if (!v.mesh) continue; v.mesh.visible = true; v.fine = d < q.fine + (v.fine ? 100 : 0);
        if (v.fine && !v.busy && q.ready(env.H)) { v.busy = 1; run(q.near(env.H), r => { v.g.fine = geo(r, q); }); } // the pillars need the ground they stand on
        v.mesh.geometry = v.fine && v.g.fine || v.g.far;
        const C = globalThis.__game?.streamer?.collider; if (d < q.solid && !v.B && C?.extra && q.solids) C.extra.push(...v.B = q.solids().map(box)); else if (d > q.solid + 100) drop(v);
      }
      if (lamp) U.uJejFill.value.copy(lamp).multiplyScalar(.12); U.uJejWin.value = env.winter ? 1 : env.bare ? .7 : 0; const g = globalThis.__game; U.uJejSnow.value = min(1, max(0, g?.weather?.snow || 0, g?.weather?.snowCover || 0));
    },
    dispose() { dead = 1; for (const v of live.values()) { drop(v); if (v.mesh) { v.mesh.removeFromParent(); v.g.fine?.dispose(); v.g.far.dispose(); } } mat?.dispose(); tex?.dispose(); },
  };
}
