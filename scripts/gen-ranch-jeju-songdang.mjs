// State guest house (1957 to 1958) of the national ranch in Songdang-ri, Gujwa-eup,
// Jeju, a registered heritage building: one storey, in the manner of an American
// detached country house of the 1950s, with a fireplace and with the doubled joy
// character on its front wall, faced with stone from the mainland. It stands at
// the west foot of Min Oreum, some 800 m up a farm lane. Seen from above: a long
// block with a flat grey roof framed by a salmon edge, a lower brown roof round
// it, turned 25 degrees off east, at the wood's edge with an earth forecourt to
// the south-west. Openings, chimney, heights, steps and ranch sign are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel, steps, stoneBase, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1958, [.66, .5, .28]), id = 'ranch-jeju-songdang';
const G = 2, FL = 3.05, H = FL + 2.75, T = H + 1.05;   // floor, lower eaves, upper roof
const stone = 0x877d6c, trim = 0xd8d1bf, basalt = 0x57554f, roof = 0x4a4f4e, wood = 0x75583f, glass = 0x465c63, dark = 0x3a3027;
const mix = (a, c, t) => a + (c - a) * t;
// Terrain every 6 m, x and z from -24 to 24 (model axes).
const D = `-1.7 -1.3 -1.1 -1.0 -0.8 -0.4 0.4 1.3 2.3|-1.5 -1.1 -0.9 -0.8 -0.6 -0.1 0.5 1.2 2.1|-1.4 -1.1 -0.8 -0.6 -0.3 0.1 0.6 1.3 2.0|-1.6 -1.2 -0.9 -0.5 -0.1 0.4 0.8 1.4 2.1|-1.9 -1.4 -1.0 -0.6 0.0 0.5 1.0 1.5 2.2|-1.9 -1.5 -1.0 -0.4 0.1 0.7 1.2 1.7 2.3|-1.7 -1.4 -0.8 -0.2 0.4 1.1 1.7 2.1 2.5|-1.5 -1.0 -0.5 0.1 0.9 1.6 2.3 2.7 2.9|-1.0 -0.6 -0.1 0.5 1.3 2.2 2.9 3.2 3.2`.split('|').map(l => l.split(' ').map(Number));
const ground = (x, z) => { const u = Math.min(7.99, Math.max(0, x / 6 + 4)), v = Math.min(7.99, Math.max(0, z / 6 + 4)), i = u | 0, j = v | 0; return G + mix(mix(D[j][i], D[j][i + 1], u - i), mix(D[j + 1][i], D[j + 1][i + 1], u - i), v - j); };

// Podium of coursed basalt that takes up the slope.
stoneBase(b, -9.2, 9.2, 0, FL, -5, 5, { course: .42, block: .95, hex: basalt, cap: .14 });

// Stone wall with openings: [centre, half width, sill, head, kind].
function wall(f, u0, u1, top, open = []) {
  panel(b, f, u0, u1, FL, top, -.05, shade(stone, .62));
  const rows = Math.round((top - FL) / .27), h = (top - FL) / rows, n = Math.max(1, Math.round((u1 - u0) / .95)), w = (u1 - u0) / n;
  for (let j = 0; j < rows; j++) for (let i = 0; i <= n; i++) {
    const o = [0, .45, .2, .65][j % 4] * w, a = Math.max(u0, u0 + i * w - o), c = Math.min(u1, u0 + (i + 1) * w - o), y = FL + j * h, m = y + h / 2;
    if (c - a < .06) continue;
    let bits = [[a, c]];
    for (const [q, k, s, e] of open) if (m > FL + s - .02 && m < FL + e + .02) bits = bits.flatMap(([p, r]) => r <= q - k || p >= q + k ? [[p, r]] : [[p, q - k], [q + k, r]].filter(([x, z]) => z - x > .03));
    for (const [p, r] of bits) panel(b, f, p + .008, r - .008, y + .008, y + h - .008, .022, jitter(b, j ? stone : 0x6d675c, .24));
  }
  for (const [q, k, s, e, kind = 'win'] of open) {
    const y0 = FL + s, y1 = FL + e, cols = Math.max(1, Math.round(k * 2 / .62)), lit = b.rng() < .75;
    if (kind === 'door') {
      panel(b, f, q - k, q + k, y0, y1, -.03, 0x5b3d2a); for (let i = 0; i < 2; i++) for (const [a, c] of [[.2, .95], [1.1, y1 - y0 - .2]]) panel(b, f, q - k + .12 + i * k, q - .08 + i * k - (i ? .04 : 0), y0 + a, y0 + c, -.018, a > 1 ? 0xb5a47c : 0x6e4c35, a > 1 ? GLOW : 0);
      bar(b, f, q - .02, q + .02, y0, y1, -.03, .02, dark); bar(b, f, q + .1, q + .14, y0 + 1, y0 + 1.16, -.02, .05, 0xa98f58);
    } else {
      for (let i = 0; i < cols; i++) panel(b, f, q - k + i * 2 * k / cols, q - k + (i + 1) * 2 * k / cols, y0, y1, -.03, lit ? jitter(b, 0x8d9c93, .12) : jitter(b, glass, .15), lit ? GLOW : 0);
      for (let i = 1; i < cols; i++) bar(b, f, q - k + i * 2 * k / cols - .025, q - k + i * 2 * k / cols + .025, y0, y1, -.03, .03, trim);
      for (let i = 1; i < (y1 - y0 > 1.6 ? 4 : 3); i++) { const y = mix(y0, y1, i / (y1 - y0 > 1.6 ? 4 : 3)); bar(b, f, q - k, q + k, y - .018, y + .018, -.03, .02, trim); }
      bar(b, f, q - k - .14, q + k + .14, y0 - .12, y0, -.02, .12, 0x9a948a);
    }
    for (const u of [q - k - .04, q + k - .05]) bar(b, f, u, u + .09, y0, y1, -.03, .06, trim); bar(b, f, q - k - .04, q + k + .04, y1 - .05, y1 + .05, -.03, .06, trim);
  }
}
// Doubled joy character as an open grille.
function joy(f, u, y, s, hex) {
  const B = (x0, y0, x1, y1) => bar(b, f, u + x0 * s, u + x1 * s, y + y0 * s, y + y1 * s, .02, .07, hex), t = .035;
  for (const k of [-.27, .27]) { B(k - t, .82, k + t, 1); B(k - .2, .88, k + .2, .88 + 2 * t); B(k - .15, .74, k + .15, .74 + 1.6 * t); for (const [a, c, w] of [[.52, .68, .15], [.06, .27, .19]]) { B(k - w, a, k + w, a + 1.6 * t); B(k - w, c - 1.6 * t, k + w, c); B(k - w, a, k - w + 1.6 * t, c); B(k + w - 1.6 * t, a, k + w, c); } B(k - .1, .43, k - .1 + 1.6 * t, .52); B(k + .05, .43, k + .05 + 1.6 * t, .52); }
  B(-.5, .36, .5, .36 + 2 * t); for (const [a, c] of [[-.6, -.6 + 1.6 * t], [.6 - 1.6 * t, .6]]) B(a, 0, c, 1.1); B(-.6, 1.05, .6, 1.1); B(-.6, -.03, .6, .02);
}

const X = 8, Z = 4.2, front = wallFrame('front', Z), back = wallFrame('back', Z), west = wallFrame('left', X), east = wallFrame('right', X);
wall(front, -8, -3.05, H, [[-5.5, 1.75, .4, 2.35]]);
wall(front, .55, 8, H, [[2.5, 1.35, .7, 2.35], [5.9, 1.35, .7, 2.35]]);
wall(back, -8, 8, H, [[-6.2, 1.1, .75, 2.35], [-3.1, 1.1, .75, 2.35], [-.4, .45, 1.4, 2.3], [2.2, .5, 0, 2.15, 'door'], [5.4, 1.3, .75, 2.35]]);
wall(east, -4.2, 4.2, H, [[-2, 1.05, .75, 2.35], [1.9, 1.05, .75, 2.35]]);
wall(west, -4.2, 4.2, H, [[-2, 1.05, .75, 2.35], [1.7, 1.3, .4, 2.35]]);
for (const x of [-X, X]) for (const z of [-Z, Z]) addBox(b, x - .14, x + .14, FL, H, z - .14, z + .14, shade(stone, .85));
// Recessed entrance porch under the lower roof.
{ const f = wallFrame('front', 2.6), l = (u, y, d = 0) => [-3.05 + d, y, -u], r = (u, y, d = 0) => [.55 - d, y, u];
  wall(f, -3.05, .55, H, [[-1.9, .75, 0, 2.2, 'door'], [-.2, .5, .7, 2.2]]); wall(l, -4.2, -2.6, H); wall(r, 2.6, 4.2, H);
  addBox(b, -.05, .35, FL, H, 3.75, 4.15, shade(stone, .9)); for (let i = 0; i < 9; i++) for (const s of ['front', 'left']) panel(b, wallFrame(s, .2, .15, 3.95), -.19, .19, FL + .3 * i + .01, FL + .3 * i + .29, .012, jitter(b, stone, .15));
  joy(front, -7.62, FL + 1.1, .34, 0x5a3b2e); joy(front, 4.2, FL + 1.05, .62, 0x5a3b2e);
  panel(b, f, -2.75, -1.05, FL + 2.26, FL + 2.62, .05, 0x4b3626); signText(b, f, '귀빈사', -1.9, FL + 2.31, .26, { d: .06, hex: 0xd9c8a0, gap: .3 }); }

// Roofs: a slab with deep eaves over the whole house, then the raised middle.
function flat(x, z, y0, y1, edge, field, nx, nz, soffit) {
  for (const [s, U, k] of [['front', x, z], ['back', x, z], ['left', z, x], ['right', z, x]]) { const f = wallFrame(s, k), g = wallFrame({ front: 'back', back: 'front', left: 'right', right: 'left' }[s], -k + .26); panel(b, f, -U, U, y0, y1, 0, edge); panel(b, f, -U, U, y0, y0 + .05, .012, shade(edge, .7)); panel(b, g, -U + .26, U - .26, y1 - .12, y1, 0, shade(edge, .8)); }
  for (const [p, q, r, s] of [[-x, x, z - .26, z], [-x, x, -z, -z + .26], [-x, -x + .26, -z + .26, z - .26], [x - .26, x, -z + .26, z - .26]]) addQuad(b, [p, y1, s], [q, y1, s], [q, y1, r], [p, y1, r], shade(edge, 1.12));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const w = (2 * x - .52) / nx, d = (2 * z - .52) / nz, u = -x + .26 + i * w, v = -z + .26 + j * d; if (soffit && Math.abs(u + w / 2) < 5.6 && Math.abs(v + d / 2) < 2.2) continue; addQuad(b, [u, y1 - .12, v + d], [u + w, y1 - .12, v + d], [u + w, y1 - .12, v], [u, y1 - .12, v], field(i, j)); }
  addQuad(b, [-x, y0, -z], [x, y0, -z], [x, y0, z], [-x, y0, z], 0x9a8a72);
}
const salmon = 0xa3705f;
flat(8.9, 5.1, H, H + .32, 0x735d50, () => jitter(b, 0x564a42, .1), 12, 8, true);
// Clerestory between the two roofs.
for (const [s, U, k] of [['front', 6.2, 2.75], ['back', 6.2, 2.75], ['left', 2.75, 6.2], ['right', 2.75, 6.2]]) { const f = wallFrame(s, k), n = Math.round(U * 2 / 1.24); panel(b, f, -U, U, H + .1, T, 0, 0xb9ae99); for (let i = 0; i < n; i++) { const u = -U + (i + .5) * 2 * U / n; if (s === 'back' && i % 2 || s === 'left') continue; panel(b, f, u - .46, u + .46, H + .45, T - .1, .015, i % 3 ? 0x8d9c93 : glass, i % 3 ? GLOW : 0); bar(b, f, u - .02, u + .02, H + .45, T - .1, .01, .04, trim); bar(b, f, u - .52, u + .52, H + .38, H + .45, 0, .07, trim); } }
flat(6.75, 3.3, T, T + .3, salmon, i => jitter(b, i > 3 && i < 6 ? 0x3d4447 : 0x66727a, .07), 10, 4);
for (const [x, z] of [[-3.4, .9], [3.8, -.6]]) { addPolyFrustum(b, { cx: x, cz: z, y0: T + .15, y1: T + .6, r0: .11, r1: .11, sides: 8, hex: 0x8b8f90 }); addPolyFrustum(b, { cx: x, cz: z, y0: T + .6, y1: T + .74, r0: .22, r1: .05, sides: 8, hex: 0x777b7c }); }
// Chimney of the fireplace at the east end, a kitchen flue behind.
for (const [x, z, w, d, top, y0] of [[7.3, -1.2, .5, .75, T + 1.35, H + .1], [-7.2, -2.8, .32, .32, T + .75, H + .1]]) { addBox(b, x - w, x + w, y0, top, z - d, z + d, shade(basalt, .6)); for (const [s, U, k] of [['front', w, d], ['back', w, d], ['left', d, w], ['right', d, w]]) { const f = wallFrame(s, k, x, z), n = Math.max(1, Math.round(U * 2 / .45)); for (let j = 0, y = y0; y < top - .1; j++, y += .3) for (let i = 0; i < n; i++) panel(b, f, -U + i * 2 * U / n + .015, -U + (i + 1) * 2 * U / n - .015, y + .015, Math.min(top, y + .29), .025, jitter(b, 0x68655e, .22)); } addBox(b, x - w - .1, x + w + .1, top, top + .14, z - d - .1, z + d + .1, 0x8b867c); addPolyFrustum(b, { cx: x, cz: z, y0: top + .14, y1: top + .4, r0: .17, r1: .14, sides: 8, hex: 0x7c4a38 }); }

// Shrubs, front steps with a rail, forecourt with the pebble figure.
for (const [x, z] of [[-7.6, 5.9], [-5.2, 6], [3.4, 6], [5.9, 5.9], [8, 5.8]]) addBlob(b, { x, y: ground(x, z) + .3, z, rx: .75, ry: .6, rz: .55, midHex: 0x3f5232, sunHex: 0x66753f, seed: 11 + x, sub: 1 });
const SX = -1.4, yF = ground(SX, 7);
steps(b, { u: SX, w: 3.2, edge: 5, y0: yF, y1: FL, n: 6, tread: .36, hex: 0x77736a, base: 0 });
for (const s of BOTH) { const x = SX + s * 1.75; addStrut(b, [x, FL + .9, 5], [x, yF + .9, 7.2], .035, 0x4b4e4e); for (const t of [0, .5, 1]) { const y = mix(FL, yF, t), z = mix(5, 7.2, t); addStrut(b, [x, y - .1, z], [x, y + .9, z], .03, 0x4b4e4e); } }
{ const q = (x, z, h) => [SX + x, Math.max(yF, ground(SX + x, z) + .06) + h, z]; for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { const x = -3.3 + i * 1.1, z = 7.2 + j * 1.05; addQuad(b, q(x, z + 1.03, 0), q(x + 1.08, z + 1.03, 0), q(x + 1.08, z, 0), q(x, z, 0), jitter(b, 0x7d786c, .1)); }
  for (const [x0, x1, z0, z1] of [[-1, 1, -.95, -.8], [-1, 1, .8, .95], [-.38, -.24, -.8, .8], [.24, .38, -.8, .8], [-1, -.86, -.42, .42], [.86, 1, -.42, .42], [-.86, -.38, -.42, -.28], [.38, .86, -.42, -.28], [-.86, -.38, .28, .42], [.38, .86, .28, .42]]) addQuad(b, q(x0, 8.9 + z1, .05), q(x1, 8.9 + z1, .05), q(x1, 8.9 + z0, .05), q(x0, 8.9 + z0, .05), 0xc3bcaa); }
// Ranch fence and gate sign down by the drive.
for (let i = 0; i < 12; i++) { const x = -13 + i * 2.3, z = 17.2, g = ground(x, z), e = ground(x + 2.3, z); if (i >= 5 && i <= 7) continue; addBox(b, x - .08, x + .08, Math.max(0, g - .5), g + 1.15, z - .08, z + .08, jitter(b, wood, .15)); if (i === 4 || i === 11) continue; for (const h of [.35, .7, 1.05]) addStrut(b, [x, g + h, z], [x + 2.3, e + h, z], .05, jitter(b, 0x8b7356, .15)); }
{ const x0 = 3.4, x1 = 8, z = 17.2, y = ground(5.7, z); for (const x of [x0, x1]) { addPolyFrustum(b, { cx: x, cz: z, y0: Math.max(0, y - .7), y1: y + 3.3, r0: .17, r1: .14, sides: 8, hex: wood }); addPolyFrustum(b, { cx: x, cz: z, y0: Math.max(0, y - .7), y1: y + .45, r0: .42, r1: .3, sides: 7, hex: basalt }); } const f = wallFrame('front', .08, 5.7, z), k = wallFrame('back', .08, 5.7, z); for (const g of [f, k]) { bar(b, g, -2.7, 2.7, y + 2.65, y + 3.25, -.08, 0, 0x64492f); signText(b, g, '송당목장', 0, y + 2.75, .4, { d: .015, hex: 0xe2d8bd, gap: .4 }); } }
// Rolled winter hay by the west fence.
for (const [x, z, a] of [[-12.6, 6.5, .3], [-11.8, 8.8, 1.1], [-13.8, 9.6, .7]]) { const y = ground(x, z) + .58, c = Math.cos(a), s = Math.sin(a), n = 12, P = (t, l, r = .62) => [x + c * l - s * Math.cos(t) * r, y + Math.sin(t) * r, z + s * l + c * Math.cos(t) * r]; for (let i = 0; i < n; i++) { const t = i / n * 2 * Math.PI, e = (i + 1) / n * 2 * Math.PI; addQuad(b, P(e, -.6), P(e, .6), P(t, .6), P(t, -.6), jitter(b, 0xb7ab86, .1)); for (const g of BOTH) for (const [r0, r1, h] of [[.62, .38, 0x9a8a5e], [.38, .001, 0x857650]]) { const q = [P(t, g * .6, r0), P(e, g * .6, r0), P(e, g * .6, r1), P(t, g * .6, r1)]; addQuad(b, ...(g > 0 ? q.reverse() : q), jitter(b, h, .1)); } } }
await finishModel(b, id, { fine: 1 });
