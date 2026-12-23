// Baegundong garden, Gangjin (byeolseo of Yi Damro, below Okpanbong). Papers
// and the Academy of Korean Studies give a walled garden with a tiled house
// above, the three-bay thatched Chwimiseonbang on a terrace below it, stepped
// flower beds, and a stream that enters under the wall, bends five times at
// right angles through an upper pond (3.5 x 4.5 m, one stone in the middle) and
// a lower pond (3.6 x 5.7 m), then leaves. Jeongseondae stands outside on a
// rock. The house form, all other sizes and the places are estimated. The
// ground follows the public elevation tiles.
import { BOTH, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, latticeDoors, mulberry32, panel, shade, startModel, tiledRoof, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1678), id = 'garden-gangjin-baegundong', G = 4, rnd = mulberry32(12);
const wood = 0x77583f, dark = 0x54402f, boards = 0x8a6b4c, stone = 0x787469, moss = 0x5a5f4c, lime = 0xcfc4ab, lintel = 0x68503a, straw = 0x85765a, water = 0x374a44;
// Height over the site centre in centimetres, 6 m grid, +Z downhill.
const DEM = `196 259 293 311 313 292 270 244 207 97 152 183 204 219 214 197 170 129 12 67 102 119 137 138 124 101 57
-58 -5 28 49 64 67 51 28 -9 -126 -73 -41 -14 0 -1 -19 -38 -63 -209 -160 -112 -74 -58 -63 -78 -93 -105
-301 -247 -197 -142 -125 -121 -123 -129 -142 -382 -334 -291 -238 -206 -190 -182 -188 -197 -458 -421 -384 -343 -310 -287 -273 -275 -280`.split(/\s+/).map(Number);
const ground = (x, z) => {
  const p = Math.max(0, Math.min(7.999, x / 6 + 4)), q = Math.max(0, Math.min(7.999, z / 6 + 4)), i = p | 0, j = q | 0, u = p - i, v = q - j, at = (a, c) => DEM[c * 9 + a] / 100;
  return G + (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
};

// Natural stone: jittered ring, shoulder and a flat or domed top.
function rock(x, y, z, rx, h, rz, { n = 7, top = .74, dome = .1, hex = stone, turn = rnd() * 6 } = {}) {
  const r = Array.from({ length: n }, () => .86 + rnd() * .28), c = Math.cos(turn), s = Math.sin(turn);
  const ring = (k, v) => r.map((q, i) => { const a = -i / n * Math.PI * 2, u = Math.cos(a) * q * k * rx, w = Math.sin(a) * q * k * rz; return [x + u * c + w * s, y + v, z - u * s + w * c]; });
  const A = ring(1, 0), B = ring(top, h * (1 - dome)), T = [x, y + h, z];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; addQuad(b, A[i], A[j], B[j], B[i], jitter(b, hex, .14)); addTri(b, B[i], B[j], T, shade(hex, 1.08)); }
}
// Dry stone retaining face: big uneven stones, each with its own set-back.
function dryWall(f, u0, u1, low, top, { row = .54, len = .92 } = {}) {
  for (let y = top, j = 0; y > Math.min(low(u0), low(u1)) - .1; y -= row, j++) for (let u = u0 - (j % 2 ? .25 : 0); u < u1 - .02;) {
    let w = len * (.65 + rnd() * .8); if (u1 - u - w < .25) w = u1 - u;
    const a = Math.max(u0, u), c = Math.min(u1, u + w), k = () => (rnd() - .5) * .11, e = .02 + rnd() * .1 + j * .045;
    if (y > low((a + c) / 2) - .25) addQuad(b, f(a + .02, y - row + k(), e + .04), f(c - .02, y - row + k(), e + .04), f(c - .02 + k() * .4, y - .03, e), f(a + .02 + k() * .4, y - .03, e), jitter(b, rnd() > .75 ? moss : stone, .17));
    u += w;
  }
}
// Timber house on natural stones. xs, zs: post lines. F floor, H post head.
const post = (x, z, y, F, H, r = .105, round = true) => { rock(x, y - .06, z, .27, .2, .27, { n: 5, top: .82 }); round ? addPolyFrustum(b, { cx: x, cz: z, y0: y + .1, y1: H, r0: r * 1.08, r1: r * .94, sides: 7, hex: jitter(b, wood, .08), capTop: false }) : addBox(b, x - r, x + r, y + .1, H, z - r, z + r, jitter(b, wood, .08)); };
function floor(x0, x1, z0, z1, F, alongX = false) {
  const n = Math.max(3, Math.round((alongX ? z1 - z0 : x1 - x0) / .32));
  for (let i = 0; i < n; i++) { const a = i / n, c = (i + 1) / n - .012; alongX ? addQuad(b, [x0, F, z0 + (z1 - z0) * c], [x1, F, z0 + (z1 - z0) * c], [x1, F, z0 + (z1 - z0) * a], [x0, F, z0 + (z1 - z0) * a], jitter(b, boards, .13)) : addQuad(b, [x0 + (x1 - x0) * a, F, z1], [x0 + (x1 - x0) * c, F, z1], [x0 + (x1 - x0) * c, F, z0], [x0 + (x1 - x0) * a, F, z0], jitter(b, boards, .13)); }
  addQuad(b, [x0, F - .05, z0], [x1, F - .05, z0], [x1, F - .05, z1], [x0, F - .05, z1], dark);
}
const rail = (x0, x1, z0, z1, F) => addBox(b, x0, x1, F - .2, F + .006, z0, z1, wood, 0, { bottom: true });
// Plaster room with timber frame; doors: { side: [[centre, half width, sill, leaves]] }.
function room(x0, x1, z0, z1, y0, F, H, doors) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, LT = F + 1.78;
  for (const side of ['front', 'back', 'left', 'right']) {
    const ax = side === 'front' || side === 'back', U = (ax ? x1 - x0 : z1 - z0) / 2, w = wallFrame(side, (ax ? z1 - z0 : x1 - x0) / 2, cx, cz), list = doors[side] ?? [];
    panel(b, w, -U, U, y0, F, 0, 0x8f8069);
    let u = -U; for (const [c, h, sill = 0] of [...list].sort((a, d) => a[0] - d[0])) { panel(b, w, u, c - h, F, LT, 0, lime); if (sill) panel(b, w, c - h, c + h, F, F + sill, 0, lime); u = c + h; } panel(b, w, u, U, F, LT, 0, lime);
    panel(b, w, -U, U, LT, H, 0, lime);
    for (const [y, t] of [[F - .08, .15], [LT, .13], [H - .2, .2]]) bar(b, w, -U - .04, U + .04, y, y + t, 0, .07, lintel);
    for (const [c, h, sill = 0, leaves = 2] of list) {
      for (const k of BOTH) bar(b, w, c + k * h - .05, c + k * h + .05, F + sill, LT, 0, .08, wood);
      if (sill) bar(b, w, c - h - .1, c + h + .1, F + sill - .09, F + sill, 0, .09, wood);
      latticeDoors(b, w, c - h + .05, c + h - .05, F + sill + .04, LT, { leaves, solid: sill ? 0 : .26, vert: 4, horiz: sill ? 4 : 6, frame: 0x6f523b, lat: dark, d: .01 });
    }
  }
}
function ring(xs, zs, H) {                     // head beams, purlin and tie ends around the posts
  const X = xs.at(-1), Z = zs.at(-1), cx = (X + xs[0]) / 2, cz = (Z + zs[0]) / 2;
  for (const side of ['front', 'back', 'left', 'right']) {
    const ax = side === 'front' || side === 'back', U = (ax ? X - xs[0] : Z - zs[0]) / 2, w = wallFrame(side, (ax ? Z - zs[0] : X - xs[0]) / 2, cx, cz);
    bar(b, w, -U - .22, U + .22, H - .2, H, -.09, .09, wood); bar(b, w, -U - .3, U + .3, H + .06, H + .26, -.1, .1, lintel);
    for (const v of ax ? xs : zs) { const u = side === 'front' ? v - cx : side === 'back' ? cx - v : side === 'left' ? v - cz : cz - v; bar(b, w, u - .15, u + .15, H - .02, H + .1, -.12, .2, wood); }
  }
  // Boarded ceiling seen from the open floor.
  addQuad(b, [xs[0], H + .16, zs[0]], [X, H + .16, zs[0]], [X, H + .16, Z], [xs[0], H + .16, Z], 0x5e4835);
}

// Thatched roof: rounded hips, straw courses, a thick eave and a net of ropes.
function thatch(cx, cz, X, Z, eave, ridge, half, N = 40, M = 5) {
  const high = t => ridge - (ridge - eave) * (t * .72 + .28 * t * t), at = (i, t, up = 0) => {
    const a = -i / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** 3.2 + Math.abs(s) ** 3.2) ** (-1 / 3.2);
    const wob = 1 + .012 * Math.sin(i * 2.7);
    return [cx + (Math.sign(c) * Math.min(Math.abs(c * k), 1) * (half + (X - half) * t) * wob), high(t) + up, cz + s * k * (.12 + (Z - .12) * t) * wob];
  };
  for (let i = 0; i < N; i++) {
    for (let k = 0; k < M; k++) addQuad(b, at(i, (k + 1) / M), at(i + 1, (k + 1) / M), at(i + 1, k / M), at(i, k / M), jitter(b, straw, .13));
    const lo = (j, t, d) => { const p = at(j, t); return [p[0], p[1] - d, p[2]]; };
    addQuad(b, lo(i, .985, .3), lo(i + 1, .985, .3), at(i + 1, 1), at(i, 1), jitter(b, 0x6b5d44, .16));
    addQuad(b, lo(i + 1, .985, .3), lo(i, .985, .3), lo(i, .6, .3), lo(i + 1, .6, .3), 0x5d4b33);
  }
  const rope = 0x564b38, cord = (p, q, x, z) => addQuad(b, [p[0] - x, p[1], p[2] - z], [p[0] + x, p[1], p[2] + z], [q[0] + x, q[1], q[2] + z], [q[0] - x, q[1], q[2] - z], rope);
  for (let i = 0; i < N; i += 2) for (let k = 1; k < M; k += 1) { const p0 = at(i, k / M, .03), q0 = at(i, (k + 1) / M, .03), d = Math.hypot(q0[0] - p0[0], q0[2] - p0[2]) || 1; cord(p0, q0, (q0[2] - p0[2]) / d * .018, -(q0[0] - p0[0]) / d * .018); }
  for (const t of [.42, .7, .95]) for (let i = 0; i < N; i += 2) for (const e of [0, 1]) addQuad(b, at(i + e, t + .008, .03), at(i + e + 1, t + .008, .03), at(i + e + 1, t - .008, .03), at(i + e, t - .008, .03), rope);
  // Braided ridge cover.
  const n = Math.max(4, Math.round(half * 8)); for (let i = 0; i < n; i++) { const x0 = cx - half - .25 + (2 * half + .5) * i / n, x1 = x0 + (2 * half + .5) / n; for (const s of BOTH) { const q = [[x0, ridge - .16, cz + s * .42], [x1 + .03, ridge - .16, cz + s * .42], [x1, ridge + .2, cz], [x0, ridge + .16, cz]]; addQuad(b, ...(s > 0 ? q : q.reverse()), jitter(b, i % 2 ? 0x75674a : 0x8a7b5c, .1)); } }
}

// Garden wall: field stones in earth under a tiled coping, stepping down the slope.
const T = .24;
function wall(x0, z0, x1, z1, { tall = 1.5, hole = -1, coarse = false } = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 3.6)), ax = z0 === z1;
  for (let i = 0; i < n; i++) {
    const c = [x0 + (x1 - x0) * (i + .5) / n, z0 + (z1 - z0) * (i + .5) / n], l = L / n, e = [-1, 0, 1].map(k => ax ? ground(c[0] + k * l / 2, c[1]) : ground(c[0], c[1] + k * l / 2)), lo = Math.max(0, Math.min(...e) - .35), top = Math.max(...e) + tall;
    for (const s of ax ? ['front', 'back'] : ['left', 'right']) {
      const w = wallFrame(s, T, ...c), cols = coarse ? 4 : 5, rows = 3;
      panel(b, w, -l / 2, l / 2, lo, top, 0, 0x71664f);
      for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
        const W = l / cols, u = -l / 2 + (k + .5) * W, y = top - .1 - (r + 1) * (top - Math.min(...e) - .02) / rows, h = (top - Math.min(...e)) / rows, v = u + (r % 2 ? .25 : -.05) * W * .5, m = W * (.34 + rnd() * .13), q = () => (rnd() - .5) * .16;
        if (hole === i && r > 1 && Math.abs(u) < .4) continue;
        addQuad(b, w(v - m + q(), y + .05 + q() * .5, .03), w(v + m + q(), y + .05 + q() * .5, .03), w(v + m * .8 + q(), y + h - .06 + q() * .4, .05), w(v - m * .8 + q(), y + h - .06 + q() * .4, .05), jitter(b, rnd() > .75 ? moss : stone, .17));
      }
      addQuad(b, w(-l / 2, top - .02, .2), w(l / 2, top - .02, .2), w(l / 2, top + .28, -T), w(-l / 2, top + .28, -T), jitter(b, HUE.tile, .1));
      panel(b, w, -l / 2, l / 2, top - .1, top - .02, .2, HUE.woodDark);
      for (let k = 0; k < 4; k++) { const u = -l / 2 + (k + .5) * l / 4; addQuad(b, w(u - .08, top + .02, .21), w(u + .08, top + .02, .21), w(u + .06, top + .33, -T + .03), w(u - .06, top + .33, -T + .03), HUE.roll); }
      if (hole === i) { panel(b, w, -.42, .42, lo, Math.min(...e) + .5, .05, 0x1f1d1a); bar(b, w, -.62, .62, Math.min(...e) + .48, Math.min(...e) + .72, 0, .12, 0x8a857a); }
    }
    for (const s of ax ? ['left', 'right'] : ['front', 'back']) panel(b, wallFrame(s, l / 2, ...c), -T, T, Math.max(lo, top - 1), top + .16, 0, 0x716751);
    addBox(b, c[0] - (ax ? l / 2 : .1), c[0] + (ax ? l / 2 : .1), top + .22, top + .4, c[1] - (ax ? .1 : l / 2), c[1] + (ax ? .1 : l / 2), HUE.ridge);
  }
}
const WX = 13.6, N = -13.8, S = 11.6;
wall(-WX, N, WX, N, { coarse: true }); wall(-WX, N, -WX, S, { hole: 4 }); wall(WX, N, WX, S); wall(-WX, S, 3.6, S, { hole: 1 }); wall(6.6, S, WX, S);
for (const x of BOTH) for (const z of [N, S]) { const y = ground(x * WX, z); addBox(b, x * WX - .3, x * WX + .3, Math.max(0, y - .5), y + 1.85, z - .3, z + .3, 0x716751); addPolyFrustum(b, { cx: x * WX, cz: z, y0: y + 1.85, y1: y + 2.2, r0: .5, r1: .12, sides: 4, hex: HUE.tile }); }

// Main house on the upper court: tiled, two rooms and an open floor, porch in front.
{
  const cx = -2.2, cz = -8.9, U = G + 1.32, xs = [-4.4, -2.2, 0, 2.2, 4.4].map(v => cx + v), zs = [-1.9, .75, 2.05].map(v => cz + v), y = U + .36, F = y + .5, H = y + 2.75;
  addBox(b, -8.6, 4.4, G - .3, U, -12.4, -5.2, 0x6d6451); addQuad(b, [-8.6, U + .012, -5.2], [4.4, U + .012, -5.2], [4.4, U + .012, -12.4], [-8.6, U + .012, -12.4], 0x8a7e66);
  addBox(b, xs[0] - .6, xs[4] + .6, U - .1, y - .02, zs[0] - .6, zs[2] + .7, 0x978d79);
  for (const [s, V, d] of [['front', 5, 2.75], ['back', 5, 2.5], ['left', 2.6, 5], ['right', 2.6, 5]]) { const w = wallFrame(s, d, cx, cz); for (let u = -V; u < V - .01;) { let l = .6 + rnd() * .5; if (V - u - l < .3) l = V - u; bar(b, w, u + .012, u + l - .012, U - .1, y + .01, -.28, .02 + rnd() * .04, jitter(b, stone, .13)); u += l; } }
  for (const x of xs) { post(x, zs[2], y, F, H, .11); post(x, zs[1], y, F, H, .1, false); post(x, zs[0], y, F, H, .1, false); }
  room(xs[0], xs[2], zs[0], zs[1], y, F, H, { front: [[-1.1, .62], [1.1, .62]], left: [[0, .42, .5, 1]], back: [[-1.1, .42, .5, 1], [1.1, .42, .5, 1]], right: [[-.3, .5]] });
  room(xs[3], xs[4], zs[0], zs[1], y, F, H, { front: [[0, .62]], right: [[0, .42, .5, 1]], left: [[.3, .5]] });
  const bk = wallFrame('back', cz - zs[0], cx, cz); panel(b, bk, -2.2, 0, y, H, -.02, lime); for (const k of BOTH) panel(b, bk, -1.1 + k * .42 - .4, -1.1 + k * .42 + .4, F + .2, F + 1.75, .03, jitter(b, 0x6e523c, .1));
  floor(xs[0], xs[4], zs[1], zs[2] + .1, F); floor(xs[2], xs[3], zs[0], zs[1], F); rail(xs[0] - .1, xs[4] + .1, zs[2] + .02, zs[2] + .15, F);
  ring(xs, zs, H);
  tiledRoof(b, { cx, cz: cz + .08, X: 5.95, Z: 3.4, gx: 3.95, zg: 1.4, eave: H, ridge: H + 2.2, sag: .32, pitch: .54, seg: 2, thick: .1, rollR: .08, ridgeH: .36, ridgeW: .27, gable: 0xc9c0ae, tile: 0x44484b, roll: 0x5e6366, lift: .42, rafters: { step: .8, r: .055, hex: wood, inset: 1.3, tip: 0xb39a76, flying: false } });
  rock(cx + 1.1, U - .1, zs[2] + .95, .75, .5, .3, { n: 8, top: .88, dome: .03, turn: 0 });
}

// Flower beds: three low stone steps between the upper court and the yard.
const beds = [[-9.4, 3.6, -5.2, 1.0], [-9.6, 3.6, -4.25, .66], [-9.8, 3.6, -3.3, .32]];
beds.forEach(([x0, x1, z, h], i) => {
  const top = G + h, z1 = z + .95;
  addBox(b, x0, x1, G - .8, top, z, z1 - .06, 0x4f4a3c); addQuad(b, [x0, top + .012, z1], [x1, top + .012, z1], [x1, top + .012, z], [x0, top + .012, z], 0x5d5240);
  dryWall(wallFrame('front', z1), x0, x1, u => Math.max(ground(u, z1) - .1, i < 2 ? G + beds[i + 1][3] - .1 : 0), top + .05, { row: .33, len: .85 });
  for (const s of BOTH) dryWall(wallFrame(s < 0 ? 'left' : 'right', s < 0 ? -x0 : x1), s < 0 ? z : -z1, s < 0 ? z1 : -z, () => G - .1, top + .05, { row: .32, len: .5 });
  for (let x = x0 + .5; x < x1 - .2; x += 1.25) { if (Math.abs(x + 1.1) < 1.1) continue; const r = .3 + rnd() * .1; addBlob(b, { x: x + rnd() * .3, y: top + r * .5, z: z + .48, rx: r * 1.15, ry: r * .85, rz: r, midHex: [0x4c5e39, 0x5b6b42, 0x42553a][i], jit: .32, sub: 0, seed: Math.round(x * 9 + 200 + i * 31) }); if (rnd() > .35) addPolyFrustum(b, { cx: x + .05, cz: z + .52, y0: top + r * 1.12, y1: top + r * 1.44, r0: .2, r1: .1, sides: 5, hex: [0x8f5264, 0xab9595, 0x8e463f][i] }); }
});
{ const x = -1.1, n = 8, lo = ground(x, -1.6) + .04, hi = G + 1.32; for (let i = 0; i < n; i++) { const y = hi - (i + .5) * (hi - lo) / n; addBox(b, x - .8, x + .8 + (rnd() - .5) * .1, y - .5, y, -5.25 + i * .45, -4.8 + i * .45 + .06, jitter(b, stone, .14)); } }

// Chwimiseonbang: three-bay thatched study on its own terrace.
{
  const cx = 8.4, cz = -3.7, U = G + .72, xs = [-3, -1, 1, 3].map(v => cx + v), zs = [-1.5, .5, 1.5].map(v => cz + v), y = U + .28, F = y + .42, H = y + 2.35;
  addBox(b, cx - 3.9, cx + 4.3, G - 1, U, cz - 2.4, cz + 2.5, 0x4f4a3c); addQuad(b, [cx - 3.9, U + .012, cz + 2.5], [cx + 4.3, U + .012, cz + 2.5], [cx + 4.3, U + .012, cz - 2.4], [cx - 3.9, U + .012, cz - 2.4], 0x857a63);
  dryWall(wallFrame('front', cz + 2.5), cx - 3.9, cx + 4.3, u => ground(u, cz + 2.5), U + .04, { row: .36, len: .7 }); dryWall(wallFrame('left', -(cx - 3.9)), cz - 2.4, cz + 2.5, u => ground(cx - 3.9, u), U + .04, { row: .36, len: .7 }); dryWall(wallFrame('right', cx + 4.3), -cz - 2.5, -cz + 2.4, u => ground(cx + 4.3, -u), U + .04, { row: .36, len: .7 });
  addBox(b, xs[0] - .45, xs[3] + .45, U - .1, y, zs[0] - .45, zs[2] + .45, 0x93876f);
  for (const x of xs) { post(x, zs[2], y, F, H, .085); post(x, zs[1], y, F, H, .08, false); post(x, zs[0], y, F, H, .08, false); }
  room(xs[0], xs[2], zs[0], zs[1], y, F, H - .1, { front: [[-1, .52, 0, 1], [1, .52, 0, 1]], left: [[0, .36, .45, 1]], back: [[0, .36, .5, 1]], right: [[0, .42, 0, 1]] });
  const bk = wallFrame('back', cz - zs[0], cx, cz); panel(b, bk, -3, -1, y, H, -.02, lime);
  floor(xs[0], xs[3], zs[1], zs[2] + .1, F); floor(xs[2], xs[3], zs[0], zs[1], F); rail(xs[0] - .08, xs[3] + .08, zs[2] + .02, zs[2] + .13, F); ring(xs, zs, H);
  thatch(cx, cz, 4.35, 2.8, H + .06, H + 1.75, 1.75);
  const w = wallFrame('front', zs[2], cx); bar(b, w, -.5, .5, H - .4, H + .02, .14, .18, 0x4a3828); panel(b, w, -.43, .43, H - .34, H - .04, .186, 0x2b2723);
  rock(cx, U - .1, zs[2] + .68, .6, .4, .25, { n: 8, top: .88, dome: .03, turn: 0 });
}

// Water: enters under the west wall, turns five times, fills both ponds, leaves south.
function pond(cx, cz, wx, wz, W, islet) {
  addBox(b, cx - wx / 2 - .4, cx + wx / 2 + .4, G - 2.6, W - .06, cz - wz / 2 - .4, cz + wz / 2 + .4, 0x474539);
  addQuad(b, [cx - wx / 2, W, cz + wz / 2], [cx + wx / 2, W, cz + wz / 2], [cx + wx / 2, W, cz - wz / 2], [cx - wx / 2, W, cz - wz / 2], water);
  for (const s of BOTH) {
    for (let i = 0, n = Math.round(wx / 1); i < n; i++) rock(cx - wx / 2 + (i + .5) * wx / n, W - 1, cz + s * (wz / 2 + .2), wx / n * .57, 1.24 + rnd() * .08, .26, { n: 6, top: .88, dome: .02, hex: i % 3 ? stone : moss, turn: 0 });
    for (let i = 0, n = Math.round(wz / 1); i < n; i++) rock(cx + s * (wx / 2 + .2), W - 1, cz - wz / 2 + (i + .5) * wz / n, .26, 1.24 + rnd() * .08, wz / n * .57, { n: 6, top: .88, dome: .02, hex: i % 4 ? stone : moss, turn: 0 });
  }
  if (islet) { rock(cx, W - .1, cz, .62, .35, .5, { n: 8, hex: moss }); rock(cx, W + .1, cz, .34, .95, .28, { n: 6, top: .5, dome: .2, hex: 0x6c6a63 }); }
  for (let i = 0; i < (islet ? 7 : 12); i++) { const x = cx + (rnd() - .5) * (wx - .7), z = cz + (rnd() - .5) * (wz - .7), r = .14 + rnd() * .12; if (islet && Math.hypot(x - cx, z - cz) < .9) continue; const v = Array.from({ length: 7 }, (_, k) => [x + Math.cos(-k / 7 * 6.283) * r, W + .015, z + Math.sin(-k / 7 * 6.283) * r]); for (let k = 1; k < 6; k++) addTri(b, v[0], v[k], v[k + 1], shade(0x5e7547, .85 + (i % 4) * .1)); }
}
const P1 = [-7.6, 3.3, 4.5, 3.5], P2 = [-1.2, 7.7, 5.7, 3.6], w1 = ground(-7.6, 1.2) + .03, w2 = ground(-1.2, 5.6) + .03;
pond(...P1, w1, true); pond(...P2, w2, false);
function channel(points) {
  for (let i = 1; i < points.length; i++) {
    const [ax, az, ay] = points[i - 1], [cx, cz, cy] = points[i], L = Math.hypot(cx - ax, cz - az), dx = (cx - ax) / L, dz = (cz - az) / L, n = Math.max(1, Math.round(L / 1));
    const at = (u, s, y) => [ax + dx * u - dz * s, y, az + dz * u + dx * s], h = u => ay + (cy - ay) * Math.max(0, Math.min(1, u / L));
    addQuad(b, at(-.2, .24, h(0)), at(L + .2, .24, h(L)), at(L + .2, -.24, h(L)), at(-.2, -.24, h(0)), water);
    for (const s of BOTH) for (let k = 0; k < n; k++) { const u = (k + .5) * L / n; const p = at(u, s * .4, h(u)); rock(p[0], p[1] - .5, p[2], Math.abs(dx) > .5 ? L / n * .56 : .17, .6 + rnd() * .07, Math.abs(dx) > .5 ? .17 : L / n * .56, { n: 5, top: .85, dome: .03, hex: k % 3 ? stone : moss, turn: 0 }); }
  }
}
const lv = (x, z) => ground(x, z) + .06, p = (x, z) => [x, z, lv(x, z)];
channel([p(-13.3, .2), p(-10.9, .2), p(-10.9, 3.3), [-10.2, 3.3, w1 + .03]]);
channel([[-5, 3.6, w1 + .02], p(-3.4, 3.6), [-3.4, 5.6, w2 + .04]]);
channel([[-4.3, 8.3, w2 + .02], p(-6.7, 8.3), p(-6.7, 11.3)]);

// Gate in the south wall, on the path from Chwimiseonbang.
{
  const x = 5.1, z = S, y = ground(x, z) + .08, H = y + 2.25;
  addBox(b, x - 1.5, x + 1.5, y - 1, y, z - .75, z + .75, stone);
  for (const s of BOTH) addBox(b, x + s * 1.18 - .12, x + s * 1.18 + .12, y, H, z - .12, z + .12, wood);
  addBox(b, x - 1.5, x + 1.5, H - .18, H + .02, z - .13, z + .13, lintel, 0, { bottom: true }); addBox(b, x - 1.06, x + 1.06, y, y + .14, z - .1, z + .1, dark);
  for (const s of BOTH) for (let k = 0; k < 4; k++) addBox(b, x + s * 1.02 - .03, x + s * 1.02 + .03, y + .14, H - .2, z - .1 - (k + 1) * .24 + .01, z - .1 - k * .24, jitter(b, 0x6b4f39, .12), 0, { bottom: true });   // leaves stand open inwards
  tiledRoof(b, { cx: x, cz: z, X: 1.85, Z: .95, gx: 1.85, eave: H + .02, ridge: H + .62, lift: .1, sag: .2, pitch: .5, seg: 2, ends: false, thick: .08, rollR: .07, ridgeH: .26, ridgeW: .24 });
}
// Jeongseondae: one-bay thatched pavilion on the rock outside the wall.
{
  const x = 8.6, z = 16.6, y = ground(x, z) + 1.35, F = y + .42, H = F + 2.1, q = 1.15;
  for (const [dx, dz, r, h, d] of [[0, 0, 2.5, 0, 2.3], [-1.6, 1.5, 1.4, -.35, 1.3], [1.7, 1.3, 1.5, -.25, 1.3], [.2, 2.1, 1.7, -.6, 1.1], [-1.9, -.9, 1.1, -.5, 1.1], [2.1, -1, 1.2, -.55, 1]]) rock(x + dx, Math.max(.2, y - 2.4), z + dz, r, Math.min(y, y + h) - Math.max(.2, y - 2.4), d, { n: 9, top: .86, dome: .015, hex: h < -.3 ? moss : stone });
  for (const a of BOTH) for (const c of BOTH) { rock(x + a * q, y - .08, z + c * q, .22, .2, .22, { n: 5, top: .82 }); addPolyFrustum(b, { cx: x + a * q, cz: z + c * q, y0: y + .1, y1: H, r0: .095, r1: .085, sides: 7, hex: wood, capTop: false }); }
  floor(x - q, x + q, z - q, z + q, F);
  for (const side of ['front', 'back', 'left', 'right']) { const w = wallFrame(side, q, x, z); bar(b, w, -q - .1, q + .1, F - .17, F + .005, -.05, .07, wood); bar(b, w, -q - .2, q + .2, H - .16, H, -.07, .07, lintel); if (side !== 'back') { addStrut(b, w(-q, F + .42, .02), w(q, F + .42, .02), .032, wood); for (let i = 1; i < 5; i++) addStrut(b, w(-q + i * q * .4, F, .02), w(-q + i * q * .4, F + .42, .02), .02, wood); } }
  thatch(x, z, 2.05, 2.05, H + .02, H + 1.4, .1, 28, 4);
  for (let i = 0; i < 5; i++) { const zz = z - 2.2 - i * .42, yy = Math.max(ground(x, zz) + .02, y - .12 - i * .27); addBox(b, x - .6, x + .6, yy - .6, yy, zz - .24, zz + .24, jitter(b, stone, .14)); }
}
// Red pine: a bent trunk with short limbs and separate flat needle pads.
function pine(x, z, k, n, lx, lz) {
  const y = ground(x, z) - .1, r = mulberry32(n), P = t => [x + lx * Math.sin(t * 2.6) * k, y + 6.4 * k * t, z + lz * Math.sin(t * 2.2 + .3) * k - lz * .3 * k], bark = [0x54453a, 0x634a3a, 0x7a5140, 0x875a45, 0x875a45];
  for (let i = 0; i < 5; i++) { const p = P(i / 5), q = P((i + 1) / 5), ra = (.23 - i * .035) * k, rb = (.195 - i * .035) * k; for (let j = 0; j < 6; j++) { const A = -j / 6 * 6.283, B = -(j + 1) / 6 * 6.283, c = (o, a, d) => [o[0] + Math.cos(a) * d, o[1], o[2] + Math.sin(a) * d]; addQuad(b, c(p, A, ra), c(p, B, ra), c(q, B, rb), c(q, A, rb), jitter(b, bark[i], .1)); } }
  for (let i = 0; i < 7; i++) {
    const t = .5 + i * .08, a = i * 2.4 + r(), d = (1.75 - i * .12) * k * (.8 + r() * .4), o = P(t), e = [o[0] + Math.cos(a) * d, o[1] + (.35 + r() * .35) * k, o[2] + Math.sin(a) * d], m = (1.1 - i * .045) * k;
    addStrut(b, o, e, .045 * k, 0x7a5140);
    for (const [dx, dz, f] of [[0, 0, 1], [.7, .5, .68]]) addBlob(b, { x: e[0] + dx * m, y: e[1] + .12 * k * f, z: e[2] + dz * m, rx: m * f * .95, ry: .34 * k * f, rz: m * f * .85, shadeHex: 0x24351f, midHex: 0x3a5130, sunHex: 0x53693d, jit: .3, sub: 0, flattenBottom: .5, seed: n + i * 7 + Math.round(f * 10) });
  }
}
pine(11.4, 14.2, .95, 19, .5, .4); pine(-11.6, -11.6, 1.05, 37, .5, .3);
// Bamboo behind the wall to the west and north, camellias by the gate, plum by the wall.
function bamboo(cx, cz, count, rx, rz, n) {
  const r = mulberry32(n);
  for (let i = 0; i < count; i++) {
    const x = cx + (r() - .5) * 2 * rx, z = cz + (r() - .5) * 2 * rz, y = ground(x, z) - .1, h = 5.4 + r() * 2, lx = (r() - .5) * 1.3, lz = (r() - .5) * 1.3, at = t => [x + lx * t * t, y + h * t, z + lz * t * t];
    addStrut(b, at(0), at(.55), .045, jitter(b, 0x5f7547, .14)); addStrut(b, at(.55), at(.97), .03, jitter(b, 0x6d8250, .14));
    for (const t of [.5, .7, .9]) { const o = at(t); for (let k = 0; k < 3; k++) { const a = r() * 6.28, l = .8 + r() * .5, d = [Math.cos(a), Math.sin(a)], tip = [o[0] + d[0] * l, o[1] - .12 + r() * .3, o[2] + d[1] * l], v = .26 * (1.2 - t * .3), m = [o[0] + d[0] * l * .5, o[1] + .2, o[2] + d[1] * l * .5]; addTri(b, o, [m[0] - d[1] * v, m[1], m[2] + d[0] * v], tip, jitter(b, 0x4c6a38, .2)); addTri(b, o, tip, [m[0] + d[1] * v, m[1] - .08, m[2] - d[0] * v], jitter(b, 0x5c7a44, .2)); } }
  }
}
bamboo(-16.4, -4, 17, 1.6, 8, 5); bamboo(-3, -16.3, 17, 10, 1.4, 9);
for (const [x, z, k, n] of [[2.7, 13.6, 1, 3], [11.8, 9.6, 1.1, 15], [-11.8, 9.4, .9, 22]]) {
  const y = ground(x, z) - .1; for (const [a, c] of [[.12, 0], [-.1, .1]]) addStrut(b, [x + a, y, z + c], [x + a * 3, y + 1.3 * k, z + c * 3], .055, 0x7d766a);
  for (const [dx, dy, dz, r] of [[0, 1.9, 0, 1.05], [.55, 1.35, .4, .75], [-.6, 1.4, -.2, .75], [0, 2.7, .1, .65]]) addBlob(b, { x: x + dx * k, y: y + dy * k, z: z + dz * k, rx: r * k, ry: r * .85 * k, rz: r * k, shadeHex: 0x22341f, midHex: 0x354c2d, sunHex: 0x4d6440, jit: .3, sub: 0, seed: n + Math.round(dy * 10) });
  const r = mulberry32(n * 7); for (let i = 0; i < 7; i++) { const a = r() * 6.28, t = 1.2 + r() * 1.3, d = t > 2.2 ? .55 : .95; addPolyFrustum(b, { cx: x + Math.cos(a) * d * k, cz: z + Math.sin(a) * d * k, y0: y + t * k, y1: y + (t + .12) * k, r0: .09, r1: .05, sides: 5, hex: 0x9a3a3a }); }
}
{ const x = 11.4, z = 2.6, y = ground(x, z) - .1, r = mulberry32(44), t = [x - .5, y + 1.3, z + .2]; addStrut(b, [x, y, z], t, .12, 0x5a4c42); for (let i = 0; i < 7; i++) { const a = i * .9, e = [t[0] + Math.cos(a) * (1.1 + r() * .4), t[1] + .6 + r() * .9, t[2] + Math.sin(a) * (1.1 + r() * .4)]; addStrut(b, t, e, .045, 0x5f5147); for (let k = 0; k < 2; k++) addBlob(b, { x: e[0] + (r() - .5) * .8, y: e[1] + r() * .3, z: e[2] + (r() - .5) * .8, rx: .5, ry: .34, rz: .48, midHex: [0x5f7048, 0x6b7c50, 0x56683f][k], jit: .3, sub: 0, seed: 60 + i * 3 + k }); } }
// Stepping stones: gate to the thatched house, and across the yard to the beds.
for (const [x, z] of [[5.1, 10.2], [5.2, 9.3], [5, 8.4], [4.9, 7.5], [5.1, 6.6], [5.3, 5.7], [5.5, 4.8], [5.9, 3.9], [6.6, 3.1], [7.4, 2.3], [8, 1.4], [8.4, .4], [8.4, -.6], [4.4, 4.2], [3.4, 3.4], [2.4, 2.6], [1.4, 1.8], [.4, 1], [-.4, .1], [-.9, -.8]]) rock(x, ground(x, z) - .2, z, .38, .26, .3, { n: 6, top: .9, dome: .03 });
rock(8.4, G - .4, -.95, .8, .75, .35, { n: 8, top: .88, dome: .03, turn: 0 });
if (process.env.TERRAIN) for (let x = -24; x < 24; x += 2) for (let z = -24; z < 24; z += 2) addQuad(b, [x, ground(x, z + 2), z + 2], [x + 2, ground(x + 2, z + 2), z + 2], [x + 2, ground(x + 2, z), z], [x, ground(x, z), z], 0x686b4c);
addBox(b, 6, 11, 0, 1.2, 14.5, 18.5, 0x474539); // footing down to the pivot level
await finishModel(b, id, { fine: 1, slack: .022 });
