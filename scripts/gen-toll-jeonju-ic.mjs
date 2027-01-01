// Jeonju toll gate of the Honam Expressway, on the plaza mapped at 35.87791 N,
// 127.05970 E (OpenStreetMap toll booths and a 50 by 22 m canopy). The gate is
// described as having a tiled roof in the manner of a hanok. Plan, lanes and islands
// follow the mapped canopy and carriageways; roof form, columns, heights,
// booths and lettering are estimates. The pivot ground is y = 4.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, column, finishModel, paintedBeam, panel, shade, startModel, tiledRoof, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(63, [.62, .5, .3]), id = 'toll-jeonju-ic', Y = 4;
// Ground across the plaza, metres above the pivot (game terrain, 4 m steps).
const GX = [-32, 4], G = { '-6': [-3.2, -2.8, -2.2, -1.7, -1.2, -.8, -.7, -.6, -.5, -.4, -.2, .1, .2, .4, .3, .3, 0], 0: [-3.1, -2.6, -2.1, -1.6, -1.1, -.7, -.4, -.2, 0, .2, .4, .6, .7, .8, .7, .5, .3], 6: [-2.9, -2.4, -1.9, -1.4, -.9, -.4, -.1, .3, .5, .7, .9, 1.1, 1.2, 1.2, 1.1, 1, .9] };
const row = (r, x) => { const t = Math.min(r.length - 1.001, Math.max(0, (x - GX[0]) / GX[1])), i = Math.floor(t); return r[i] + (r[i + 1] - r[i]) * (t - i); };
const ground = (x, z) => { const a = row(G[0], x), e = row(G[z < 0 ? '-6' : 6], x); return Y + a + (e - a) * Math.min(1.4, Math.abs(z) / 6); };
const conc = 0xa9a69c, steel = 0x7f8689, wood = 0x7a3c2b, dark = 0x34393d, yellow = 0xa08034, blue = 0x27507a;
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
const F = wallFrame('front', 0), B = wallFrame('back', 0);
const isl = [[-14.5, -12.9], [-9.2, -7.6], [-.45, 1.45], [8.55, 10.25]], ends = [-27.4, 27.6], beam = Y + 7.2;
for (const [x0, x1] of isl) { island(x0, x1, 7.6); const c = (x0 + x1) / 2; booth(c, 0); }
for (const e of ends) { for (const z of [-1, 1]) addBox(b, e - .75, e + .75, e < 0 ? .3 : Y - .5, ground(e, z * 5) + .3, z * 6 - 1.3, z * 6 + 1.3, conc); }
// Columns: round red posts on granite, paired front and back.
for (const x of [...isl.map(([a, c]) => (a + c) / 2), ...ends]) for (const z of [-6, 6]) {
  const y = ground(x, z) + .2;
  addPolyFrustum(b, { cx: x, cz: z, y0: x < -20 ? 0 : y - .8, y1: y + .75, r0: .62, r1: .52, sides: 8, hex: HUE.granite });
  column(b, x, z, y + .7, beam + .3, .33, { hex: wood, sides: 8, footH: .12, head: 0x35604f });
  for (const s of BOTH) { addStrut(b, [x, beam - 1.1, z], [x + s * 1.25, beam + .1, z], .1, 0x35604f); }
}
// Frame: painted long beams, cross beams, boarded ceiling with light panels.
const X = 28.6, ceil = beam + 1;
for (const [f, s] of [[F, 1], [B, -1]]) { const g = (u, y, d = 0) => f(u, y, 6 + d);
  paintedBeam(b, g, X, beam + .1, .62, { bays: 8, d: .22, hex: 0x35604f, motif: [0x7c3527, 0xb58d46, 0x2b5663] });
  bar(b, g, -X, X, beam + .72, ceil + .35, -.05, .3, wood);
  addQuad(b, g(-X, beam + .1, -.2), g(X, beam + .1, -.2), g(X, beam + .1, .22), g(-X, beam + .1, .22), 0x35604f);
  const h = (u, y, d = 0) => f(u, y, 5.8 - d); addQuad(b, h(X, beam + .1), h(-X, beam + .1), h(-X, ceil), h(X, ceil), wood);
}
for (const s of BOTH) { const g = wallFrame(s < 0 ? 'left' : 'right', X); bar(b, g, -6.2, 6.2, beam + .1, ceil + .35, -.3, .1, wood); }
addQuad(b, [-X, ceil, -6], [X, ceil, -6], [X, ceil, 6], [-X, ceil, 6], 0x8a7258);
for (let x = -26; x < 27; x += 3.7) addBox(b, x - .11, x + .11, ceil - .22, ceil, -5.8, 5.8, wood, 0, { bottom: true, top: false });
for (const x of [-23.2, -17.4, -11, -4.4, 5.3, 13.5, 19, 23.7]) slab(x - .3, x + .3, ceil - .16, ceil - .1, -3, 3, 0xf0ddb4, GLOW);
// Lane boards: name and arrow over open lanes, a cross over the other direction.
const lanes = [[-23.2, 0], [-17.4, 1], [-11.05, 0], [-4.4, 1], [5.4, 1], [13.5, 0], [19.1, 1], [23.8, 0]];
for (const [f, s] of [[F, 1], [B, -1]]) for (const [x, hi] of lanes) {
  const g = (u, y, d = 0) => f(s * x + u, y, 6.35 + d), open = s * x > 0;
  if (open) bar(b, g, -1.5, .75, beam - .3, beam + .42, 0, .14, hi ? blue : 0x3e5a46); if (open) signText(b, g, hi ? '하이패스' : '일반', -.38, beam - .14, hi ? .4 : .44, { d: .16, bucket: GLOW, gap: .08, w: .12 });
  bar(b, g, .8, 1.5, beam - .3, beam + .42, 0, .14, 0x24282b);
  const c = [1.15, beam + .06], q = (u, y) => g(c[0] + u, c[1] + y, .16), k = .22, t = .05, hex = open ? 0x5fae72 : 0xb8493c;
  if (open) { addQuad(b, q(-t, -.02), q(t, -.02), q(t, k), q(-t, k), hex, GLOW); addTri(b, q(-.2, .02), q(0, -k), q(.2, .02), hex, GLOW); }
  else for (const e of BOTH) { const p = [q(-k - t, -e * k), q(-k + t, -e * k), q(k + t, e * k), q(k - t, e * k)]; addQuad(b, ...(e > 0 ? p : p.reverse()), hex, GLOW); }
}
// Main hipped-gable roof, then the raised middle roof that carries the name.
tiledRoof(b, { X: 30.3, Z: 9.3, eave: Y + 8.45, ridge: Y + 12.1, gx: 25.2, zg: 4.2, lift: .7, sag: .3, pitch: 1.95, seg: 2, rollR: .17, ridgeH: .62, ridgeW: .46, rafters: { step: 2.3, r: .13, inset: 3, flying: false, hex: 0x35604f } });
{
  const x = 8.2, z = 3.9, y0 = Y + 10.1, y1 = Y + 12.75;
  for (const [side, d, h] of [['front', z, x], ['back', z, x], ['left', x, z], ['right', x, z]]) {
    const f = wallFrame(side, d), n = h > 5 ? 7 : 3;
    panel(b, f, -h, h, y0, y1, 0, HUE.plaster); bar(b, f, -h, h, y1 - .5, y1 + .1, 0, .16, 0x35604f);
    for (let i = 0; i <= n; i++) { const u = -h + 2 * h * i / n; bar(b, f, Math.max(-h, u - .17), Math.min(h, u + .17), y0, y1, 0, .2, wood); }
    for (let i = 0; i < n; i++) if (h < 5 || i < 1 || i > 5) { const u = -h + 2 * h * (i + .5) / n, w = h / n - .3; panel(b, f, u - w, u + w, y0 + 1.15, y1 - .55, .02, HUE.paper, GLOW); for (let k = 1; k < 3; k++) panel(b, f, u - w + k * w / 2 - .03, u - w + k * w / 2 + .03, y0 + 1.15, y1 - .55, .035, HUE.woodDark); }
  }
  tiledRoof(b, { X: 10.6, Z: 6, eave: Y + 12.7, ridge: Y + 15, gx: 7.6, zg: 2.7, lift: .55, sag: .3, pitch: 1.5, seg: 2, rollR: .15, ridgeH: .52, ridgeW: .4, rafters: { step: 2.4, r: .11, inset: 2, flying: false, hex: 0x35604f } });
  for (const f of [F, B]) { const g = (u, y, d = 0) => f(u, y - d * .2, z + .45 + d); // name board, leaning forward
    bar(b, g, -3.7, 3.7, y0 + .72, y1 + .02, -.2, .22, 0x2b211a); for (const [a, c, e, h] of [[-3.8, 3.8, y0 + .62, y0 + .76], [-3.8, 3.8, y1 - .06, y1 + .08], [-3.8, -3.62, y0 + .62, y1 + .08], [3.62, 3.8, y0 + .62, y1 + .08]]) bar(b, g, a, c, e, h, .1, .32, 0x7c3527);
    signText(b, g, '전주', 0, y0 + .98, 1.4, { d: .25, bucket: GLOW, gap: .7, w: .13, hex: 0xf0e8d2 }); }
}
await finishModel(b, id, { fine: 1, quantum: .001 });
