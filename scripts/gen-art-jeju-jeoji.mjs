// Jeju Museum of Contemporary Art in the Jeoji culture and arts village.
// Published: low separate halls set round a yard on a gentle slope, flat roofs
// with deep eaves, and a skin of basalt slabs laid flat with open joints. The
// halls follow the mapped outline; their heights, windows, entrance, yard and
// the abstract stones are estimated.
import { ShapeUtils, Vector2 } from 'three';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, jitter, panel, shade, startModel, steps } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { LAVA, lavaWall, runFrame } from './lib/jeju-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2007, [.68, .58, .4]), id = 'art-jeju-jeoji', F = 4.75;   // floor; y = 0 is 110.4 m above sea level
const SLAB = [0x5f5e5c, 0x6b6966, 0x565557, 0x74716b, 0x62605b], concrete = 0x9b978d, glass = 0x4a5f68, frame = 0x3c4144;
const V = [[-2.4, 5.6], [-5.6, -18.7], [-.6, -19.2], [-3.6, -39.9], [-12.9, -37.3], [-20, -10], [-12.6, 28.6], [-2.1, 25.3], [1.2, 13], [30.6, 33], [25.4, 21.7], [41.9, -2.4], [34, -6.8], [18.8, 5.8], [10.8, -.1]];
const annex = [[-20.6, 8.5], [-19.8, .8], [-23.9, .1], [-29.2, 1.1], [-29.6, 2.7], [-27.2, 5.5], [-26.7, 8.6], [-27.6, 18], [-22.7, 18.9], [-18.4, 16.6]];
const hall = (n, h, low, open = {}) => ({ p: n.map(i => V[i]), h, low, open });   // low: how far the skin runs down the slope
// open[k]: windows on edge k as [start, end, sill, head] shares of length and metres.
const halls = [
  hall([1, 2, 3, 4, 5], 6.4, 2.5, { 1: [[.12, .2, .5, 5.2], [.42, .5, .5, 5.2], [.72, .8, .5, 5.2]], 2: [[.2, .8, .6, 3.6]], 3: [[.1, .14, .4, 5.4], [.5, .54, .4, 5.4], [.86, .9, .4, 5.4]] }),
  hall([0, 1, 5, 6, 7, 8], 8.6, 2.5, { 0: [[.1, .9, .2, 3.1]], 2: [[.1, .22, 4.7, 7.2], [.42, .45, .4, 7.4], [.62, .8, .7, 3.4], [.62, .8, -2.1, -.3]], 3: [[.14, .86, 4.6, 7.4]], 4: [[.12, .6, 4.7, 7.4]] }),
  hall([14, 0, 8, 9, 10, 13], 5.8, .4, { 0: [[.08, .92, .15, 3.2]], 2: [[.44, .47, .4, 5], [.51, .54, .4, 5], [.58, .61, .4, 5]], 3: [[.25, .75, .5, 4.4]], 5: [[.12, .88, .15, 3.2]] }),
  hall([13, 10, 11, 12], 7.4, .4, { 1: [[.2, .24, .4, 6.4], [.5, .7, .6, 3.4]], 2: [[.18, .82, .6, 5.6]], 3: [[.3, .34, .4, 6.4], [.6, .64, .4, 6.4]] }),
  { p: annex, h: 1.4, low: 2.3, open: { 7: [[.1, .9, -1.9, .6]], 8: [[.15, .85, -2.1, .5]] } },
];
const inside = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const poly = (P, y, hex, down = false) => { for (const t of ShapeUtils.triangulateShape(P.map(p => new Vector2(...p)), [])) { const q = t.map(i => [P[i][0], y, P[i][1]]), up = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) > 0; if (up === down) q.reverse(); addTri(b, ...q, hex); } };
const grow = (P, d) => P.map((p, i) => { const n = P.length, a = P[(i + n - 1) % n], c = P[(i + 1) % n], u = (s, e) => { const l = Math.hypot(e[0] - s[0], e[1] - s[1]); return [-(e[1] - s[1]) / l, (e[0] - s[0]) / l]; }, m = u(a, p), k = u(p, c), t = Math.max(.45, 1 + m[0] * k[0] + m[1] * k[1]); return [p[0] + (m[0] + k[0]) * d / t, p[1] + (m[1] + k[1]) * d / t]; });

halls.forEach(({ p: P, h, low, open }, hi) => {
  const top = F + h, base = F - low;
  P.forEach((p, k) => {
    const q = P[(k + 1) % P.length], { l, f } = runFrame(p, q), rows = Math.round((h + low - .2) / .42), step = (h + low - .2) / rows;
    // The part of an edge that lies against a neighbour is only clad above its roof.
    const mid = f(l / 2, 0, .4), nb = halls.find((o, i) => i !== hi && inside(mid[0], mid[2], o.p)), from = nb ? (nb.h >= h ? 99 : nb.h + .3) : 0; if (from > h) return;
    const wins = nb ? [] : (open[k] || []).map(([a, c, y0, y1]) => [a * l, c * l, F + y0, F + y1]);
    addQuad(b, f(0, nb ? F + from : 0, -.12), f(l, nb ? F + from : 0, -.12), f(l, top, -.12), f(0, top, -.12), 0x2b2b2c);
    if (!nb) for (let u = 0, i = 0; u < l - .01; i++) { const v = Math.min(l, u + 2.6); panel(b, f, u + .012, v - .012, 0, base - .06, .02, jitter(b, 0x6f6b64, .1)); u = v; }   // basalt plinth down the slope
    for (let j = 0; j < rows; j++) { const y0 = base + j * step, y1 = y0 + step - .1; if (nb && y1 < F + from) continue;
      let cuts = [[0, l]]; for (const [a, c, s, e] of wins) if (y1 > s - .02 && y0 < e + .02) cuts = cuts.flatMap(([m, n]) => [[m, Math.min(n, a - .1)], [Math.max(m, c + .1), n]].filter(([x, y]) => y - x > .1));
      for (const [m, n] of cuts) for (let u = m, i = 0; u < n - .02; i++) { let v = u + 1.7 + b.rng() * 2.6; if (v > n - .8) v = n; const d = b.rng() * .05; panel(b, f, u + .015, v - .015, y0, y1, d, jitter(b, SLAB[Math.floor(b.rng() * 5)], .1)); u = v; } }
    for (const [a, c, s, e] of wins) { const w = c - a; if (w < 1.6) { panel(b, f, a, c, s, e, -.1, b.rng() < .6 ? 0x8a8e80 : glass, b.rng() < .6 ? GLOW : 0); } else curtainWall(b, f, a, c, s, e, { cols: Math.max(2, Math.round(w / 1.5)), rows: e - s > 3.4 ? 2 : 1, glass, frame, lit: .45, d: -.1, bar: .06, depth: .1 });
      for (const u of [a - .1, c]) bar(b, f, u, u + .1, s - .1, e + .1, -.1, .12, concrete); for (const y of [s - .1, e]) bar(b, f, a - .1, c + .1, y, y + .1, -.1, .12, concrete); }
  });
  // Flat roof with a deep, thin eave, and a low upstand round a gravel field.
  const E = grow(P, hi === 4 ? .5 : 1.15), I = grow(P, -.5);
  poly(E, top + .34, 0x86837b); poly(E, top, 0x6f6c66, true);
  E.forEach((p, k) => { const q = E[(k + 1) % E.length], { l, f } = runFrame(p, q); panel(b, f, 0, l, top, top + .34, 0, jitter(b, concrete, .05)); panel(b, f, 0, l, top + .34, top + .37, .012, 0x4b4f50); });
  poly(I, top + .44, 0x7a776f); I.forEach((p, k) => { const { l, f } = runFrame(p, I[(k + 1) % I.length]); panel(b, f, 0, l, top + .33, top + .44, 0, 0x605e59); });
});
// Skylights over the galleries.
for (const [x, z, h, w, d] of [[-10, -26, 6.4, 1.6, 4], [-9.4, -16, 6.4, 1.6, 3], [-11, 4, 8.6, 1.8, 4], [-8, 17, 8.6, 1.8, 3], [27, 4, 7.4, 3, 1.8]]) { const y = F + h + .4; addBox(b, x - w, x + w, y, y + .5, z - d / 2, z + d / 2, 0x55595a); addBox(b, x - w + .15, x + w - .15, y + .5, y + .56, z - d / 2 + .15, z + d / 2 - .15, 0x8fa0a3, GLOW); }

// Lobby: glass across the fold between the two front halls, under a slab.
const P0 = [-1.2, 22], P1 = [12.6, 20.75], lob = runFrame(P0, P1), H = 3.3;
curtainWall(b, lob.f, 0, lob.l, F, F + H, { cols: 9, rows: 1, glass, frame, lit: .7, depth: .12 });
for (const k of [4, 5]) { const u = lob.l * k / 9; bar(b, lob.f, u + .02, u + lob.l / 9 - .02, F + 2.3, F + 2.38, 0, .1, frame); bar(b, lob.f, u + (k === 4 ? lob.l / 9 - .16 : .1), u + (k === 4 ? lob.l / 9 - .1 : .16), F + .8, F + 1.5, .06, .13, 0xb4b2a9); }
const roof = [[-2.1, 25.3], [1.2, 13], [16.4, 23.3], [14.6, 26]]; poly(roof, F + H + .4, 0x86837b); poly(roof, F + H, 0x7c7a73, true);
{ const r = runFrame(roof[0], roof[3]); panel(b, r.f, 0, r.l, F + H, F + H + .4, 0, concrete); for (const u of [3.4, 8, 12.8]) { const c = r.f(u, 0, -.7); addPolyFrustum(b, { cx: c[0], cz: c[2], y0: F - .1, y1: F + H, r0: .16, r1: .16, sides: 10, hex: 0x8f8c84 }); addBox(b, c[0] - .14, c[0] + .14, F + H - .05, F + H - .01, c[2] - 1.5, c[2] - 1.2, 0xe6cfa0, GLOW); } }
// The museum's name on the long front wall.
{ const { l, f } = runFrame(V[8], V[9]); signText(b, f, '제주현대미술관', 27.6, F + 3.9, 1.02, { d: .17, hex: 0xe2ded2, gap: .1 }); panel(b, f, 23.2, 32, F + 3.36, F + 3.4, .1, 0xd8d3c4); }

// Yard: slabs following the fold, a stone bench wall and three abstract stones.
const yard = [[-13, 41], [-13, 29.5], [-2, 25.6], [1.2, 13.2], [30.4, 33.2], [27, 41]]; poly(yard, F - .015, 0x55534f);
for (let i = 0; i < 27; i++) for (let j = 0; j < 14; j++) { const x = -13 + i * 1.6, z = 18.6 + j * 1.6, c = [[.02, .02], [1.58, .02], [1.58, 1.58], [.02, 1.58]].map(([u, v]) => [x + u, z + v]); if (!c.every(p => inside(...p, yard)) || i % 9 === 4 && j > 6 && j < 12) continue; addQuad(b, [c[3][0], F, c[3][1]], [c[2][0], F, c[2][1]], [c[1][0], F, c[1][1]], [c[0][0], F, c[0][1]], jitter(b, [0x7d7a73, 0x74716b, 0x85817a][(i * 3 + j) % 3], .07)); }
yard.forEach((p, k) => { const { l, f } = runFrame(p, yard[(k + 1) % yard.length]); if (k > 3 || k === 0) panel(b, (u, y, d) => f(l - u, y, -d), 0, l, F - 2.6, F, 0, 0x5f5c57); });
steps(b, { u: 2.5, w: 7.4, edge: 41, y0: F - 1.05, y1: F, n: 6, tread: .36, hex: 0x77746d, cheek: false, base: F - 2 });
const stoneRing = (x, z, r) => { const n = 18, w = .34; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 1.72 - .55, c = (i + 1) / n * Math.PI * 1.72 - .55, P = (t, q, d) => [x + Math.cos(t) * q, F + r * .92 + Math.sin(t) * q, z + d]; const m = jitter(b, 0x79664f, .06), e = r - w;
  addQuad(b, P(a, r, w), P(c, r, w), P(c, e, w), P(a, e, w), m); addQuad(b, P(c, r, -w), P(a, r, -w), P(a, e, -w), P(c, e, -w), m); addQuad(b, P(a, r, -w), P(c, r, -w), P(c, r, w), P(a, r, w), shade(0x79664f, 1.1)); addQuad(b, P(a, e, w), P(c, e, w), P(c, e, -w), P(a, e, -w), shade(0x79664f, .7)); if (!i) addQuad(b, P(a, e, -w), P(a, r, -w), P(a, r, w), P(a, e, w), m); if (i === n - 1) addQuad(b, P(c, r, -w), P(c, e, -w), P(c, e, w), P(c, r, w), m); } };
stoneRing(17.4, 35.4, 1.7); addBox(b, 15.9, 18.9, F, F + .22, 34.7, 36.1, 0x6b6861);
for (const [x, z, s, n] of [[-8.4, 35.4, 1, 4], [-5.2, 37.6, .72, 3]]) { let y = F; for (let i = 0; i < n; i++) { const r = s * (.95 - i * .14), h = s * .8; addPolyFrustum(b, { cx: x + (i % 2 ? .1 : -.08), cz: z + (i % 2 ? -.07 : .06), y0: y, y1: y + h, r0: r, r1: r * .92, sides: 6 + i % 2, hex: [0x5b5a58, 0x77736b][i % 2] }); y += h + .02; } }
for (const [x, z] of [[4, 33.5], [10, 36.5]]) { addBox(b, x - 1.3, x + 1.3, F + .34, F + .46, z - .26, z + .26, 0x8a7258); for (const s of BOTH) addBox(b, x + s * .95 - .14, x + s * .95 + .14, F, F + .34, z - .22, z + .22, 0x57554f); }
for (const [x, z] of [[-11.8, 31.5], [-1.4, 28.5], [6, 30], [21, 32.4], [22.4, 38.6], [-11.6, 40]]) { addBox(b, x - .06, x + .06, F - .1, F + .8, z - .08, z + .08, 0x3f4344); addBox(b, x - .1, x + .1, F + .8, F + .95, z - .1, z + .1, 0xe6cb95, GLOW); }
// Dry-stone field walls and wind-shaped shrubs round the site.
lavaWall(b, [[-13.6, 41.6], [-1.5, 41.6]], F - .8, 1.7, { size: .5, course: .36 });
lavaWall(b, [[6.5, 41.6], [27.4, 41.6]], F - .6, 1.5, { size: .5, course: .36 });
lavaWall(b, [[-24, 23], [-14.6, 30], [-13.6, 41.6]], F - 3.2, 4, { size: .55, course: .4 });
for (const [x, z, s, y] of [[-15.6, 26.6, .8, -2.3], [-17.4, 24.6, 1, -2.6], [29.6, 24.4, .9, 0], [31.2, 21.6, 1, -.1], [-2.6, -9, .9, -1.9], [-3.4, -14, .8, -2.1], [8, -4, 1, -1.1], [15, -1.6, .9, -.9], [24, -3.4, 1, -.8], [3.4, 1.8, .7, -1.3], [-3.4, 40.2, .7, 0], [25.2, 40, .8, 0], [23, 40.2, .6, 0], [9.6, 40.2, .6, 0], [-10.4, 40.2, .7, 0]]) addBlob(b, { x, y: F + y + s * .4, z, rx: s * 1.25, ry: s * .85, rz: s, hex: [0x44562f, 0x4f5b38, 0x3b4c2d][Math.round(s * 10) % 3], jit: .2, sub: 1, seed: Math.round(x * 13 + z * 7) + 400 });
await finishModel(b, id, { fine: 1, quantum: .002 });
