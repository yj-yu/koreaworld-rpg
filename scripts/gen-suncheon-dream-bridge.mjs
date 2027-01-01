// Container bridge over Dongcheon in Suncheon Bay National Garden. Published
// figures: 175 m long, 7.29 m wide, 30 reused shipping containers in two rows
// with a walkway between them, walls covered in small square tiles. The tile
// pattern here is original and plain; the real artwork is not reproduced.
// Pier spacing, deck height, end ramps and openings are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, handrail, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(175, [.5, .42, .3]), id = 'suncheon-dream-bridge';
const L = 87.5, V = 3.645, G = 1.5, D = 4.9, T = D + 2.75, N = 15, M = 2 * L / N, C = 2.42;   // half length, half width, ground, deck, roof, modules, module length, container width
const paint = [0xa9573f, 0xc09a55, 0x5f8a7c, 0x4d6f8c, 0xb7b2a4, 0x7f8f5c, 0x8c6a78];
const tone = [0xc4bba6, 0xa98f68, 0x5f8078, 0x546f86, 0xa8694c, 0x87834f, 0x74626f];
const steel = 0x6f757a, dark = 0x3c4247;
// Deck: two steel girders with stiffeners, cross beams and a boarded floor.
addBox(b, -L, L, D - .16, D, -V, V, 0x6b6a66, 0, { bottom: true });
for (const s of BOTH) {
  const f = wallFrame(s > 0 ? 'front' : 'back', V - .1);
  addBox(b, -L, L, D - .82, D - .16, s * (V - .35) - .13, s * (V - .35) + .13, steel, 0, { bottom: true });
  bar(b, f, -L, L, D - .2, D + .06, 0, .16, dark);
  for (let i = 0; i <= 60; i++) { const u = -L + i * 2 * L / 60; bar(b, f, u - .04, u + .04, D - .8, D - .2, -.13, .04, steel); }
}
for (let i = 1; i < 44; i++) addBox(b, -L + i * 2 * L / 44 - .08, -L + i * 2 * L / 44 + .08, D - .6, D - .16, -V + .4, V - .4, dark, 0, { bottom: true });
// Round-ended concrete piers with hammerheads.
for (let i = 0; i < 6; i++) {
  const x = (i - 2.5) * 29.2;
  for (const s of BOTH) addPolyFrustum(b, { cx: x, cz: s * 1.9, y0: 0, y1: D - 1.5, r0: .72, r1: .66, sides: 12, hex: jitter(b, 0xa5a29a, .04) });
  addBox(b, x - .85, x + .85, D - 1.55, D - .82, -V + .1, V - .1, 0xaca9a1, 0, { bottom: true });
  addBox(b, x - 1.3, x + 1.3, 0, G + .3, -3.1, 3.1, 0x918e86);
}
// One square of the pattern: a plain tile and, on some, a diamond or a bar.
function tile(f, u, y, w, d, hex, motif, second) {
  panel(b, f, u + .015, u + w - .015, y + .015, y + w - .015, d, hex);
  const c = u + w / 2, m = y + w / 2, r = w * .33;
  if (motif === 1) addQuad(b, f(c, m - r, d + .02), f(c + r, m, d + .02), f(c, m + r, d + .02), f(c - r, m, d + .02), second);
  if (motif === 2) panel(b, f, c - r, c + r, m - r * .45, m + r * .45, d + .02, second);
}
for (let i = 0; i < N; i++) for (const s of BOTH) {
  const x0 = -L + i * M, k0 = i * 3 + (s > 0 ? 0 : 4), shell = paint[k0 % 7];
  const out = wallFrame(s > 0 ? 'front' : 'back', V), inn = wallFrame(s > 0 ? 'back' : 'front', -(V - .1)), a = s > 0 ? x0 : -x0 - M;
  // Outer skin with corner posts, rails, castings and a square lookout.
  panel(b, out, a, a + M, D, T, -.04, shade(shell, .72));
  for (const u of [a + .02, a + M - .18]) bar(b, out, u, u + .16, D, T, -.04, .05, shell);
  bar(b, out, a, a + M, D, D + .17, -.04, .05, shell); bar(b, out, a, a + M, T - .15, T + .02, -.04, .05, shell);
  for (const u of [a, a + M - .24]) for (const y of [D - .02, T - .14]) bar(b, out, u, u + .24, y, y + .18, -.02, .085, 0x7f8488);
  const cols = 20, w = (M - .42) / cols, rows = 4, h0 = D + .19, y0 = h0 + (T - .17 - h0 - rows * w) / 2;
  const hole = 4 + (k0 * 5) % 11;
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    if ((r === 1 || r === 2) && (c === hole || c === hole + 1)) continue;
    const q = Math.floor(b.rng() * 7);
    tile(out, a + .21 + c * w, y0 + r * w, w, .0, jitter(b, tone[(c + r * 2 + k0) % 7], .1), q < 3 ? 1 : q === 3 ? 2 : 0, jitter(b, tone[(c + r * 2 + k0 + 3) % 7], .12));
  }
  const hu = a + .21 + hole * w, hy = y0 + w, hw = w * 2;
  panel(b, out, hu, hu + hw, hy, hy + hw, -.02, 0xb9b08f, GLOW);
  for (const [p, q, r, t] of [[0, .07, 0, hw], [hw - .07, hw, 0, hw], [0, hw, 0, .07], [0, hw, hw - .07, hw], [hw / 2 - .03, hw / 2 + .03, 0, hw]]) bar(b, out, hu + p, hu + q, hy + r, hy + t, -.02, .08, dark);
  panel(b, out, a + .3, a + M - .3, D - .13, D - .07, .19, 0xd9caa0, GLOW);   // edge light under each unit
  // Gallery side: small square picture tiles in plain tones, five rows.
  const ia = s > 0 ? -x0 - M : x0;
  panel(b, inn, ia, ia + M, D, T, 0, 0x8d8a82);
  for (let c = 0; c < 15; c++) for (let r = 0; r < 3; r++) { const iw = (M - .5) / 15; panel(b, inn, ia + .25 + c * iw + .02, ia + .25 + (c + 1) * iw - .02, D + .22 + r * iw, D + .22 + (r + 1) * iw - .04, .022, jitter(b, tone[(c * 3 + r + k0) % 7], .12)); }
  // Container roof with pressed ribs, and its soffit.
  const zi = s * (V - C), za = Math.min(zi, s * V), zb = Math.max(zi, s * V);
  addBox(b, x0 + .02, x0 + M - .02, T - .06, T, za, zb, shade(shell, .82), 0, { bottom: true });
  for (let c = 0; c < 9; c++) { const x = x0 + .75 + c * (M - 1.5) / 8; addQuad(b, [x - .22, T + .035, zb - .12], [x + .22, T + .035, zb - .12], [x + .22, T + .035, za + .12], [x - .22, T + .035, za + .12], shade(shell, .98)); }
  // Portal frame left where the inner container wall was cut away.
  for (const x of [x0 + .1, x0 + M - .1]) addBox(b, x - .08, x + .08, D, T - .06, zi - .07, zi + .07, shell);
  addBox(b, x0, x0 + M, T - .26, T - .05, zi - .07, zi + .07, shell, 0, { bottom: true });
  addBox(b, x0 + M * .2, x0 + M * .8, T - .1, T - .066, s * 2.5 - .06, s * 2.5 + .06, 0xe8dcc0, GLOW, { bottom: true });
}
// Raised glazed strip over the middle walkway.
const m = V - C;
for (let i = 0; i < N * 2; i++) {
  const x = -L + i * M / 2, e = x + M / 2;
  for (const s of BOTH) {
    const q = [[x + .05, T + .06, s * (m + .1)], [e - .05, T + .06, s * (m + .1)], [e - .05, T + .34, 0], [x + .05, T + .34, 0]];
    addQuad(b, ...(s > 0 ? q : q.reverse()), shade(0x8fa5ad, .9 + b.rng() * .2));
    addQuad(b, ...q.map(p => [p[0], p[1] - .02, p[2]]).reverse(), 0xb9bfae, GLOW);
    addStrut(b, [x, T + .06, s * (m + .1)], [x, T + .36, 0], .045, dark);
  }
}
addBox(b, -L, L, T + .32, T + .4, -.07, .07, dark); addStrut(b, [L, T + .06, -m], [L, T + .06, m], .05, dark); addStrut(b, [-L, T + .06, -m], [-L, T + .06, m], .05, dark);
// Floor boards in the gallery.
for (let i = 0; i < 120; i++) { const x = -L + i * 2 * L / 120; addQuad(b, [x + .02, D + .02, V - .12], [x + 2 * L / 120 - .02, D + .02, V - .12], [x + 2 * L / 120 - .02, D + .02, -V + .12], [x + .02, D + .02, -V + .12], jitter(b, 0x8a7459, .12)); }
// Portals and planted-bank ramps at both ends.
for (const s of BOTH) {
  const x = s * L, far = s * (L + 20), f = wallFrame(s > 0 ? 'right' : 'left', L);
  bar(b, f, -V - .12, V + .12, T - .3, T + .5, -.1, .22, 0xd0c9ba);
  for (const k of BOTH) bar(b, f, k > 0 ? V - .3 : -V - .12, k > 0 ? V + .12 : -V + .3, D, T - .3, -.1, .22, 0xd0c9ba);
  bar(b, f, -2.4, 2.4, T - .02, T + .22, .22, .25, 0xd8bf8a, GLOW);
  const lo = G + .03, zz = V - .1;
  const top = s > 0 ? [[x, D, zz], [far, lo, zz], [far, lo, -zz], [x, D, -zz]] : [[far, lo, zz], [x, D, zz], [x, D, -zz], [far, lo, -zz]];
  addQuad(b, ...top, 0xa49f94);
  for (let i = 1; i < 20; i++) { const u = x + s * i, y = D + (lo - D) * i / 20 + .02; addQuad(b, [u - .04, y, zz], [u + .04, y, zz], [u + .04, y, -zz], [u - .04, y, -zz], 0x7d786e); }
  for (const k of BOTH) {
    const q = [[x, 0, k * zz], [far, 0, k * zz], [far, lo, k * zz], [x, D, k * zz]];
    addQuad(b, ...(s * k > 0 ? q : q.reverse()), 0xa9a498);
    handrail(b, [[x + s * .3, D, k * (zz - .12)], [far, lo, k * (zz - .12)]], { h: 1.1, step: 2, hex: steel, r: .03, rails: 3 });
  }
  addQuad(b, ...(s > 0 ? [[far, 0, zz], [far, 0, -zz], [far, lo, -zz], [far, lo, zz]] : [[far, 0, -zz], [far, 0, zz], [far, lo, zz], [far, lo, -zz]]), 0x9a958a);
}
await finishModel(b, id, { quantum: .004 });
