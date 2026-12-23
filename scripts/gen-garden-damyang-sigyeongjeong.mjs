// Sigyeongjeong garden, Damyang (pavilion of 1560). The Encyclopedia of Korean
// Culture gives a pavilion of 2 by 2 bays under a hipped-gable roof, with one
// room in the north-west corner and board floors along the front and side.
// Seohadang, Buyongdang and the poem stone stand below it. Their form and
// places, the pond, the terraces, all sizes and the trees are estimated. The
// ground follows the public elevation tiles.
import { BOTH, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, latticeDoors, mulberry32, panel, shade, startModel, tiledRoof, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1560), id = 'garden-damyang-sigyeongjeong', G = 5, rnd = mulberry32(60);
const wood = 0x7b5c42, dark = 0x57402e, boards = 0x8d6e4e, stone = 0x7c766a, moss = 0x5c5f4e, lime = 0xd3ccbb, lintel = 0x6b4f39;
// Height over the site centre in centimetres, 6 m grid, +Z towards the lake (downhill).
const DEM = `973 859 730 617 522 440 392 357 335 765 668 566 476 400 329 280 245 217 560 485 399 329 269 210 165 133 104
369 310 232 176 126 84 50 25 3 306 145 80 36 0 -33 -63 -81 -92 155 5 -50 -89 -117 -146 -175 -189 -191
18 -119 -160 -201 -229 -258 -287 -307 -311 -91 -143 -255 -299 -338 -370 -399 -425 -430 -147 -222 -333 -384 -434 -477 -510 -533 -536`.split(/\s+/).map(Number);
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
function terrace(x0, x1, z0, z1, top, earth = 0x7d735c) {
  addBox(b, x0 + .02, x1 - .02, Math.max(0, Math.min(ground(x0, z1), ground(x1, z1)) - .6), top, z0 + .02, z1 - .02, 0x66604f);
  addQuad(b, [x0, top + .012, z1], [x1, top + .012, z1], [x1, top + .012, z0], [x0, top + .012, z0], earth);
  dryWall(wallFrame('front', z1), x0, x1, u => ground(u, z1), top);
  dryWall(wallFrame('left', -x0), z0, z1, u => ground(x0, u), top); dryWall(wallFrame('right', x1), -z1, -z0, u => ground(x1, -u), top);
  for (let x = x0 + .4; x < x1; x += 1) rock(x, top - .1, z1 - .12, .56, .2 + rnd() * .06, .26, { n: 6, top: .84, turn: 0 });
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
      latticeDoors(b, w, c - h + .05, c + h - .05, F + sill + .04, LT, { leaves, solid: sill ? 0 : .26, vert: 4, horiz: sill ? 4 : 7, frame: 0x6f523b, lat: dark, d: .01 });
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
const roofed = (o) => tiledRoof(b, { sag: .32, pitch: .46, seg: 3, thick: .1, rollR: .08, ridgeH: .36, ridgeW: .27, gable: 0xc9c0ae, tile: 0x44484b, roll: 0x5e6366, lift: .4, rafters: { step: .56, r: .055, hex: wood, inset: 1.35, tip: 0xb39a76, flying: false }, ...o });

// Sigyeongjeong on its hill: room at the rear left, open floors at front and right.
const px = -6.8, pz = -2.8, T = G + 2.75;
terrace(-11.9, -1.7, -7.4, 1.6, T);
{
  const xs = [-2.75, 0, 2.75].map(v => px + v), zs = [-2.6, 0, 2.6].map(v => pz + v), y = T + .32, F = y + .5, H = y + 2.72;
  addBox(b, xs[0] - .75, xs[2] + .75, T - .2, y, zs[0] - .75, zs[2] + .75, 0x988d78);
  for (const [s, U, d] of [['front', 3.5, 3.35], ['back', 3.5, 3.35], ['left', 3.35, 3.5], ['right', 3.35, 3.5]]) { const w = wallFrame(s, d, px, pz); for (let u = -U; u < U - .01;) { let l = .5 + rnd() * .5; if (U - u - l < .3) l = U - u; bar(b, w, u + .012, u + l - .012, T - .1, y + .015, -.28, .02 + rnd() * .05, jitter(b, stone, .13)); u += l; } }
  const rx = px + 1.3;                         // one and a half bays wide
  for (const x of xs) for (const z of zs) if (!(x === xs[1] && z !== zs[2])) post(x, z, y, F, H, .115);
  room(xs[0], rx, zs[0], zs[1], y, F, H, { front: [[-1.02, .72], [.98, .72]], right: [[0, .62]], back: [[-.2, .42, .5, 1]], left: [[0, .42, .45, 1]] });
  floor(xs[0] - .1, xs[2] + .1, zs[1], zs[2] + .1, F); floor(rx, xs[2] + .1, zs[0] - .1, zs[1], F, true);
  rail(xs[0] - .14, xs[2] + .14, zs[2] + .02, zs[2] + .16, F); rail(xs[2] + .02, xs[2] + .16, zs[0] - .1, zs[2] + .1, F); rail(xs[0] - .16, xs[0] - .02, zs[1], zs[2] + .1, F); rail(rx, xs[2] + .1, zs[0] - .16, zs[0] - .02, F);
  for (const x of [xs[0] + 1.3, xs[1] + 1.3]) addBox(b, x - .06, x + .06, y, F - .08, zs[2] - .02, zs[2] + .1, dark);
  ring(xs, zs, H);
  addBox(b, px - .1, px + .1, H - .34, H - .06, zs[1], zs[2], wood, 0, { bottom: true });
  addBox(b, xs[1], xs[2], H - .34, H - .06, pz - .1, pz + .1, wood, 0, { bottom: true });
  roofed({ cx: px, cz: pz, X: 4.4, Z: 4.2, gx: 2.05, zg: 1.75, eave: H + .02, ridge: H + 2.62, lift: .5 });
  const w = wallFrame('front', zs[2], px); bar(b, w, -.72, .72, H - .5, H + .02, .16, .21, 0x4a3828); panel(b, w, -.63, .63, H - .43, H - .05, .216, 0x2b2723);   // blank name board
 
  rock(px + .3, y - .1, zs[2] + .55, .62, .36, .3, { n: 8, top: .88, dome: .03, turn: 0 });   // stepping stone
}
// Steep stone stair from the lower garden up to the pavilion.
{
  const x = -3.1, lo = ground(x, 5.6), n = 16, z0 = 1.35, run = 4.7;
  for (let i = 0; i < n; i++) { const y = T - (i + .6) * (T - lo) / n, z = z0 + i * run / n; for (const [a, c] of [[-.85, -.05 + (rnd() - .5) * .5], [0, .85]]) { const l = a < 0 ? a : -.05, m = c; if (a < 0) addBox(b, x + l, x + m - .012, y - .55, y + (rnd() - .5) * .02, z, z + run / n + .12, jitter(b, stone, .14)); else addBox(b, x + l + .3, x + m, y - .55, y - .01, z, z + run / n + .12, jitter(b, stone, .14)); } }
  for (const s of BOTH) for (let i = 0; i < 7; i++) { const t = (i + .5) / 7, y = T - t * (T - lo); rock(x + s * 1.12, y - .55, z0 + t * run, .3, .72 + rnd() * .12, .42, { n: 6, hex: i % 3 ? stone : moss, turn: 0 }); }
}

// Seohadang: small tiled house on the lower east side.
{
  const cx = 11.4, cz = -7.4, T2 = G + 1.55, xs = [-3.6, -1.2, 1.2, 3.6].map(v => cx + v), zs = [-1.9, .55, 1.9].map(v => cz + v), y = T2 + .3, F = y + .48, H = y + 2.6;
  terrace(cx - 5.2, cx + 5.2, cz - 3.2, cz + 3.4, T2);
  addBox(b, xs[0] - .6, xs[3] + .6, T2 - .1, y, zs[0] - .6, zs[2] + .6, 0x9a9484);
  for (const x of xs) { post(x, zs[2], y, F, H); post(x, zs[0], y, F, H, .1, false); post(x, zs[1], y, F, H, .1, false); }
  room(xs[0], xs[1], zs[0], zs[1], y, F, H, { front: [[0, .66]], left: [[0, .4, .5, 1]], back: [[0, .4, .5, 1]] });
  room(xs[2], xs[3], zs[0], zs[1], y, F, H, { front: [[0, .66]], right: [[0, .4, .5, 1]], back: [[0, .4, .5, 1]], left: [[-.3, .5]] });
  const bk = wallFrame('back', cz - zs[0], cx, cz); panel(b, bk, -1.2, 1.2, y, H, -.02, lime); for (const k of BOTH) for (let i = 0; i < 4; i++) panel(b, bk, k * .52 - .5 + i * .25 + .01, k * .52 - .5 + (i + 1) * .25 - .01, F + .2, F + 1.75, .03, jitter(b, 0x6e523c, .1));
  floor(xs[0], xs[3], zs[1], zs[2] + .1, F); floor(xs[1], xs[2], zs[0], zs[1], F);
  rail(xs[0] - .1, xs[3] + .1, zs[2] + .02, zs[2] + .15, F); ring(xs, zs, H);
  roofed({ cx, cz, X: 5.05, Z: 3.25, gx: 3.15, zg: 1.35, eave: H, ridge: H + 2.05, pitch: .56, seg: 2, ends: false, rafters: { step: .68, r: .055, hex: wood, inset: 1.2, tip: 0xb39a76, flying: false } });
  rock(cx, y - .1 - .25, zs[2] + .75, .7, .42, .3, { n: 8, top: .88, dome: .03, turn: 0 });
}

// Square pond on the slope, with Buyongdang standing over it on two stone posts.
const qx = 11.6, qz = 8.9, W = G - 1.72, hx = 3.7, hz = 3.1;
addBox(b, qx - hx - .5, qx + hx + .5, G - 4, W - .05, qz - hz - .5, qz + hz + .5, 0x4c4a40);
addQuad(b, [qx - hx, W, qz + hz], [qx + hx, W, qz + hz], [qx + hx, W, qz - hz], [qx - hx, W, qz - hz], 0x33463d);
for (const [s, U, d] of [['front', hx + .5, hz + .5], ['left', hz + .5, hx + .5], ['right', hz + .5, hx + .5]]) dryWall(wallFrame(s, d, qx, qz), -U, U, u => Math.min(ground(qx + (s === 'front' ? u : s === 'left' ? -d : d), qz + (s === 'front' ? d : s === 'left' ? u : -u)), W), W + .3, { row: .5, len: .95 });
for (const s of BOTH) {
  for (let i = 0; i < 7; i++) rock(qx - hx + (i + .5) * hx * 2 / 7, W - .25, qz + s * (hz + .24), .57, .56 + rnd() * .1, .3, { top: .86, dome: .04, hex: i % 4 ? stone : moss, turn: 0 });
  for (let i = 0; i < 6; i++) rock(qx + s * (hx + .24), W - .25, qz - hz + (i + .5) * hz * 2 / 6, .3, .56 + rnd() * .1, .56, { top: .86, dome: .04, hex: i % 3 ? stone : moss, turn: 0 });
}
for (let i = 0; i < 20; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()), x = qx + .9 + Math.cos(a) * d * 2.4, z = qz + 1 + Math.sin(a) * d * 1.8, r = .17 + rnd() * .14, y = W + .012 + (i % 5 ? 0 : .16); const v = Array.from({ length: 7 }, (_, k) => [x + Math.cos(-k / 7 * 6.283) * r, y, z + Math.sin(-k / 7 * 6.283) * r]); for (let k = 1; k < 6; k++) addTri(b, v[0], v[k], v[k + 1], shade(0x5e7547, .85 + (i % 4) * .1)); if (i % 5 === 0) addStrut(b, [x, W, z], [x, y, z], .015, 0x56683e); }
{
  const cx = 10.9, cz = 5.35, xs = [-2.35, 0, 2.35].map(v => cx + v), zs = [-1.75, .1, 1.75].map(v => cz + v), y = G - .72, F = y + .42, H = F + 2.2;
  addBox(b, cx - 3.1, cx + 3.1, y - 2, y, cz - 2.4, zs[1] + .45, 0x9a9484);
  dryWall(wallFrame('front', zs[1] + .45), cx - 3.1, cx + 3.1, () => W, y); dryWall(wallFrame('left', -(cx - 3.1)), cz - 2.4, zs[1] + .45, u => ground(cx - 3.1, u), y);
  for (const x of xs) for (const z of [zs[0], zs[1]]) post(x, z, y, F, H, .1, false);
  for (const x of [xs[0], xs[2]]) { addPolyFrustum(b, { cx: x, cz: zs[2], y0: W - .3, y1: F - .16, r0: .2, r1: .155, sides: 8, hex: 0xa29b8d }); addPolyFrustum(b, { cx: x, cz: zs[2], y0: F - .16, y1: H, r0: .11, r1: .1, sides: 8, hex: wood, capTop: false }); }
  room(xs[0], xs[1], zs[0], zs[1], y, F, H, { front: [[0, .7]], right: [[0, .5]], left: [[0, .4, .5, 1]], back: [[0, .4, .5, 1]] });
  floor(xs[0] - .1, xs[2] + .1, zs[1], zs[2] + .1, F); floor(xs[1], xs[2] + .1, zs[0], zs[1], F);
  rail(xs[0] - .14, xs[2] + .14, zs[2] + .02, zs[2] + .16, F); for (const s of BOTH) rail(s < 0 ? xs[0] - .16 : xs[2] + .02, s < 0 ? xs[0] - .02 : xs[2] + .16, zs[1] - (s > 0 ? 1.8 : 0), zs[2] + .1, F);
  // Low railing over the water: a rail on turned stubs above a panel band.
  for (const [w, U] of [[wallFrame('front', 1.8, cx, cz), 2.42], [wallFrame('right', 2.4, cx, cz), 1.75], [wallFrame('left', 2.4, cx, cz + .92), .85]]) {
    bar(b, w, -U, U, F + .02, F + .22, -.03, .03, lintel); addStrut(b, w(-U - .12, F + .45, .06), w(U + .12, F + .45, .06), .035, wood);
    for (let i = 0, n = Math.round(U * 2 / .55); i <= n; i++) { const u = -U + 2 * U * i / n; addStrut(b, w(u, F + .2, 0), w(u, F + .43, .05), .026, wood); }
  }
  ring(xs, zs, H);
  roofed({ cx, cz, X: 3.65, Z: 3.05, gx: 1.75, zg: 1.25, eave: H, ridge: H + 1.95, lift: .46, pitch: .52, seg: 2, rafters: { step: .6, r: .055, hex: wood, inset: 1.25, tip: 0xb39a76, flying: false } });
  const w = wallFrame('front', 1.75, cx, cz); bar(b, w, -.55, .55, H - .42, H - .02, .13, .18, 0x4a3828); panel(b, w, -.47, .47, H - .36, H - .08, .186, 0x2b2723);
}

// Poem stone at the entrance below the hill: natural slab on a base, no lettering.
{ const x = -7.6, z = 9.2, y = ground(x, z); rock(x, y - .3, z, 1.35, .6, .75, { n: 9, top: .9, dome: .04, turn: 0 }); const v = [[-.85, 0], [.8, 0], [.98, .8], [.72, 1.62], [.1, 1.95], [-.62, 1.72], [-.95, .9]]; for (const s of BOTH) for (let i = 1; i < 6; i++) { const P = k => [x + v[k][0], y + .22 + v[k][1], z + s * (.2 - v[k][1] * .03)]; addTri(b, ...(s > 0 ? [P(0), P(i), P(i + 1)] : [P(0), P(i + 1), P(i)]), shade(0x77766f, 1.02 + s * .05)); } for (let i = 0; i < 7; i++) { const p = v[i], q = v[(i + 1) % 7]; addQuad(b, [x + p[0], y + .22 + p[1], z - .2 + p[1] * .03], [x + q[0], y + .22 + q[1], z - .2 + q[1] * .03], [x + q[0], y + .22 + q[1], z + .2 - q[1] * .03], [x + p[0], y + .22 + p[1], z + .2 - p[1] * .03], jitter(b, 0x6d6b62, .1)); }
  addQuad(b, [x - .6, y + .62, z + .195], [x + .6, y + .62, z + .195], [x + .6, y + 1.72, z + .165], [x - .6, y + 1.72, z + .165], 0x5b5c58); }

// Trees: old pines around the hill, crape myrtles by the stair and the pond.
// Red pine: a bent trunk with short limbs and separate flat needle pads.
function pine(x, z, k, n, lx, lz) {
  const y = ground(x, z) - .1, r = mulberry32(n), P = t => [x + lx * Math.sin(t * 2.6) * k, y + 6.4 * k * t, z + lz * Math.sin(t * 2.2 + .3) * k - lz * .3 * k], bark = [0x54453a, 0x634a3a, 0x7a5140, 0x875a45, 0x875a45];
  for (let i = 0; i < 5; i++) { const p = P(i / 5), q = P((i + 1) / 5), ra = (.23 - i * .035) * k, rb = (.195 - i * .035) * k; for (let j = 0; j < 6; j++) { const A = -j / 6 * 6.283, B = -(j + 1) / 6 * 6.283, c = (o, a, d) => [o[0] + Math.cos(a) * d, o[1], o[2] + Math.sin(a) * d]; addQuad(b, c(p, A, ra), c(p, B, ra), c(q, B, rb), c(q, A, rb), jitter(b, bark[i], .1)); } }
  for (let i = 0; i < 7; i++) {
    const t = .5 + i * .08, a = i * 2.4 + r(), d = (1.75 - i * .12) * k * (.8 + r() * .4), o = P(t), e = [o[0] + Math.cos(a) * d, o[1] + (.35 + r() * .35) * k, o[2] + Math.sin(a) * d], m = (1.1 - i * .045) * k;
    addStrut(b, o, e, .045 * k, 0x7a5140);
    for (const [dx, dz, f] of [[0, 0, 1], [.75, .35, .66], [-.5, .7, .6]]) addBlob(b, { x: e[0] + dx * m, y: e[1] + .12 * k * f, z: e[2] + dz * m, rx: m * f * .95, ry: .34 * k * f, rz: m * f * .85, shadeHex: 0x24351f, midHex: 0x3a5130, sunHex: 0x53693d, jit: .3, sub: 0, flattenBottom: .5, seed: n + i * 7 + Math.round(f * 10) });
  }
}
pine(-12.7, 2.2, 1.12, 12, -.55, .8); pine(-.9, -6.9, 1.16, 31, .7, -.4); pine(-10.8, -9.6, 1.02, 47, .3, -.5);
function myrtle(x, z, k, n) {
  const y = ground(x, z) - .1, r = mulberry32(n);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + r() * .6, m = [x + Math.cos(a) * .4 * k, y + 1.1 * k, z + Math.sin(a) * .4 * k], t = [x + Math.cos(a + .5) * 1.1 * k, y + (2 + r() * .7) * k, z + Math.sin(a + .5) * 1.1 * k];
    addStrut(b, [x + Math.cos(a) * .1, y, z + Math.sin(a) * .1], m, .06 * k, 0x9a806a); addStrut(b, m, t, .04 * k, 0xa88f78);
    addBlob(b, { x: t[0], y: t[1] + .2 * k, z: t[2], rx: .72 * k, ry: .5 * k, rz: .7 * k, shadeHex: 0x33472b, midHex: 0x4d6239, sunHex: 0x687a47, jit: .35, sub: 0, seed: n + i });
  }
}
myrtle(-.2, 3.1, 1.15, 71); myrtle(5.6, 9.6, 1.2, 83);
for (const [x, z, r] of [[1.6, -5.2, .8], [2.7, -4.7, .6], [16.6, 4.9, .7], [-9.6, 2.7, .65], [-6.3, 2.5, .55], [17.1, -2.9, .7]]) for (const [dx, dz, k] of [[0, 0, 1], [.7, .3, .7], [-.5, .5, .6]]) addBlob(b, { x: x + dx * r, y: ground(x, z) + r * .3, z: z + dz * r, rx: r * .85 * k, ry: r * .7 * k, rz: r * .8 * k, midHex: [0x4a5c3b, 0x56683f][k < 1 ? 1 : 0], jit: .3, sub: 0, seed: seed(x * 7 + k) });
function seed(v) { return Math.abs(Math.round(v * 13)) + 3; }
// Stepping stones between the entrance, the pond and the stair.
for (const [x, z] of [[-4.6, 8.8], [-3.7, 8.1], [-3.2, 7.2], [-1.6, 7.4], [-.5, 7.6], [.7, 7.3], [1.9, 7], [3.1, 6.6], [4.3, 6.1], [5.5, 5.4], [6.6, 4.6]]) rock(x, ground(x, z) - .2, z, .4, .27, .32, { top: .9, dome: .03 });
if (process.env.TERRAIN) for (let x = -24; x < 24; x += 2) for (let z = -24; z < 24; z += 2) addQuad(b, [x, ground(x, z + 2), z + 2], [x + 2, ground(x + 2, z + 2), z + 2], [x + 2, ground(x + 2, z), z], [x, ground(x, z), z], 0x686b4c);
addBox(b, 9, 13, 0, 1.1, 7, 11, 0x4c4a40); // footing down to the pivot level
await finishModel(b, id, { fine: 1, slack: .016 });
