// Jeungsimsa visitor center of Mudeungsan National Park. No published outline
// or size was found, so this is an estimated one-storey hall of 26 x 13 m on
// the free ground beside the temple road at 35.13406 N, 126.95652 E. Its porch
// of six-sided stone shafts recalls the columnar joints of Seoseokdae and
// Ipseokdae, the mountain's natural monument. All forms are estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, shade, startModel, steps, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1187, [.62, .48, .29]), id = 'npark-mudeungsan-jeungsimsa', L = 2.4, F = 2.5, H = F + 3.7;   // y = 0 is 2.4 m below the pivot
const rock = 0x7d776d, brick = 0x8a6856, bronze = 0x4b463f, wood = 0x8d6d4e, woodD = 0x4e3a2b, glass = 0x4c5f63, frame = 0x3d3f3e, pave = 0x97928a;
const DEM = [
  1.2, 1.5, 1.7, 1.9, 2, 1.8, 1.5, 1.5, 1.7,
  .6, .9, 1.2, 1.4, 1.4, 1.1, .8, .7, .9,
  .1, .3, .7, .8, .7, .4, 0, -.1, .1,
  -.4, -.2, .1, .2, 0, -.3, -.6, -.8, -.6,
  -.8, -.6, -.4, -.3, -.4, -.8, -1.1, -1.3, -1.1,
  -1.3, -1.1, -.8, -.7, -.8, -1, -1.3, -1.6, -1.4,
  -1.9, -1.6, -1.3, -1.2, -1.2, -1.3, -1.6, -1.8, -1.8,
];
const ground = (x, z) => { const p = Math.max(0, Math.min(7.99, (x + 24) / 6)), q = Math.max(0, Math.min(5.99, (z + 18) / 6)), i = p | 0, j = q | 0, u = p - i, v = q - j, a = (m, n) => DEM[n * 9 + m]; return (a(i, j) * (1 - u) + a(i + 1, j) * u) * (1 - v) + (a(i, j + 1) * (1 - u) + a(i + 1, j + 1) * u) * v + L; };
const X = 13, Z0 = -7, Z1 = 5, D = (Z1 - Z0) / 2, cz = (Z0 + Z1) / 2;

// Long thin bricks in a running bond, drawn as staggered strips.
function bricks(f, u0, u1, y0, y1, h = .3) { panel(b, f, u0, u1, y0, y1, 0, shade(brick, .7)); const n = Math.max(1, Math.round((y1 - y0) / h)), s = (y1 - y0) / n; for (let j = 0; j < n; j++) for (let u = u0 - (j % 2) * .5; u < u1 - .02;) { const v = u + .9 + b.rng() * .7, a = Math.max(u, u0) + .012, c = Math.min(v, u1) - .012; if (c > a) panel(b, f, a, c, y0 + j * s + .015, y0 + (j + 1) * s - .015, .025, jitter(b, brick, .13)); u = v; } }
for (const side of ['front', 'back', 'left', 'right']) {
  const long = side === 'front' || side === 'back', U = long ? X : D, f = wallFrame(side, long ? D : X, 0, cz), holes = { front: [[-11.6, -8, .5, 3.1, 3], [-4.8, 4.8, 0, 3.1, 8], [6.4, 11.8, .5, 3.1, 4]], back: [[-10.6, -7, 1.9, 2.9, 3], [-5.2, -1.6, 1.9, 2.9, 3], [6, 9.6, 1.9, 2.9, 3]], left: [[-4, 1.4, .5, 3.1, 4]], right: [[-3.4, 3.4, 1.5, 3, 5]] }[side];
  bar(b, f, -U, U, 0, F - .02, -.1, .1, rock); panel(b, f, -U, U, H - .62, H, 0, brick); let u = -U;
  for (const [a, c, y0, y1, n] of holes) { bricks(f, u, a, F, H - .6); if (y0) bricks(f, a, c, F, F + y0); if (y1 < 3.1) bricks(f, a, c, F + y1, H - .6);
    curtainWall(b, f, a, c, F + y0 + .02, F + y1, { cols: n, rows: 1, glass, frame, lit: side === 'front' ? .6 : .3, d: -.12, bar: .07, depth: .1 });
    for (const [p, q] of [[a, 1], [c, -1]]) { const v = [f(p, F + y0, 0), f(p, F + y0, -.12), f(p, F + y1, -.12), f(p, F + y1, 0)]; addQuad(b, ...(q > 0 ? v.reverse().reverse() : v.reverse()), shade(brick, .8)); }
    if (y0) bar(b, f, a - .1, c + .1, F + y0 - .1, F + y0 + .02, -.12, .14, pave); u = c; }
  bricks(f, u, U, F, H - .6);
}
{ const f = (u, y, d = 0) => [u, y, Z1 + d];   // sliding doors
  bar(b, f, -1.55, 1.55, F, F + 2.55, -.1, .1, frame); for (const s of BOTH) { panel(b, f, s * .74 - .66, s * .74 + .66, F + .1, F + 2.43, .11, 0x8c9a97, GLOW); bar(b, f, s * .17 - .03, s * .17 + .03, F + .8, F + 1.7, .11, .19, 0xa6a9a3); } }

// Flat roof: deep bronze fascia, boarded soffit, planted top and a clerestory box.
{ const x0 = -15, x1 = 15, z0 = -8.4, z1 = 9.4, y0 = H, y1 = H + .75;
  for (const [s, u, d] of [['front', 15, 8.9], ['back', 15, 8.9], ['left', 8.9, 15], ['right', 8.9, 15]]) { const f = wallFrame(s, d, 0, .5); panel(b, f, -u, u, y0, y1, 0, bronze); bar(b, f, -u, u, y1 - .12, y1, 0, .08, shade(bronze, 1.4)); for (let i = 0; i < u * 2 / 1.5 - 1; i++) panel(b, f, -u + (i + 1) * 1.5 - .02, -u + (i + 1) * 1.5 + .02, y0, y1 - .12, .012, shade(bronze, .6)); }
  for (let i = 0; i < 24; i++) { const a = x0 + i * 1.25; addQuad(b, [a, y0, z0], [a + 1.23, y0, z0], [a + 1.23, y0, z1], [a, y0, z1], jitter(b, wood, .12)); }
  addQuad(b, [x0, y1 - .02, z1], [x1, y1 - .02, z1], [x1, y1 - .02, z0], [x0, y1 - .02, z0], 0x6f6c63);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) if (Math.abs(i - 3.5) > 1.6 || j > 2) { const a = x0 + .8 + i * 3.55, c = z0 + .8 + j * 4.1; addBox(b, a, a + 3.45, y1 - .02, y1 + .1 + b.rng() * .08, c, c + 4, jitter(b, 0x5e5646, .14)); }
  const g = (s) => wallFrame(s, s === 'front' || s === 'back' ? 3.2 : 5.4, 0, -2.6); for (const s of ['front', 'back', 'left', 'right']) { const u = s === 'front' || s === 'back' ? 5.4 : 3.2; panel(b, g(s), -u, u, y1 - .02, y1 + .3, 0, bronze); curtainWall(b, g(s), -u, u, y1 + .3, y1 + 1.35, { cols: Math.round(u * 1.6), rows: 1, glass, frame, lit: .5, bar: .06, depth: .05 }); }
  addBox(b, -6, 6, y1 + 1.35, y1 + 1.6, -6.4, 1.2, bronze, 0, { bottom: true });
  for (const x of [-10.5, 9.8]) { addBox(b, x - .9, x + .9, y1, y1 + .95, -5.6, -4, 0x85857d); for (let k = 0; k < 4; k++) addBox(b, x - .92, x + .92, y1 + .2 + k * .18, y1 + .27 + k * .18, -5.62, -3.98, 0x5c5d58); } }

// Six-sided shafts under the eave, close together and of uneven height, as in the cliffs.
function shaft(x, z, r, y0, y1, joints = true) { const n = joints ? Math.max(1, Math.round((y1 - y0) / 1.35)) : 1, o = Math.PI / 6 + (b.rng() - .5) * .25; let y = y0; for (let i = 0; i < n; i++) { const t = i === n - 1 ? y1 : y + (y1 - y0) / n * (.85 + b.rng() * .3), q = r * (.95 + b.rng() * .08); addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: t - .02, r0: q, r1: q * .985, sides: 6, hex: jitter(b, rock, .16), angleOff: o }); y = t; } }
for (const s of BOTH) for (const [dx, dz, r, h] of [[0, 0, .46, 9], [.86, .12, .42, 9], [1.7, -.1, .46, 9], [.45, .78, .4, 2.5], [1.32, .8, .44, 1.7], [2.2, .62, .38, 1.1], [-.5, .72, .36, .8]]) shaft(s * (6.1 + dx), 7.4 + dz, r, Math.max(0, ground(s * (6.1 + dx), 8) - .6), h > 5 ? H : F + h);
for (const s of BOTH) for (const x of [11.2, 14]) shaft(s * x, 7.6, .4, Math.max(0, ground(s * x, 8) - .6), H);
// A free group of tall shafts at the west end carries the park name.
{ const at = [[-18.2, 5.6, .55, 5.4], [-17.2, 6, .52, 6.3], [-16.6, 5.1, .5, 4.4], [-19.1, 6.2, .5, 4.1], [-18.3, 6.7, .5, 3.2], [-16.2, 6.5, .46, 2.9], [-19.9, 5.4, .46, 2.6], [-17.6, 4.8, .5, 5]]; for (const [x, z, r, h] of at) { const y = ground(x, z); shaft(x, z, r, Math.max(0, y - .6), y + h); }
  const x = -17.6, z = 8.3, y = ground(x, z), f = (u, v, d) => [x + u, v, z + .22 + d]; addBox(b, x - 2.4, x + 2.4, Math.max(0, y - .7), y + 1.15, z - .22, z + .22, 0x8f897e); addBox(b, x - 2.5, x + 2.5, y + 1.15, y + 1.25, z - .3, z + .3, 0xa59f93); signText(b, f, '무등산국립공원', 0, y + .4, .48, { d: .015, hex: 0x35332f, w: .068, gap: .14 }); }

// Raised letters stand on the front edge of the roof.
{ const f = (u, y, d = 0) => [u, y, 9.4 + d]; bar(b, f, -4.7, 4.7, H - .28, H + 1.02, .03, .16, 0x37332e); panel(b, (u, y, d) => f(-u, y, .02 - d), -4.7, 4.7, H + .74, H + 1.02, 0, 0x37332e); signText(b, f, '무등산탐방안내소', 0, H - .06, .86, { d: .19, bucket: GLOW, hex: 0xe8e0cc, w: .115, gap: .2 }); }

// Terrace, steps, a ramp and the trail board.
{ const z = 11; addBox(b, -10.4, 10.4, 0, F - .02, Z1, z, 0x77736a); for (let i = 0; i < 14; i++) for (let j = 0; j < 4; j++) { const w = 20.8 / 14; addQuad(b, [-10.4 + i * w + .02, F, Z1 + (j + 1) * 1.5 - .02], [-10.4 + (i + 1) * w - .02, F, Z1 + (j + 1) * 1.5 - .02], [-10.4 + (i + 1) * w - .02, F, Z1 + j * 1.5 + .02], [-10.4 + i * w + .02, F, Z1 + j * 1.5 + .02], jitter(b, pave, .08)); }
  const y = ground(0, 13.2), n = Math.max(2, Math.round((F - y) / .165) - 1); steps(b, { u: 0, w: 9.4, edge: z, y0: y, y1: F, n, tread: .32, base: 0, hex: pave });
  for (const s of BOTH) handrail(b, [[s * 5, F, z - .1], [s * 10.2, F, z - .1], [s * 10.2, F, 8.2]], { hex: 0x5a564e, step: 1.75, rails: 3 });
  handrail(b, [[0, F, z + .1], [0, y + .1, z + n * .32]], { hex: 0x8a8d88, step: 2, rails: 2 });
  for (const x of [-3.4, 3.4]) { addBox(b, x - .8, x + .8, F + .38, F + .46, 9.7, 10.2, wood, 0, { bottom: true }); for (const s of BOTH) addBox(b, x + s * .6 - .08, x + s * .6 + .08, F, F + .38, 9.75, 10.15, rock); } }
{ const x = 14.6, z = 10.8, y = ground(x, z), f = (u, v, d) => [x + u, v, z + d]; for (const s of BOTH) addBox(b, x + s * 1.75 - .09, x + s * 1.75 + .09, Math.max(0, y - .5), y + 2.7, z - .09, z + .09, bronze);
  bar(b, f, -1.66, 1.66, y + .7, y + 2.5, -.05, .06, woodD); panel(b, (u, v, d) => f(-u, v, -.06 - d), -1.66, 1.66, y + .7, y + 2.5, 0, woodD); panel(b, f, -1.54, 1.54, y + .8, y + 2.08, .07, 0xa3a68e); for (const [a, c, h] of [[-1.4, .4, .8], [-.4, 1.4, .6]]) addTri(b, f(a, y + .85, .08), f(c, y + .85, .08), f((a + c) / 2, y + .85 + h, .08), jitter(b, 0x6b7a62, .15)); for (const [p, q, r, s] of [[-1.2, .95, -.5, 1.25], [-.5, 1.25, .3, 1.2], [.3, 1.2, .9, 1.6]]) { addQuad(b, f(p, y + q, .09), f(r, y + s, .09), f(r, y + s + .05, .09), f(p, y + q + .05, .09), 0x9b4b38); }
  signText(b, f, '탐방로 안내', 0, y + 2.17, .23, { d: .075, hex: 0xe2dac6, w: .036 }); }
await finishModel(b, id, {});
