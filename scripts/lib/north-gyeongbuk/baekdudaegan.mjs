// Visitor centre of the National Baekdudaegan Arboretum, Seobyeok-ri, Chunyang-myeon, Bonghwa.
// Plan (two arms open to the west around a sloping court, joined by a taller east block), angle, position
// and the 11 m height: OpenStreetMap (ODbL); ground: public terrain model. That the largest mapped
// building at the arboretum is the visitor centre is inferred from size and road access. Estimated:
// folded metal roofs, storeys, stone and timber cladding, openings, canopy, stairs and terrace.
// World axes, x east, z south, y = 0 at 591.5 m.
import { createLeveled, addBox, addPolyFrustum, slab } from '../leveled-kit.mjs';
import { tone, steps, masonry } from './hanok.mjs';
import { face, edge, GLASS, GLOW, ribbon } from './facade.mjs';

export const N = [[-52, -13], [10, -14.4], [11.5, -2.1], [-52.1, -1.6]], S = [[-27.2, 17.4], [16, 8.6], [21.5, 17.3], [-24.9, 28.4]], E = [[7.4, -18.5], [34.9, -24.1], [46.8, 18.3], [23.2, 23.1]];
const STONE = 0x918b7f, WOOD = 0x8f7459, METAL = 0x6f7678, FASCIA = 0x565c5e, FR = 0x43484a;
const mix = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t);
/** One wing: folded roof over a four-sided plan with a glazed or timber band up to it. */
function wing(L, Q, wallTop, HA, HC, { over = 1.5, skip = [], lit = [] } = {}) {
  const { b, d } = L, n = HA.length - 1, [a, c, e, f] = Q, un = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
  const w = un(a, f), P = (i, j) => { const t = i === 0 ? -over / Math.hypot(c[0] - a[0], c[1] - a[1]) : i === n ? 1 + over / Math.hypot(c[0] - a[0], c[1] - a[1]) : i / n, p = mix(j ? f : a, j ? e : c, t), k = j ? over : -over; return [p[0] + w[0] * k, (j ? HC : HA)[i], p[1] + w[1] * k]; };
  const down = (p, k) => [p[0], p[1] - k, p[2]], tri = (p, q, r, hex) => { const u = q.map((v, k) => v - p[k]), v = r.map((x, k) => x - p[k]), up = u[2] * v[0] - u[0] * v[2]; b.pushTri(0, p, up > 0 ? q : r, up > 0 ? r : q, hex); b.pushTri(0, down(p, .42), down(up > 0 ? r : q, .42), down(up > 0 ? q : r, .42), WOOD); };
  for (let i = 0; i < n; i++) { const [p, q, r, s] = [P(i, 0), P(i + 1, 0), P(i + 1, 1), P(i, 1)], A = tone(METAL, i % 2 ? 1.06 : .97), B = tone(METAL, i % 2 ? .93 : 1.1); if (i % 2) { tri(p, q, s, A); tri(q, r, s, B); } else { tri(p, q, r, A); tri(p, r, s, B); }
    for (const [u, v] of [[p, q], [s, r]]) b.pushQuad(0, down(u, .42), down(v, .42), v, u, FASCIA);
    // Standing seams follow the facets, close range only.
    for (let k = 1; k < 9; k++) { const t = k / 9, x = mix(p, q, t), y = mix(s, r, t), m = i % 2 ? mix(q, s, 1 - t) : mix(p, r, t), z = [m[0], m[1] + .04, m[2]], g = o => [o[0], o[1] + .04, o[2]]; const ax = [un([p[0], p[2]], [q[0], q[2]])[0], 0, un([p[0], p[2]], [q[0], q[2]])[1]]; ribbon(d, [g(x), z], .07, FASCIA, { across: ax }); ribbon(d, [z, g(y)], .07, FASCIA, { across: ax }); } }
  for (const i of [0, n]) b.pushQuad(0, down(P(i, 0), .42), down(P(i, 1), .42), P(i, 1), P(i, 0), FASCIA);
  // Band between the flat wall head and the folds.
  const top = (i, j) => (j ? HC : HA)[i] + ((j ? HA : HC)[i] - (j ? HC : HA)[i]) * over / (Math.hypot(f[0] - a[0], f[1] - a[1]) + 2 * over) - .43;
  for (const j of [0, 1]) { if (skip.includes(j ? 2 : 0)) continue; const o = j ? [f, e] : [a, c], out = edge(o[0], o[1], j ? -1 : 1); for (let i = 0; i < n; i++) { const s0 = out.len * i / n, s1 = out.len * (i + 1) / n, h0 = top(i, j), h1 = top(i + 1, j), M = 6; for (let k = 0; k < M; k++) { const u = k / M, v = (k + 1) / M, at = t => s0 + (s1 - s0) * t, ht = t => h0 + (h1 - h0) * t, on = lit.includes(i * M + k); b.pushQuad(on ? GLOW : GLASS, out.p(at(u), wallTop, -.12), out.p(at(v), wallTop, -.12), out.p(at(v), ht(v), -.12), out.p(at(u), ht(u), -.12), on ? 0xffdfa8 : 0x55686e); b.pushQuad(0, out.p(at(u) - .05, wallTop, 0), out.p(at(u) + .05, wallTop, 0), out.p(at(u) + .05, ht(u), 0), out.p(at(u) - .05, ht(u), 0), FR); } } out.bar(b, 0, out.len, wallTop - .2, wallTop + .04, -.1, .1, FASCIA); }
  for (const i of [0, n]) { if (skip.includes(i ? 1 : 3)) continue; const p = i ? c : a, q = i ? e : f, x = edge(p, q, i ? 1 : -1), h0 = HA[i] - .43, h1 = HC[i] - .43; b.pushQuad(0, x.p(0, wallTop, 0), x.p(x.len, wallTop, 0), x.p(x.len, h1, 0), x.p(0, h0, 0), WOOD); for (let k = 1; k < x.len / .4; k++) { const s = k * .4; d.pushQuad(0, x.p(s - .02, wallTop, .012), x.p(s + .02, wallTop, .012), x.p(s + .02, h0 + (h1 - h0) * s / x.len, .012), x.p(s - .02, h0 + (h1 - h0) * s / x.len, .012), tone(WOOD, .65)); } }
}
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .7, metal: .08 }, emissive: [.95, .76, .48], seed: 7 }), { b, d } = L;
  const opt = { jy: .9, jx: 1.6, joint: 0x6f6a60, frame: FR }, base = (e, y0, y1) => e.quad(b, 0, e.len, y0, y1, 0, 0x7f796e);
  const bays = (s0, s1, k, y0, y1, o = {}) => Array.from({ length: k }, (_, i) => { const w = (s1 - s0) / k; return { s0: s0 + i * w + .55, s1: s0 + (i + 1) * w - .55, y0, y1, n: 4, ...(o[i] ?? {}) }; });
  // North arm: exhibition hall, stone piers and wide windows, timber fins on alternate bays.
  const nN = edge(N[0], N[1], 1), nW = edge(N[3], N[0], 1), nS = edge(N[2], N[3], 1);
  face(L, nN, -.6, 5, STONE, bays(1, 57.5, 9, .5, 4.2, { 1: { fins: 12 }, 2: { lit: [1, 2] }, 3: { fins: 12 }, 5: { fins: 12, lit: [2] }, 6: { lit: [0, 1] }, 7: { fins: 12 } }), opt); base(nN, -6, -.6); nN.bar(b, 0, 57.4, -.7, -.5, 0, .12, 0x7f796e);
  face(L, nW, -.6, 5, STONE, [{ s0: 2.4, s1: 9, y0: .4, y1: 4.2, n: 5, lit: [2] }], opt); base(nW, -4, -.6);
  face(L, nS, -.6, 5, STONE, bays(8, 62, 8, 1.9, 4.2, { 2: { lit: [1] }, 5: { lit: [2, 3] } }), opt); base(nS, -3, -.6);
  wing(L, N, 5, [6.6, 8.6, 6.4, 8.9, 6.5, 8.2], [8.3, 6.5, 8.7, 6.6, 8.8, 6.7], { skip: [1], lit: [8, 9, 21] });
  // South arm, one storey higher on the slope.
  const sN = edge(S[0], S[1], 1), sW = edge(S[3], S[0], 1), sS = edge(S[2], S[3], 1);
  face(L, sN, 3.4, 8.4, WOOD, bays(1, 40, 6, 4.3, 7.6, { 1: { lit: [1, 2] }, 4: { lit: [0] } }), { ...opt, jy: 0, jx: .5, joint: tone(WOOD, .68) }); base(sN, -1, 3.4);
  face(L, sW, 3.4, 8.4, STONE, [{ s0: 2.5, s1: 8.8, y0: 4.2, y1: 7.6, n: 4, lit: [1] }], opt); base(sW, 0, 3.4);
  face(L, sS, 3.4, 8.4, STONE, bays(4, 46, 7, 5.6, 7.6, { 3: { lit: [2] } }), opt); base(sS, 0, 3.4);
  wing(L, S, 8.4, [9.6, 11.4, 9.5, 11.6], [11.3, 9.6, 11.5, 9.7], { skip: [1], lit: [7] });
  // East block: lobby over a lower storey that opens where the ground falls to the north-east.
  const eN = edge(E[0], E[1], 1), eE = edge(E[1], E[2], 1), eS = edge(E[2], E[3], 1), eW = edge(E[3], E[0], 1);
  face(L, eN, -5.4, 0, STONE, [{ s0: 9.5, s1: 26.5, y0: -4.8, y1: -.9, n: 11, lit: [2, 3, 7] }], opt); base(eN, -9, -5.4); face(L, eN, 0, 6.4, WOOD, [{ s0: 1.5, s1: 26.5, y0: .5, y1: 5.6, n: 16, lit: [4, 5, 9, 10, 11], fins: 32, finHex: 0x9c805f }], { ...opt, jy: 0, jx: .5 });
  face(L, eE, -5.4, 0, STONE, [{ s0: 2, s1: 11, y0: -4.8, y1: -.9, n: 6, lit: [1, 4] }], opt); base(eE, -8, -5.4); face(L, eE, 0, 6.4, WOOD, [{ s0: 1.5, s1: 20, y0: .5, y1: 5.6, n: 12, lit: [3, 7, 8] }, { s0: 25.5, s1: 35.5, y0: .1, y1: 5.2, n: 7, lit: [2, 3, 4], door: true }], { ...opt, jy: 0, jx: .5, joint: tone(WOOD, .68) });
  face(L, eS, -.6, 6.4, STONE, bays(2, 23, 4, 1.9, 5.4, { 1: { lit: [2] } }), opt); base(eS, -4, -.6);
  face(L, eW, 0, 6.4, WOOD, [{ s0: 14, s1: 26, y0: 2.6, y1: 5.6, n: 8, lit: [2, 3, 5] }], { ...opt, jy: 0, jx: .5, joint: tone(WOOD, .68) }); base(eW, -5, 0);
  for (const e of [eN, eE]) { e.bar(b, 0, e.len, -.2, .14, 0, .16, FASCIA); }
  wing(L, E, 6.4, [8.0, 10.6, 8.6], [10.2, 8.1, 10.7], { over: 2, lit: [3, 4, 9] });
  // Entrance canopy, landing and stairs down to the forecourt.
  const p = (s, y, o) => eE.p(s, y, o), q4 = (k, s0, s1, y, o0, o1, hex, u) => k.pushQuad(0, p(s0, y, o0), p(s1, y, o0), p(s1, y, o1), p(s0, y, o1), hex, [0, u, 0]);
  q4(b, 24.5, 36.5, 4.35, .16, 6, FASCIA, 1); q4(b, 24.5, 36.5, 4.02, .16, 6, WOOD, -1); eE.bar(b, 24.5, 36.5, 4.02, 4.35, 5.9, 6, FASCIA); for (const s of [24.5, 36.5]) b.pushQuad(0, p(s, 4.02, .16), p(s, 4.35, .16), p(s, 4.35, 6), p(s, 4.02, 6), FASCIA);
  for (const s of [25.3, 30.5, 35.7]) { const [x, , z] = p(s, 0, 5.4); addPolyFrustum(b, { cx: x, cz: z, y0: -.1, y1: 4.05, r0: .13, r1: .13, sides: 7, hex: 0x8a6846, capTop: false }); }
  eE.bar(b, 23.5, 37.5, -5, .08, .16, 7, 0xa19b90); for (let i = 1; i < 6; i++) { eE.bar(b, 24.5, 36.5, -5 - i * .1, .08 - i * .16, 7 + (i - 1) * .38, 7 + i * .38, i % 2 ? 0x979186 : 0xa19b90); } for (let i = 1; i < 10; i++) { const s = 23.5 + i * 1.4; d.pushQuad(0, p(s, .09, .2), p(s + .03, .09, .2), p(s + .03, .09, 7), p(s, .09, 7), 0x7a746a, [0, 1, 0]); }
  for (let i = 0; i <= 12; i++) ribbon(d, [p(24.5 + i, 4.0, .2), p(24.5 + i, 4.0, 5.9)], .06, tone(WOOD, .6), { across: [eE.dx, 0, eE.dz] });
  // Low stone wall with a blank name panel, and timber benches in the court.
  addBox(b, 55.5, 56.1, -4, 1.3, 15.5, 22.5, STONE); addBox(b, 56.1, 56.16, .15, 1.1, 16.5, 21.5, 0x3f4345); addBox(b, 55.4, 56.2, 1.3, 1.42, 15.4, 22.6, 0xa8a296, 0, { bottom: true });
  // Terraced stone seats step up the court between the arms.
  for (let i = 0; i < 4; i++) { const z = 2.6 + i * 2.6, x0 = -20 + i * .4, x1 = 13 + i * 1.1, y = 1.55 + i * .62; addBox(b, x0, x1, y - 1.8, y, z, z + .5, 0xa19b8e); if (i % 2) for (let k = 0; k < 4; k++) addBox(d, x0 + 3 + k * 7.6, x0 + 7 + k * 7.6, y, y + .07, z + .02, z + .48, 0x9c805f); }
  return L;
}
