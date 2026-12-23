// Jeju National University main gate, Ara campus. The aerial picture fixes the
// plan: a straight four-lane drive leaves the roundabout southwards, four small
// square piers stand in line across it (17 m between the inner pair, 6 m footways
// outside), and 43 m further in a guard booth with a pale canopy covers the
// lanes on the east side, among red paved bands. Heights, basalt facing, the
// lettering and the lamps are estimated. The drive follows the falling ground.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { LAVA, LAVA_DARK, lavaFace } from './lib/jeju-kit.mjs';

const b = startModel(1952), id = 'jeju-jnu-main-gate', G = 4.4, pale = 0xb4b1a8;
const X = [-20, -12, -8, 0, 8, 12, 20], Zs = [-50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 46], D = [[280.4, 280.85, 281.05, 281.2, 281.2, 281.2, 281.1], [279.45, 279.69, 279.85, 280.21, 280.44, 280.44, 280.11], [278.84, 278.77, 278.84, 279.29, 279.63, 279.58, 278.97], [278.22, 278.18, 278.23, 278.4, 278.37, 278.21, 277.62], [277.61, 277.62, 277.63, 277.62, 277.46, 277.32, 276.82], [276.96, 276.96, 276.99, 277.01, 276.91, 276.8, 276.27], [276.35, 276.39, 276.41, 276.47, 276.35, 276.16, 275.56], [275.69, 275.5, 275.45, 275.59, 275.69, 275.6, 275.13], [274.94, 274.45, 274.29, 274.52, 275.03, 275.19, 275.08], [273.92, 273.62, 273.54, 273.84, 274.51, 274.84, 275.18], [273.15, 273.05, 273.07, 273.42, 274.08, 274.43, 274.89]];
const at = (a, v) => { let i = 0; while (i < a.length - 2 && v > a[i + 1]) i++; return [i, Math.min(1, Math.max(0, (v - a[i]) / (a[i + 1] - a[i])))]; };
const gy = (x, z) => { const [i, u] = at(X, x), [j, v] = at(Zs, z), f = k => D[k][i] * (1 - u) + D[k][i + 1] * u; return G - 277.01 + f(j) * (1 - v) + f(j + 1) * v; };
// A strip of ground cover between two edges, laid on the terrain.
function strip(x0, x1, z0, z1, up, hex, { nx = 1, j = 0, step = 5, kerb = 0 } = {}) {
  const n = Math.max(1, Math.round((z1 - z0) / step)), nxs = x1 - x0 > 6 ? Math.max(nx, 3) : nx;
  for (let k = 0; k < n; k++) for (let i = 0; i < nxs; i++) {
    const a = x0 + (x1 - x0) * i / nxs, c = x0 + (x1 - x0) * (i + 1) / nxs, p = z0 + (z1 - z0) * k / n, q = z0 + (z1 - z0) * (k + 1) / n, P = (x, z) => [x, gy(x, z) + up, z];
    addQuad(b, P(a, q), P(c, q), P(c, p), P(a, p), j ? jitter(b, hex, j) : hex);
    if (kerb) for (const [x, on, s] of [[a, i === 0, -1], [c, i === nxs - 1, 1]]) if (on) { const t = P(x, p), u = P(x, q), d = v => [v[0], v[1] - kerb, v[2]]; s < 0 ? addQuad(b, d(t), d(u), u, t, shade(hex, .8)) : addQuad(b, d(u), d(t), t, u, shade(hex, .8)); }
  }
}
const Z0 = -49, Z1 = 45, H = 7.7;
strip(-H, H, Z0, Z1, .12, 0x505256, { j: .03, kerb: .9 });
for (const s of BOTH) {
  const e = (p, q) => [s * p, s * q].sort((m, n) => m - n);
  strip(...e(H, H + .25), Z0, Z1, .24, LAVA, { kerb: .3 });
  strip(...e(H + .25, H + 6.9), -4, Z1, .22, 0x84594c, { j: .07, step: 2.5, nx: 3, kerb: .9 });   // red footways outside the gate
  strip(...e(H + .25, H + 2.6), Z0, -4, .22, 0x84594c, { j: .07, step: 2.5, kerb: .9 });
  strip(...e(H - .5, H - .36), Z0, Z1, .135, 0xcfccc0);
  for (let z = Z0 + 1; z < Z1 - 3; z += 5) if (z > -30 || z < -46) strip(...e(3.9, 4.04), z, z + 2.6, .135, 0xcfccc0, { step: 3 });
}
for (const s of BOTH) strip(s * .22 - .07, s * .22 + .07, Z0, Z1, .135, 0xb8963f);
// Red bands before and behind the booth, and the hump on the gate line.
for (let z = -29; z > -48; z -= 2.6) strip(-H + .6, H - .6, z - 1.7, z, .132, 0x7a4b41, { j: .06, step: 2, nx: 6 });
strip(-6.4, 6.4, -1.5, -.8, .15, 0xcfccc0, { nx: 4 });

// Gate piers: basalt core between pale edges, under a flat cap.
function pier(x, w, h) {
  const y = gy(x, 0), Y = y + .2, top = Y + h, r = w / 2;
  addBox(b, x - r - .12, x + r + .12, y - 1.2, Y + .3, -r - .12, r + .12, LAVA_DARK);
  for (const side of ['front', 'back', 'left', 'right']) {
    const f = wallFrame(side, r, x, 0), e = .16;
    lavaFace(b, f, -r + e, r - e, Y + .3, top - .45, -.06, { course: .28, size: .42 });
    for (const k of BOTH) bar(b, f, k > 0 ? r - e : -r, k > 0 ? r : -r + e, Y + .3, top - .45, -.1, 0, pale);
    bar(b, f, -r, r, top - .45, top - .1, -.1, 0, pale);
  }
  addBox(b, x - r - .14, x + r + .14, top - .1, top + .1, -r - .14, r + .14, shade(pale, 1.08), 0, { bottom: true });
  addBox(b, x - .3, x + .3, top + .1, top + .5, -.3, .3, 0xf3dfb4, GLOW); addBox(b, x - .38, x + .38, top + .5, top + .58, -.38, .38, 0x4d5356, 0, { bottom: true });
  return top;
}
for (const s of BOTH) {
  const x = s * 8.75, top = pier(x, 1.5, 4.2); pier(s * 15.3, 1.2, 3.2);
  // Name plates: the upright letters face the roundabout, one on each main pier.
  const f = wallFrame('front', .75, x, 0); bar(b, f, -.36, .36, top - 3.05, top - .7, -.05, .05, 0x57483a);
  [...(s < 0 ? '제주대학교' : '아라캠퍼스')].forEach((c, i) => signText(b, f, c, 0, top - 1.18 - i * .45, .34, { d: .056, hex: 0xe2d9c2 }));
  // Folding gate leaf parked beside the pier.
  const y = gy(s * 10.4, -.9) + .2; for (let i = 0; i < 7; i++) { const u = s * (9.9 + i * .24); addBox(b, u - .03, u + .03, y, y + 1.35, -1.1, -.7, 0xa7abad); } for (const v of [.3, 1.2]) addBox(b, Math.min(s * 9.9, s * 11.4), Math.max(s * 9.9, s * 11.4), y + v, y + v + .06, -.93, -.87, 0x8b9093, 0, { bottom: true });
  // Low clipped hedge along the drive inside the gate, bollards outside.
  for (let i = 0; i < 26; i++) { const z = -5 - i * 1.7, hx = s * (H + 3.2); addBlob(b, { x: hx, y: gy(hx, z) + .4, z, rx: .5, ry: .55, rz: .98, seed: 40 + i, sub: 0, shadeHex: '#2c4326', midHex: '#3f5636', sunHex: '#50683f' }); }
  for (let i = 0; i < 4; i++) { const u = s * (10.2 + i * 1.35), v = gy(u, 3) + .2; addPolyFrustum(b, { cx: u, cz: 3, y0: v, y1: v + .75, r0: .16, r1: .12, sides: 8, hex: jitter(b, LAVA, .12) }); }
  for (const z of [18, -20]) { const u = s * 8.4, v = gy(u, z); addPolyFrustum(b, { cx: u, cz: z, y0: v, y1: v + 7, r0: .1, r1: .06, sides: 8, hex: 0x5a6063 }); addStrut(b, [u, v + 6.9, z], [u - s * 1.8, v + 7.2, z], .045, 0x5a6063); addBox(b, u - s * 1.8 - .3, u - s * 1.8 + .3, v + 7.14, v + 7.24, z - .12, z + .12, 0x5a6063); addBox(b, u - s * 1.8 - .25, u - s * 1.8 + .25, v + 7.11, v + 7.14, z - .09, z + .09, 0xfff0cf, GLOW, { bottom: true }); }
}

// Guard booth and canopy over the lanes on the east side (x < 0).
{
  const z = -43, y = gy(-4, z) + .12, c = -4.2, T = y + 4.7;
  for (const [x0, x1] of [[-8.1, -7.3], [-1.05, .75]]) addBox(b, x0, x1, y - .9, y + .22, z - 4.4, z + 4.4, 0x9b978c);
  for (const x of [-7.7, -.15]) for (const k of BOTH) addBox(b, x - .14, x + .14, y + .2, T, z + k * 2.9 - .14, z + k * 2.9 + .14, 0x8b9094);
  addBox(b, c - 4.15, c + 4.3, T, T + .5, z - 3.4, z + 3.4, 0xb9bbb8, 0, { bottom: true });
  for (const x of [-1.3, -7]) addBox(b, x - .5, x + .5, T + .5, T + .62, z - 3.3, z + 3.3, 0xd0d1cd);
  for (const x of [-6, -4.2, -2.4]) addBox(b, x - .1, x + .1, T - .04, T, z - 2, z + 2, 0xfbeccb, GLOW, { bottom: true });
  const bx = -.15, hw = .72, hd = 1.6, b0 = y + .22, b1 = b0 + 2.6; addBox(b, bx - hw + .04, bx + hw - .04, b0, b1, z - hd + .04, z + hd - .04, 0x474d51);
  for (const [side, U, d] of [['front', hw, hd], ['back', hw, hd], ['left', hd, hw], ['right', hd, hw]]) { const f = wallFrame(side, d, bx, z); panel(b, f, -U, U, b0, b0 + .95, .01, 0xa8aba8); curtainWall(b, f, -U, U, b0 + .95, b1, { cols: U < 1 ? 1 : 3, rows: 1, lit: .6, frame: 0x6f767b, d: .01, bar: .06 }); }
  // Lift barriers, raised on the way in and down on the way out.
  for (const [x, up] of [[-.7, 1], [.55, 0]]) { const p = z + 3.6, q = y + .22; addBox(b, x - .16, x + .16, q, q + 1.05, p - .18, p + .18, 0x8d8a80); for (let i = 0; i < 8; i++) { const P = t => up ? [x - t * 1.2, q + .95 + t * 5 * .7, p] : [x + t * 5.6, q + .95, p]; addStrut(b, P(i / 8), P((i + 1) / 8), .04, i % 2 ? 0x9a4031 : 0xd2cec3); } }
}
// The lowest skirt sits at y = 0; the pivot ground is then at y = 4.63.
let low = 9; for (const q of b.buckets) for (let i = 1; i < q.pos.length; i += 3) low = Math.min(low, q.pos[i]);
for (const q of b.buckets) for (let i = 1; i < q.pos.length; i += 3) q.pos[i] -= low;
if (Math.abs(G - low - 4.63) > .02) throw new Error(`pivot ground at ${G - low}`);
await finishModel(b, id, { quantum: .002, fine: .7 });
