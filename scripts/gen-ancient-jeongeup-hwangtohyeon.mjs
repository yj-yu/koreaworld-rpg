// Hwangtohyeon battlefield (April 1894), Jeongeup: the memorial tower of October
// 1963 on its low hill. Published: a shaft on a base with the words "drive out
// tyranny, save the people" and "protect the nation, comfort the people", an
// inscribed stone to its left and right, and a relief of the peasant army on the
// back of the right one. Size, stonework, terrace and steps are estimated; the
// letters are set in Hangul and the relief is an original simple one.
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, paving, startModel, steps, stoneBase, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(1894), id = 'ancient-jeongeup-hwangtohyeon', T = 4.9, C = -6;   // terrace level, tower centre
const granite = 0xaaa498, pale = 0xb9b4a8, dark = 0x7f7a70, cut = 0x4b4943, bronze = 0x5f5138, slab = 0x3f4143;
// Ground from public elevation tiles, model frame, 10 m grid from (-30, -30); the pivot is y 2.5.
const DEM = [[2.1, 1.9, 1.4, .7, .1, -.2, 0], [1.9, 1.7, 1.1, .4, -.1, -.2, 0], [1.8, 1.5, .8, .2, -.1, -.2, -.2], [1.7, 1.3, .5, 0, -.1, -.3, -.7], [1.6, 1, .3, -.1, -.2, -.3, -1], [1.3, .6, .1, -.4, -.6, -1, -1.5], [1.2, .5, -.2, -.8, -1.4, -1.8, -2]];
const ground = (x, z) => { const p = Math.max(0, Math.min(5.999, (x + 30) / 10)), q = Math.max(0, Math.min(5.999, (z + 30) / 10)), i = p | 0, j = q | 0, u = p - i, v = q - j; return 2.5 + (DEM[j][i] * (1 - u) + DEM[j][i + 1] * u) * (1 - v) + (DEM[j + 1][i] * (1 - u) + DEM[j + 1][i + 1] * u) * v; };

// Terrace with a lower tier, balustrade and a broad flight of steps.
stoneBase(b, -13.5, 13.5, 0, T - 1.1, C - 9.2, C + 10.4, { course: .5, block: 1.3, hex: dark, cap: .16 });
stoneBase(b, -11, 11, T - 1.2, T, C - 7.6, C + 8, { course: .4, block: 1.2, hex: granite, cap: .16 });
paving(b, -10.8, 10.8, C - 7.4, C + 7.8, T + .012, { size: 1.55, hex: 0x9d968a });
paving(b, -13.3, -11.1, C - 9, C + 10.2, T - 1.085, { size: 1.6, hex: 0x958e82 }); paving(b, 11.1, 13.3, C - 9, C + 10.2, T - 1.085, { size: 1.6, hex: 0x958e82 }); paving(b, -11, 11, C + 8.1, C + 10.2, T - 1.085, { size: 1.6, hex: 0x958e82 });
steps(b, { u: 0, w: 7, edge: C + 8.06, y0: T - 1.1, y1: T, n: 6, tread: .34, hex: pale });
{ const e = C + 10.46, g = ground(0, e + 3.5), n = Math.round((T - 1.1 - g) / .165) - 1; steps(b, { u: 0, w: 7, edge: e, y0: g, y1: T - 1.1, n, tread: .36, hex: pale, base: g - .5 });
  const z0 = e + n * .36 + .2, m = 7; for (let i = 0; i < m; i++) { const a = z0 + i * 1.9, c = a + 1.84; for (let k = 0; k < 4; k++) { const x = -3.4 + k * 1.7, y = z => Math.max(ground(x, z), ground(x + 1.66, z)) + .05; addQuad(b, [x, y(c), c], [x + 1.66, y(c), c], [x + 1.66, y(a), a], [x, y(a), a], jitter(b, 0x978f83, .09)); } } }
function rail(x0, z0, x1, z1) {   // granite posts with two round bars
  const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / 2.1);
  for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; addBox(b, x - .14, x + .14, T, T + .95, z - .14, z + .14, jitter(b, pale, .05)); addPolyFrustum(b, { cx: x, cz: z, y0: T + .95, y1: T + 1.2, r0: .2, r1: .05, sides: 4, hex: granite }); }
  for (const y of [.42, .78]) addStrut(b, [x0, T + y, z0], [x1, T + y, z1], .07, granite);
}
rail(-10.7, C + 7.7, -3.9, C + 7.7); rail(3.9, C + 7.7, 10.7, C + 7.7); rail(-10.7, C + 7.7, -10.7, C - 7.3); rail(10.7, C + 7.7, 10.7, C - 7.3); rail(-10.7, C - 7.3, 10.7, C - 7.3);

// Base: three tiers, then a pedestal with inscribed panels.
stoneBase(b, -3.9, 3.9, T, T + .45, C - 3.9, C + 3.9, { course: .3, block: 1.3, hex: granite, cap: .14 });
stoneBase(b, -3.1, 3.1, T + .45, T + .9, C - 3.1, C + 3.1, { course: .3, block: 1.2, hex: granite, cap: .14 });
const B = T + .9, H = B + 2.1, top = H + 8.2;
stoneBase(b, -2.15, 2.15, B, H, C - 2.15, C + 2.15, { course: .62, block: 1.45, hex: pale, cap: .3, lip: .14 });
for (const s of ['front', 'back', 'left', 'right']) {
  const f = wallFrame(s, 2.15, 0, C); bar(b, f, -1.5, 1.5, B + .3, H - .5, 0, .07, bronze);
  for (let i = 0; i < 11; i++) for (let k = 0; k < 4; k++) { const u = -1.3 + i * .26, y = B + .42 + k * .3; panel(b, f, u - .012, u + .012, y, y + .13 + b.rng() * .11, .078, 0x9c8558); }
}
// Shaft: tapered granite courses, a sunk band on the front and back, a stepped head.
const half = y => 1.42 - .52 * (y - H) / (top - H);
{
  const n = 11, h = (top - H) / n;
  for (let j = 0; j < n; j++) { const y0 = H + j * h, y1 = y0 + h, a = half(y0), c = half(y1);
    for (const [s, k] of [['front', 1], ['back', 1], ['left', 0], ['right', 0]]) { const f = (u, y, d) => wallFrame(s, half(y), 0, C)(u, y, d), q = (u0, u1, w0, w1, d, hex) => addQuad(b, f(u0, y0 + .012, d), f(u1, y0 + .012, d), f(w1, y1 - .012, d), f(w0, y1 - .012, d), hex);
      addQuad(b, f(-a, y0, -.03), f(a, y0, -.03), f(c, y1, -.03), f(-c, y1, -.03), dark);
      if (k) { q(-a, -.56, -c, -.56, 0, jitter(b, granite, .05)); q(.56, a, .56, c, 0, jitter(b, granite, .05)); q(-.52, .52, -.52, .52, -.02, jitter(b, pale, .035)); }
      else { const m = j % 2 ? .3 : -.3; q(-a, m - .012, -c, m - .012, 0, jitter(b, granite, .06)); q(m + .012, a, m + .012, c, 0, jitter(b, granite, .06)); } } }
  const word = (s, text) => { const f = (u, y, d) => wallFrame(s, half(y), 0, C)(u, y, d); for (let i = 0; i < 4; i++) signText(b, f, text[i], 0, top - 1.95 - i * 1.62, .82, { d: .012, hex: cut }); };
  word('front', '보국안민'); word('back', '제폭구민');
  for (const [r, y0, y1] of [[1.08, top, top + .22], [.82, top + .22, top + .5]]) addBox(b, -r, r, y0, y1, C - r, C + r, pale);
  addPolyFrustum(b, { cx: 0, cz: C, y0: top + .5, y1: top + 1.45, r0: .92, r1: .05, sides: 4, hex: granite });
}

// The two inscribed stones beside the tower.
for (const s of BOTH) {
  const x = s * 6.9, z = C + 1.6, f = wallFrame('front', .26, x, z), r = wallFrame('back', .26, x, z), y = T + .62;
  stoneBase(b, x - 2.1, x + 2.1, T, y, z - .75, z + .75, { course: .3, block: 1.1, hex: granite, cap: .16 });
  addBox(b, x - 1.7, x + 1.7, y, y + 2.5, z - .25, z + .25, pale); addBox(b, x - 1.85, x + 1.85, y + 2.5, y + 2.72, z - .36, z + .36, granite);
  bar(b, f, -1.5, 1.5, y + .2, y + 2.3, 0, .03, slab); bar(b, r, -1.5, 1.5, y + .2, y + 2.3, 0, .03, s > 0 ? 0x6e6350 : slab);
  // Lines of small letters, too small to read.
  const lines = (g, title) => { if (title) signText(b, g, title, 0, y + 1.94, .2, { d: .036, hex: 0xb7b2a2, gap: .2 }); for (let i = 0; i < 15; i++) { let v = y + (title ? 1.8 : 2.15); while (v > y + .45) { const l = .1 + b.rng() * .28; panel(b, g, -1.32 + i * .19 - .016, -1.32 + i * .19 + .016, Math.max(y + .32, v - l), v, .036, 0x8d897d); v -= l + .07; } } };
  lines(f, s < 0 ? '갑오동학혁명기념탑' : '');
  if (s < 0) lines(r, '');
  else for (let i = 0; i < 9; i++) {   // peasant army: hats, coats and bamboo spears in low relief
    const u = -1.25 + i * .31, h = 1.15 + (i % 3) * .16, k = y + .28, w = .15, d = .05 + (i % 2) * .025, c = jitter(b, 0xa8987a, .1);
    addQuad(b, r(u - w * 1.15, k, d), r(u + w * 1.15, k, d), r(u + w * .75, k + h * .74, d + .03), r(u - w * .75, k + h * .74, d + .03), c);
    addQuad(b, r(u - .07, k + h * .74, d + .02), r(u + .07, k + h * .74, d + .02), r(u + .075, k + h * .93, d + .03), r(u - .075, k + h * .93, d + .03), 0xb8a98a);
    addTri(b, r(u - .17, k + h * .9, d + .035), r(u + .17, k + h * .9, d + .035), r(u, k + h * 1.05, d + .045), 0x8f7f60);
    addStrut(b, r(u + .13, k + h * .3, d + .05), r(u + .2, Math.min(y + 2.24, k + h * 1.32), d + .05), .014, 0xc0b18f);
  }
}
// Offering table and censer before the base.
addBox(b, -1.1, 1.1, T, T + .7, C + 4.5, C + 5.3, granite); addBox(b, -1.3, 1.3, T + .7, T + .88, C + 4.35, C + 5.45, pale);
addPolyFrustum(b, { cx: 0, cz: C + 4.9, y0: T + .88, y1: T + 1.12, r0: .16, r1: .24, sides: 8, hex: bronze });
// Lamps, a name stone at the foot of the steps, clipped evergreen shrubs and benches.
for (const s of BOTH) for (const z of [C + 6.6, C - 6.2]) { const x = s * 9.6; addBox(b, x - .3, x + .3, T, T + .2, z - .3, z + .3, granite); addPolyFrustum(b, { cx: x, cz: z, y0: T + .2, y1: T + 1, r0: .13, r1: .12, sides: 8, hex: pale }); addBox(b, x - .24, x + .24, T + 1, T + 1.1, z - .24, z + .24, granite); addBox(b, x - .17, x + .17, T + 1.1, T + 1.42, z - .17, z + .17, 0xe6d3a2, GLOW); addPolyFrustum(b, { cx: x, cz: z, y0: T + 1.42, y1: T + 1.75, r0: .42, r1: .08, sides: 4, hex: granite }); }
{ const x = 6.6, z = 12.6, g = ground(x, z), f = wallFrame('front', .3, x, z); addBox(b, x - 2.1, x + 2.1, g - .6, g + .3, z - .6, z + .6, dark);
  const v = [[-1.75, 0], [1.8, 0], [1.62, 1.15], [.7, 1.42], [-.6, 1.34], [-1.66, 1]], p = (k, d) => [x + v[k][0], g + .28 + v[k][1], z + d]; for (let k = 1; k < 5; k++) { addTri(b, p(0, .3), p(k, .3), p(k + 1, .3), granite); addTri(b, p(0, -.3), p(k + 1, -.3), p(k, -.3), dark); } for (let k = 1; k < 6; k++) { const n = (k + 1) % 6; addQuad(b, p(k, .3), p(k, -.3), p(n, -.3), p(n, .3), jitter(b, granite, .1)); }
  signText(b, f, '황토현전적', 0, g + .68, .46, { d: .014, hex: cut, gap: .18 }); }
for (const [x, z] of [[-12.3, 3.2], [-12.3, -1], [-12.3, -5.2], [-12.3, -9.4], [12.3, 3.2], [12.3, -1], [12.3, -5.2], [12.3, -9.4], [-8.4, 3.35], [-5.6, 3.35], [8.4, 3.35], [5.6, 3.35]]) addBlob(b, { x, y: T - .74, z, rx: .78, ry: .56, rz: .78, hex: 0x4c5740, jit: .08, seed: Math.round(z * 10 + 200) + (x > 0 ? 7 : 0) });
for (const s of BOTH) { const x = s * 7, z = C - 5.4; addBox(b, x - 1, x + 1, T + .38, T + .5, z - .25, z + .25, pale); for (const k of BOTH) addBox(b, x + k * .7 - .12, x + k * .7 + .12, T, T + .38, z - .2, z + .2, dark); }
await finishModel(b, id, { quantum: .001 });
