// Suncheon Bus Terminal, Jangcheon 3-gil 13. The plan is the mapped slab at
// 34.94759 N, 127.49137 E (80 m long, 12.5 m high in the building record). An
// aerial picture (looked at for proportions only) shows two parts under green
// waterproof roofs: a 49 m wing and a 31 m head towards the street that stands a
// little higher and deeper, with white parapets and a blue metal roof on top, a
// narrow ribbed canopy on the yard side and slanted coach bays on a tan apron.
// Express and intercity buses share it since 2008. Storeys, facade, entrance
// side, shop order and signs are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(2008, [.62, .52, .36]), id = 'terminal-suncheon', G = 2.5;   // floor 1 m above the pivot terrain, yOff -1.5
const tile = 0xb9b1a1, tileD = 0x938b7d, white = 0xc9c9c3, frame = 0x5c6468, glass = 0x4a5f68, base = 0x746c62, green = 0x37634f, blue = 0x2f557a, red = 0x86402f, brown = 0x6b5140, amber = 0x9b7436, deck = 0x46614f, metal = 0x4c7fa0;
const XM = 9, F2 = G + 4.4, F3 = F2 + 3.2;
// The two parts: x0, x1, z0, z1, roof level, window bays.
const PARTS = [{ x0: -40, x1: XM, z0: -7.6, z1: 7.9, T: G + 10.6, n: 10 }, { x0: XM, x1: 40, z0: -7.6, z1: 9.75, T: G + 11.5, n: 6 }];
const at = (z, s = 1) => (u, y, d = 0) => [u, y, z + s * d], rear = z => (u, y, d = 0) => [-u, y, z - d];

// Tiled wall with ribbon windows on the two upper floors.
function upper(f, a0, a1, n, T, from, lit = .22) {
  const w = (a1 - a0) / n;
  panel(b, f, a0, a1, from, T + .1, 0, tile);
  for (let y = from + 1; y < T; y += 1) panel(b, f, a0, a1, y, y + .02, .004, tileD);
  for (let k = 0; k < n; k++) for (const y of [F2, F3]) { const a = a0 + k * w + .45, c = a + w - .9;
    panel(b, f, a, c, y + .95, y + 2.6, .01, 0x363e42);
    for (let m = 0; m < 3; m++) { const g = (c - a) / 3; panel(b, f, a + m * g + .05, a + (m + 1) * g - .05, y + 1.02, y + 2.53, .02, jitter(b, glass, .22), b.rng() < lit ? GLOW : 0); }
    bar(b, f, a - .08, c + .08, y + .85, y + .95, 0, .15, white);
    if ((k * 7 + (y > F2 ? 3 : 0)) % 6 === 1) { bar(b, f, a + .3, a + 1.2, y + .1, y + .72, .05, .4, 0xa3a6a2); panel(b, f, a + .36, a + .86, y + .16, y + .66, .41, 0x5f6566); } }
  for (let k = 0; k <= n; k++) { const u = a0 + k * w; bar(b, f, Math.max(a0, u - .22), Math.min(a1, u + .22), from, T, 0, .24, tileD); }
}
for (const [i, p] of PARTS.entries()) { const { x0, x1, z0, z1, T, n } = p, TOP = T + .9;
  upper(at(z1), x0, x1, n, T, F2); upper(rear(z0), -x1, -x0, n, T, F2);
  const s = i ? 'right' : 'left', f = wallFrame(s, i ? x1 : -x0, 0, (z0 + z1) / 2), h = (z1 - z0) / 2; upper(f, -h, h, 3, T, G + .6); bar(b, f, -h, h, 0, G + .7, 0, .08, base);
  if (i) panel(b, wallFrame('left', -XM, 0, (z0 + z1) / 2), -h, h, F2, T, 0, tile);
  for (const [g, a, c] of [[at(z1), x0, x1], [rear(z0), -x1, -x0], [wallFrame('left', -x0, 0, (z0 + z1) / 2), -h, h], [wallFrame('right', x1, 0, (z0 + z1) / 2), -h, h]]) { bar(b, g, a - .15, c + .15, T - .1, TOP, -.35, .2, white); panel(b, (u, y, d = 0) => g(a + c - u, y, -.35 - d), a, c, T, TOP, 0, shade(white, .8)); }
  addQuad(b, [x0, T + .02, z1], [x1, T + .02, z1], [x1, T + .02, z0], [x0, T + .02, z0], deck);
  for (const u of i ? [18, 30] : [-30, -18, -6]) addBox(b, u - .05, u + .05, T, T + .05, z0 + .4, z1 - .4, shade(deck, .8), 0, {});
}
{ // Roof of the head: blue metal shed falling to the front, stair room, tanks; plant at the far end of the wing.
  const T = PARTS[1].T, x0 = 11.5, x1 = 23.5, y0 = T + 1.3, y1 = T + 2.9, z0 = -1, z1 = 9.4;
  addBox(b, x0 + .3, x1 - .3, T, y0 - .1, z0 + .2, z1 - .4, white); const v = [[x0, y0, z1], [x1, y0, z1], [x1, y1, z0], [x0, y1, z0]]; for (let k = 0; k < 8; k++) { const a = x0 + k * 1.5, c = a + 1.5; addQuad(b, [a, y0, z1], [c, y0, z1], [c, y1, z0], [a, y1, z0], jitter(b, metal, .05)); addStrut(b, [c, y0 + .03, z1], [c, y1 + .03, z0], .04, shade(metal, .7)); }
  addQuad(b, [x0, y0 - .15, z1], [x1, y0 - .15, z1], [x1, y0, z1], [x0, y0, z1], white); addQuad(b, [x1 - .3, T, z0 + .2], [x0 + .3, T, z0 + .2], [x0 + .3, y1, z0 + .01], [x1 - .3, y1, z0 + .01], white); for (const s of BOTH) { const x = s < 0 ? x0 + .3 : x1 - .3, q = [[x, y0 - .15, z1 - .4], [x, y0 - .15, z0 + .2], [x, y1 - .03, z0 + .2]]; b.pushTri(0, ...(s > 0 ? q : [q[1], q[0], q[2]]), white); }
  addBox(b, 24.5, 35, T, T + 1.5, 4.2, 5, white); addBox(b, 33, 38, T, T + 2.6, -6.6, -2.6, tile); addBox(b, 32.8, 38.2, T + 2.6, T + 2.8, -6.8, -2.4, white);
  const L = PARTS[0].T; addBox(b, -39, -34.5, L, L + 2.6, -3.6, 3, tile); addBox(b, -39.2, -34.3, L + 2.6, L + 2.8, -3.8, 3.2, white); addPolyFrustum(b, { cx: -32, cz: 0, y0: L, y1: L + 1.9, r0: 1.1, r1: 1.05, sides: 12, hex: 0x6f8797 }); addPolyFrustum(b, { cx: -32, cz: 0, y0: L + 1.9, y1: L + 2.2, r0: 1.05, r1: .3, sides: 12, hex: 0x6f8797 });
  for (const x of [-22, -12]) { addBox(b, x - 1.1, x + 1.1, L, L + 1.3, -4.6, -3.2, 0x9a9f9e); addBox(b, x - 1.13, x + 1.13, L + .5, L + .8, -4.63, -3.17, 0x757c7c); }
}

// Street level: small shops along the wing, the waiting hall in the head.
const shops = [['분식', red], ['약국', green], ['식당', brown], ['과일', green], ['꽃', amber], ['국밥', red], ['빵', brown], ['매점', blue], ['식당', green], ['여행사', blue]];
{ const p = PARTS[0], f = at(p.z1), W = (p.x1 - p.x0) / p.n; panel(b, f, p.x0, p.x1, 0, F2, 0, tileD); bar(b, f, p.x0, p.x1, 0, G + .02, 0, .2, base);
  shops.forEach(([t, hex], k) => { const a = p.x0 + k * W + .2, c = a + W - .4, m = (a + c) / 2;
    curtainWall(b, f, a, c, G + .5, G + 2.7, { cols: 3, rows: 1, glass, frame, lit: .6, d: .03, bar: .06, depth: .08 }); bar(b, f, a, c, G + .02, G + .5, 0, .07, base);
    bar(b, f, m - .02, m + 1.4, G + .02, G + 2.62, .05, .1, frame); panel(b, f, m + .1, m + 1.28, G + .14, G + 2.5, .11, 0x86989b, GLOW);
    bar(b, f, a, c, G + 2.95, G + 3.9, 0, .22, hex); signText(b, f, t, m, G + 3.12, .6, { d: .24, bucket: GLOW, gap: .4, hex: 0xe6e1d2 });
    if (k % 3 !== 1) for (let i = 0; i < 6; i++) { const q = a + i * (c - a) / 6, r = a + (i + 1) * (c - a) / 6, h = i % 2 ? white : hex; addQuad(b, f(q, G + 2.5, 1.3), f(r, G + 2.5, 1.3), f(r, G + 2.92, .12), f(q, G + 2.92, .12), h); addQuad(b, f(r, G + 2.5, 1.3), f(q, G + 2.5, 1.3), f(q, G + 2.92, .12), f(r, G + 2.92, .12), shade(h, .6)); panel(b, f, q, r, G + 2.3, G + 2.5, 1.3, h); }
    bar(b, f, a - .27, a + .05, G, F2 - .35, 0, .28, white); });
  bar(b, f, p.x0, p.x1, F2 - .4, F2, 0, .32, white); }
{ const p = PARTS[1], f = at(p.z1), W = (p.x1 - p.x0) / p.n; panel(b, f, p.x0, p.x1, 0, F2, 0, tileD); bar(b, f, p.x0, p.x1, 0, G + .02, 0, .2, base); panel(b, wallFrame('left', -XM, 0, 8.8), -.95, .95, 0, F2, 0, tile);
  for (let k = 0; k < 6; k++) { const a = p.x0 + k * W + .3, c = a + W - .5, m = (a + c) / 2; curtainWall(b, f, a, c, G + .02, G + 3.5, { cols: 4, rows: 1, glass, frame, lit: .75, d: .03, bar: .06, depth: .1 });
    if (k === 1 || k === 2 || k === 4) { bar(b, f, m - 1.6, m + 1.6, G, G + 2.7, .05, .5, frame); for (const s of BOTH) { panel(b, f, m + (s < 0 ? -1.45 : .04), m + (s < 0 ? -.04 : 1.45), G + .1, G + 2.35, .52, 0x8ea1a3, GLOW); bar(b, f, m + s * .18 - .025, m + s * .18 + .025, G + .8, G + 1.5, .52, .62, 0xb9bbb6); } }
    bar(b, f, a - .4, a + .02, G, F2 - .35, 0, .3, white); }
  bar(b, f, p.x0, p.x1, F2 - .4, F2, 0, .34, white);
  const e0 = 12, e1 = 37, zc = p.z1 + 3.4, g = at(zc), m = (e0 + e1) / 2; addBox(b, e0, e1, G + 3.4, G + 4.25, p.z1 + .1, zc, white, 0, { bottom: true }); bar(b, g, e0 + .1, e1 - .1, G + 3.52, G + 4.13, 0, .06, green); signText(b, g, '순천종합버스터미널', m, G + 3.6, .42, { d: .09, bucket: GLOW, gap: .5 });
  for (let k = 0; k < 5; k++) { const x = e0 + .6 + k * (e1 - e0 - 1.2) / 4; addPolyFrustum(b, { cx: x, cz: zc - .5, y0: 0, y1: G + 3.4, r0: .17, r1: .17, sides: 8, hex: white, capTop: false }); if (k < 4) addBox(b, x + 1.8, x + 4, G + 3.35, G + 3.4, p.z1 + 1.6, p.z1 + 1.8, 0xe9dcc0, GLOW, { bottom: true, top: false }); }
  // Large letters on the parapet and a blade sign at the street corner.
  const y = p.T + 1.15, h = at(p.z1 - .1); signText(b, h, '순천종합버스터미널', 31 - 4.5, y, 2, { d: 0, hex: 0x4f8a6c, bucket: GLOW, gap: .28, w: .12 }); for (const v of [.3, 1.5]) bar(b, h, 15.6, 37.4, y + v, y + v + .07, -.14, -.06, frame); for (let k = 0; k <= 6; k++) { const u = 15.8 + k * 3.56; addStrut(b, h(u, p.T + .8, -.12), h(u, y + 1.8, -.12), .04, frame); addStrut(b, h(u, p.T + .3, -1.5), h(u, y + 1.4, -.12), .04, frame); }
  addBox(b, 40.02, 41.1, F2 + .2, p.T - .5, p.z1 - 1.3, p.z1 - .9, blue, 0, { bottom: true }); for (const s of BOTH) { const q = s > 0 ? wallFrame('front', p.z1 - .9, 40.56) : wallFrame('back', -(p.z1 - 1.3), 40.56); [...'터미널'].forEach((c, i) => signText(b, q, c, 0, p.T - 1.8 - i * 1.4, .9, { d: .02, bucket: GLOW })); }
}
// Narrow pavement with a short flight of steps to the car park.
const PZ = 13.4;
addBox(b, -40, 40, 0, G - .04, 7.9, PZ, 0x76716a); paving(b, -39.9, XM, 8.1, PZ - .3, G - .005, { size: 2.6, hex: 0x979187, bed: false }); paving(b, XM, 39.9, 9.95, PZ - .3, G - .005, { size: 2.6, hex: 0x979187, bed: false }); addBox(b, -40, 40, G - .04, G + .02, PZ - .3, PZ, 0xa7a499);
for (let i = 0; i < 7; i++) addBox(b, -40, 40, 0, G - .27 * (i + 1), PZ + i * .32, PZ + (i + 1) * .32, i % 2 ? 0x8b867c : 0x959086);
for (const x of [-26, -8, 12, 24, 37]) handrail(b, [[x, G, PZ - .1], [x, G - 1.75, PZ + 2.1]], { h: .9, step: 2.2, rails: 1 });
addBox(b, -39, 39, G, G + .02, PZ - 1, PZ - .75, 0xa38843);
let seed = 21; for (const x of [-33, -16, 1]) { addBox(b, x - 1.4, x + 1.4, G, G + .45, PZ - 2.1, PZ - 1.2, 0x8a867c); for (let k = 0; k < 3; k++) addBlob(b, { x: x - .85 + k * .85, y: G + .64, z: PZ - 1.65, rx: .5, ry: .34, rz: .38, midHex: k % 2 ? 0x45573d : 0x526244, jit: .3, sub: 0, seed: seed += 9 }); }

// Yard side: glazed waiting hall and gates under a narrow ribbed canopy.
{ const f = rear(-7.6); panel(b, f, -40, 40, 0, F2, 0, tileD); bar(b, f, -40, 40, 0, G + .7, 0, .12, base); bar(b, f, -40, 40, F2 - .3, F2, 0, .2, white);
  for (let k = 0; k < 16; k++) { const a = -40 + k * 5 + .25, c = a + 4.5; bar(b, f, a - .25, a + .02, G, F2 - .3, 0, .2, white); if (k > 0 && k < 14) curtainWall(b, f, a, c, G + .72, G + 3.3, { cols: 3, rows: 1, glass, frame, lit: .7, d: .02, bar: .06, depth: .08 }); else { panel(b, f, a, c, G + .72, G + 3.3, .02, 0x7d8483); for (let y = G + 1.1; y < G + 3.2; y += .55) panel(b, f, a, c, y, y + .05, .03, 0x646b6b); } }
  const y = G + 4, zc = -11, x0 = -30, x1 = 30, n = 20; addBox(b, -40, 40, 0, G + .68, -11.6, -7.6, 0x827d74); paving(b, -39.8, 39.8, -11.3, -7.8, G + .7, { size: 3, hex: 0x938e85, bed: false }); addBox(b, -40, 40, G + .6, G + .71, -11.6, -11.3, 0xa38843);
  addQuad(b, [x0, y, -7.6], [x1, y, -7.6], [x1, y + .35, zc], [x0, y + .35, zc], 0x7f8f90); addQuad(b, [x0, y + .25, zc], [x1, y + .25, zc], [x1, y - .1, -7.6], [x0, y - .1, -7.6], 0xa9aba5);
  for (let k = 0; k <= n; k++) { const x = x0 + k * (x1 - x0) / n; addStrut(b, [x, y + .03, -7.6], [x, y + .38, zc], .06, 0x5f696a); }
  const g = rear(zc); bar(b, g, -x1, -x0, y + .05, y + .5, -.1, .06, white);
  const gates = ['서울', '부산', '광주', '여수', '목포', '대전', '인천', '대구', '진주', '전주']; gates.forEach((t, k) => { const u = -27 + k * 6; bar(b, g, u - 1.1, u + 1.1, y - .6, y + .05, -.12, .06, k % 3 ? green : blue); signText(b, g, t, u, y - .49, .42, { d: .08, bucket: GLOW, gap: .3 }); if (k < 9) { const x = -(u + 3); addBox(b, x - .1, x + .1, G + .6, y + .1, zc + .1, zc + .3, white); addBox(b, x - .14, x + .14, G + .7, G + 1.5, zc + .06, zc + .34, 0xa38843); } });
  for (const x of [-21, -9, 3, 15]) { addBox(b, x - 1.4, x + 1.4, G + 1.1, G + 1.17, -8.9, -8.45, 0x4f6d7c, 0, { bottom: true }); addBox(b, x - 1.4, x + 1.4, G + 1.17, G + 1.6, -8.5, -8.44, 0x4f6d7c); for (const s of BOTH) addBox(b, x + s - .04, x + s + .04, G + .7, G + 1.1, -8.8, -8.5, frame); } }
// Tan apron with slanted bays, two coaches nose-in along the slant.
const K = .235, zr = -11.6, skew = p => [p[0] + (zr - p[2]) * -K, p[1], p[2]];
{ const y = G + .62, y0 = G - 1.2, zf = -22.5, v = [[-25, y, zr], [36, y, zr], [36, y, zf], [-25, y, zf]].map(skew); addQuad(b, ...v, 0x8d7c69); addQuad(b, [v[3][0] , y0, zf], [v[3][0], y, zf], [v[2][0], y, zf], [v[2][0], y0, zf], 0x6f6456);
  for (const [p, q] of [[1, 2], [3, 0]]) addQuad(b, [v[p][0], y0, v[p][2]], [v[q][0], y0, v[q][2]], v[q], v[p], 0x6f6456);
  addQuad(b, [v[0][0], y0, zr], [v[1][0], y0, zr], v[1], v[0], 0x6f6456);
  for (let k = 0; k < 14; k++) { const x = -23.5 + k * 4.4, l = [[x - .07, y + .012, zr - .4], [x + .07, y + .012, zr - .4], [x + .07, y + .012, zf + .5], [x - .07, y + .012, zf + .5]].map(skew); addQuad(b, ...l, 0xc2bfb4); } }
function coach(x, hex, stripe) {
  const y = G + .62, z1 = -11.9, z0 = z1 - 11.6, w = 1.24, box = (...a) => addBox(b, x + a[0], x + a[1], y + a[2], y + a[3], a[4], a[5], a[6], a[7] || 0, a[8] || {});
  box(-w, w, .38, 1.55, z0, z1, hex, 0, { bottom: true }); box(-w + .04, w - .04, 1.55, 2.75, z0 + .05, z1 - .1, 0x2f3b42); box(-w, w, 2.72, 3.22, z0, z1 - .16, hex, 0, { bottom: true }); box(-.8, .8, 3.22, 3.4, z0 + 3, z0 + 6, 0xb2b5b1);
  for (const s of BOTH) { const g = wallFrame(s < 0 ? 'left' : 'right', w, x, (z0 + z1) / 2); for (let k = 0; k < 5; k++) bar(b, g, -5.75 + k * 2.6, -5.67 + k * 2.6, y + 1.55, y + 2.72, -.05, 0, 0x20282c);
    panel(b, g, -5.8, 5.8, y + 1.05, y + 1.35, .006, stripe); panel(b, g, -5.8, 5.8, y + .86, y + .94, .006, stripe); for (let k = 0; k < 4; k++) panel(b, g, -2.6 + k * 1.3, -2.58 + k * 1.3, y + .42, y + 1.03, .008, 0x55595a);
    for (const v of [-3.6, 3.4]) { const p = i => { const a = i / 10 * 6.2832; return g(s * v + Math.cos(a) * .5, y + .5 + Math.sin(a) * .5, .015); }; for (let i = 0; i < 10; i++) { const o = g(s * v, y + .5, .015); b.pushTri(0, o, p(i), p(i + 1), [.025, .025, .027]); } const h = i => { const a = i / 6 * 6.2832; return g(s * v + Math.cos(a) * .26, y + .5 + Math.sin(a) * .26, .03); }; for (let i = 0; i < 6; i++) b.pushTri(0, g(s * v, y + .5, .03), h(i), h(i + 1), [.3, .3, .3]); }
    addBox(b, x + s * (w + .1), x + s * (w + .32), y + 1.7, y + 2.3, z1 + .05, z1 + .2, 0x2b3033, 0, { bottom: true }); addStrut(b, [x + s * (w - .1), y + 2.7, z1 - .1], [x + s * (w + .2), y + 2.3, z1 + .12], .03, 0x2b3033); }
  const n = wallFrame('front', 0, x, z1), r = wallFrame('back', 0, x, z0);
  panel(b, n, -w + .06, w - .06, y + 1.35, y + 2.8, .01, 0x2f4048); bar(b, n, -.02, .02, y + 1.35, y + 2.8, .01, .03, 0x23292c); bar(b, n, -w, w, y + .4, y + .72, 0, .1, 0x4c5153); for (const s of BOTH) panel(b, n, s * .92 - .22, s * .92 + .22, y + .82, y + 1.05, .012, 0xd8d3c0, GLOW);
  panel(b, r, -.95, .95, y + 1.7, y + 2.6, .01, 0x2f3b42); for (const s of BOTH) panel(b, r, s * 1.05 - .1, s * 1.05 + .1, y + .8, y + 1.4, .012, 0x7c2820); panel(b, r, -.8, .8, y + .6, y + 1.4, .01, shade(hex, .75));
}
{ const push = b.pushTri, A = Math.atan(K), c = Math.cos(A), s = Math.sin(A); let px = 0; const turn = p => { const x = p[0] - px, z = p[2] - zr; return [px + x * c + z * s, p[1], zr - x * s + z * c]; }; b.pushTri = (k, p, q, r, h) => push(k, turn(p), turn(q), turn(r), h); const quad = b.pushQuad; b.pushQuad = (k, p, q, r, t, h) => { b.pushTri(k, p, q, r, h); b.pushTri(k, p, r, t, h); };
  for (const [x, h, t] of [[-3.7, 0xb9bab4, green], [9.5, 0xb5b8b8, red]]) { px = x; coach(x, h, t); } b.pushTri = push; b.pushQuad = quad; }
await finishModel(b, id, { quantum: .002, fine: 1 });
