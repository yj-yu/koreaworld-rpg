// Sigyeongjeong garden, Damyang (pavilion of 1560). Plan after the satellite
// view: the dark roof of Buyongdang at the north edge of a square pond, Seohadang
// east of it, two plain tiled houses behind a wall, and to the west the clearing
// on the spur over the stream where Sigyeongjeong stands under old pines. The
// Encyclopedia of Korean Culture gives the pavilion 2 by 2 bays under a
// hipped-gable roof with one room in the north-west corner and board floors along
// the front and side. Joinery, terraces, water level and all heights are
// estimated. The ground follows the public elevation tiles.
import { BOTH, addBox, addPolyFrustum, addQuad, addStrut, addTri, finishModel, jitter, latticeDoors, mulberry32, panel, shade, startModel, tiledRoof, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(1560), id = 'garden-damyang-sigyeongjeong', G = 5, rnd = mulberry32(60);
const wood = 0x7b5c42, dark = 0x57402e, boards = 0x8d6e4e, stone = 0x7c766a, moss = 0x5c5f4e, lime = 0xd3ccbb, lintel = 0x6b4f39;
// Height over the pivot in centimetres, 6 m grid from x -48, z -24, +Z towards the lake (downhill).
const DEM = `1037 1068 1073 1048 973 859 730 617 522 440 392 357 335 330 339
880 889 885 854 765 668 566 476 400 329 280 245 217 212 218
744 734 710 668 560 485 399 329 269 210 165 133 104 96 101
619 602 568 511 369 310 232 176 126 84 50 25 3 -7 -6
507 485 437 369 306 145 80 36 0 -33 -63 -81 -92 -93 -96
400 371 318 239 155 5 -50 -89 -117 -146 -175 -189 -191 -187 -198
140 190 212 119 18 -119 -160 -201 -229 -258 -287 -307 -311 -301 -309
-49 38 139 18 -91 -143 -255 -299 -338 -370 -399 -425 -430 -423 -424
-130 -84 89 -31 -147 -222 -333 -384 -434 -477 -510 -533 -536 -527 -518`.split(/\s+/).map(Number);
const ground = (x, z) => {
  const p = Math.max(0, Math.min(13.999, x / 6 + 8)), q = Math.max(0, Math.min(7.999, z / 6 + 4)), i = p | 0, j = q | 0, u = p - i, v = q - j, at = (a, c) => DEM[c * 15 + a] / 100;
  return G + (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
};

// Timber seen from the front: face, top and underside only.
function bar(_, f, u0, u1, y0, y1, d0, d1, hex) { addQuad(b, f(u0, y0, d1), f(u1, y0, d1), f(u1, y1, d1), f(u0, y1, d1), hex); addQuad(b, f(u0, y1, d1), f(u1, y1, d1), f(u1, y1, d0), f(u0, y1, d0), hex); if (d1 > .1 || d0 < 0) addQuad(b, f(u0, y0, d0), f(u1, y0, d0), f(u1, y0, d1), f(u0, y0, d1), hex); }
// Natural stone: jittered ring, shoulder and a flat or domed top.
function rock(x, y, z, rx, h, rz, { n = 7, top = .74, dome = .1, hex = stone, turn = rnd() * 6 } = {}) {
  const r = Array.from({ length: n }, () => .86 + rnd() * .28), c = Math.cos(turn), s = Math.sin(turn);
  const ring = (k, v) => r.map((q, i) => { const a = -i / n * Math.PI * 2, u = Math.cos(a) * q * k * rx, w = Math.sin(a) * q * k * rz; return [x + u * c + w * s, y + v, z - u * s + w * c]; });
  const A = ring(1, 0), B = ring(top, h * (1 - dome)), T = [x, y + h, z];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; addQuad(b, A[i], A[j], B[j], B[i], jitter(b, hex, .14)); addTri(b, B[i], B[j], T, shade(hex, 1.08)); }
}
// Dry stone retaining face: big uneven stones, each with its own set-back.
function dryWall(f, u0, u1, low, top, { row = .74, len = 1.9 } = {}) {
  for (let y = top, j = 0; y > Math.min(low(u0), low(u1)) - .1; y -= row, j++) for (let u = u0 - (j % 2 ? .25 : 0); u < u1 - .02;) {
    let w = len * (.65 + rnd() * .8); if (u1 - u - w < .25) w = u1 - u;
    const a = Math.max(u0, u), c = Math.min(u1, u + w), k = () => (rnd() - .5) * .11, e = .02 + rnd() * .1 + j * .045;
    if (y > low((a + c) / 2) - .25) addQuad(b, f(a + .02, y - row + k(), e + .04), f(c - .02, y - row + k(), e + .04), f(c - .02 + k() * .4, y - .03, e), f(a + .02 + k() * .4, y - .03, e), jitter(b, rnd() > .75 ? moss : stone, .17));
    u += w;
  }
}
function terrace(x0, x1, z0, z1, top, earth = 0x7d735c) {
  addBox(b, x0 + .02, x1 - .02, Math.max(0, Math.min(ground(x0, z1), ground(x1, z1)) - .6), top, z0 + .02, z1 - .02, 0x66604f);
  addQuad(b, [x0, top + .012, z1], [x1, top + .012, z1], [x1, top + .012, z0], [x0, top + .012, z0], earth);
  dryWall(wallFrame('front', z1), x0, x1, u => ground(u, z1), top);
  dryWall(wallFrame('left', -x0), z0, z1, u => ground(x0, u), top); dryWall(wallFrame('right', x1), -z1, -z0, u => ground(x1, -u), top);
  for (let x = x0 + .4; x < x1; x += 1.7) rock(x, top - .1, z1 - .12, .95, .2 + rnd() * .06, .26, { n: 6, top: .84, turn: 0 });
}

// Timber house on natural stones. xs, zs: post lines. F floor, H post head.
const post = (x, z, y, F, H, r = .105, round = true) => { rock(x, y - .06, z, .27, .2, .27, { n: 4, top: .82 }); round ? addPolyFrustum(b, { cx: x, cz: z, y0: y + .1, y1: H, r0: r * 1.08, r1: r * .94, sides: 6, hex: jitter(b, wood, .08), capTop: false }) : addBox(b, x - r, x + r, y + .1, H, z - r, z + r, jitter(b, wood, .08)); };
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
      latticeDoors(b, w, c - h + .05, c + h - .05, F + sill + .04, LT, { leaves, solid: sill ? 0 : .26, vert: 2, horiz: sill ? 2 : 4, frame: 0x6f523b, lat: dark, d: .01 });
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
const roofed = (o) => tiledRoof(b, { lime: false, sag: .32, pitch: .8, seg: 2, thick: .1, rollR: .09, ridgeH: .36, ridgeW: .27, gable: 0xc9c0ae, tile: 0x44484b, roll: 0x5e6366, lift: .4, rafters: { step: 1.9, r: .055, hex: wood, inset: 1.35, tip: 0xb39a76, flying: false }, ...o });

// Sigyeongjeong on its hill: room at the rear left, open floors at front and right.
const px = -34.4, pz = 17.3, T = G + 2.15;
terrace(-38.8, -30, 13.1, 21.7, T);
{
  const xs = [-2.75, 0, 2.75].map(v => px + v), zs = [-2.6, 0, 2.6].map(v => pz + v), y = T + .32, F = y + .5, H = y + 2.72;
  addBox(b, xs[0] - .75, xs[2] + .75, T - .2, y, zs[0] - .75, zs[2] + .75, 0x988d78);
  for (const [s, U, d] of [['front', 3.5, 3.35], ['back', 3.5, 3.35], ['left', 3.35, 3.5], ['right', 3.35, 3.5]]) { const w = wallFrame(s, d, px, pz); for (let u = -U; u < U - .01;) { let l = 1.1 + rnd() * .7; if (U - u - l < .3) l = U - u; bar(b, w, u + .012, u + l - .012, T - .1, y + .015, -.28, .02 + rnd() * .05, jitter(b, stone, .13)); u += l; } }
  const rx = px + 1.3;                         // one and a half bays wide
  for (const x of xs) for (const z of zs) if (!(x === xs[1] && z !== zs[2])) post(x, z, y, F, H, .115);
  room(xs[0], rx, zs[0], zs[1], y, F, H, { front: [[-1.02, .72], [.98, .72]], right: [[0, .62]], back: [[-.2, .42, .5, 1]], left: [[0, .42, .45, 1]] });
  floor(xs[0] - .1, xs[2] + .1, zs[1], zs[2] + .1, F); floor(rx, xs[2] + .1, zs[0] - .1, zs[1], F, true);
  rail(xs[0] - .14, xs[2] + .14, zs[2] + .02, zs[2] + .16, F); rail(xs[2] + .02, xs[2] + .16, zs[0] - .1, zs[2] + .1, F); rail(xs[0] - .16, xs[0] - .02, zs[1], zs[2] + .1, F); rail(rx, xs[2] + .1, zs[0] - .16, zs[0] - .02, F);
  for (const x of [xs[0] + 1.3, xs[1] + 1.3]) addBox(b, x - .06, x + .06, y, F - .08, zs[2] - .02, zs[2] + .1, dark);
  ring(xs, zs, H);
  addBox(b, px - .1, px + .1, H - .34, H - .06, zs[1], zs[2], wood, 0, { bottom: true });
  addBox(b, xs[1], xs[2], H - .34, H - .06, pz - .1, pz + .1, wood, 0, { bottom: true });
  roofed({ tile: 0x53574d, roll: 0x6f7468, cx: px, cz: pz, X: 4.4, Z: 4.2, gx: 2.05, zg: 1.75, eave: H + .02, ridge: H + 2.62, lift: .5 });
  const w = wallFrame('front', zs[2], px); bar(b, w, -.72, .72, H - .5, H + .02, .16, .21, 0x4a3828); panel(b, w, -.63, .63, H - .43, H - .05, .216, 0x2b2723);   // blank name board
 
  rock(px + .3, y - .1, zs[2] + .55, .62, .36, .3, { n: 8, top: .88, dome: .03, turn: 0 });   // stepping stone
}
// Stone stair from the pond side up to the pavilion.
{
  const z = 14.8, x0 = -30, run = 6.4, lo = ground(x0 + run, z) + .05, n = 10;
  for (let i = 0; i < n; i++) { const y = T - (i + .6) * (T - lo) / n, x = x0 + i * run / n; addBox(b, x, x + run / n + .12, Math.max(0, Math.min(y - .3, ground(x + .5, z + .9) - .2)), y, z - .95, z + .95, jitter(b, stone, .14)); }
  for (const s of BOTH) for (let i = 0; i < 5; i++) { const t = (i + .5) / 5, y = T - t * (T - lo); rock(x0 + t * run, y - 1, z + s * 1.2, .62, 1.12 + rnd() * .12, .3, { n: 5, hex: i % 3 ? stone : moss, turn: 0 }); }
}

// Seohadang: small tiled house on the lower east side.
{
  const cx = 11.9, cz = -11.4, T2 = G + 2.45, xs = [-3.6, -1.2, 1.2, 3.6].map(v => cx + v), zs = [-1.9, .55, 1.9].map(v => cz + v), y = T2 + .3, F = y + .48, H = y + 2.6;
  terrace(cx - 4.9, cx + 4.9, cz - 3.2, cz + 3.2, T2);
  addBox(b, xs[0] - .6, xs[3] + .6, T2 - .1, y, zs[0] - .6, zs[2] + .6, 0x9a9484);
  for (const x of xs) { post(x, zs[2], y, F, H); post(x, zs[0], y, F, H, .1, false); post(x, zs[1], y, F, H, .1, false); }
  room(xs[0], xs[1], zs[0], zs[1], y, F, H, { front: [[0, .66]], left: [[0, .4, .5, 1]], back: [[0, .4, .5, 1]] });
  room(xs[2], xs[3], zs[0], zs[1], y, F, H, { front: [[0, .66]], right: [[0, .4, .5, 1]], back: [[0, .4, .5, 1]], left: [[-.3, .5]] });
  const bk = wallFrame('back', cz - zs[0], cx, cz); panel(b, bk, -1.2, 1.2, y, H, -.02, lime); for (const k of BOTH) for (let i = 0; i < 2; i++) panel(b, bk, k * .52 - .5 + i * .5 + .01, k * .52 - .5 + (i + 1) * .5 - .01, F + .2, F + 1.75, .03, jitter(b, 0x6e523c, .1));
  floor(xs[0], xs[3], zs[1], zs[2] + .1, F); floor(xs[1], xs[2], zs[0], zs[1], F);
  rail(xs[0] - .1, xs[3] + .1, zs[2] + .02, zs[2] + .15, F); ring(xs, zs, H);
  roofed({ cx, cz, X: 5.05, Z: 3.25, gx: 3.15, zg: 1.35, eave: H, ridge: H + 2.05, pitch: .7, seg: 2, ends: false, rafters: { step: 2.2, r: .055, hex: wood, inset: 1.2, tip: 0xb39a76, flying: false } });
  rock(cx, y - .1 - .25, zs[2] + .75, .7, .42, .3, { n: 8, top: .88, dome: .03, turn: 0 });
}

// Square pond on the slope, with Buyongdang at its head on two tall stone posts.
const qx = -4.8, qz = -1.1, W = G + 1.95, hx = 4.2, hz = 4.5;
addBox(b, qx - hx - .5, qx + hx + .5, G - 1.6, W - .05, qz - hz - .5, qz + hz + .5, 0x4c4a40);
addQuad(b, [qx - hx, W, qz + hz], [qx + hx, W, qz + hz], [qx + hx, W, qz - hz], [qx - hx, W, qz - hz], 0x33463d);
for (const [s, U, d] of [['front', hx + .5, hz + .5], ['left', hz + .5, hx + .5], ['right', hz + .5, hx + .5]]) dryWall(wallFrame(s, d, qx, qz), -U, U, u => Math.min(ground(qx + (s === 'front' ? u : s === 'left' ? -d : d), qz + (s === 'front' ? d : s === 'left' ? u : -u)), W), W + .3, { row: .74, len: 1.9 });
for (const s of BOTH) {
  for (let i = 0; i < 6; i++) if (s > 0 || i < 1 || i > 4) rock(qx - hx + (i + .5) * hx * 2 / 6, W - .25, qz + s * (hz + .24), .78, .56 + rnd() * .1, .3, { n: 6, top: .86, dome: .04, hex: i % 4 ? stone : moss, turn: 0 });
  for (let i = 0; i < 6; i++) rock(qx + s * (hx + .24), W - .25, qz - hz + (i + .5) * hz * 2 / 6, .3, .56 + rnd() * .1, .82, { n: 6, top: .86, dome: .04, hex: i % 3 ? stone : moss, turn: 0 });
}
for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()), x = qx + Math.cos(a) * d * 3.3, z = qz + 1.2 + Math.sin(a) * d * 2.6, r = .17 + rnd() * .14, y = W + .012 + (i % 5 ? 0 : .16); const v = Array.from({ length: 7 }, (_, k) => [x + Math.cos(-k / 7 * 6.283) * r, y, z + Math.sin(-k / 7 * 6.283) * r]); for (let k = 1; k < 6; k++) addTri(b, v[0], v[k], v[k + 1], shade(0x6e6a3f, .85 + (i % 4) * .1)); if (i % 5 === 0) addStrut(b, [x, W, z], [x, y, z], .015, 0x56683e); }
{
  const cx = -4.9, cz = -9, xs = [-2.35, 0, 2.35].map(v => cx + v), zs = [-3.8, -.4, 3.8].map(v => cz + v), y = G + 3.5, F = y + .42, H = F + 2.2;
  addBox(b, cx - 3.1, cx + 3.1, G + .4, y, cz - 4.4, cz + 2.6, 0x9a9484);
  dryWall(wallFrame('front', cz + 2.6), cx - 3.1, cx + 3.1, () => W, y); dryWall(wallFrame('left', -(cx - 3.1)), cz - 4.4, cz + 2.6, u => ground(cx - 3.1, u), y); dryWall(wallFrame('right', cx + 3.1), -cz - 2.6, -cz + 4.4, u => ground(cx + 3.1, -u), y);
  for (const x of xs) for (const z of [zs[0], zs[1]]) post(x, z, y, F, H, .1, false);
  for (const x of [xs[0], xs[2]]) { post(x, cz + 1.7, y, F, H, .1, false); addPolyFrustum(b, { cx: x, cz: zs[2], y0: W - .3, y1: F - .16, r0: .2, r1: .155, sides: 8, hex: 0xa29b8d }); addPolyFrustum(b, { cx: x, cz: zs[2], y0: F - .16, y1: H, r0: .11, r1: .1, sides: 8, hex: wood, capTop: false }); }
  room(xs[0], xs[1], zs[0], zs[1], y, F, H, { front: [[0, .7]], right: [[0, .7]], left: [[0, .5, .5, 1]], back: [[0, .4, .5, 1]] });
  floor(xs[0] - .1, xs[2] + .1, zs[1], zs[2] + .1, F); floor(xs[1], xs[2] + .1, zs[0], zs[1], F);
  rail(xs[0] - .14, xs[2] + .14, zs[2] + .02, zs[2] + .16, F); for (const s of BOTH) rail(s < 0 ? xs[0] - .16 : xs[2] + .02, s < 0 ? xs[0] - .02 : xs[2] + .16, zs[1] - (s > 0 ? 3.4 : 0), zs[2] + .1, F);
  // Low railing over the water: a rail on turned stubs above a panel band.
  for (const [w, U] of [[wallFrame('front', 3.85, cx, cz), 2.42], [wallFrame('right', 2.4, cx, cz + 1.7), 2.1], [wallFrame('left', 2.4, cx, cz + 1.7), 2.1]]) {
    bar(b, w, -U, U, F + .02, F + .22, -.03, .03, lintel); addStrut(b, w(-U - .12, F + .45, .06), w(U + .12, F + .45, .06), .035, wood);
    for (let i = 0, n = Math.round(U * 2 / 1.1); i <= n; i++) { const u = -U + 2 * U * i / n; addStrut(b, w(u, F + .2, 0), w(u, F + .43, .05), .026, wood); }
  }
  ring(xs, zs, H);
  roofed({ cx, cz, turn: true, X: 4.95, Z: 3.45, gx: 2.75, zg: 1.45, eave: H, ridge: H + 2.15, lift: .46, pitch: .7, seg: 2, rafters: { step: 2.1, r: .055, hex: wood, inset: 1.25, tip: 0xb39a76, flying: false } });
  const w = wallFrame('front', 3.8, cx, cz); bar(b, w, -.55, .55, H - .42, H - .02, .13, .18, 0x4a3828); panel(b, w, -.47, .47, H - .36, H - .08, .186, 0x2b2723);
}

// Poem stone at the entrance below the hill: natural slab on a base, no lettering.
{ const x = -28.6, z = 9.6, y = ground(x, z); rock(x, y - .3, z, 1.35, .6, .75, { n: 9, top: .9, dome: .04, turn: 0 }); const v = [[-.85, 0], [.8, 0], [.98, .8], [.72, 1.62], [.1, 1.95], [-.62, 1.72], [-.95, .9]]; for (const s of BOTH) for (let i = 1; i < 6; i++) { const P = k => [x + v[k][0], y + .22 + v[k][1], z + s * (.2 - v[k][1] * .03)]; addTri(b, ...(s > 0 ? [P(0), P(i), P(i + 1)] : [P(0), P(i + 1), P(i)]), shade(0x77766f, 1.02 + s * .05)); } for (let i = 0; i < 7; i++) { const p = v[i], q = v[(i + 1) % 7]; addQuad(b, [x + p[0], y + .22 + p[1], z - .2 + p[1] * .03], [x + q[0], y + .22 + q[1], z - .2 + q[1] * .03], [x + q[0], y + .22 + q[1], z + .2 - q[1] * .03], [x + p[0], y + .22 + p[1], z + .2 - p[1] * .03], jitter(b, 0x6d6b62, .1)); }
  addQuad(b, [x - .6, y + .62, z + .195], [x + .6, y + .62, z + .195], [x + .6, y + 1.72, z + .165], [x - .6, y + 1.72, z + .165], 0x5b5c58); }

// Two plain tiled houses in the walled yard to the east.
for (const [cx, cz, L, y] of [[23.6, -6.4, 5.5, G + 1.15], [21.6, 12.7, 5.7, G - 1.95]]) {
  const w0 = 2.35, F = y + .32, H = F + 2.2;
  addBox(b, cx - L - .5, cx + L + .5, Math.max(0, y - 3.05), y + .1, cz - w0 - .4, cz + w0 + .9, 0x8d8778);
  for (const side of ['front', 'back', 'left', 'right']) { const ax = side === 'front' || side === 'back', U = ax ? L : w0, w = wallFrame(side, ax ? w0 : L, cx, cz); panel(b, w, -U, U, y, H, 0, lime); bar(b, w, -U, U, y + .08, y + .3, 0, .06, wood); bar(b, w, -U, U, H - .2, H, 0, .08, wood); for (const u of ax ? [-U + .08, -U * .34, U * .34, U - .08] : [-U + .08, U - .08]) bar(b, w, u - .09, u + .09, y, H, 0, .08, wood); if (ax) for (const k of side === 'front' ? [-1, 0, 1] : [0]) latticeDoors(b, w, k * U * .67 - .8, k * U * .67 + .8, y + .34, H - .24, { leaves: 2, solid: .3, vert: 1, horiz: 2, frame: 0x6f523b, lat: dark, d: .09 }); }
  roofed({ cx, cz, X: L + .7, Z: w0 + .85, gx: L + .7, eave: H, ridge: H + 1.6, lift: .16, sag: .2, pitch: 1.1, seg: 1, ends: false, rafters: undefined });
  for (const s of BOTH) { const w = wallFrame(s > 0 ? 'right' : 'left', L, cx, cz); addTri(b, w(-w0, H, 0), w(w0, H, 0), w(0, H + 1.25, 0), lime); }
}
// Rubble walls with a tile cap around that yard, stepped with the ground.
function wall(x0, z0, x1, z1) {
  const l0 = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l0 / 6)), dx = (x1 - x0) / l0, dz = (z1 - z0) / l0, l = l0 / n;
  for (let i = 0; i < n; i++) {
    const P = (t, y, o) => [x0 + dx * t - dz * o, y, z0 + dz * t + dx * o], t0 = i * l, t1 = t0 + l, e = [t0, (t0 + t1) / 2, t1].map(t => ground(...P(t, 0, 0).filter((_, k) => k !== 1))), lo = Math.max(0, Math.min(...e) - .35), top = Math.max(...e) + 1.3;
    for (const s of BOTH) { const q = (t, y, o, t2, y2, o2, hex) => s > 0 ? addQuad(b, P(t, y, o), P(t2, y, o), P(t2, y2, o2), P(t, y2, o2), hex) : addQuad(b, P(t2, y, -o), P(t, y, -o), P(t, y2, -o2), P(t2, y2, -o2), hex); for (let k = 0; k < 2; k++) q(t0 + k * l / 2, lo, .22, t0 + (k + 1) * l / 2, top, .22, jitter(b, 0x7d7059, .12)); q(t0 - .04, top, .42, t1 + .04, top + .3, .06, 0x474b4e); q(t0 - .04, top, .2, t1 + .04, top, .42, 0x3a3d40); }
    addQuad(b, P(t0 - .04, top + .3, .06), P(t1 + .04, top + .3, .06), P(t1 + .04, top + .3, -.06), P(t0 - .04, top + .3, -.06), 0x5e6366);
    for (const [t, d] of [[t0, -1], [t1, 1]]) { const v = [P(t, lo, .22), P(t, lo, -.22), P(t, top, -.22), P(t, top, .22)]; d > 0 ? addQuad(b, ...v, 0x716751) : addQuad(b, v[1], v[0], v[3], v[2], 0x716751); const c = [P(t + d * .04, top, .42), P(t + d * .04, top, -.42), P(t + d * .04, top + .3, 0)]; d > 0 ? addTri(b, ...c, 0x474b4e) : addTri(b, c[1], c[0], c[2], 0x474b4e); }
  }
}
wall(15.6, -7.4, 11.8, 13); wall(17.8, -13.8, 33.4, -9.3); wall(33.4, -9.3, 31.6, -2.4);
// Sandy clearing on the spur and the trodden court between pond and houses.
function court(x0, x1, z0, z1, n, m, hex, up = .07) { const P = (i, j) => { const e = i === 0 || i === n || j === 0 || j === m, x = x0 + (x1 - x0) * i / n + (e ? Math.sin(j * 2.1 + i) * .7 : 0), z = z0 + (z1 - z0) * j / m + (e ? Math.sin(i * 1.9 + j) * .6 : 0); return [x, ground(x, z) + (e ? .02 : up), z]; }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) addQuad(b, P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j), jitter(b, hex, .05)); }
court(-46.5, -31, -5, 12.6, 5, 6, 0x9a805f); court(1.4, 13, -7.4, 6, 4, 4, 0x8d7f62);
// Stepping stones from the pond to the stair and to Seohadang.
for (const [x, z] of [[-22.6, 14.6], [-21, 13.6], [-19.4, 12.4], [-17.8, 11.2], [-16, 10], [-14.2, 8.8], [-12.4, 7.6], [-10.4, 6.6], [1.6, 2], [3.4, .2], [5.2, -1.8], [7, -3.8], [8.8, -5.8]]) rock(x, ground(x, z) - .2, z, .42, .28, .34, { n: 6, top: .9, dome: .03 });
if (process.env.TERRAIN) for (let x = -48; x < 36; x += 3) for (let z = -24; z < 30; z += 3) addQuad(b, [x, ground(x, z + 3), z + 3], [x + 3, ground(x + 3, z + 3), z + 3], [x + 3, ground(x + 3, z), z], [x, ground(x, z), z], 0x686b4c);
await finishModel(b, id, { quantum: process.env.TERRAIN ? .004 : .002, fine: 1, slack: .065 });
