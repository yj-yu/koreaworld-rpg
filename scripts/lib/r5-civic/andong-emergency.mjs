// Regional emergency medical centre in Susang-dong, Andong: the hospital tower that holds it. Published
// (https://wiki.onul.works, article on the hospital, itself marked as unchecked): two basement and fourteen
// floors, emergency rooms on the first floor, helicopter pad on top, in use since 2007.
// Plan 72.6 by 75 m, angle, about 54 m of height and the 4 m canopy at the south-east corner: OpenStreetMap /
// open building data (ODbL). The square ring round a court, its brown roof, the pale rounded pad block on the
// south-west side and the roof plant follow an aerial view. Estimated: windows, colours, entrances, court depth. No operator name is shown.
// Local x along the road front, z toward the road in the north-east; turned by RY into world axes.
import { createLeveled, edge, addBox, addPolyFrustum, lathe, ribbon, slab } from '../leveled-kit.mjs';
import { faces, rect, tone, rows, curtain, parapet, solid, plant, units, doors, letters, joints, rail, apron, turn, fin, GLASS, GLOW } from './kit.mjs';

export const RY = 2.1969;
export const POLY = [[-38.5, -37.3], [38.5, -37.3], [38.5, 37.3], [4.2, 37.3], [4.2, 43.6], [-15, 43.6], [-15, 37.3], [-20, 37.3], [-20, 47], [-38.5, 47]];
export const COLL = [[-28.5, 37.5, -36.3, 36.3, 19.6], [-37.5, -28.5, -36.3, 27, 19.6], [-23.8, 37.5, 18.5, 36.3, 54], [-28.5, -23.8, -36.3, 36.3, 54], [-37.5, -28.5, -36.3, 27, 54], [16.7, 37.5, -36.3, 18.5, 54], [-28.5, 16.7, -36.3, -13.3, 54], [-28.5, 16.7, -13.3, 18.5, 14.2]];
/** Ward storeys: continuous window bands, upright piers, mullions running behind the bands. */
function strips({ b, d }, e, s0, s1, ys, { piers, wall, band, glass = 0x52666f, frame = 0xb4babb, depth = .22, sill = 1, head = .8, lit = [], step = 1.6, pw = .5 }) {
  let y = ys[0]; const n = Math.round((s1 - s0) / step), w = (s1 - s0) / n;
  for (let r = 0; r + 1 < ys.length; r++) { const a = ys[r] + sill, t = ys[r + 1] - head; e.quad(b, s0, s1, y, a, 0, band); y = t; e.quad(b, s0, s1, a, t, -depth, glass, GLASS); b.pushQuad(0, e.p(s0, a, 0), e.p(s0, a, -depth), e.p(s1, a, -depth), e.p(s1, a, 0), frame, [0, 1, 0]);
    for (const [c, q, m] of lit) if (q === r && c + m <= n) e.quad(b, s0 + c * w + .06, s0 + (c + m) * w - .06, a + .06, t - .06, -depth + .02, 0x9c977f, GLOW); }
  e.quad(b, s0, s1, y, ys.at(-1), 0, band);
  for (let i = 0; i <= piers; i++) { const m = s0 + pw / 2 + (s1 - s0 - pw) * i / piers; e.quad(b, m - pw / 2, m + pw / 2, ys[0], ys.at(-1), .03, wall); }
  for (let i = 1; i < n; i++) e.quad(d, s0 + i * w - .035, s0 + i * w + .035, ys[0] + sill, ys.at(-1) - head, -depth + .04, frame);
}
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .6, metal: .05 }, emissive: [1, .9, .74], seed: 14 }), { b, d } = L;
  const WH = 0xd3cfc5, BG = 0xb7a48f, ST = 0x958d82, FR = 0xb4babb, GN = 0x4d7468, RD = 0xa63a32, J = 0xa9a498;
  const PY = [.2, 5.2, 9.7, 14.2, 18.7], TY = Array.from({ length: 11 }, (_, i) => 18.7 + i * 3.53);
  // Podium: stone ground floor, pale upper floors; its left front corner is cut back for the ambulance bay.
  const P = faces(-37.5, 37.5, -36.3, 36.3), N = faces(-37.5, -28.5, 20, 27), lo = { wall: ST, band: tone(ST, .96), sill: .9, head: 1, frame: FR, depth: .3 }, up = { wall: WH, sill: 1, head: .95, frame: FR, depth: .25, transom: 0 };
  // The ground rises toward the north corner: no ground floor windows where `skip` says so.
  const wall = (e, s0, s1, n, skip, lit) => { rows(L, e, s0, s1, [PY[0], PY[1]], { ...lo, cols: n, pier: 1.6, end: 1, skip }); joints(d, e, s0, s1, [2.1, 3.6], [], 0x7d756b); rows(L, e, s0, s1, PY.slice(1), { ...up, cols: n, pier: 1.3, end: 1, lit }); e.quad(b, s0, s1, -4, .22, .06, 0x77726a); fin(b, e, s0, s1, 4.95, 5.3, 0, .15, WH); joints(d, e, s0, s1, [9.7, 14.2], [], J); };
  wall(P.f, 9, 22, 3, null, (c, r) => (c + r * 2) % 6 === 1); wall(P.f, 42, 75, 9, () => true, (c, r) => (c + r) % 5 === 2); wall(P.k, 0, 75, 17, null, (c, r) => (c * 3 + r * 5) % 19 === 1); wall(P.l, 0, 63.3, 14, null, (c, r) => (c * 3 + r * 5) % 17 === 1); wall(P.r, 0, 72.6, 16, c => c < 7, (c, r) => (c * 3 + r * 5) % 17 === 1);
  // Ambulance corner: walls of the notch, wide doors, canopy with the lit centre name.
  const V = faces(-28.5, 0, 27, 36.3); rows(L, N.f, 0, 9, PY.slice(1), { ...up, cols: 2, pier: 1.3, end: 1, lit: () => true }); rows(L, V.l, 0, 9.3, PY.slice(1), { ...up, cols: 2, pier: 1.3, end: 1, lit: (c, r) => r < 2 });
  for (const [e, w] of [[N.f, 9], [V.l, 9.3]]) { curtain(L, e, .6, w - .6, .2, 4.2, { cols: 5, levels: [2.8], glass: 0x5f737c, depth: .25, lit: (c, r) => r === 0 && c !== 2 }); doors(L, e, w / 2, .2, { w: 2.6, h: 2.5, o: -.18 }); e.quad(b, 0, .6, -4, 5.2, 0, WH); e.quad(b, w - .6, w, -4, 5.2, 0, WH); e.quad(b, .6, w - .6, 4.2, 5.2, 0, WH); e.quad(b, .6, w - .6, -4, .2, 0, 0x77726a); }
  addBox(b, -38, -20.4, 4.25, 5.6, 27, 40.6, WH, 0, { bottom: true }); const K = faces(-38, -20.4, 27, 40.6); K.f.quad(b, 0, 17.6, 4.25, 5.6, .02, RD); K.l.quad(b, 0, 13.6, 4.25, 5.6, .02, RD); K.r.quad(b, 0, 4.3, 4.25, 5.6, .02, RD);
  letters(b, K.f, '권역응급의료센터', 3.6, 4.44, .98, .05, 0xefe9dc, { weight: .12, gap: 1.2, bucket: GLOW }); for (const e of [K.f, K.l]) { const s = e === K.f ? 1.9 : 6.8; e.quad(b, s - .16, s + .16, 4.45, 5.4, .05, 0xefe9dc, GLOW); e.quad(b, s - .48, s + .48, 4.77, 5.09, .06, 0xefe9dc, GLOW); }
  for (const [x, z] of [[-37.4, 40], [-29, 40], [-21, 40], [-37.4, 33.5]]) addBox(b, x - .25, x + .25, -.5, 4.25, z - .25, z + .25, 0xc9c6bd); apron(b, -38, -20.4, 27, 40.6, .1, 0x96938b, -4); for (const x of [-34, -29.6, -25.2]) for (const z of [30, 34, 38]) if (x < -28.6 || z > 36.5) d.pushQuad(GLOW, [x - .5, 4.24, z - .3], [x + .5, 4.24, z - .3], [x + .5, 4.24, z + .3], [x - .5, 4.24, z + .3], 0xefe9dc, [0, -1, 0]);
  for (const z of [30.5, 35]) b.pushQuad(0, [-37.4, .115, z], [-29.4, .115, z], [-29.4, .115, z + .14], [-37.4, .115, z + .14], RD, [0, 1, 0]);
  // Main entrance: two storey glass hall, round-ended canopy on posts.
  P.f.quad(b, 22, 42, -4, .2, .02, 0x77726a); P.f.quad(b, 22, 23, .2, 18.7, 0, BG); P.f.quad(b, 41, 42, .2, 18.7, 0, BG); P.f.quad(b, 23, 41, 9.9, 18.7, 0, BG); joints(d, P.f, 22, 42, [2.6, 5.2, 7.6, 9.9, 12.1, 14.3, 16.5], [], 0x93816e);
  curtain(L, P.f, 23, 41, .2, 9.9, { cols: 10, levels: [2.9, 7.5], slabs: [5.2], glass: 0x5b7683, depth: .4, lit: (c, r) => (r === 0 && c !== 4 && c !== 5) || (r === 2 && c > 5) }); for (const s of [30.2, 33.8]) doors(L, P.f, s, .2, { w: 2, h: 2.4, o: -.32 });
  P.f.bar(b, 25.6, 38.4, 11.4, 16.9, 0, .35, 0x30383c); addBox(b, -14.4, 3.4, 4.6, 5.15, 36.3, 43, 0xd8d5cc, 0, { bottom: true }); addBox(d, -14.45, 3.45, 4.5, 4.62, 42.85, 43.05, GN); for (const x of [-13.4, -8.1, -2.9, 2.4]) lathe(b, x, 42, [[.26, -.4], [.26, 4.6]], 0xc3c4bf, { sides: 8 }); apron(b, -14.6, 3.6, 36.3, 43.2, .15);
  // Drive up to the ambulance bay, falling with the ground.
  b.pushQuad(0, [-38, .1, 40.6], [-20.4, .1, 40.6], [-20.4, -.75, 46.6], [-38, -1.35, 46.6], 0x8f8c85, [0, 1, .15]); for (const [x, y, k] of [[-38, -1.35, -1], [-20.4, -.75, 1]]) b.pushQuad(0, [x, -4, 40.6], [x, .1, 40.6], [x, y, 46.6], [x, -4, 46.6], 0x7f7c75, [k, 0, 0]); b.pushQuad(0, [-38, -4, 46.6], [-20.4, -4, 46.6], [-20.4, -.75, 46.6], [-38, -1.35, 46.6], 0x7f7c75, [0, 0, 1]);
  // Ten ward storeys as a square ring round a court, standing flush on the lower floors.
  const RP = [[-37.5, -36.3], [37.5, -36.3], [37.5, 36.3], [-28.5, 36.3], [-28.5, 27], [-37.5, 27]], T = 54, X0 = -23.8, X1 = 16.7, Z0 = -13.3, Z1 = 18.5, court = [[X0, Z0], [X1, Z0], [X1, Z1], [X0, Z1]], FL = 14.2;
  const glow = (k, n) => Array.from({ length: Math.round(n / 5) }, (_, i) => [(i * 11 + k * 7) % (n - 2), (i * 3 + k) % 10, 1 + (i + k) % 2]), s = { wall: BG, band: WH, frame: FR };
  strips(L, P.f, 9, 29, TY, { ...s, piers: 4, lit: glow(1, 12) }); strips(L, P.f, 43, 75, TY, { ...s, piers: 6, lit: glow(2, 20) });
  for (const [p, q] of [[29, 31.2], [40.8, 43]]) { P.f.quad(b, p, q, 18.7, T + 1.4, .35, BG); for (const [u, k] of [[p, -1], [q, 1]]) b.pushQuad(0, P.f.p(u, 18.7, 0), P.f.p(u, T + 1.4, 0), P.f.p(u, T + 1.4, .35), P.f.p(u, 18.7, .35), tone(BG, .9), [k, 0, 0]); }
  curtain(L, P.f, 31.2, 40.8, 18.7, 53, { cols: 6, levels: TY.slice(1, 10).map(y => y + .9), slabs: TY.slice(1, 10), glass: 0x587784, depth: 0, lit: (c, r) => (c * 3 + r * 5) % 13 === 1 }); P.f.quad(b, 31.2, 40.8, 53, T + 1.4, .1, BG); P.f.quad(b, 35.5, 36.5, 53.2, 55.2, .13, GN); P.f.quad(b, 35, 37, 53.7, 54.7, .14, GN);
  strips(L, P.k, 0, 75, TY, { ...s, piers: 13, lit: glow(3, 46) }); strips(L, P.l, 0, 63.3, TY, { ...s, piers: 11, lit: glow(4, 38) }); strips(L, P.r, 0, 72.6, TY, { ...s, piers: 12, lit: glow(5, 44) }); strips(L, N.f, 0, 9, TY, { ...s, piers: 2 }); strips(L, V.l, 0, 9.3, TY, { ...s, piers: 2 });
  slab(b, court, FL, 0x6d6f68); court.forEach((p, i) => { const e = edge(p, court[(i + 1) % 4], -1); e.quad(b, 0, e.len, FL, 18.7, 0, WH); strips(L, e, 0, e.len, TY, { ...s, piers: Math.round(e.len / 8), step: 2.7, lit: glow(6 + i, 10) }); });
  // Brown roof with a low rim on both sides, stone copings.
  slab(b, RP, T, 0x7d5d4a, { holes: [court] }); const rim = (r, o) => r.forEach((p, i) => { const e = edge(p, r[(i + 1) % r.length], o); e.quad(b, 0, e.len, T, T + 1.2, 0, WH); e.quad(b, 0, e.len, T, T + 1.2, -.35, tone(WH, .85)); b.pushQuad(0, e.p(0, T + 1.2, 0), e.p(0, T + 1.2, -.35), e.p(e.len, T + 1.2, -.35), e.p(e.len, T + 1.2, 0), WH, [0, 1, 0]); }); rim(RP, 1); rim(court, -1);
  // Plant yard along the north-west wing behind an open steel and concrete frame.
  for (const [x, z, w, l, h] of [[22, 26, 6, 5, 3.2], [22, 12, 5, 6, 2.6], [22, -8, 5, 7, 3], [21, -20, 6, 6, 3.4]]) plant(L, x, z, T, w, l, h); for (const z of [-30, -12, 4, 20, 33]) { for (const x of [30, 36.8]) addBox(b, x - .35, x + .35, T, T + 5, z - .35, z + .35, BG); addBox(b, 29.6, 37.3, T + 5, T + 5.8, z - .4, z + .4, BG, 0, { bottom: true }); } for (const z of [[20, 33], [-12, 4]]) addBox(b, 36.4, 37.3, T + 4.9, T + 5.8, z[0], z[1], BG, 0, { bottom: true });
  solid(b, -9, 0, 26, 30, T, T + 3, tone(WH, .9)); plant(L, -22, 28, T, 5, 5, 3.4); plant(L, -30.5, -2, T, 6, 5, 3); plant(L, -31, -22, T, 4, 9, 2.4); units(d, [[4, 33], [7, 33], [10, 33], [13, 33], [-33, 12], [-33, 15], [-33, 18]], T); solid(b, -37.4, -30, 10, 20, T, T + 1.6, 0x74574a, 0x74574a);
  // Pale helicopter block with rounded sides on the south-west wing, pad on the higher half.
  const lobe = (x, z, rx, rz, y) => { const R = Array.from({ length: 20 }, (_, i) => { const t = i / 20 * Math.PI * 2, k = v => Math.sign(v) * Math.abs(v) ** .62; return [x + k(Math.cos(t)) * rx, z + k(Math.sin(t)) * rz]; }); slab(b, R, y, 0xd3c6ad); R.forEach((p, i) => { const e = edge(p, R[(i + 1) % 20], 1); e.quad(b, 0, e.len, y - .7, y, 0, 0xc4b69c); }); return R; };
  const hx = -8.5, hz = -23.4, hy = T + 6.2; solid(b, 0, 16, -33.5, -14, T, T + 3.6, 0xcfc2a8, 0xd3c6ad); solid(b, -19, 1, -32, -15, T, hy - .7, WH); const pad = lobe(hx, hz, 13, 12.2, hy); slab(b, pad, hy - .7, 0x8b8478, { down: true });
  const ring = (r, n = 24) => Array.from({ length: n }, (_, i) => [hx + Math.cos(i / n * Math.PI * 2) * r, hz + Math.sin(i / n * Math.PI * 2) * r]), o = ring(8), q = ring(7.5); for (let i = 0; i < 24; i++) { const j = (i + 1) % 24, U = p => [p[0], hy + .04, p[1]]; b.pushQuad(0, U(o[i]), U(o[j]), U(q[j]), U(q[i]), 0xe0ddd2, [0, 1, 0]); }
  for (const [x0, x1, z0, z1] of [[-2.6, -1.7, -3.4, 3.4], [1.7, 2.6, -3.4, 3.4], [-1.7, 1.7, -.45, .45]]) b.pushQuad(0, [hx + x0, hy + .05, hz + z0], [hx + x1, hy + .05, hz + z0], [hx + x1, hy + .05, hz + z1], [hx + x0, hy + .05, hz + z1], 0xe6e3d8, [0, 1, 0]);
  pad.forEach((p, i) => { if (i % 2) return; const m = [p[0] * .97 + hx * .03, p[1] * .97 + hz * .03]; addBox(b, m[0] - .12, m[0] + .12, hy, hy + .22, m[1] - .12, m[1] + .12, 0xefe9dc, GLOW); }); rail(d, [...pad, pad[0]], hy, 0x9ea4a6, .9);
  for (const a of [[1, 0, 0], [0, 0, 1]]) ribbon(b, [[-30, T, 32], [-30, T + 9, 32]], .18, 0xa5aaab, { across: a });
  addPolyFrustum(d, { cx: 6, cz: 39.6, y0: -.4, y1: 2.6, r0: .5, r1: .5, sides: 4, hex: GN });
  return turn(L, RY);
}
