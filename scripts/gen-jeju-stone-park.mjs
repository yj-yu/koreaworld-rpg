// Jeju Stone Museum in Jeju Stone Park, Gyorae-ri: a museum laid into a hollow,
// its roof a lawn that carries the round Sky Pond (40 m across, 125 m round).
// Plan and surfaces follow the aerial view: the entrance pavilion with its courts
// in the south-west, a clay-red terrace behind a curved wall, long ramps and
// walls, and a fan of stepped pools in the south-east. Every surface is kept
// just above the sampled ground (table D). Heights and walls are estimated.
// Pivot: ground there is y = G; +Z is the entrance side, west-south-west.
import { ShapeUtils, Vector2 } from 'three';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addTri, bar, finishModel, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1999, [.6, .48, .3]), id = 'jeju-stone-park', G = 2.5, RY = -.9273;
const rock = 0x565453, rockD = 0x434244, rockL = 0x6d6966, conc = 0x9b978e, turf = 0x77725a, water = 0x6f908c, glass = 0x43565e, clay = 0x94705d, tile = 0xa08c7b, slate = 0x5a6062, pale = 0xa89a82, moss = 0x3c4a34;
// Ground above the pivot in decimetres, every 10 m from x = -90, z = -80.
const D = [
  [66, 61, 60, 60, 60, 61, 52, 41, 39, 37, 29, 16, 2, -9, -11, -10, -10, -11],
  [68, 66, 62, 57, 54, 50, 42, 33, 28, 24, 17, 7, -3, -10, -11, -10, -12, -12],
  [70, 70, 64, 54, 46, 37, 29, 24, 17, 10, 6, 1, -3, -7, -10, -10, -7, -7],
  [70, 69, 63, 53, 39, 26, 17, 11, 4, 0, 0, 0, 0, -2, -8, -9, -2, 0],
  [68, 64, 63, 52, 33, 18, 9, 3, -5, -6, -1, -1, -1, -1, -3, -4, -1, 0],
  [64, 60, 61, 49, 29, 14, 5, -3, -9, -8, 0, 2, 1, 1, 1, 1, 1, 1],
  [60, 60, 56, 44, 29, 15, 3, -8, -11, -8, 0, 6, 8, 8, 8, 8, 8, 8],
  [58, 55, 48, 40, 29, 15, 2, -6, -7, -5, 0, 7, 12, 15, 18, 18, 14, 13],
  [57, 49, 42, 36, 28, 17, 6, 1, 1, 0, 1, 6, 13, 20, 28, 29, 22, 20],
  [52, 49, 43, 35, 29, 27, 17, 7, 6, 7, 6, 11, 19, 26, 34, 36, 34, 32],
  [46, 46, 43, 36, 33, 35, 29, 17, 13, 14, 17, 23, 29, 36, 43, 47, 47, 47],
  [40, 41, 41, 39, 39, 40, 37, 28, 21, 22, 28, 36, 42, 49, 56, 59, 59, 64],
  [37, 40, 45, 48, 48, 50, 46, 39, 37, 36, 39, 50, 61, 66, 68, 69, 76, 88],
  [42, 44, 52, 55, 54, 52, 47, 44, 44, 45, 48, 60, 73, 77, 76, 80, 91, 102],
  [49, 51, 57, 61, 59, 53, 50, 50, 49, 52, 60, 73, 85, 89, 89, 94, 107, 116],
  [56, 57, 59, 60, 59, 57, 56, 56, 56, 58, 67, 81, 92, 97, 101, 107, 116, 127],
  [62, 62, 62, 62, 62, 62, 63, 63, 63, 66, 73, 84, 94, 100, 108, 116, 122, 134],];
const mix = (a, c, t) => a + (c - a) * t, m2 = (p, q, t) => [mix(p[0], q[0], t), mix(p[1], q[1], t)];
const dem = (x, z) => { const u = Math.max(0, Math.min(16.99, (x + 90) / 10)), v = Math.max(0, Math.min(15.99, (z + 80) / 10)), i = Math.floor(u), j = Math.floor(v); return mix(mix(D[j][i], D[j][i + 1], u - i), mix(D[j + 1][i], D[j + 1][i + 1], u - i), v - j) / 10; };
const loc = ([x, z]) => [x * Math.cos(RY) - z * Math.sin(RY), x * Math.sin(RY) + z * Math.cos(RY)];
const w = ([u, v]) => [(u - 550) * .2, (v - 550) * .2], s = ([u, v]) => [(u - 550) * .1273 - 14.4, (v - 550) * .1273 + 12.5];
const W = P => P.map(w), S = P => P.map(s);
// Height of a surface point: its level, or a little above the ground.
const lev = (p, y) => G + Math.max(y, dem(...p) + .35), pt = (p, y) => { const [x, z] = loc(p); return [x, y, z]; };
const up = (p, q, r, t, hex, k = 0) => { const n = (a, c, d) => (c[2] - a[2]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[2] - a[2]); addQuad(b, ...(n(p, q, r) + n(p, r, t) >= 0 ? [p, q, r, t] : [t, r, q, p]), hex, k); };
const area = P => P.reduce((a, p, i) => { const q = P[(i + 1) % P.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0);
const lid = (P, y, hex) => { for (const t of ShapeUtils.triangulateShape(P.map(p => new Vector2(...p)), [])) { const T = t.map(i => P[i]); if (area(T) > 0) T.reverse(); addTri(b, ...T.map(p => pt(p, G + y)), hex); } };
// Ruled surface between two lines of equal length, laid over the ground.
const ruled = (A, B, n, y, hex, amt = .02) => { for (let i = 0; i < A.length - 1; i++) for (let j = 0; j < n; j++) { const c = [m2(A[i], B[i], j / n), m2(A[i + 1], B[i + 1], j / n), m2(A[i + 1], B[i + 1], (j + 1) / n), m2(A[i], B[i], (j + 1) / n)]; up(...c.map(p => pt(p, lev(p, typeof y === 'function' ? y(p) : y))), jitter(b, hex, amt)); } };
const run = (p, q) => { const [x0, z0] = loc(p), [x1, z1] = loc(q), l = Math.hypot(x1 - x0, z1 - z0), t = [(x1 - x0) / l, (z1 - z0) / l]; return [l, (u, y, d = 0) => [x0 + t[0] * u - t[1] * d, y, z0 + t[1] * u + t[0] * d]]; };
// Split-faced basalt: long uneven blocks in courses of changing height.
function stones(f, l, y0, y1, { h = .62, w = 1.9 } = {}) {
  panel(b, f, 0, l, y0, y1, 0, 0x424041);
  const rows = Math.max(1, Math.round((y1 - y0) / h)), H = (y1 - y0) / rows;
  for (let j = 0; j < rows; j++) for (let u = 0; u < l - .1;) {
    let e = Math.min(l, u + w * (.6 + b.rng() * .9)); if (l - e < w * .4) e = l;
    panel(b, f, u + .02, e - .02, y0 + j * H + .02, y0 + (j + 1) * H - .02, .03, jitter(b, b.rng() < .2 ? rockL : b.rng() < .3 ? rockD : rock, .16)); u = e;
  }
}
// Recessed band of glass between basalt piers.
function gallery(f, l, y0, y1, bay = 5.4) {
  const n = Math.max(1, Math.round(l / bay)), w = l / n;
  for (let i = 0; i < n; i++) {
    const a = i * w + .5, c = (i + 1) * w - .5;
    panel(b, f, a, c, y0, y1, .04, 0x23282a);
    for (let k = 0; k < 3; k++) panel(b, f, a + k * (c - a) / 3 + .05, a + (k + 1) * (c - a) / 3 - .05, y0 + .08, y1 - .08, .06, jitter(b, b.rng() < .4 ? 0x7d8a8c : glass, .12), b.rng() < .45 ? GLOW : 0);
    bar(b, f, a - .12, c + .12, y1, y1 + .3, .02, .5, conc); bar(b, f, a - .06, c + .06, y0 - .16, y0, .02, .22, conc);
  }
}

// Closed block: walls down to the ground, coping and a roof. glaze: edges with a window band.
function block(P, y, roof, { glaze = [], skip = [], wall = 'rock', h = 1.3, len = 5, cope = .4, kerb = conc } = {}) {
  const Q = area(P) > 0 ? [...P].reverse() : P;
  Q.forEach((p, i) => { const q = Q[(i + 1) % Q.length], [l, f] = run(p, q), k = P.indexOf(p), e = area(P) > 0 ? (k - 1 + P.length) % P.length : k; if (skip.includes(e)) return; const lo = G + Math.min(dem(...p), dem(...q), dem(...m2(p, q, .5))) - 1; panel(b, f, 0, l, 0, Math.max(0, lo), 0, rockD);
    if (wall === 'rock') stones(f, l, Math.max(0, lo), G + y, { h, w: len }); else panel(b, f, 0, l, Math.max(0, lo), G + y, 0, wall);
    if (glaze.includes(e)) gallery(f, l, G + y - 3.9, G + y - 1.3); if (cope) bar(b, f, -.05, l + .05, G + y, G + y + cope, -.4, .16, kerb); });
  if (roof != null) lid(P, y + .02, roof);
}
// Free wall along a line, top following the ground when that is higher.
const fence = (L, y, { th = .4, hex = conc, rise = .7 } = {}) => { for (let i = 1; i < L.length; i++) { const p = L[i - 1], q = L[i], [l, f] = run(p, q), ya = lev(p, y) + rise, yb = lev(q, y) + rise; for (const k of BOTH) { const a = k * th / 2, c = [f(0, ya - rise - 2.4, a), f(l, yb - rise - 2.4, a), f(l, yb, a), f(0, ya, a)]; addQuad(b, ...(k > 0 ? c : c.reverse()), jitter(b, hex, .05)); } addQuad(b, f(0, ya, th / 2), f(l, yb, th / 2), f(l, yb, -th / 2), f(0, ya, -th / 2), shade(hex, 1.12)); for (const [u, yy, k] of [[0, ya, 1], [l, yb, -1]]) { const c = [f(u, yy - rise - 1, -th / 2), f(u, yy - rise - 1, th / 2), f(u, yy, th / 2), f(u, yy, -th / 2)]; addQuad(b, ...(k > 0 ? c : c.reverse()), hex); } } };

// North-west range, open to the wood below: slate strip, turf roof, slate square.
const L = 5.6;
block(W([[205, 505], [272, 455], [302, 497], [232, 548]]), 7, 0x7d7a6d, { glaze: [0], skip: [1] });
block(W([[272, 455], [450, 335], [470, 362], [302, 497]]), 7.6, 0x6b7573, { glaze: [0] });
block(W([[555, 250], [650, 172], [740, 270], [655, 342], [612, 300]]), 7.6, slate, { glaze: [0, 1] });
{ const P = W([[450, 335], [555, 250], [612, 300], [560, 375], [530, 412], [470, 362]]); const [l, f] = run(P[1], P[0]); stones(f, l, 0, G + 6.2, { h: 1.3, w: 5 }); bar(b, f, 0, l, G + 6.2, G + 6.6, -.4, .16, conc); lid(P, 6.2, turf); }
// Clay-red terrace behind the curved double wall, a path sunk between the walls.
const c1 = W([[628, 322], [590, 352], [562, 378], [552, 405], [550, 432], [530, 465], [500, 500], [465, 530], [430, 550], [390, 566], [350, 576], [312, 578], [288, 592]]);
const c2 = W([[648, 348], [620, 368], [594, 392], [577, 418], [563, 446], [541, 480], [514, 514], [479, 545], [440, 566], [402, 584], [365, 602], [328, 618], [300, 632]]);
ruled(W([[528, 412], [515, 450], [495, 487], [462, 517], [425, 540], [385, 557], [345, 567], [310, 570], [272, 592]]), W([[470, 362], [445, 380], [420, 402], [392, 425], [364, 446], [336, 468], [302, 497], [270, 520], [240, 552]]), 2, 6, clay, .03);
ruled(c1, W([[612, 300], [585, 338], [559, 374], [540, 398], [526, 416], [512, 455], [490, 490], [455, 521], [420, 542], [380, 558], [340, 568], [308, 571], [274, 592]]), 1, 6, turf);
ruled(c1, c2, 1, L - .5, 0x8d8873); fence(c1, 6, { hex: 0x827c6e }); fence(c2, L, { rise: .45, hex: 0x827c6e });
// The lawn over the galleries; its south-west edge runs out onto the slope.
const lawnB = W([[655, 340], [690, 378], [715, 418], [704, 442], [694, 470], [692, 503], [698, 545], [676, 566], [642, 586], [600, 622], [555, 668], [505, 715], [445, 775]]);
ruled(c2, lawnB, 5, p => L, turf, .035);
{ const e = [c2[12], ...[1, 2, 3, 4].map(i => m2(c2[12], lawnB[12], i / 5)), lawnB[12]], out = e.map(([x, z]) => [x - 7, z + 6]); for (let i = 0; i < 5; i++) { const q = [pt(e[i], lev(e[i], L)), pt(e[i + 1], lev(e[i + 1], L)), pt(out[i + 1], G + dem(...out[i + 1]) - .1), pt(out[i], G + dem(...out[i]) - .1)]; up(...q, jitter(b, turf, .04)); } }
// Paved bridge from the slate square to the pond.
block(W([[655, 342], [692, 316], [756, 392], [708, 420]]), 6.3, tile, { skip: [0, 2, 3], len: 4, glaze: [1] });
fence(W([[606, 302], [648, 350]]), 7, { th: 2.6, hex: tile, rise: .5 });

// Sky Pond: a drum open to the north-east with the shallow water disc on top.
const C = w([795, 503]), N = 48, PR = 20, DR = 21.7, DK = 6.5, ring = (r, i) => [C[0] + Math.sin(i / N * 6.28319) * r, C[1] + Math.cos(i / N * 6.28319) * r];
for (let i = 0; i < N; i++) {
  const p = ring(DR, i), q = ring(DR, i + 1), [l, f] = run(p, q), deg = (i + .5) / N * 360, open = deg > 60 && deg < 235, at = (r, y, k) => pt(ring(r, i + k), G + y);
  if (open) { panel(b, f, 0, l, 0, G + DK, 0, 0x353436); const lo = Math.max(-.5, dem(...p) - .8), m = Math.max(1, Math.round((DK - lo) / 1.4)); for (let j = 0; j < m; j++) panel(b, f, .02, l - .02, G + mix(lo, DK, j / m) + .02, G + mix(lo, DK, (j + 1) / m) - .02, .02 + .03 * ((i + j) % 2), jitter(b, j % 3 ? rock : rockL, .16)); }
  else panel(b, f, 0, l, G + 3, G + DK, 0, rock);
  bar(b, f, 0, l, G + DK - .35, G + DK + .35, -.9, .3, i % 2 ? conc : shade(conc, .96));
  up(at(DR - .9, DK + .1, 0), at(DR - .9, DK + .1, 1), at(PR, DK - .05, 1), at(PR, DK - .05, 0), rockL);
  let r0 = PR; for (const [r, h] of [[13, .92], [6, 1], [1.4, 1.06]]) { up(at(r0, DK, 0), at(r0, DK, 1), at(r, DK, 1), at(r, DK, 0), shade(water, h * (.98 + .04 * (i % 2)))); r0 = r; } if (i % 3 === 0) { const a = at(1.4, DK + .02, 0), c = at(1.4, DK + .02, 3), o = pt(C, G + DK + .02); addTri(b, a, c, o, 0x9a8a6c); }
}

// South-east side: paved plaza, long ramp walls, steps and the pool fan.
const PZ = 6.1, q1 = W([[698, 556], [735, 588], [775, 602], [830, 602], [872, 580]]), q2 = W([[680, 604], [716, 644], [760, 692], [798, 724], [890, 638]]); ruled(q1, q2, 2, PZ, tile, .025); ruled(W([[655, 578], [668, 590], [680, 604]]), W([[676, 562], [690, 545], [704, 560]]), 1, PZ, tile);
ruled(S([[840, 590], [890, 640], [960, 720]]), S([[880, 550], [955, 632], [1090, 780]]), 2, PZ, tile, .025);
const long = (a, c, n) => Array.from({ length: n + 1 }, (_, i) => m2(s(a), s(c), i / n));
ruled(long([470, 820], [835, 485], 6), long([490, 840], [860, 520], 6), 1, L - .3, slate); ruled(long([490, 840], [860, 520], 6), long([505, 868], [905, 520], 6), 1, PZ - .2, 0x8b8272);
ruled(long([505, 868], [905, 520], 6), long([585, 780], [880, 550], 6).map((p, i) => i < 1 ? s([540, 905]) : p), 1, PZ, tile, .03);
ruled(S([[585, 780], [625, 745], [735, 665], [840, 590]]), S([[665, 870], [735, 800], [800, 735], [877, 645]]), 3, PZ, tile, .03);
fence(long([470, 820], [830, 488], 5), L, { rise: .6 }); fence(long([505, 868], [915, 515], 6), PZ, { rise: .9 }); fence(long([625, 745], [842, 588], 3), PZ, { rise: .7 }); fence(long([635, 768], [850, 602], 3), PZ, { rise: .7 }); fence(long([880, 550], [1090, 780], 5), PZ, { rise: .9 }); fence(long([840, 590], [965, 745], 3), PZ, { rise: .6 }); fence(long([877, 645], [655, 875], 4), PZ + .5, { rise: .5 });
for (let i = 0; i < 6; i++) { const a = m2(s([590, 772]), s([665, 870]), i / 6), c = m2(s([505, 868]), s([590, 948]), i / 6), d = m2(s([590, 772]), s([665, 870]), (i + 1) / 6), e = m2(s([505, 868]), s([590, 948]), (i + 1) / 6); ruled([a, d], [c, e], 2, 5.9 - i * .28, i % 2 ? slate : 0x6c6f6c); } fence(S([[500, 865], [590, 950]]), 4.4, { rise: .5, hex: pale }); fence(S([[590, 950], [662, 872]]), 4.6, { rise: .8, hex: pale });
ruled(S([[640, 765], [675, 805]]), S([[725, 710], [760, 765]]), 1, PZ + .12, slate); for (const p of S([[665, 765], [705, 745], [738, 765]])) { const [x, z] = loc(p); addPolyFrustum(b, { cx: x, cz: z, y0: G + 5.6, y1: G + 7.3, r0: .8, r1: .55, sides: 5, hex: rockL, altHex: rock }); }
{ const A = s([877, 645]), arc = (r, a0, a1, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const a = mix(a0, a1, i / n) * Math.PI / 180; return [A[0] + Math.sin(a) * r, A[1] + Math.cos(a) * r]; });
  const fan = (r0, r1, a0, a1, y, hex) => ruled(arc(r0, a0, a1), arc(r1, a0, a1), 2, y, hex, .04);
  fan(1, 15.8, -40, 41, 6.1, moss); fan(16.3, 28.6, -42, 40, 7.2, 0x465144); fan(29.2, 34.6, -42, 9, 7.9, 0x3f4b3d); fan(35.2, 40, -42, 9, 8.6, 0x6a7770);
  for (const [r, a0, a1, y] of [[16, -41, 41, 7.1], [28.9, -42, 40, 7.8], [34.9, -42, 9, 8.5], [40.3, -42, 9, 8.5]]) fence(arc(r, a0, a1, 8), y, { rise: .35, th: .55, hex: 0x6f7a70 });
  fence([arc(28.9, 9, 9, 1)[0], arc(40.3, 9, 9, 1)[0]], 8.4, { rise: .4 }); fence([A, arc(28.9, 40, 40, 1)[0]], 6.6, { rise: .5 }); fence([arc(16, -42, -42, 1)[0], arc(40.3, -42, -42, 1)[0]], 7.4, { rise: .5 }); }

// Entrance pavilion: slate roofs, sunk courts with pale kerbs, the sign wall.
block(S([[75, 500], [165, 455], [240, 560], [315, 700], [235, 755], [145, 600]]), 8.6, slate, { len: 3, h: .9, glaze: [2, 3] }); block(S([[90, 795], [190, 730], [225, 790], [125, 850]]), 8.2, slate, { len: 2.4, h: .8, glaze: [2] });
ruled(S([[45, 625], [125, 740]]), S([[105, 575], [200, 685]]), 2, 5.3, 0xa58a78); for (const P of [[[45, 625], [105, 575], [200, 685], [125, 740], [45, 625]], [[5, 570], [60, 520], [105, 570], [45, 625], [5, 570]], [[0, 725], [65, 680], [125, 742], [55, 792], [0, 725]]]) fence(S(P), 5.6, { rise: 1.5, th: .8, hex: pale });
ruled(S([[5, 570], [45, 625]]), S([[60, 520], [105, 570]]), 1, 5, 0x4a4844); ruled(S([[0, 725], [55, 792]]), S([[65, 680], [125, 742]]), 1, 5.2, 0x8f836e); fence(S([[185, 535], [265, 598]]), 6, { th: 1.6, hex: 0x8f897c, rise: .7 }); fence(S([[180, 740], [215, 805]]), 5.4, { th: 1.4, hex: 0x8f7466, rise: 1.2 });
{ const [l, f] = run(s([90, 795]), s([125, 850])), Y = G + 5.1; panel(b, f, .8, l - .8, Y, Y + 2.5, .05, 0x2a2f31); for (let i = 0; i < 4; i++) panel(b, f, 1 + i * (l - 2) / 4, .9 + (i + 1) * (l - 2) / 4, Y + .1, Y + 2.4, .08, jitter(b, glass, .1), i % 2 ? GLOW : 0);
  const p = s([-34, 700]), q = s([38, 815]), [m, g] = run(p, q); stones(g, m, G + 4, G + 7.9, { h: .65, w: 1.7 }); const bk = run(q, p)[1]; stones((u, y, d) => bk(u, y, d + .5), m, G + 4, G + 7.9, { h: 1, w: 3 }); addQuad(b, g(0, G + 7.92, .05), g(m, G + 7.92, .05), g(m, G + 7.92, -.55), g(0, G + 7.92, -.55), conc); for (const [u, k] of [[0, 1], [m, -1]]) { const c = [g(u, G + 4, -.5), g(u, G + 4, .03), g(u, G + 7.9, .03), g(u, G + 7.9, -.5)]; addQuad(b, ...(k > 0 ? c : c.reverse()), rockD); }
  signText(b, g, '제주돌문화공원', m / 2, G + 6.35, 1, { d: .09, hex: 0xd9d3c4, bucket: GLOW, w: .13 }); }

// Traditional stone figures along the way in.
function harubang(x, z, s, turn, y = G) {
  const c = Math.cos(turn), n = Math.sin(turn), at = (u, h, d) => [x + (u * c + d * n) * s, y + h * s, z + (-u * n + d * c) * s];
  const f = { cx: x, cz: z, sides: 8, hex: 0x5f5c59, capTop: false }, sc = (y0, y1, r0, r1, more = {}) => addPolyFrustum(b, { ...f, y0: y + y0 * s, y1: y + y1 * s, r0: r0 * s, r1: r1 * s, ...more });
  addPolyFrustum(b, { cx: x, cz: z, y0: y - .6, y1: y + .22 * s, r0: .52 * s, r1: .46 * s, sides: 7, hex: rockD });
  sc(.2, .9, .36, .39); sc(.9, 1.22, .39, .3); sc(1.22, 1.72, .31, .32); sc(1.7, 1.8, .37, .37, { capBot: true }); sc(1.8, 2.02, .35, .3); sc(2.02, 2.12, .3, .15, { capTop: true });
  for (const k of BOTH) {
    addPolyFrustum(b, { cx: at(k * .13, 0, .25)[0], cz: at(k * .13, 0, .25)[2], y0: y + 1.5 * s, y1: y + 1.65 * s, r0: .095 * s, r1: .07 * s, sides: 6, hex: rockL });
    const a = k > 0 ? 1.12 : .86, q = [at(k * .42, a - .02, .08), at(k * .02, a - .1, .46), at(k * .02, a + .06, .44), at(k * .41, a + .16, .1)]; addQuad(b, ...(k > 0 ? q.reverse() : q), rockL);
  }
  addTri(b, at(-.08, 1.4, .33), at(.08, 1.4, .33), at(0, 1.66, .36), rockL); addQuad(b, at(-.12, 1.31, .325), at(.12, 1.31, .325), at(.12, 1.34, .325), at(-.12, 1.34, .325), rockD);
}
// Rough lava pillar: three leaning, twisted prisms.
function menhir(x, z, h) {
  let off = b.rng() * 6, r = .5 + b.rng() * .2, cx = x, cz = z; const lean = (b.rng() - .5) * .3;
  for (const [y0, y1, k] of [[-.6, h * .3, .95], [h * .3, h * .68, .9], [h * .68, h * .93, .72], [h * .93, h, .5]]) { addPolyFrustum(b, { cx, cz, y0: G + y0, y1: G + y1, r0: r * (y0 < 0 ? 1.1 : 1.06), r1: r * k, sides: 5, hex: y0 > h * .5 ? rockL : rock, altHex: 0x5b5856, angleOff: off }); r *= k; off += .35; cx += lean * .4; cz += lean * .25; }
}

for (const [u, v, k] of [[-40, 790, .9], [10, 868, -.3], [48, 900, -.4], [90, 935, -.4], [128, 968, -.4], [165, 1002, -.4]]) { const p = s([u, v]), [x, z] = loc(p); harubang(x, z, 1.15, k * .5, G + dem(...p) + .1); }
await finishModel(b, id, { quantum: .004, fine: 1 });
