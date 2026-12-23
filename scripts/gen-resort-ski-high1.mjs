// Valley ski house at the foot of the runs, on its mapped plan: a broad timber and stone lodge with glazed gables and a
// raised prow facing the slope. Evidence and estimates: contributions/assets/resort-ski-high1.json. Model +Z faces the slope.
import { mix, range, Site } from './gen-taebaek-kit.mjs';

const s = new Site('resort-ski-high1', { seed: 1340, emissive: [.88, .64, .36] });
const C = { stone: '#8c8272', stone2: '#6f675b', plaster: '#e0d3b4', timber: '#5d3526', timber2: '#6e4130', glass: '#22333b', glass2: '#44606a', roof: '#5e4238', roof2: '#694c41', seam: '#7b5d50', soffit: '#8a5d3c', frame: '#4a3425', deck: '#7a5b41', steel: '#a7acad', dark: '#2a2826', conc: '#a19a8d' };
const F = 3, X0 = -50.3, X1 = 28.7, ZB = -28.3, ZF = 20.6, E1 = F + 6.6;
// Coursed rubble between x0 and x1 in a frame facing +z.
function rubble(x0, x1, y0, y1, z = 0, block = 2.8) { s.masonry(x0, x1, y0, y1, z, { course: .85, block, color: C.stone, vary: .22, proud: .06 }); }
function glazing(x0, x1, y0, y1, n, { light = .3, rows = 2, z = 0 } = {}) {
  s.face([[x0, y0, z + .04], [x1, y0, z + .04], [x1, y1, z + .04], [x0, y1, z + .04]], C.frame);
  for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) { const a = x0 + (x1 - x0) * i / n + .07, b = x0 + (x1 - x0) * (i + 1) / n - .07, p = y0 + (y1 - y0) * j / rows + .06, q = y0 + (y1 - y0) * (j + 1) / rows - .06, g = s.rng() < light; s.face([[a, p, z + .09], [b, p, z + .09], [b, q, z + .09], [a, q, z + .09]], g ? '#efcd94' : mix(C.glass, C.glass2, s.rng()), { glow: g, shade: [.85, .85, 1.15, 1.15] }); }
  s.box((x0 + x1) / 2, y0 - .16, z + .12, x1 - x0 + .3, y0, .28, C.timber2); s.box((x0 + x1) / 2, y1, z + .1, x1 - x0 + .3, y1 + .16, .24, C.timber2, { bottom: true });
}
// Seamed metal slope between four corners given as eave left, eave right, ridge right, ridge left.
function sheet(a, b, c, d, n, thick = .4, split = 1) {
  const L = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
  for (let i = 0; i < n; i++) { const f = [L(a, b, i / n), L(a, b, (i + 1) / n), L(d, c, (i + 1) / n), L(d, c, i / n)]; s.face(f, i % 2 ? C.roof : C.roof2, { vary: .05, shade: [.88, .88, 1.08, 1.08] }); if (i) s.bar(f[0].map((v, k) => v + (k === 1 ? .04 : 0)), f[3].map((v, k) => v + (k === 1 ? .04 : 0)), .06, .1, C.seam, { open: false }); }
  const lo = p => [p[0], p[1] - thick, p[2]]; range(split, i => { const u = i / split, v = (i + 1) / split; s.face([lo(L(a, b, u)), lo(L(d, c, u)), lo(L(d, c, v)), lo(L(a, b, v))], C.soffit, { shade: [.7, .5, .5, .7] }); }); s.face([lo(a), lo(b), b, a], C.timber, { shade: [.8, .8, 1, 1] }); s.face([lo(b), lo(c), c, b], C.timber); s.face([lo(d), lo(a), a, d], C.timber);
}
const mid = (ZB + ZF) / 2, crest = F + 13.2, o = 2.2;
// Walls. Arrival side stands three storeys above the lower yard.
s.at(0, 0, ZB, Math.PI, () => {
  s.face([[-X1, -12, 0], [-X0, -12, 0], [-X0, E1, 0], [-X1, E1, 0]], C.plaster); rubble(-X1, -X0, -8.6, F - .2);
  s.box((-X0 - X1) / 2, F - .25, .12, X1 - X0, F + .15, .4, C.timber, { bottom: true });
  for (const [a, b] of [[-27, -14], [16, 29], [33, 48]]) glazing(a, b, -4.6, -1.2, Math.round((b - a) / 1.9), { rows: 2, light: .2 });
  glazing(-27, -14, F + 1.2, F + 5, 7); glazing(16, 48, F + 1.2, F + 5, 17); 
  range(12, i => s.box(-X1 + .5 + i * 7.1, -8.6, .22, .9, E1, .7, i % 11 ? C.stone2 : C.stone, { lo: .7, vary: .08 }));
  // Porte cochere and entrance hall.
  s.at(1.6, 0, 0, 0, () => { glazing(-11, 11, -6.9, F + 4.8, 12, { rows: 5, light: .45, z: .1 }); s.box(0, -8, 6, 27, -7, 12.4, C.conc, { lo: .7 }); s.box(0, -2.6, 6, 26, -1.9, 12, C.timber, { bottom: true }); sheet([-14, -1.7, 12.9], [14, -1.7, 12.9], [14, 0, 0], [-14, 0, 0], 26, .3); for (const x of [-12, -4, 4, 12]) { s.box(x, -7.2, 11, 1.5, -5.3, 1.5, C.stone, { lo: .7, vary: .1 }); s.box(x, -5.3, 11, .55, -2.6, .55, C.timber2); for (const k of [-1, 1]) s.bar([x, -4.4, 11], [x + k * 1.8, -2.7, 11], .3, .3, C.timber2); } for (const x of [-8, 0, 8]) s.box(x, -2.72, 6, 1.1, -2.6, 1.1, '#ffe2ae', { glow: true, bottom: true }); });
});
for (const k of [1, -1]) s.at(k > 0 ? X1 : X0, 0, mid, k * Math.PI / 2, () => {
  const h = (ZF - ZB) / 2, top = z => E1 + (crest - E1) * (1 - Math.abs(z) / h) - .5;
  s.face([[-h, -12, 0], [h, -12, 0], [h, E1, 0], [0, crest - .5, 0], [-h, E1, 0]], C.plaster); s.masonry(-h, h, k > 0 ? -7 : -3, F - .2, 0, { course: .85, block: 2.8, color: C.stone, vary: .22, proud: .06 });
  s.box(0, F - .25, .1, h * 2, F + .15, .4, C.timber); s.box(0, E1 - .4, .1, h * 2, E1, .34, C.timber, { bottom: true });
  for (let i = -5; i <= 5; i++) { const x = i * h / 5.6; s.box(x, F + .15, .1, .36, top(x), .3, C.timber2, { top: false }); }
  for (const x of [-15.4, -6.6, 2.2, 11]) glazing(x, x + 4.2, F + 1.3, F + 4.6, 3); glazing(-3.9, 3.9, E1 + .5, E1 + 3.6, 5, { light: .5 });
  for (const m of [-1, 1]) s.bar([m * h * .7, E1, .12], [m * 1.5, crest - 2.2, .12], .34, .3, C.timber2);
});
s.at(0, 0, ZF, 0, () => {
  s.face([[X0, -4, 0], [X1, -4, 0], [X1, E1, 0], [X0, E1, 0]], C.plaster); rubble(-30, X1, F - 1.4, F + 1, 0, 1.6);
  for (const x of [-29.6, -13, -5.4, 11.2, 13.4, 28.4]) { s.box(x, F - 2, .3, 1.1, E1, .9, C.stone2, { lo: .75, vary: .08 }); }
  glazing(14.6, 27.4, F + .1, F + 5, 7, { light: .4 });
});
// Main roof, split round the crossing gables only by overlap.
sheet([X0 - 1.6, E1 - .6, ZF + o], [X1 + 1.6, E1 - .6, ZF + o], [X1 + 1.6, crest, mid], [X0 - 1.6, crest, mid], 62);
sheet([X1 + 1.6, E1 - .6, ZB - o], [X0 - 1.6, E1 - .6, ZB - o], [X0 - 1.6, crest, mid], [X1 + 1.6, crest, mid], 62);
s.bar([X0 - 1.7, crest + .12, mid], [X1 + 1.7, crest + .12, mid], .8, .24, C.seam, { ends: true });
// Timber framed glass gables toward the slope.
function gable(cx, half, zf, eave, peak, depth) {
  s.at(cx, 0, zf, 0, () => {
    const Y = x => eave + (peak - eave) * (1 - Math.abs(x) / half);
    s.face([[-half, F - 2, 0], [half, F - 2, 0], [half, eave, 0], [0, peak, 0], [-half, eave, 0]], C.frame);
    for (const k of [-1, 1]) s.at(k * half, 0, -depth / 2, k * Math.PI / 2, () => s.face([[-depth / 2, F - 2, 0], [depth / 2, F - 2, 0], [depth / 2, eave, 0], [-depth / 2, eave, 0]], C.plaster));
    const n = 8, w = (half * 2 - 1.2) / n, lev = [F + .12, F + 2.7, F + 5.1, F + 7.3, F + 9.4, F + 11.4];
    for (let i = 0; i < n; i++) { const a = -half + .6 + i * w + .08, b = a + w - .16; for (let j = 0; j < 5; j++) { const p = lev[j] + .07, q = lev[j + 1] - .07, ta = Math.min(q, Y(a) - .75), tb = Math.min(q, Y(b) - .75); if (Math.max(ta, tb) - p < .3) continue; const g = s.rng() < (j ? .3 : .55), f = [[a, p, .08], [b, p, .08]]; if (tb > p) f.push([b, tb, .08]); if (Math.abs(ta - tb) > .01 && ta === q !== (tb === q)) { const x = half * (1 - (q + .75 - eave) / (peak - eave)) * Math.sign(a + b); if (x > a && x < b) f.push([x, q, .08]); } if (ta > p) f.push([a, ta, .08]); s.face(f, g ? '#efcd94' : mix(C.glass, C.glass2, s.rng()), { glow: g }); } }
    for (const y of lev.slice(1, 4)) { const h = Math.min(half - .3, half * (1 - (y + .5 - eave) / (peak - eave))); if (h > 1) s.box(0, y - .12, .14, h * 2, y + .12, .3, C.timber2, { bottom: true }); }
    for (const x of [-half + .3, half - .3]) s.box(x, F - 2, .16, .62, Y(x) - .3, .5, C.timber2); s.box(0, lev[3], .16, .44, peak - .5, .4, C.timber2);
    // Outrigger truss under the verge.
    const v = 2.6; for (const k of [-1, 1]) { s.bar([k * (half + 1.2), Y(half + 1.2) - .3, v], [0, peak - .1, v], .4, .55, C.timber2, { ends: true }); s.bar([k * half * .55, Y(half * .55) - .4, v], [0, Y(half * .55) + .1, v], .26, .3, C.timber2); s.bar([k * (half - .2), F + 3.2, .3], [k * (half + .3), Y(half) - .6, v], .3, .3, C.timber2, { ends: true }); }
    s.bar([0, Y(half * .55) - .2, v], [0, peak - .3, v], .3, .3, C.timber2); s.box(0, Y(half * .55) - .1, v, half * 1.1, Y(half * .55) + .2, .3, C.timber2, { bottom: true });
    const e = half + 1.8, ye = eave - (peak - eave) * 1.8 / half, z0 = v + .5, z1 = -depth; sheet([e, ye, z0], [e, ye, z1], [0, peak, z1], [0, peak, z0], 15, .32); sheet([-e, ye, z1], [-e, ye, z0], [0, peak, z0], [0, peak, z1], 15, .32); s.bar([0, peak + .1, z0], [0, peak + .1, z1], .6, .2, C.seam, { ends: true });
    // Doors at terrace level.
    for (const x of [-1.6, 0, 1.6]) { s.box(x - .8, F + .1, .16, .08, F + 2.6, .1, C.steel, { top: false }); s.box(x, F + 1, .18, 1.1, F + 1.07, .08, C.steel); }
  });
}
gable(3, 8.2, ZF + 2.4, F + 6.4, F + 13.4, 17);
// Broad glazed bay beside it, its roof sweeping up to a raised prow over the slope side.
{ const a = -28.4, b = -6, zf = ZF + 3.2, top = x => F + 14.2 + (x - a) / (b - a) * -4.6;
  s.at(0, 0, zf, 0, () => {
    s.face([[a, F - 2, 0], [b, F - 2, 0], [b, top(b), 0], [a, top(a), 0]], C.timber, { vary: .04 }); glazing(a + 1.2, b - 1.2, F + .1, F + 8.6, 9, { rows: 4, light: .35 });
    for (const x of [a + .3, a + 7.6, a + 14.8, b - .3]) s.box(x, F - 2, .3, .7, top(x) - .2, .7, C.timber2); s.bar([a, F + 9.2, .3], [b, F + 9.2, .3], .5, .6, C.timber2);
    for (const x of [a + 1, a + 7.6, a + 14.8, b - 1]) s.bar([x, F + 7.6, .5], [x, top(x) + .3, 3.4], .36, .36, C.timber2);
  });
  for (const k of [-1, 1]) s.at(k > 0 ? b : a, 0, 0, k * Math.PI / 2, () => { const h = top(k > 0 ? b : a), f = [[-zf * k, F - 2], [4 * k, F - 2], [4 * k, crest - 1], [-zf * k, h]].map(([u, y]) => [u, y, 0]); s.face(k > 0 ? f : f.reverse(), C.plaster, { vary: .04 }); });
  sheet([a - 1.8, top(a - 1.8) + 1.1, zf + 4.6], [b + 1.4, top(b + 1.4) + 1.1, zf + 4.6], [b + 1.4, crest - .3, 1], [a - 1.8, crest + .4, 1], 14, .5, 14);
}
// Wing toward the slope with its own end gable.
s.box(-40.6, -6, 28.5, 20.8, F + 1, 16, C.stone, { lo: .55 }); s.at(-51, 0, 28.5, -Math.PI / 2, () => { s.face([[-8, F, 0], [8, F, 0], [8, F + 5.6, 0], [-8, F + 5.6, 0]], C.plaster); glazing(-6.6, 6.6, F + 1.4, F + 4.6, 7); }); s.at(-30.2, 0, 28.5, Math.PI / 2, () => { s.face([[-8, F, 0], [8, F, 0], [8, F + 5.6, 0], [-8, F + 5.6, 0]], C.plaster); glazing(-6.6, 6.6, F + .3, F + 4.6, 7, { light: .5 }); });
gable(-40.6, 10.4, 36.4, F + 5.6, F + 12, 17);
// Terrace: timber boards, stone edge, wide steps, tables, ski racks.
s.box(-.6, -6, 28.7, 58, F - .1, 11.6, C.stone, { lo: .5 }); s.box(-.6, F - .1, 28.7, 58.3, F, 12, C.stone2, { bottom: true }); range(19, i => s.box(-.6, F, 23.3 + i * .6, 57.6, F + .045, .56, C.deck, { vary: .14 }));
range(6, i => s.box(-8.5, -4, 34.9 + i * .4, 17, F - .16 - i * .16, .41, C.conc, { vary: .05 }));
for (const [a, b] of [[-29, -17.3], [.4, 28]]) { const n = Math.round((b - a) / 2); for (let i = 0; i <= n; i++) s.box(a + (b - a) * i / n, F, 34.4, .16, F + 1.05, .16, C.timber2); for (const y of [.42, .72, 1.02]) s.box((a + b) / 2, F + y, 34.4, b - a, F + y + .1, .1, C.timber2, { bottom: true }); }
for (const [x, z] of [[-24, 30.6], [8, 30.4], [19, 31]]) { s.box(x, F + .7, z, 1.9, F + .78, .8, C.timber2, { bottom: true, vary: .1 }); for (const k of [-.7, .7]) { s.box(x, F + .42, z + k, 1.9, F + .48, .3, C.timber2, { bottom: true, vary: .1 }); s.bar([x + k, F, z - .7], [x + k * .8, F + .7, z], .08, .08, C.frame); s.bar([x + k, F, z + .7], [x + k * .8, F + .7, z], .08, .08, C.frame); } }
for (const x of [-13.5, -4.2]) { for (const y of [.5, 1.15]) s.box(x, F + y, 32.6, 4.6, F + y + .1, .12, C.timber2, { bottom: true }); for (const k of [-2.2, 2.2]) { s.bar([x + k, F, 32], [x + k, F + 1.25, 32.6], .1, .1, C.timber2); s.bar([x + k, F, 33.2], [x + k, F + 1.25, 32.6], .1, .1, C.timber2); } range(11, i => { const u = x - 2 + i * .4, col = ['#b23a2e', '#2b5f8f', '#d9b23a', '#e6e3da', '#30343a'][i * 3 % 5]; for (const d of [0, .1]) s.bar([u + d, F, 33.05], [u + d, F + 1.62 + (i % 3) * .06, 32.7], .08, .03, col); }); }
// Stone chimneys and lamp posts.
for (const [x, z] of [[-9, -10], [20, -7]]) { s.box(x, crest - 5, z, 2.4, crest + 2, 1.7, C.stone, { vary: .1 }); s.box(x, crest + 2, z, 2.8, crest + 2.3, 2.1, C.stone2, { bottom: true }); s.box(x, crest + 2.3, z, 1.4, crest + 2.8, .8, C.dark); }
for (const x of [-28, -16.4, -.6, 14, 27.6]) { s.box(x, F, 33.6, .14, F + 3.4, .14, C.frame); s.box(x, F + 3.4, 33.6, .42, F + 3.9, .42, '#ffdda0', { glow: true }); s.box(x, F + 3.9, 33.6, .6, F + 4, .6, C.frame, { bottom: true }); }
await s.save();
