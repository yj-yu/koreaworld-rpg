// Dong-Gwangju toll gate on the main line of the Honam Expressway, on the
// plaza mapped at 35.20779 N, 126.93925 E (OpenStreetMap: a 108 by 17.5 m
// canopy across five carriageways). Plan and lanes follow the map. The game
// terrain rises 13 m from one end to the other, so the canopy is raked with it
// to keep clear height over every lane; form, columns, booths, lettering and
// heights are estimates. The pivot ground is y = 4.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(62, [.62, .56, .42]), id = 'toll-gwangju-dong', Y = 4;
// Ground across the plaza, metres above the pivot (game terrain, 7 m steps).
const GX = [-56, 7], G = { '-6': [-2.9, -2.4, -2.1, -2.1, -2, -1.5, -.9, -.2, .5, 1.3, 2.2, 3.4, 4.8, 6.2, 7.7, 9.3, 11.2], 0: [-2.6, -2.3, -2, -2.1, -2.1, -1.6, -1, -.5, 0, .7, 1.7, 2.8, 4.1, 5.5, 7, 8.8, 10.6], 6: [-2.3, -2.1, -2, -2.1, -2.1, -1.7, -1.2, -.9, -.5, .1, 1, 2, 3.3, 4.8, 6.5, 8.4, 10.2] };
const row = (r, x) => { const t = Math.min(r.length - 1.001, Math.max(0, (x - GX[0]) / GX[1])), i = Math.floor(t); return r[i] + (r[i + 1] - r[i]) * (t - i); };
const ground = (x, z) => { const a = row(G[0], x), e = row(G[z < 0 ? '-6' : 6], x); return Y + a + (e - a) * Math.min(1.4, Math.abs(z) / 6); };
const conc = 0xa9a69c, steel = 0x868d91, dark = 0x34393d, yellow = 0xa08034, blue = 0x27507a, wood = 0x59666c, white = 0xb9bcba;
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });
// Raised kerb that follows the fall of the road, with a pointed striped nose.
function island(x0, x1, L) {
  const n = 3, c = (x0 + x1) / 2, H = .22;
  for (let i = 0; i < n; i++) {
    const z0 = -L + 2 * L * i / n, z1 = z0 + 2 * L / n, a = ground(c, z0), e = ground(c, z1), q = (x, y, z) => [x, y, z];
    addQuad(b, q(x0, e + H, z1), q(x1, e + H, z1), q(x1, a + H, z0), q(x0, a + H, z0), shade(conc, .96 + i % 2 * .06));
    for (const s of BOTH) { const x = s < 0 ? x0 : x1, p = [q(x, e - .5, z1), q(x, a - .5, z0), q(x, a + H, z0), q(x, e + H, z1)]; addQuad(b, ...(s > 0 ? p : p.reverse()), i % 2 ? yellow : dark); }
  }
  for (const s of BOTH) { const z = s * L, y = ground(c, z) + H, t = [c, y, z + s * 1.6], l = v => [v[0], v[1] - .72, v[2]], A = [x0, y, z], B = [x1, y, z];
    addTri(b, ...(s > 0 ? [A, B, t] : [B, A, t]), yellow);
    for (const [p, q] of s > 0 ? [[A, t], [t, B]] : [[t, A], [B, t]]) addQuad(b, l(p), l(q), q, p, yellow);
    // impact drum and warning lamp
    addPolyFrustum(b, { cx: c, cz: z - s * .7, y0: y, y1: y + 1, r0: .42, r1: .42, sides: 8, hex: yellow }); addPolyFrustum(b, { cx: c, cz: z - s * .7, y0: y + .4, y1: y + .62, r0: .43, r1: .43, sides: 8, hex: dark, capTop: false });
    slab(c - .12, c + .12, y + 1, y + 1.2, z - s * .7 - .12, z - s * .7 + .12, 0xe0a040, GLOW); }
}
// Collector's cabin: kick panel, glass on four sides, sliding hatch, cooler.
function booth(cx, cz) {
  const y = ground(cx, cz) + .22, w = .66, l = 1.25;
  addBox(b, cx - w, cx + w, y - .2, y + .95, cz - l, cz + l, 0xb9b7ac); slab(cx - w - .16, cx + w + .16, y + 2.45, y + 2.68, cz - l - .25, cz + l + .25, wood); addBox(b, cx - .35, cx + .35, y + 2.68, y + 3, cz - .4, cz + .4, 0x9a9d99);
  for (const [side, d, h] of [['front', l, w], ['back', l, w], ['left', w, l], ['right', w, l]]) {
    const f = wallFrame(side, d, cx, cz);
    panel(b, f, -h, h, y + .95, y + 2.45, -.02, 0x8b9a98, GLOW);
    for (const u of h > 1 ? [-h, -.05, h - .1] : [-h, h - .1]) panel(b, f, u, u + .1, y + .95, y + 2.45, .012, dark);
    panel(b, f, -h, h, y + .68, y + .78, .01, blue);
    if (h > 1) bar(b, f, -.95, -.15, y + .92, y + .98, 0, .22, steel);
  }
}
const F = wallFrame('front', 0), B = wallFrame('back', 0), X = 54.2, ZR = 8.7, SPLIT = 3;
// Underside of the canopy: smoothed ground plus the clear height.
const under = x => { let s = 0; for (let k = -2; k <= 2; k++) s += row(G['-6'], x + k * 5); return Y + s / 5 + 6.4; };
const top = x => under(x) + 1.15 + .5 * Math.sin((x + X) / (2 * X) * Math.PI);

const isl = [-34.8, -28.6, -2, 3.4, 8.8, 22.6, 27.2, 31.8, 42.2], legs = [-52.6, -34.8, -28.6, -2, 8.8, 22.6, 31.8, 42.2, 52.6];
for (const c of isl) island(c - .85, c + .85, 7.4);
// Fare post before the cabin and a raised red and white arm behind it.
function gate(c, s) {
  const y = ground(c, -s * 3) + .2, z = -s * 3, w = ground(c, s * 2.6) + .2, x = c + .45;
  addBox(b, c + .2, c + .7, y, y + 1.05, z - .2, z + .2, 0xb5792f); for (let k = 0; k < 4; k++) addBox(b, x - .05, x + .05, y + 1 + k * .72, y + 1 + (k + 1) * .72, z - .06, z + .06, k % 2 ? 0x9b3a30 : 0xc4c2ba);
  addBox(b, c - .22, c + .22, w, w + 1.5, s * 2.6 - .14, s * 2.6 + .14, wood); panel(b, wallFrame(s > 0 ? 'front' : 'back', 2.6), s * c - .17, s * c + .17, w + 1.05, w + 1.36, .15, 0xd9b25a, GLOW);
}
for (const c of [-34.8, -2, 3.4, 8.8, 27.2, 31.8]) { booth(c, 0); gate(c, c > SPLIT ? 1 : -1); }
// Steel columns: tapered box legs in pairs, forked under the roof.
for (const x of legs) for (const z of [-5.2, 5.2]) {
  const y = ground(x, z), u = under(x), s = Math.sign(z);
  addPolyFrustum(b, { cx: x, cz: z, y0: x < -50 ? 0 : y - .8, y1: y + .95, r0: .62, r1: .56, sides: 8, hex: conc });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + .95, y1: u - 1.9, r0: .32, r1: .27, sides: 8, hex: white, capTop: false });
  for (const [dx, dz] of [[-2.2, 0], [2.2, 0], [0, s * 2.4], [0, -s * 2.4]]) addStrut(b, [x, u - 2, z], [x + dx, under(x + dx) + .05, z + dz], .11, white);
  slab(x - .3, x + .3, u - 2.05, u - 1.85, z - .3, z + .3, steel);
}
// Canopy: raked roof with a deep rounded front edge, ribs and soffit strips.
const N = 24, W = 2 * X / N, bar3 = [[ZR, .16], [ZR + .3, .55], [ZR, 1]];
for (let i = 0; i < N; i++) {
  const p = -X + i * W, q = p + W, a = [under(p), top(p)], e = [under(q), top(q)], y = (v, t) => v[0] + (v[1] - v[0]) * t;
  addQuad(b, [p, a[0], -ZR + .5], [q, e[0], -ZR + .5], [q, e[0], ZR - .5], [p, a[0], ZR - .5], shade(0x9ea3a3, i % 2 ? 1.04 : .94));
  addQuad(b, [p, a[1], ZR], [q, e[1], ZR], [q, e[1] + .25, 0], [p, a[1] + .25, 0], shade(0x8c9193, i % 2 ? 1.03 : .95)); addQuad(b, [p, a[1] + .25, 0], [q, e[1] + .25, 0], [q, e[1], -ZR], [p, a[1], -ZR], shade(0x8c9193, i % 2 ? 1.03 : .95));
  addStrut(b, [q, e[1] + .02, ZR - .1], [q, e[1] + .27, 0], .05, 0x757b7e); addStrut(b, [q, e[1] + .27, 0], [q, e[1] + .02, -ZR + .1], .05, 0x757b7e);
  for (const s of BOTH) {
    const prof = [[ZR - .5, 0, steel], [ZR + .02, .14, white], [ZR + .22, .5, white], [ZR + .02, .82, 0x3a5a72], [ZR, 1, 0x3a5a72]];
    for (let k = 0; k < 4; k++) { const [z0, t0] = prof[k], [z1, t1, hex] = prof[k + 1], v = [[p, y(a, t0), s * z0], [q, y(e, t0), s * z0], [q, y(e, t1), s * z1], [p, y(a, t1), s * z1]]; addQuad(b, ...(s > 0 ? v : v.reverse()), hex); }
    bar(b, s > 0 ? F : B, s * (p + W * .5) - .02, s * (p + W * .5) + .02, y(a, .3) * .5 + y(e, .3) * .5, y(a, .5) * .5 + y(e, .5) * .5, ZR + .15, ZR + .24, steel);
    const l = [[p + .4, a[0] - .02, s * 4 - .22], [q - .4, e[0] - .02, s * 4 - .22], [q - .4, e[0] - .02, s * 4 + .22], [p + .4, a[0] - .02, s * 4 + .22]]; if (i % 2) addQuad(b, ...l, 0xe6e0cc, GLOW);
    addStrut(b, [p, a[0] - .12, s * 5.2], [q, e[0] - .12, s * 5.2], .16, steel);
  }
  if (i % 2) addStrut(b, [q, e[0] - .1, -ZR + .6], [q, e[0] - .1, ZR - .6], .1, steel);
}
for (const s of BOTH) { const x = s * X, u = under(x), t = top(x), v = [[x, u, s * (ZR - .5)], [x, u, -s * (ZR - .5)], [x, t, -s * ZR], [x, t + .25, 0], [x, t, s * ZR]]; addQuad(b, v[0], v[1], v[2], v[4], white); addTri(b, v[4], v[2], v[3], white); }
// Name over the middle of the plaza, on a frame above both edges.
for (const [f, s] of [[F, 1], [B, -1]]) { const c = s * 3.4, y = top(6.4) + .35, g = (u, v, d = 0) => f(c + u, v, ZR - .9 + d);
  signText(b, g, '동광주', 0, y + .25, 2.1, { d: .3, bucket: GLOW, gap: .34, w: .13, hex: 0xefece2 });
  bar(b, g, -4.6, 4.6, y - .02, y + .1, 0, .25, steel); bar(b, g, -4.6, 4.6, y + 2.44, y + 2.54, 0, .2, steel);
  panel(b, g, -4.5, 4.5, y + .1, y + 2.44, .06, 0x2f5272); panel(b, (u, v, d = 0) => g(-u, v, -d), -4.5, 4.5, y + .1, y + 2.44, 0, 0x4b5860);
  for (const u of [-4.4, -1.5, 1.5, 4.4]) { addStrut(b, f(c + u, top(s * (c + u)) - .1, ZR - .95), f(c + u, y + 2.5, ZR - .95), .06, steel); addStrut(b, f(c + u, top(s * (c + u)), ZR - 2.6), f(c + u, y + 1.9, ZR - 1), .05, steel); } }
const lanes = [[-41.5, 1], [-31.7, 0], [-21.8, 1], [-10.4, 1], [.7, 0], [6.1, 0], [15.7, 1], [24.9, 0], [29.5, 0], [37, 1]];
// Lane boards: name and arrow over open lanes, a cross over the other direction.
for (const [f, s] of [[F, 1], [B, -1]]) for (const [x, hi] of lanes) {
  const y = under(x) - .55, g = (u, v, d = 0) => f(s * x + u, y + v, ZR - .55 + d), open = s * x > SPLIT * s;
  for (const u of open ? [-1.3, 1.3] : [1.15]) bar(b, g, u - .05, u + .05, .3, .8, .02, .1, steel);
  if (open) { bar(b, g, -1.5, .75, -.4, .4, 0, .14, hi ? blue : 0x3e5a46); signText(b, g, hi ? '하이패스' : '일반', -.38, -.21, hi ? .42 : .46, { d: .16, bucket: GLOW, gap: .1, w: .12 }); }
  bar(b, g, .8, 1.5, -.4, .4, 0, .14, 0x24282b);
  const q = (u, v) => g(1.15 + u, v, .16), k = .23, t = .05, hex = open ? 0x5fae72 : 0xb8493c;
  if (open) { addQuad(b, q(-t, -.02), q(t, -.02), q(t, k), q(-t, k), hex, GLOW); addTri(b, q(-.2, .02), q(0, -k), q(.2, .02), hex, GLOW); }
  else for (const e of BOTH) { const p = [q(-k - t, -e * k), q(-k + t, -e * k), q(k + t, e * k), q(k - t, e * k)]; addQuad(b, ...(e > 0 ? p : p.reverse()), hex, GLOW); }
}
await finishModel(b, id, { fine: 1, quantum: .002 });
