// Suncheon toll gate of the Honam Expressway, across both ramps of the
// interchange at 34.98414 N, 127.51800 E, where OpenStreetMap has a 74.5 by
// 18.5 m canopy square to the road. Plan and the two ramp lanes follow the map;
// the five shallow vaults, columns, islands between the ramps, booths, colours,
// lettering and heights are estimates. The pivot ground is y = 6.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(61, [.62, .56, .42]), id = 'toll-suncheon-ic', Y = 6;
// Ground across the plaza, metres above the pivot (game terrain, 5 m steps).
const GX = [-40, 5], G = { '-6': [-5.5, -4.7, -3.8, -2.9, -2, -1.2, -.6, -.3, -.1, 0, 0, 0, -.1, -.3, -.7, -1.1, -1.6], 0: [-5.3, -4.5, -3.7, -2.7, -1.8, -1, -.4, -.1, 0, 0, 0, -.1, -.2, -.4, -.8, -1.3, -1.7], 6: [-5.3, -4.4, -3.6, -2.6, -1.7, -1, -.4, -.1, 0, -.1, -.2, -.3, -.5, -.7, -1.1, -1.5, -2] };
const row = (r, x) => { const t = Math.min(r.length - 1.001, Math.max(0, (x - GX[0]) / GX[1])), i = Math.floor(t); return r[i] + (r[i + 1] - r[i]) * (t - i); };
const ground = (x, z) => { const a = row(G[0], x), e = row(G[z < 0 ? '-6' : 6], x); return Y + a + (e - a) * Math.min(1.4, Math.abs(z) / 6); };
const conc = 0xa9a69c, steel = 0x868d91, dark = 0x34393d, yellow = 0xa08034, blue = 0x27507a, wood = 0x4f6656, white = 0xbab9b0, green = 0x4c6e53;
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
const F = wallFrame('front', 0), B = wallFrame('back', 0), ZR = 9.2, SPLIT = 5, NB = 5, BAY = 14.9, X = NB * BAY / 2, S = Y + 5.75, RISE = 1.75;
const under = () => S + .35;
const isl = [-22.35, -7.45, -2.5, 2.5, 7.45, 12.4, 17.4, 22.3, 31.2];
for (const c of isl) island(c - .72, c + .72, 7.2);
// Fare post before the cabin and a raised red and white arm behind it.
function gate(c, s) {
  const y = ground(c, -s * 3) + .2, z = -s * 3, w = ground(c, s * 2.6) + .2, x = c + .45;
  addBox(b, c + .2, c + .7, y, y + 1.05, z - .2, z + .2, 0xb5792f); for (let k = 0; k < 4; k++) addBox(b, x - .05, x + .05, y + 1 + k * .72, y + 1 + (k + 1) * .72, z - .06, z + .06, k % 2 ? 0x9b3a30 : 0xc4c2ba);
  addBox(b, c - .22, c + .22, w, w + 1.5, s * 2.6 - .14, s * 2.6 + .14, wood); panel(b, wallFrame(s > 0 ? 'front' : 'back', 2.6), s * c - .17, s * c + .17, w + 1.05, w + 1.36, .15, 0xd9b25a, GLOW);
}
for (const c of [-2.5, 2.5, 7.45, 12.4, 17.4]) { booth(c, 0); gate(c, c > SPLIT ? 1 : -1); }
// Supports on the bay lines: a raking pair front and back that meets a cross beam.
for (let i = 0; i <= NB; i++) {
  const x = Math.max(-X + .55, Math.min(X - .55, -X + i * BAY));
  for (const z of [-5, 5]) {
    const y = ground(x, z), s = Math.sign(z), low = i === 0 ? 0 : y - .8;
    addPolyFrustum(b, { cx: x, cz: z, y0: low, y1: y + .9, r0: .58, r1: .5, sides: 8, hex: conc });
    addPolyFrustum(b, { cx: x, cz: z, y0: y + .9, y1: S - 1.7, r0: .27, r1: .25, sides: 8, hex: white, capTop: false }); slab(x - .32, x + .32, S - 1.8, S - 1.6, z - .32, z + .32, green);
    for (const e of [2.6 * s, -2.1 * s]) addStrut(b, [x, S - 1.7, z], [x, S + .05, z + e], .14, white);
  }
  slab(x - .22, x + .22, S - .02, S + .42, -ZR + .3, ZR - .3, white);
}
// Five shallow vaults with a deep curved edge, standing seams and tie rods.
const n = 8, arc = t => RISE * Math.sin(t * Math.PI) ** .8;
for (let i = 0; i < NB; i++) {
  const x0 = -X + i * BAY, at = (t, d) => [x0 + BAY * t, S + .3 + arc(t) + d];
  for (let k = 0; k < n; k++) {
    const p = at(k / n, 0), q = at((k + 1) / n, 0), P = at(k / n, .5), Q = at((k + 1) / n, .5), v = (a, z) => [a[0], a[1], z];
    addQuad(b, v(p, -ZR + .3), v(q, -ZR + .3), v(q, ZR - .3), v(p, ZR - .3), shade(0xa19d90, k % 2 ? 1.04 : .95));
    addQuad(b, v(P, ZR), v(Q, ZR), v(Q, -ZR), v(P, -ZR), shade(0x65786a, k % 2 ? 1.04 : .95)); addBox(b, Q[0] - .03, Q[0] + .03, Q[1] - .05, Q[1] + .07, -ZR + .1, ZR - .1, 0x55685b);
    for (const s of BOTH) {
      const u = (a, dy, z) => [a[0], a[1] + dy, s * z];
      for (const [a0, a1, z0, z1, hex] of [[0, .16, ZR - .3, ZR + .08, white], [.16, .62, ZR + .08, ZR + .08, green], [.62, .5, ZR + .08, ZR - .15, green]]) { const w = [u(p, a0, z0), u(q, a0, z0), u(q, a1, z1), u(p, a1, z1)]; addQuad(b, ...(s > 0 ? w : w.reverse()), hex); }
    }
  }
  for (const s of BOTH) { addStrut(b, [x0, S + .35, s * (ZR - .5)], [x0 + BAY, S + .35, s * (ZR - .5)], .09, white);
    for (const t of [.25, .5, .75]) addStrut(b, [x0 + BAY * t, S + .35, s * (ZR - .5)], [x0 + BAY * t, S + .3 + arc(t), s * (ZR - .5)], .045, white);
    const [x, y] = at(.5, -.03); addQuad(b, [x - 1.5, y, s * 3.4 - .24], [x + 1.5, y, s * 3.4 - .24], [x + 1.5, y, s * 3.4 + .24], [x - 1.5, y, s * 3.4 + .24], 0xe6e0cc, GLOW); }
}
// Name on the middle vault, on both sides.
for (const f of [F, B]) { const y = S + .3 + RISE + .5, g = (u, v, d = 0) => f(u, v, ZR - .7 + d);
  signText(b, g, '순천', 0, y + .22, 2.2, { d: .28, bucket: GLOW, gap: .55, w: .135, hex: 0xefece0 });
  panel(b, g, -3.6, 3.6, y, y + 2.62, .04, 0x3e5d47); panel(b, (u, v, d = 0) => g(-u, v, -d), -3.6, 3.6, y, y + 2.62, 0, 0x56665b);
  for (const [a, c] of [[y - .06, y + .06], [y + 2.56, y + 2.68]]) bar(b, g, -3.7, 3.7, a, c, 0, .24, white); for (const u of [-3.65, 3.65]) bar(b, g, u - .06, u + .06, y - .5, y + 2.68, 0, .24, white);
  for (const u of [-3.2, 0, 3.2]) addStrut(b, f(u, y + 2.3, ZR - .75), f(u, y - .1, ZR - 2.4), .055, steel); }
const lanes = [[-12.6, 1], [-4.95, 0], [0, 0], [9.9, 0], [14.9, 0], [26.4, 1]];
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
