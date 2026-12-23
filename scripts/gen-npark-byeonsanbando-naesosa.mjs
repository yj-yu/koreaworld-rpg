// Iljumun, the one-pillar gate of Naesosa (raised in 1983), where the walk into
// Byeonsanbando National Park starts. The building tile has a 7.4 x 5.5 m outline
// just where the village road bends round it; that is the size of a one-bay
// gabled gate, so the eaves follow it. The old zelkova of the village rite stands
// before the gate (planted by the engine). Heights, brackets, colours, booth,
// stones and paving are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addTri, bar, brackets, finishModel, jitter, paintedBeam, panel, shade, startModel, steps, stoneBase, tiledRoof, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(1983), id = 'npark-byeonsanbando-naesosa', G = 3;
const red = 0x74382c, green = 0x41705f, teal = 0x33596a, gold = 0xb79457, dark = 0x3b2c25, stone = 0x979084, wood = 0x6c4c38;
// Ground from public elevation tiles: x -12 to 12, z -9 to 21, every 3 m, relative to the pivot.
const DEM = `3.8 3.2 2.6 2 1.5 1 .5 0 -.4 3.3 2.6 2.1 1.5 .9 .4 -.1 -.5 -.9 2.7 2.1 1.5 .9 .4 -.1 -.6 -1 -1.4 2.3 1.6 1.1 .5 0 -.5 -.9 -1.3 -1.7
1.9 1.3 .7 .2 -.3 -.8 -1.2 -1.7 -2 1.5 .9 .4 -.1 -.6 -1 -1.5 -1.9 -2.2 1.1 .6 .1 -.4 -.8 -1.2 -1.6 -2 -2.4 .7 .3 -.2 -.6 -1 -1.4 -1.8 -2.2 -2.5
.3 -.1 -.4 -.8 -1.2 -1.5 -1.9 -2.2 -2.5 .1 -.3 -.6 -1 -1.3 -1.6 -1.9 -2.2 -2.5 -.2 -.5 -.9 -1.2 -1.5 -1.7 -2 -2.3 -2.5`.split(/\s+/).map(Number);
const ground = (x, z) => {
  const p = Math.max(0, Math.min(7.999, (x + 12) / 3)), q = Math.max(0, Math.min(9.999, (z + 9) / 3)), i = p | 0, j = q | 0, u = p - i, v = q - j, at = (m, n) => DEM[n * 9 + m];
  return G + (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
};
const F = G + .5, U = 2.35, C = F + 4.35;   // floor, column line, column head

// Platform of dressed granite with steps on the village side.
stoneBase(b, -3.2, 3.2, 0, F, -1.6, 2, { course: .42, block: 1.15, hex: stone, cap: .18 });
steps(b, { u: 0, w: 3.5, edge: 2.06, y0: G - .45, y1: F, n: 4, tread: .36, hex: stone });
for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) panel(b, (u, z) => [u, F + .012, -z], -1.72 + i * .7, -1.06 + i * .7, -1.5 + j * 1.15, -.38 + j * 1.15, 0, jitter(b, 0xa29b8e, .08));

// Two heavy pillars in one line on tall round stones.
for (const s of BOTH) {
  const o = { cx: s * U, cz: 0 };
  addPolyFrustum(b, { ...o, y0: F - .02, y1: F + .18, r0: .82, r1: .78, sides: 14, hex: 0xa59e91 });
  addPolyFrustum(b, { ...o, y0: F + .18, y1: F + .62, r0: .6, r1: .52, sides: 14, hex: 0x989184 });
  for (const [y0, y1, r0, r1] of [[.62, 1.9, .42, .455], [1.9, 3.75, .455, .4]]) addPolyFrustum(b, { ...o, y0: F + y0, y1: F + y1, r0, r1, sides: 14, hex: red, capTop: false });
  for (const [y0, y1, hex, r] of [[3.72, 3.8, gold, .42], [3.8, 4.1, green, .405], [4.1, 4.18, HUE.white, .415], [4.18, 4.4, teal, .405]]) addPolyFrustum(b, { ...o, y0: F + y0, y1: F + y1, r0: r, r1: r, sides: 14, hex, capTop: false });
  // Short braces from the pillar to the purlin line, front and back.
  for (const side of ['front', 'back']) {
    const f = wallFrame(side, 0, side === 'front' ? s * U : s * U, 0);
    bar(b, f, -.13, .13, C - .62, C - .3, .3, 1.05, green); bar(b, f, -.11, .11, C - .3, C - .02, .3, 1.5, red);
    addTri(b, f(-.13, C - .62, 1.05), f(.13, C - .62, 1.05), f(0, C - .32, 1.42), gold);
  }
}
// Tie beam, plate, bracket sets on both faces and at the ends.
const E = 2.95;
for (const side of ['front', 'back']) {
  const f = wallFrame(side, 0);
  paintedBeam(b, f, E, C - .5, .46, { bays: 1, d: .24, hex: green, motif: [red, gold, teal, HUE.white, red, gold] });
  for (const [u, hex] of [[-1.05, teal], [-.5, red], [0, gold], [.5, red], [1.05, teal]]) panel(b, f, u - .16, u + .16, C - .42, C - .12, .252, hex);
  bar(b, f, -E - .15, E + .15, C, C + .2, -.02, .46, red);
  brackets(b, (u, y, d) => f(u, y, d + .2), E - .05, C + .2, 1.2, { sets: 6, levels: 3, reach: .27, colors: [green, red, teal], tip: gold, size: .17, back: 0x8c7f68 });
  bar(b, f, -3.35, 3.35, C + 1.32, C + 1.54, .95, 1.18, green);
  for (let i = 0; i < 6; i++) { const u = -E + .05 + (i + .5) * (2 * E - .1) / 6; panel(b, f, u - .16, u + .16, C + .35, C + .85, .215, i % 2 ? 0xa8876a : 0x9b7a62); }
}
for (const side of ['left', 'right']) {
  const f = wallFrame(side, E);
  bar(b, f, -.5, .5, C, C + .2, -.05, .16, red); bar(b, f, -.24, .24, C - .5, C - .04, -.05, .1, green);
  for (let k = 0; k < 3; k++) { const y = C + .2 + k * .4; bar(b, f, -.55 - k * .27, .55 + k * .27, y + .22, y + .37, -.05, .14, [red, teal, green][k]); bar(b, f, -.12, .12, y, y + .22, -.05, .5 + k * .12, [green, red, teal][k]); }
}
const eave = C + 1.38, ridge = eave + 2.05, X = 3.72, Z = 2.75;
tiledRoof(b, { X, Z, eave, ridge, gx: X, lift: .34, pitch: .46, seg: 4, rollR: .1, ridgeH: .5, ridgeW: .34, thick: .14, rafters: { step: .5, inset: 1.65, hex: green, tip: 0xc8b48c } });
// Gable boards, their medallion and the wall behind them.
for (const side of ['left', 'right']) {
  const f = wallFrame(side, X - .16), g = wallFrame(side, E), top = z => ridge - .2 - (ridge - eave) * (1.28 * Math.abs(z) / Z - .28 * (z / Z) ** 2) + .12;
  for (let i = 0; i < 12; i++) { const p = -Z * .97 + i * Z * .97 / 6, q = p + Z * .97 / 6; addQuad(b, f(p, top(p) - .5, 0), f(q, top(q) - .5, 0), f(q, top(q), 0), f(p, top(p), 0), red); addQuad(b, f(q, top(q) - .5, -.05), f(p, top(p) - .5, -.05), f(p, top(p), -.05), f(q, top(q), -.05), dark); addQuad(b, f(p, top(p) - .5, -.05), f(q, top(q) - .5, -.05), f(q, top(q) - .5, 0), f(p, top(p) - .5, 0), dark); }
  addPolyFrustum(b, { cx: (side === 'right' ? 1 : -1) * (X - .13), cz: 0, y0: ridge - 1.15, y1: ridge - .72, r0: .05, r1: .2, sides: 6, hex: gold });
  for (const s of BOTH) addQuad(b, ...(s > 0 ? [g(0, C + 1.3, 0), g(1.5, C + 1.3, 0), g(1.5, top(1.5) - .2, 0), g(0, ridge - .3, 0)] : [g(-1.5, C + 1.3, 0), g(0, C + 1.3, 0), g(0, ridge - .3, 0), g(-1.5, top(1.5) - .2, 0)]), 0x8f7f68);
}
// Name board, leaning out under the brackets.
{
  const y0 = C - .1, H = .92, n = wallFrame('front', 1.2), t = (u, y, d = 0) => n(u, y0 + y, y * .26 + d);
  addQuad(b, t(-1.62, 0), t(1.62, 0), t(1.62, H), t(-1.62, H), 0x7a3a2c); addQuad(b, t(1.62, 0, -.08), t(-1.62, 0, -.08), t(-1.62, H, -.08), t(1.62, H, -.08), dark);
  addQuad(b, t(-1.62, H, -.08), t(-1.62, H), t(1.62, H), t(1.62, H, -.08), red); addQuad(b, t(-1.62, 0, -.08), t(1.62, 0, -.08), t(1.62, 0), t(-1.62, 0), red);
  addQuad(b, t(-1.5, .1, .012), t(1.5, .1, .012), t(1.5, H - .1, .012), t(-1.5, H - .1, .012), 0x25282a);
  signText(b, (u, y, d) => t(u, y - y0, d), '능가산내소사', 0, y0 + .26, .4, { d: .03, hex: 0xd2b878, gap: .1, w: .12 });
}

// Slab walk from the village street, laid on the slope.
for (let j = 0; j < 9; j++) for (let i = 0; i < 4; i++) {
  const x0 = -2 + i + .02, x1 = x0 + .96, z0 = 3.95 + j * 1.35, z1 = z0 + 1.31, y = (x, z) => ground(x, z) + .07;
  addQuad(b, [x0, y(x0, z1), z1], [x1, y(x1, z1), z1], [x1, y(x1, z0), z0], [x0, y(x0, z0), z0], jitter(b, 0x9a9386, .1));
}
for (const s of BOTH) for (let j = 0; j < 9; j++) { const z = 4.6 + j * 1.35, y = ground(s * 2.2, z); addBox(b, s * 2.2 - .16, s * 2.2 + .16, y - .6, y + .16, z - .62, z + .62, jitter(b, 0x857e72, .12)); }

// Boulder: a rough stone with uneven faces.
function rock(x, z, rx, ry, rz, hex, y = ground(x, z)) {
  const P = Array.from({ length: 4 }, (_, j) => Array.from({ length: 7 }, (_, i) => { const a = i / 7 * 6.2832, k = [1, 1.06, .86, .35][j] * (.88 + b.rng() * .22); return [x + Math.cos(a) * rx * k, y + [-.5, .3, .78, 1][j] * ry, z - Math.sin(a) * rz * k]; }));
  for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) { const k = (i + 1) % 7; addQuad(b, P[j][i], P[j][k], P[j + 1][k], P[j + 1][i], jitter(b, hex, .1)); }
  for (let i = 1; i < 6; i++) addTri(b, P[3][0], P[3][i], P[3][i + 1], jitter(b, hex, .08));
}
// Ring of stones and an offering slab round the village zelkova, with the straw rope on low posts.
const T = [-7, 13.5];
for (let i = 0; i < 15; i++) { const a = i / 15 * 6.2832; rock(T[0] + Math.cos(a) * 2.7, T[1] + Math.sin(a) * 2.7, .55 + b.rng() * .14, .36, .45, 0x7f796d); }
{ const x = T[0] + 3.9, z = T[1] + 1, y = ground(x, z); addBox(b, x - .75, x + .75, y + .42, y + .6, z - .42, z + .42, 0xa39c8f, 0, { bottom: true }); for (const s of BOTH) addBox(b, x + s * .5 - .14, x + s * .5 + .14, y - .5, y + .42, z - .3, z + .3, 0x8c857a); }
{
  const p = i => { const a = i / 10 * 6.2832; return [T[0] + Math.cos(a) * 3.35, T[1] + Math.sin(a) * 3.35]; };
  for (let i = 0; i < 10; i++) {
    const [x, z] = p(i), [u, w] = p(i + 1), y = ground(x, z), v = ground(u, w); addBox(b, x - .05, x + .05, y - .4, y + .95, z - .05, z + .05, wood);
    const m = [(x + u) / 2, (y + v) / 2 + .62, (z + w) / 2], r = [[x, y + .82, z], m, [u, v + .82, w]];
    for (let k = 0; k < 2; k++) { const lo = r[k], hi = r[k + 1], e = (q, d) => [q[0], q[1] + d, q[2]]; addQuad(b, e(lo, 0), e(hi, 0), e(hi, .08), e(lo, .08), 0xb09a68); addQuad(b, e(hi, 0), e(lo, 0), e(lo, .08), e(hi, .08), 0xa48f60); }
    addQuad(b, [m[0] - .05, m[1] - .24, m[2]], [m[0] + .05, m[1] - .24, m[2]], [m[0] + .05, m[1], m[2]], [m[0] - .05, m[1], m[2]], HUE.white); addQuad(b, [m[0] + .05, m[1] - .24, m[2]], [m[0] - .05, m[1] - .24, m[2]], [m[0] - .05, m[1], m[2]], [m[0] + .05, m[1], m[2]], HUE.white);
  }
}
// Upright stone with the temple name.
rock(-4.4, 5.2, .95, 2.35, .42, 0x8b857a); rock(-4.4, 5.3, 1.35, .3, .75, 0x7b756a);
{ const y = ground(-4.4, 5.2), f = wallFrame('front', .47, -4.4, 5.2); panel(b, f, -.4, .4, y + .45, y + 2, .03, 0x9b958a); [...'내소사'].forEach((c, i) => signText(b, f, c, 0, y + 1.5 - i * .5, .38, { d: .045, hex: 0x35322d, w: .13 })); }

// Hanok-style information booth on the low side.
{
  const cx = 7.6, cz = 12.2, g = ground(cx, cz), B = g + .3, H = B + 2.45, hx = 1.75, hz = 1.35;
  stoneBase(b, cx - hx - .35, cx + hx + .35, Math.max(0, g - .9), B, cz - hz - .35, cz + hz + .35, { course: .3, block: .9, hex: stone, cap: .1 });
  for (const [side, dist, w] of [['front', hz, hx], ['back', hz, hx], ['left', hx, hz], ['right', hx, hz]]) {
    const f = wallFrame(side, dist, cx, cz); panel(b, f, -w, w, B, H, 0, HUE.plaster); panel(b, f, -w, w, B, B + .85, .02, 0x7c5a42);
    for (const u of [-w, w]) bar(b, f, u - .1, u + .1, B, H, -.05, .08, wood); bar(b, f, -w, w, H - .22, H, 0, .1, wood); bar(b, f, -w, w, B + .85, B + .97, 0, .1, wood);
    if (side === 'back') continue;
    const a = side === 'front' ? 1.2 : .75; panel(b, f, -a, a, B + 1.02, H - .62, .03, 0x7c8b88, GLOW); for (const u of [-a, 0, a]) bar(b, f, u - .04, u + .04, B + .97, H - .6, .03, .08, wood); bar(b, f, -a - .04, a + .04, H - .66, H - .58, .03, .09, wood);
    if (side === 'front') { bar(b, f, -1.3, 1.3, B + .93, B + 1, 0, .42, 0x8a6547); bar(b, f, -.8, .8, H - .57, H - .2, .1, .16, dark); signText(b, f, '탐방안내', 0, H - .5, .23, { d: .17, hex: 0xd8cba6, gap: .12 }); }
  }
  tiledRoof(b, { cx, cz, X: 2.55, Z: 2.1, eave: H - .02, ridge: H + 1.35, gx: 1.2, lift: .25, pitch: .62, seg: 2, ridgeH: .3, ridgeW: .24, thick: .12, gable: 0x7a5a43 });
}
// Park board between two posts.
{
  const x = 4.6, z = 7.4, g = ground(x, z), f = wallFrame('front', 0, x, z), k = wallFrame('back', 0, x, z);
  for (const s of BOTH) { addBox(b, x + s * 1.5 - .1, x + s * 1.5 + .1, g - .6, g + 2.35, z - .1, z + .1, 0x6a4a34); addBox(b, x + s * 1.5 - .14, x + s * 1.5 + .14, g + 2.35, g + 2.42, z - .14, z + .14, dark); }
  bar(b, f, -1.4, 1.4, g + .75, g + 2.2, -.04, .05, 0x5d4635); panel(b, k, -1.4, 1.4, g + .75, g + 2.2, .04, 0x4d3a2d); panel(b, f, -1.28, 1.28, g + .85, g + 1.62, .062, 0xc3bca4);
  signText(b, f, '변산반도국립공원', 0, g + 1.76, .27, { d: .07, hex: 0xe2d8bb, gap: .08 });
  // Walk map: slope, stream and the fir path to the temple.
  for (const [u, y, w, h, c] of [[-.8, .92, .42, .62, 0x7d9168], [.75, .92, .46, .62, 0x7d9168], [-.32, .95, .1, .26, 0x9a6b45], [-.22, 1.15, .32, .08, 0x9a6b45], [.02, 1.19, .1, .3, 0x9a6b45], [-.02, 1.47, .2, .1, 0x8a3b2c], [.24, .92, .06, .6, 0x6f93a0]]) panel(b, f, u - w / 2, u + w / 2, g + y, g + y + h, .07, c);
}
// Knee-high lamps along the walk.
for (const s of BOTH) for (const z of [4.2, 9.4, 14.6]) {
  const x = s * 2.75, y = ground(x, z);
  addBox(b, x - .11, x + .11, y - .5, y + .55, z - .11, z + .11, 0x6b665d); addBox(b, x - .09, x + .09, y + .55, y + .74, z - .09, z + .09, 0xd6c18e, GLOW); addBox(b, x - .15, x + .15, y + .74, y + .82, z - .15, z + .15, 0x6b665d, 0, { bottom: true });
}
await finishModel(b, id, { fine: .8 });
