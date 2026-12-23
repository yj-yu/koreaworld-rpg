// Baegundong garden, Gangjin (byeolseo of Yi Damro, below Okpanbong). Plan after
// the satellite view: main house across the upper court, the thatched three-bay
// Chwimiseonbang on its terrace to the south-west, a lower yard with a stepped
// tiled wing along its west side, the walled ring and the lawn with two grave
// mounds behind it. Papers give the stream that enters under the wall, turns at
// right angles through an upper pond (3.5 x 4.5 m, one stone in the middle) and
// a lower pond (3.6 x 5.7 m) and leaves, the stepped flower beds before the
// thatched house, and Jeongseondae on the rock outside. The form of the main
// house, the places of the ponds and all heights are estimated. The ground
// follows the public elevation tiles.
import { BOTH, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, finishModel, jitter, latticeDoors, mulberry32, panel, shade, startModel, tiledRoof, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1678), id = 'garden-gangjin-baegundong', G = 8, rnd = mulberry32(12);
const wood = 0x77583f, dark = 0x54402f, boards = 0x8a6b4c, stone = 0x787469, moss = 0x5a5f4c, lime = 0xcfc4ab, lintel = 0x68503a, straw = 0x85765a, water = 0x374a44;
// Height over the pivot in centimetres, 6 m grid from x -30, z -42, +Z downhill.
const DEM = `646 702 746 780 810 823 821 815 805 790
500 546 587 625 660 680 690 691 680 654
360 400 442 484 525 554 569 576 568 545
231 267 309 353 394 427 446 462 470 464
122 150 192 231 271 305 331 359 382 385
42 63 98 137 163 188 216 248 285 288
17 13 26 54 70 84 104 136 169 172
-3 -30 -34 -20 -11 0 11 33 50 50
-22 -70 -84 -88 -87 -83 -77 -69 -66 -78
-47 -96 -126 -145 -162 -169 -172 -180 -194 -215
-72 -121 -162 -194 -226 -247 -267 -294 -323 -364
-98 -146 -194 -238 -286 -331 -373 -405 -456 -518
-132 -181 -237 -292 -350 -420 -480 -534 -600 -676
-189 -236 -304 -376 -448 -520 -587 -655 -732 -819
-286 -339 -403 -474 -546 -618 -690 -739 -785 -1107
-399 -447 -507 -574 -612 -650 -891 -944 -1034 -1151`.split(/\s+/).map(Number);
const YL = G - 2.85, inYard = (x, z) => x > -8.4 && x < 13 && z > 20.2 && z < 30.4;   // the lower yard is level behind its wall, on a bluff over the stream
const raw = (x, z) => {
  const p = Math.max(0, Math.min(8.999, x / 6 + 5)), q = Math.max(0, Math.min(14.999, z / 6 + 7)), i = p | 0, j = q | 0, u = p - i, v = q - j, at = (a, c) => DEM[c * 10 + a] / 100;
  return G + (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
};

// Timber seen from the front: face, top and underside only.
function bar(_, f, u0, u1, y0, y1, d0, d1, hex) { addQuad(b, f(u0, y0, d1), f(u1, y0, d1), f(u1, y1, d1), f(u0, y1, d1), hex); addQuad(b, f(u0, y1, d1), f(u1, y1, d1), f(u1, y1, d0), f(u0, y1, d0), hex); if (d1 > .1 || d0 < 0) addQuad(b, f(u0, y0, d0), f(u1, y0, d0), f(u1, y0, d1), f(u0, y0, d1), hex); }
const ground = (x, z) => inYard(x, z) ? Math.max(YL, raw(x, z)) : raw(x, z);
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
const post = (x, z, y, F, H, r = .105, round = true) => { rock(x, y - .06, z, .27, .2, .27, { n: 4, top: .82 }); round ? addPolyFrustum(b, { cx: x, cz: z, y0: y + .1, y1: H, r0: r * 1.08, r1: r * .94, sides: 5, hex: jitter(b, wood, .08), capTop: false }) : addBox(b, x - r, x + r, y + .1, H, z - r, z + r, jitter(b, wood, .08)); };
function floor(x0, x1, z0, z1, F, alongX = false) {
  const n = Math.max(3, Math.round((alongX ? z1 - z0 : x1 - x0) / .9));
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
      latticeDoors(b, w, c - h + .05, c + h - .05, F + sill + .04, LT, { leaves, solid: sill ? 0 : .26, vert: 2, horiz: sill ? 2 : 3, frame: 0x6f523b, lat: dark, d: .01 });
    }
  }
}
function ring(xs, zs, H) {                     // head beams, purlin and tie ends around the posts
  const X = xs.at(-1), Z = zs.at(-1), cx = (X + xs[0]) / 2, cz = (Z + zs[0]) / 2;
  for (const side of ['front', 'back', 'left', 'right']) {
    const ax = side === 'front' || side === 'back', U = (ax ? X - xs[0] : Z - zs[0]) / 2, w = wallFrame(side, (ax ? Z - zs[0] : X - xs[0]) / 2, cx, cz);
    bar(b, w, -U - .22, U + .22, H - .2, H, -.09, .09, wood); bar(b, w, -U - .3, U + .3, H + .06, H + .26, -.1, .1, lintel);
  }
  // Boarded ceiling seen from the open floor.
  addQuad(b, [xs[0], H + .16, zs[0]], [X, H + .16, zs[0]], [X, H + .16, Z], [xs[0], H + .16, Z], 0x5e4835);
}

// Thatched roof: rounded hips, straw courses, a thick eave and a net of ropes.
function thatch(cx, cz, X, Z, eave, ridge, half, N = 22, M = 3) {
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
  for (let i = 0; i < N; i += 2) for (let k = 1; k < 2; k += 1) { const p0 = at(i, k / M, .03), q0 = at(i, (k + 1) / M, .03), d = Math.hypot(q0[0] - p0[0], q0[2] - p0[2]) || 1; cord(p0, q0, (q0[2] - p0[2]) / d * .018, -(q0[0] - p0[0]) / d * .018); }
  for (const t of [.8]) for (let i = 0; i < N; i += 2) for (const e of [0, 1]) addQuad(b, at(i + e, t + .008, .03), at(i + e + 1, t + .008, .03), at(i + e + 1, t - .008, .03), at(i + e, t - .008, .03), rope);
  // Braided ridge cover.
  const n = Math.max(4, Math.round(half * 8)); for (let i = 0; i < n; i++) { const x0 = cx - half - .25 + (2 * half + .5) * i / n, x1 = x0 + (2 * half + .5) / n; for (const s of BOTH) { const q = [[x0, ridge - .16, cz + s * .42], [x1 + .03, ridge - .16, cz + s * .42], [x1, ridge + .2, cz], [x0, ridge + .16, cz]]; addQuad(b, ...(s > 0 ? q : q.reverse()), jitter(b, i % 2 ? 0x75674a : 0x8a7b5c, .1)); } }
}

// Garden wall: field stones in earth under a tiled coping, stepping down the slope.
const T = .24;
function wall(x0, z0, x1, z1, { tall = 1.5, hole = -1, coarse = false } = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 6.4)), ax = z0 === z1;
  for (let i = 0; i < n; i++) {
    const c = [x0 + (x1 - x0) * (i + .5) / n, z0 + (z1 - z0) * (i + .5) / n], l = L / n, e = [-1, 0, 1].map(k => ax ? ground(c[0] + k * l / 2, c[1]) : ground(c[0], c[1] + k * l / 2)), foot = Math.min(...[-1, 0, 1].map(k => ax ? raw(c[0] + k * l / 2, c[1]) : raw(c[0], c[1] + k * l / 2))), lo = Math.max(0, foot - .35), top = Math.max(...e) + tall;
    for (const s of ax ? ['front', 'back'] : ['left', 'right']) {
      const w = wallFrame(s, T, ...c), cols = 3, rows = 2;
      panel(b, w, -l / 2, l / 2, lo, top, 0, 0x71664f);
      for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
        const W = l / cols, u = -l / 2 + (k + .5) * W, y = top - .1 - (r + 1) * (top - foot - .02) / rows, h = (top - foot) / rows, v = u + (r % 2 ? .25 : -.05) * W * .5, m = W * (.34 + rnd() * .13), q = () => (rnd() - .5) * .16;
        if (hole === i && r > 0 && Math.abs(u) < .5) continue;
        addQuad(b, w(v - m + q(), y + .05 + q() * .5, .03), w(v + m + q(), y + .05 + q() * .5, .03), w(v + m * .8 + q(), y + h - .06 + q() * .4, .05), w(v - m * .8 + q(), y + h - .06 + q() * .4, .05), jitter(b, rnd() > .75 ? moss : stone, .17));
      }
      addQuad(b, w(-l / 2, top - .02, .2), w(l / 2, top - .02, .2), w(l / 2, top + .28, -T), w(-l / 2, top + .28, -T), jitter(b, HUE.tile, .1));
      panel(b, w, -l / 2, l / 2, top - .1, top - .02, .2, HUE.woodDark);
      for (let k = 0; k < 3; k++) { const u = -l / 2 + (k + .5) * l / 3; addQuad(b, w(u - .08, top + .02, .21), w(u + .08, top + .02, .21), w(u + .06, top + .33, -T + .03), w(u - .06, top + .33, -T + .03), HUE.roll); }
      if (hole === i) { panel(b, w, -.42, .42, Math.min(...e) - .1, Math.min(...e) + .5, .05, 0x1f1d1a); bar(b, w, -.62, .62, Math.min(...e) + .48, Math.min(...e) + .72, 0, .12, 0x8a857a); }
    }
    for (const s of ax ? ['left', 'right'] : ['front', 'back']) panel(b, wallFrame(s, l / 2, ...c), -T, T, Math.max(lo, top - 1), top + .16, 0, 0x716751);
    addBox(b, c[0] - (ax ? l / 2 : .1), c[0] + (ax ? l / 2 : .1), top + .22, top + .4, c[1] - (ax ? .1 : l / 2), c[1] + (ax ? .1 : l / 2), HUE.ridge);
  }
}
const RING = [[-18.3, -8], [-12, -8], [-12, -13.4], [12.6, -13.4], [12.6, 30], [11.2, 30]];
for (let i = 1; i < RING.length; i++) wall(...RING[i - 1], ...RING[i]);
wall(-8, 30, 8.4, 30, { hole: 2 }); wall(-8, 18.5, -8, 30, { hole: 0 }); wall(-18.3, 18.5, -8, 18.5); wall(-18.3, 5, -18.3, 18.5); wall(-18.3, -8, -18.3, 1.6);
for (const [x, z] of [[-18.3, -8], [-12, -8], [-12, -13.4], [12.6, -13.4], [12.6, 30], [-8, 30], [-8, 18.5], [-18.3, 18.5]]) { const y = ground(x, z); addBox(b, x - .3, x + .3, Math.max(0, Math.min(y, raw(x, z)) - .5), y + 1.85, z - .3, z + .3, 0x716751); addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.85, y1: y + 2.2, r0: .5, r1: .12, sides: 4, hex: HUE.tile }); }
// Earth courts laid over the slope.
function court(x0, x1, z0, z1, n, m, hex, up = .07) { const P = (i, j) => { const e = i === 0 || i === n || j === 0 || j === m, x = x0 + (x1 - x0) * i / n + (e ? Math.sin(j * 2.1 + i) * .5 : 0), z = z0 + (z1 - z0) * j / m + (e ? Math.sin(i * 1.9 + j) * .4 : 0); return [x, ground(x, z) + (e ? .02 : up), z]; }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) addQuad(b, P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j), jitter(b, hex, .05)); }
court(-15, 11, .6, 7, 7, 3, 0x9a8a6c); court(-15, -7.6, -7, .8, 3, 3, 0x9a8a6c); court(-2.6, 12.4, 19.6, 29.8, 4, 4, 0x94826a);
// Lawn with two grave mounds north of the ring, beyond the path.
court(-8, 9.5, -38, -22.6, 5, 4, 0x6b6a45);
for (const x of [-2.2, 2.2]) for (const [r0, r1, h0, h1] of [[1.75, 1.45, -.4, .55], [1.45, .8, .55, 1], [.8, .05, 1, 1.12]]) { const y = ground(x, -30.6); addPolyFrustum(b, { cx: x, cz: -30.6, y0: y + h0, y1: y + h1, r0, r1, sides: 10, hex: jitter(b, 0x6f6e48, .06), capTop: false }); }

// Main house on the upper court: tiled, two rooms and an open floor, porch in front.
{
  const cx = 0, cz = -3.5, U = G + .95, xs = [-4.4, -2.2, 0, 2.2, 4.4].map(v => cx + v), zs = [-1.9, .75, 2.05].map(v => cz + v), y = U + .36, F = y + .5, H = y + 2.75;
  addBox(b, -6.9, 6.9, G - .9, U, -7.3, -.1, 0x6d6451); addQuad(b, [-6.9, U + .012, -.1], [6.9, U + .012, -.1], [6.9, U + .012, -7.3], [-6.9, U + .012, -7.3], 0x8a7e66);
  dryWall(wallFrame('front', -.1), -6.9, 6.9, u => ground(u, -.1), U + .04, { row: .4, len: 1 }); for (const s of BOTH) dryWall(wallFrame(s < 0 ? 'left' : 'right', 6.9), s < 0 ? -7.3 : .1, s < 0 ? -.1 : 7.3, u => ground(s * 6.9, -s * u), U + .04, { row: .4, len: 1.1 });
  for (let i = 0; i < 4; i++) addBox(b, -.9, .9, U - 1.6, U - .1 - i * .23, -.1 + i * .34, .28 + i * .34, jitter(b, stone, .14));
  addBox(b, xs[0] - .6, xs[4] + .6, U - .1, y - .02, zs[0] - .6, zs[2] + .7, 0x978d79);
  for (const [s, V, d] of [['front', 5, 2.75], ['back', 5, 2.5], ['left', 2.6, 5], ['right', 2.6, 5]]) { const w = wallFrame(s, d, cx, cz); for (let u = -V; u < V - .01;) { let l = 1.9 + rnd() * .7; if (V - u - l < .3) l = V - u; bar(b, w, u + .012, u + l - .012, U - .1, y + .01, -.28, .02 + rnd() * .04, jitter(b, stone, .13)); u += l; } }
  for (const x of xs) { post(x, zs[2], y, F, H, .11); post(x, zs[1], y, F, H, .1, false); post(x, zs[0], y, F, H, .1, false); }
  room(xs[0], xs[2], zs[0], zs[1], y, F, H, { front: [[-1.1, .62], [1.1, .62]], left: [[0, .42, .5, 1]], back: [[-1.1, .42, .5, 1], [1.1, .42, .5, 1]], right: [[-.3, .5]] });
  room(xs[3], xs[4], zs[0], zs[1], y, F, H, { front: [[0, .62]], right: [[0, .42, .5, 1]], left: [[.3, .5]] });
  const bk = wallFrame('back', cz - zs[0], cx, cz); panel(b, bk, -2.2, 0, y, H, -.02, lime); for (const k of BOTH) panel(b, bk, -1.1 + k * .42 - .4, -1.1 + k * .42 + .4, F + .2, F + 1.75, .03, jitter(b, 0x6e523c, .1));
  floor(xs[0], xs[4], zs[1], zs[2] + .1, F); floor(xs[2], xs[3], zs[0], zs[1], F); rail(xs[0] - .1, xs[4] + .1, zs[2] + .02, zs[2] + .15, F);
  ring(xs, zs, H);
  tiledRoof(b, { lime: false, cx, cz: cz + .08, X: 6.3, Z: 3.3, gx: 4.4, zg: 1.4, eave: H, ridge: H + 2.2, sag: .32, pitch: .95, seg: 2, thick: .1, rollR: .1, ridgeH: .36, ridgeW: .27, gable: 0xc9c0ae, tile: 0x44484b, roll: 0x5e6366, lift: .42, rafters: { step: 2.6, r: .055, hex: wood, inset: 1.3, tip: 0xb39a76, flying: false } });
  rock(cx + 1.1, U - .1, zs[2] + .95, .75, .5, .3, { n: 8, top: .88, dome: .03, turn: 0 });
}

// Flower beds: two rubble terraces below the thatched house.
const beds = [[-17.4, -3.6, 14.2, -1.05], [-17.6, -3.2, 15.8, -1.6]];
beds.forEach(([x0, x1, z, h], i) => {
  const top = G + h, z1 = z + 1.6;
  addBox(b, x0, x1, G - 3, top, z, z1 - .06, 0x4f4a3c); addQuad(b, [x0, top + .012, z1], [x1, top + .012, z1], [x1, top + .012, z], [x0, top + .012, z], 0x5d5240);
  dryWall(wallFrame('front', z1), x0, x1, u => Math.max(ground(u, z1) - .1, i < 1 ? G + beds[i + 1][3] - .1 : 0), top + .05, { row: .4, len: .95 });
  for (const s of BOTH) dryWall(wallFrame(s < 0 ? 'left' : 'right', s < 0 ? -x0 : x1), s < 0 ? z : -z1, s < 0 ? z1 : -z, u => ground(s < 0 ? x0 : x1, s < 0 ? u : -u), top + .05, { row: .4, len: .7 });
  for (let x = x0 + .5; x < x1 - .2; x += 2.3) { if (Math.abs(x + 10.6) < 1.2) continue; const r = .3 + rnd() * .1; addBlob(b, { x: x + rnd() * .3, y: top + r * .5, z: z + .8, rx: r * 1.15, ry: r * .85, rz: r, midHex: [0x4c5e39, 0x5b6b42, 0x42553a][i], jit: .32, sub: 0, seed: Math.round(x * 9 + 200 + i * 31) }); if (rnd() > .35) addPolyFrustum(b, { cx: x + .05, cz: z + .84, y0: top + r * 1.12, y1: top + r * 1.44, r0: .2, r1: .1, sides: 5, hex: [0x8f5264, 0xab9595, 0x8e463f][i] }); }
});
for (let i = 0; i < 8; i++) { const y = G - .62 - i * .2; addBox(b, -11.5, -9.7 + (rnd() - .5) * .1, y - .9, y, 14.2 + i * .42, 14.68 + i * .42, jitter(b, stone, .14)); }

// Chwimiseonbang: three-bay thatched study on its own terrace.
{
  const cx = -10.7, cz = 10.6, U = G - .55, xs = [-3.9, -1.3, 1.3, 3.9].map(v => cx + v), zs = [-1.7, .6, 1.75].map(v => cz + v), y = U + .28, F = y + .42, H = y + 2.35;
  addBox(b, cx - 5.2, cx + 5.2, G - 2.6, U, cz - 3.2, cz + 3.6, 0x4f4a3c); addQuad(b, [cx - 5.2, U + .012, cz + 3.6], [cx + 5.2, U + .012, cz + 3.6], [cx + 5.2, U + .012, cz - 3.2], [cx - 5.2, U + .012, cz - 3.2], 0x857a63);
  dryWall(wallFrame('front', cz + 3.6), cx - 5.2, cx + 5.2, u => ground(u, cz + 3.6), U + .04, { row: .36, len: .7 }); dryWall(wallFrame('left', -(cx - 5.2)), cz - 3.2, cz + 3.6, u => ground(cx - 5.2, u), U + .04, { row: .36, len: .7 }); dryWall(wallFrame('right', cx + 5.2), -cz - 3.6, -cz + 3.2, u => ground(cx + 5.2, -u), U + .04, { row: .36, len: .7 });
  addBox(b, xs[0] - .45, xs[3] + .45, U - .1, y, zs[0] - .45, zs[2] + .45, 0x93876f);
  for (const x of xs) { post(x, zs[2], y, F, H, .085); post(x, zs[1], y, F, H, .08, false); post(x, zs[0], y, F, H, .08, false); }
  room(xs[0], xs[2], zs[0], zs[1], y, F, H - .1, { front: [[-1.3, .75], [1.3, .75]], left: [[0, .36, .45, 1]], back: [[0, .36, .5, 1]], right: [[0, .42, 0, 1]] });
  const bk = wallFrame('back', cz - zs[0], cx, cz); panel(b, bk, -3.9, -1.3, y, H, -.02, lime);
  floor(xs[0], xs[3], zs[1], zs[2] + .1, F); floor(xs[2], xs[3], zs[0], zs[1], F); rail(xs[0] - .08, xs[3] + .08, zs[2] + .02, zs[2] + .13, F); ring(xs, zs, H);
  thatch(cx, cz, 5.2, 3.1, H + .06, H + 1.9, 2.3);
  const w = wallFrame('front', zs[2], cx); bar(b, w, -.5, .5, H - .4, H + .02, .14, .18, 0x4a3828); panel(b, w, -.43, .43, H - .34, H - .04, .186, 0x2b2723);
  rock(cx, U - .1, zs[2] + .68, .6, .4, .25, { n: 8, top: .88, dome: .03, turn: 0 });
}

// Tiled wing in two steps along the west side of the lower yard.
for (const [cz, L, up] of [[20.9, 2.15, .35], [26.2, 2.45, .1]]) {
  const cx = -4.6, W = 1.45, y = Math.max(ground(cx + W, cz - L), ground(cx - W, cz - L)) + up - .3, F = y + .3, H = F + 2.05;
  addBox(b, cx - W - .4, cx + W + .7, y - 2.4, y + .1, cz - L - .3, cz + L + .3, 0x8d8471);
  for (const side of ['front', 'back', 'left', 'right']) { const ax = side === 'front' || side === 'back', U = ax ? W : L, w = wallFrame(side, ax ? L : W, cx, cz); panel(b, w, -U, U, y, H, 0, lime); bar(b, w, -U, U, y + .08, y + .26, 0, .06, wood); bar(b, w, -U, U, F + .95, F + 1.07, 0, .06, wood); bar(b, w, -U, U, H - .18, H, 0, .08, wood); for (const u of ax ? [-U + .08, 0, U - .08] : [-U + .08, -U / 3, U / 3, U - .08]) bar(b, w, u - .08, u + .08, y, H, 0, .08, wood); if (side === 'right') for (const k of BOTH) latticeDoors(b, w, k * U * .67 - .5, k * U * .67 + .5, y + .3, H - .22, { leaves: 2, solid: .3, vert: 1, horiz: 2, frame: 0x6f523b, lat: dark, d: .09 }); }
  tiledRoof(b, { lime: false, cx, cz, turn: true, X: L + .45, Z: W + .75, gx: L + .45, eave: H, ridge: H + 1.15, lift: .06, sag: 0, pitch: .7, seg: 1, ends: false, thick: .1, rollR: .08, ridgeH: .3, ridgeW: .26, tile: 0x44484b, roll: 0x5e6366 });
  for (const s of BOTH) { const w = wallFrame(s > 0 ? 'front' : 'back', L, cx, cz); addTri(b, w(-W, H, 0), w(W, H, 0), w(0, H + .9, 0), lime); }
}
// Small tiled store in the north-east corner of the ring.
{ const cx = 10, cz = -10.4, y = ground(cx, cz) + .3, H = y + 2.1; addBox(b, cx - 1.6, cx + 1.6, y - 1.5, H, cz - 1.5, cz + 1.5, lime); const w = wallFrame('front', 1.5, cx, cz); for (const u of [-1.5, 0, 1.5]) bar(b, w, u - .08, u + .08, y, H, 0, .06, wood); bar(b, w, -1.6, 1.6, H - .16, H, 0, .07, wood); panel(b, w, -1.35, -.15, y + .1, y + 1.8, .03, 0x6e523c); tiledRoof(b, { lime: false, cx, cz, X: 2.2, Z: 2.1, gx: 2.2, eave: H, ridge: H + 1, lift: .06, sag: 0, pitch: .7, seg: 1, ends: false, thick: .1, rollR: .08, ridgeH: .28, ridgeW: .24, tile: 0x44484b, roll: 0x5e6366 }); }

// Water: enters under the west wall, turns five times, fills both ponds, leaves south.
function pond(cx, cz, wx, wz, W, islet) {
  addBox(b, cx - wx / 2 - .4, cx + wx / 2 + .4, G - 4.6, W - .06, cz - wz / 2 - .4, cz + wz / 2 + .4, 0x474539);
  addQuad(b, [cx - wx / 2, W, cz + wz / 2], [cx + wx / 2, W, cz + wz / 2], [cx + wx / 2, W, cz - wz / 2], [cx - wx / 2, W, cz - wz / 2], water);
  for (const s of BOTH) {
    for (let i = 0, n = Math.round(wx / 1.4); i < n; i++) rock(cx - wx / 2 + (i + .5) * wx / n, W - 1, cz + s * (wz / 2 + .2), wx / n * .57, 1.24 + rnd() * .08, .26, { n: 6, top: .88, dome: .02, hex: i % 3 ? stone : moss, turn: 0 });
    for (let i = 0, n = Math.round(wz / 1.4); i < n; i++) rock(cx + s * (wx / 2 + .2), W - 1, cz - wz / 2 + (i + .5) * wz / n, .26, 1.24 + rnd() * .08, wz / n * .57, { n: 6, top: .88, dome: .02, hex: i % 4 ? stone : moss, turn: 0 });
  }
  if (islet) { rock(cx, W - .1, cz, .62, .35, .5, { n: 8, hex: moss }); rock(cx, W + .1, cz, .34, .95, .28, { n: 6, top: .5, dome: .2, hex: 0x6c6a63 }); }
  for (let i = 0; i < (islet ? 3 : 5); i++) { const x = cx + (rnd() - .5) * (wx - .7), z = cz + (rnd() - .5) * (wz - .7), r = .14 + rnd() * .12; if (islet && Math.hypot(x - cx, z - cz) < .9) continue; const v = Array.from({ length: 7 }, (_, k) => [x + Math.cos(-k / 7 * 6.283) * r, W + .015, z + Math.sin(-k / 7 * 6.283) * r]); for (let k = 1; k < 6; k++) addTri(b, v[0], v[k], v[k + 1], shade(0x5e7547, .85 + (i % 4) * .1)); }
}
const P1 = [3, 22.6, 4.5, 3.5], P2 = [7.4, 27.2, 5.7, 3.6], w1 = YL + .15, w2 = YL + .13;
pond(...P1, w1, true); pond(...P2, w2, false);
function channel(points) {
  for (let i = 1; i < points.length; i++) {
    const [ax, az, ay] = points[i - 1], [cx, cz, cy] = points[i], L = Math.hypot(cx - ax, cz - az), dx = (cx - ax) / L, dz = (cz - az) / L, n = Math.max(1, Math.round(L / 2.2));
    const at = (u, s, y) => [ax + dx * u - dz * s, y, az + dz * u + dx * s], h = u => ay + (cy - ay) * Math.max(0, Math.min(1, u / L));
    addQuad(b, at(-.2, .24, h(0)), at(L + .2, .24, h(L)), at(L + .2, -.24, h(L)), at(-.2, -.24, h(0)), water);
    for (const s of BOTH) for (let k = 0; k < n; k++) { const u = (k + .5) * L / n; const p = at(u, s * .4, h(u)); rock(p[0], p[1] - .5, p[2], Math.abs(dx) > .5 ? L / n * .56 : .17, .6 + rnd() * .07, Math.abs(dx) > .5 ? .17 : L / n * .56, { n: 5, top: .85, dome: .03, hex: k % 3 ? stone : moss, turn: 0 }); }
  }
}
const lv = (x, z) => ground(x, z) + .13, p = (x, z) => [x, z, lv(x, z)];
channel([p(-18, 17.9), p(-2.6, 17.9), p(-2.6, 18.3), p(-.9, 18.3), p(-.9, 22.6), [.6, 22.6, w1 + .02]]);
channel([[5.4, 22.6, w1 + .02], p(7.4, 22.6), [7.4, 25.2, w2 + .02]]);
channel([[4.4, 27.6, w2 + .02], p(1.6, 27.6), p(1.6, 29.6)]);

// Gate in the south wall, on the path from Chwimiseonbang.
{
  const x = 9.8, z = 30, y = ground(x, z) + .08, H = y + 2.25;
  addBox(b, x - 1.5, x + 1.5, y - 1, y, z - .75, z + .75, stone);
  for (const s of BOTH) addBox(b, x + s * 1.18 - .12, x + s * 1.18 + .12, y, H, z - .12, z + .12, wood);
  addBox(b, x - 1.5, x + 1.5, H - .18, H + .02, z - .13, z + .13, lintel, 0, { bottom: true }); addBox(b, x - 1.06, x + 1.06, y, y + .14, z - .1, z + .1, dark);
  for (const s of BOTH) for (let k = 0; k < 4; k++) addBox(b, x + s * 1.02 - .03, x + s * 1.02 + .03, y + .14, H - .2, z - .1 - (k + 1) * .24 + .01, z - .1 - k * .24, jitter(b, 0x6b4f39, .12), 0, { bottom: true });   // leaves stand open inwards
  tiledRoof(b, { lime: false, cx: x, cz: z, X: 1.85, Z: .95, gx: 1.85, eave: H + .02, ridge: H + .62, lift: .06, sag: 0, pitch: .6, seg: 1, ends: false, thick: .08, rollR: .07, ridgeH: .26, ridgeW: .24 });
}
for (let i = 0; i < 9; i++) { const y = YL - .1 - i * .24; if (y > raw(9.8, 31 + i * .36) - .1) addBox(b, 8.7, 10.9, Math.max(0, y - 1.2), y, 30.75 + i * .36, 31.15 + i * .36, jitter(b, stone, .14)); }   // down from the gate
// Jeongseondae: one-bay thatched pavilion on the rock outside the wall.
{
  const x = 9.4, z = 37.2, y = ground(x, z) + 1.35, F = y + .42, H = F + 2.1, q = 1.15;
  for (const [dx, dz, r, h, d] of [[0, 0, 2.5, 0, 2.3], [-1.6, 1.5, 1.4, -.35, 1.3], [1.7, 1.3, 1.5, -.25, 1.3], [.2, 2.1, 1.7, -.6, 1.1], [-1.9, -.9, 1.1, -.5, 1.1], [2.1, -1, 1.2, -.55, 1]]) rock(x + dx, Math.max(.2, y - 2.4), z + dz, r, Math.min(y, y + h) - Math.max(.2, y - 2.4), d, { n: 9, top: .86, dome: .015, hex: h < -.3 ? moss : stone });
  for (const a of BOTH) for (const c of BOTH) { rock(x + a * q, y - .08, z + c * q, .22, .2, .22, { n: 5, top: .82 }); addPolyFrustum(b, { cx: x + a * q, cz: z + c * q, y0: y + .1, y1: H, r0: .095, r1: .085, sides: 7, hex: wood, capTop: false }); }
  floor(x - q, x + q, z - q, z + q, F);
  for (const side of ['front', 'back', 'left', 'right']) { const w = wallFrame(side, q, x, z); bar(b, w, -q - .1, q + .1, F - .17, F + .005, -.05, .07, wood); bar(b, w, -q - .2, q + .2, H - .16, H, -.07, .07, lintel); if (side !== 'back') { addStrut(b, w(-q, F + .42, .02), w(q, F + .42, .02), .032, wood); for (let i = 1; i < 5; i++) addStrut(b, w(-q + i * q * .4, F, .02), w(-q + i * q * .4, F + .42, .02), .02, wood); } }
  thatch(x, z, 2.05, 2.05, H + .02, H + 1.4, .1, 20, 3);
  for (let i = 0; i < 5; i++) { const zz = z - 2.2 - i * .42, yy = Math.max(ground(x, zz) + .02, y - .12 - i * .27); addBox(b, x - .6, x + .6, yy - .6, yy, zz - .24, zz + .24, jitter(b, stone, .14)); }
}
// Evergreen shrubs in the ring.
for (const [x, z, k] of [[5.2, 14.2, 1], [11.2, 8.4, .8]]) for (const [dx, dy, dz, q] of [[0, .7, 0, .9], [.6, .45, .4, .65], [-.6, .5, -.2, .65]]) addBlob(b, { x: x + dx * k, y: ground(x, z) + dy * k, z: z + dz * k, rx: q * k, ry: q * .85 * k, rz: q * k, shadeHex: 0x22341f, midHex: 0x354c2d, sunHex: 0x4d6440, jit: .3, sub: 0, seed: Math.round(x * 5 + 90 + dy * 10) });
// Stepping stones: gate to the lower yard, up to the flower beds and the study.
for (const [x, z] of [[10.9, 29], [11.2, 24], [9.4, 20], [5, 18.6], [-1.6, 16.6], [-1.2, 14.6], [-.8, 12.6], [-.5, 10.6], [-.2, 8.6]]) rock(x, ground(x, z) - .2, z, .42, .28, .34, { n: 6, top: .9, dome: .03 });
addBox(b, 7, 12, 0, 1.4, 35, 39, 0x474539); // footing down to the pivot level
if (process.env.TERRAIN) for (let x = -24; x < 20; x += 3) for (let z = -40; z < 44; z += 3) addQuad(b, [x, ground(x, z + 3), z + 3], [x + 3, ground(x + 3, z + 3), z + 3], [x + 3, ground(x + 3, z), z], [x, ground(x, z), z], 0x686b4c);
await finishModel(b, id, { quantum: .002, fine: 1, slack: .07 });
