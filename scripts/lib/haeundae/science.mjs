// Busan National Science Museum: V shaped, ship-like main hall with its bow to the south, sawtooth roof lights,
// a planted court with a glass kite roof, the curved deck and the planetarium dome apart from it.
// Plan traced by eye against public aerial views (shape only).
// Bow (upper wing reaching out over a leaning white block with the name, open slot with blue struts, raked glass front with
//   a white portal) and the east wall (few window strips, scattered colour tiles) compared by eye with two visitor photos
//   (Korea Tourism Organization, nothing stored): https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=9e51e9f8-4184-4133-ad61-cfa1490718a5
//   https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=bb5212e0-2919-4bb3-a0fe-9386b15a8b3c
// Estimated: heights (scaled from the photos), the west wall (mirrored from the east), tile places, back sides, colours.
import { createLeveled, ribbon, slab, tube, lathe, walls, edge, GLASS, GLOW } from '../leveled-kit.mjs';
import { prism } from './frame.mjs';
import { lettering } from '../r8-busan-b/jamo.mjs';

const { cos, sin, PI, hypot } = Math;
const SILVER = [0xc3c8c8, 0xb9bfc0, 0xcbcfcd], WHITE = 0xd3d4d0, DARK = 0x37454e, STONE = 0x9d988e, HULL = 0xdcdedb, GREYW = 0xb9bdbd, STEEL = 0xaab1b3, ROOF = 0xb5b2a9, DECK = 0x84705f;
const at = (x, z) => [+((x - 550) * .2545 - 26.5).toFixed(2), +((z - 550) * .2545 + 1.3).toFixed(2)];
const W0 = at(398, 190), TIP = at(683, 738), E0 = at(890, 118), WI = at(480, 225), WJ = at(650, 555), EI = at(790, 205), EJ = at(692, 530), C0 = at(528, 302), C1 = at(760, 280);
const mix = (a, c, t) => a + (c - a) * t, mid = (p, q, t) => [mix(p[0], q[0], t), mix(p[1], q[1], t)];
const FLOOR = 6, HT = { w: 21, t: 31.5, e: 21 };
export const DOME = [-64.4, -15.2, 14.6];

export function science() {
  const L = createLeveled({ emissive: [1, .88, .68], matte: { rough: .5, metal: .16 }, seed: 59, flat: true }), { b, d } = L;
  // Outer walls, measured by s (metres back from the tip) and height. Below the wing the front edge rakes back to the ground.
  const S0 = 55, BT = 24, BB = 13, G = 1.6, F1 = 11, F2 = 17, F3 = 37;
  const hull = (p, ha, sign, id) => {
    const l = hypot(p[0] - TIP[0], p[1] - TIP[1]), dx = (p[0] - TIP[0]) / l, dz = (p[1] - TIP[1]) / l, n = [dz * sign, -dx * sign];
    const P = (s, y, o = 0) => [TIP[0] + dx * s + n[0] * o, y, TIP[1] + dz * s + n[1] * o], top = s => mix(HT.t, ha, s / l), low = s => mix(28, BT + .4, s / S0);
    const q = (B, s0, s1, a, c, hex, o = 0, m = 0) => B.pushQuad(m, P(s0, a[0], o), P(s1, a[1], o), P(s1, c[1], o), P(s0, c[0], o), hex, [n[0], 0, n[1]]);
    for (let k = 0; k < 6; k++) { const s0 = mix(S0, l, k / 6), s1 = mix(S0, l, (k + 1) / 6); q(b, s0, s1, [-9, -9], [top(s0), top(s1)], HULL); }
    q(b, F3, S0, [-9, -9], [BT, BT], HULL); q(b, F2, F3, [BB, G], [BT, BT], HULL); b.pushTri(0, P(F1, BT), P(F2, BB), P(F2, BT), HULL, [n[0], 0, n[1]]); q(b, 0, S0, [low(0), low(S0)], [top(0), top(S0)], HULL);
    b.pushQuad(0, P(F3, -9), P(F3, G), P(F3, G, -.8), P(F3, -9, -.8), GREYW);
    // White return along the raked edge, rim cap and its inner face.
    for (const [s0, y0, s1, y1] of [[F1, BT, F2, BB], [F2, BB, F3, G]]) b.pushQuad(0, P(s0, y0), P(s1, y1), P(s1, y1, -1), P(s0, y0, -1), HULL);
    b.pushQuad(0, P(0, top(0)), P(l, top(l)), P(l, top(l), -1.4), P(3.4, top(3.4), -1.4), HULL, [0, 1, 0]); b.pushQuad(0, P(3.4, top(3.4), -1.4), P(l, top(l), -1.4), P(l, top(l) - 1.4, -1.4), P(3.4, top(3.4) - 1.4, -1.4), HULL);
    // Window strips under the rim, three upright slots, a balcony notch.
    for (const [a, c, u, v, m] of [[64, 73, 6.2, 3.4, 2], [77.5, 104, 6.4, 3.9, 6], [123, 140, 5, 2.8, 4], [147, 156, 5, 2.8, 2]]) { q(b, a, c, [top(a) - u, top(c) - u], [top(a) - v, top(c) - v], id && a === 123 ? 0x8f8a78 : 0x3a4c57, .06, id && a === 123 ? GLOW : GLASS); q(b, a - .3, c + .3, [top(a) - v, top(c) - v], [top(a) - v + .35, top(c) - v + .35], GREYW, .08); for (let k = 1; k < m; k++) { const x = mix(a, c, k / m); q(d, x - .08, x + .08, [top(x) - u, top(x) - u], [top(x) - v, top(x) - v], HULL, .1); } }
    for (const a of [108.5, 112.5, 116.5]) q(b, a, a + 1.5, [top(a) - 7, top(a) - 7], [top(a) - 2.2, top(a) - 2.2], 0x4a5a62, .06, GLASS);
    q(b, 107, 114, [8.6, 8.6], [12.4, 12.4], 0x46545b, .06, GLASS); b.pushQuad(0, P(105, 8.6), P(118, 8.6), P(118, 8.6, 1.6), P(105, 8.6, 1.6), HULL, [0, 1, 0]); q(b, 105, 118, [7.4, 7.4], [8.6, 8.6], HULL, 1.6); b.pushQuad(0, P(105, 7.4), P(118, 7.4), P(118, 7.4, 1.6), P(105, 7.4, 1.6), GREYW, [0, -1, 0]);
    // Scattered square tiles, a few of them coloured.
    for (let k = 0; k < 46; k++) { const s = 42 + (k * 61 % 97) / 97 * 62, y = 3.5 + (k * 37 % 47) / 47 * 16, c = [0xe3c23a, 0x57a9c6, 0xb9c94a, 0xe6cda0][k >> 2 & 3]; if (y > BT - 2) continue; q(k % 4 ? d : b, s, s + 1.15, [y, y], [y + 1.15, y + 1.15], k % 4 ? 0xbcc1c2 : c, .05); }
    // Faint panel joints.
    for (let r = 0; r < 7; r++) { const y = 1.5 + r * 3.2; ribbon(d, [P(Math.max(F3 - (y - G) * 1.75, F2), y, .03), P(l, y, .03)], .05, 0xc6cac9); } for (let k = 0; k < 14; k++) { const s0 = 40 + k * 8.6; ribbon(d, [P(s0, -2, .03), P(s0, s0 < S0 ? BT : top(s0), .03)], .05, 0xc6cac9, { across: [dx, 0, dz] }); } for (let k = 1; k < 9; k++) ribbon(d, [P(k * 6, low(k * 6), .03), P(k * 6, top(k * 6), .03)], .05, 0xc6cac9, { across: [dx, 0, dz] });
    return { P, low, top, n };
  };
  const HW = hull(W0, HT.w, 1, 0), HE = hull(E0, HT.e, -1, 1);
  { const w = HW.P, e = HE.P, bow = [0, 0, 1], Q = (B, s0, y0, s1, y1, hex, m = 0) => B.pushQuad(m, w(s0, y0), e(s0, y0), e(s1, y1), w(s1, y1), hex, bow), lp = (a, c, t) => a.map((v, k) => mix(v, c[k], t));
    // Wing underside, floor of the slot, leaning block with the name.
    b.pushQuad(0, w(0, 28), e(0, 28), e(S0, BT + .4), w(S0, BT + .4), GREYW, [0, -1, 0]); b.pushQuad(0, w(F1, BT), e(F1, BT), e(S0, BT), w(S0, BT), 0xcfd1cd, [0, 1, 0]); Q(b, F2, BB, F1, BT, 0xc6c9c7);
    const mu = lp(w(14, 0), e(14, 0), .5), ux = lp(w(14, 0), e(14, 0), 1).map((v, k) => v - w(14, 0)[k]), wl = hypot(ux[0], ux[2]), U = [ux[0] / wl, 0, ux[2] / wl], O = [-U[2], 0, U[0]], f0 = lp(w(F2, BB), e(F2, BB), .5), f1 = lp(w(F1, BT), e(F1, BT), .5); void mu;
    lettering(b, '국립부산과학관', 1.15, (x, y) => { const c = lp(f0, f1, (y + 1.6) / 11); return [c[0] + U[0] * (x + .6) + O[0] * .12, c[1], c[2] + U[2] * (x + .6) + O[2] * .12]; }, 0x2f3639, { weight: .15 });
    // Blue raking struts and white cross beams seen through the slot.
    for (const [H, s] of [[HW, 1], [HE, -1]]) { void s; tube(b, [H.P(15, BT, -1), H.P(10.5, H.low(10.5), -1)], .3, 0x2f8fb8, { sides: 5, caps: false }); tube(b, [H.P(25, BT, -1), H.P(18, H.low(18), -1)], .3, 0x2f8fb8, { sides: 5, caps: false }); }
    tube(b, [w(19, 27.2, -1), e(27, 25, -1)], .35, HULL, { sides: 4, caps: false }); tube(b, [e(19, 27.2, -1), w(27, 25, -1)], .35, HULL, { sides: 4, caps: false });
    // Raked glass front: dark panes in a white grid.
    const rows = 5, cols = 8, pt = (u, v, o = 0) => { const s = mix(F3, F2, v), y = mix(G, BB, v), c = lp(w(s, y), e(s, y), u); return [c[0] + O[0] * o, c[1] + o * .6, c[2] + O[2] * o]; };
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const on = r < 2 && (c * 3 + r * 5) % 7 === 0; b.pushQuad(on ? GLOW : GLASS, pt(c / cols, r / rows), pt((c + 1) / cols, r / rows), pt((c + 1) / cols, (r + 1) / rows), pt(c / cols, (r + 1) / rows), on ? 0x5d6f70 : [0x24404b, 0x2c4b57, 0x1f3842][(c + r) % 3], bow); }
    for (let r = 0; r <= rows; r++) ribbon(b, [pt(0, r / rows, .08), pt(1, r / rows, .08)], .14, 0x9fb0b4); for (let r = .5; r < rows; r++) ribbon(d, [pt(0, r / rows, .08), pt(1, r / rows, .08)], .08, 0x9fb0b4); for (let c = 0; c <= cols; c++) ribbon(b, [pt(c / cols, 0, .08), pt(c / cols, 1, .08)], .14, 0x9fb0b4, { across: U }); for (let c = .5; c < cols; c++) ribbon(d, [pt(c / cols, 0, .08), pt(c / cols, 1, .08)], .08, 0x9fb0b4, { across: U });
    // White portal standing out of the glass.
    const c0 = pt(.5, 0), bx = (B, x0, x1, y0, y1, z0, z1, hex, m = 0) => prism(B, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => [c0[0] + U[0] * x + O[0] * z, c0[2] + U[2] * x + O[2] * z]), y0, y1, hex, { bucket: m, bottom: m ? null : hex });
    bx(b, -6.6, 6.6, 6, 6.7, -1, 9.6, HULL); for (const x of [-6.6, 6]) bx(b, x, x + .6, -2, 6, -1, 9.6, HULL); bx(b, -6, 6, -1, 6, 6.6, 6.8, 0x8f8a78, GLOW); for (let k = 1; k < 6; k++) bx(k % 2 ? b : d, -6 + k * 2 - .07, -6 + k * 2 + .07, -1, 6, 6.8, 6.95, HULL); bx(b, -6, 6, 4.7, 4.95, 6.8, 7, HULL);
  }
  // Two roof arms (sunk a little behind the rim) with rows of tilted roof lights.
  const arm = (o, inner, ha, sgn) => { const n = 8, top = t => mix(ha, HT.t, t) - .5, O = t => mid(o, TIP, t);
    const q = t => [O(t * .8), mid(inner[0], inner[1], t)];
    for (let i = 0; i < n; i++) { const [a, c] = q(i / n), [e, f] = q((i + 1) / n), ya = top(i / n * .8), ye = top((i + 1) / n * .8); b.pushQuad(0, [a[0], ya, a[1]], [e[0], ye, e[1]], [f[0], ye, f[1]], [c[0], ya, c[1]], ROOF, [0, 1, 0]);
      // Court side wall: white band over tall glass.
      const m = 2; for (let k = 0; k < m; k++) { const u = mid(c, f, k / m), w = mid(c, f, (k + 1) / m), y = mix(ya, ye, k / m), y2 = mix(ya, ye, (k + 1) / m); b.pushQuad(0, [u[0], y - 2.6, u[1]], [w[0], y2 - 2.6, w[1]], [w[0], y2 + .5, w[1]], [u[0], y + .5, u[1]], WHITE);
        const on = (i * 3 + k) % 5 === 0; b.pushQuad(on ? GLOW : GLASS, [u[0], FLOOR, u[1]], [w[0], FLOOR, w[1]], [w[0], y2 - 2.6, w[1]], [u[0], y - 2.6, u[1]], on ? 0x8f8a78 : 0x4c6673); ribbon(b, [[u[0], FLOOR, u[1]], [u[0], y - 2.6, u[1]]], .3, WHITE, { across: [.7, 0, .7] }); } }
    const cap = q(0); b.pushQuad(0, [cap[0][0], -9, cap[0][1]], [cap[1][0], -9, cap[1][1]], [cap[1][0], ha + .4, cap[1][1]], [cap[0][0], ha + .4, cap[0][1]], SILVER[1]);
    const rows = (t0, t1, u0, u1, cnt) => { for (let k = 0; k < cnt; k++) { const a = mix(t0, t1, k / cnt), e = mix(t0, t1, (k + .82) / cnt), R = (t, u, y) => { const [o1, i1] = q(t), p = mid(o1, i1, u); return [p[0], top(t * .8) + y, p[1]]; };
        b.pushQuad(GLASS, R(a, u0, 1.15), R(a, u1, 1.15), R(e, u1, .12), R(e, u0, .12), [0x3d5160, 0x45596a, 0x384a58][k % 3], [0, 1, 0]); b.pushQuad(0, R(a, u0, -.1), R(a, u1, -.1), R(a, u1, 1.15), R(a, u0, 1.15), WHITE);
        for (const u of [u0, u1]) b.pushTri(0, R(a, u, -.1), R(a, u, 1.15), R(e, u, .05), WHITE); for (const s of [.33, .67]) ribbon(d, [R(a, mix(u0, u1, s), 1.18), R(e, mix(u0, u1, s), .15)], .09, 0x8f999c, { across: [.7, 0, .7] }); } };
    rows(.1, .5, .22, .9, 12); rows(.57, .97, .22, .72, 13);
  };
  arm(W0, [WI, WJ], HT.w); arm(E0, [EI, EJ], HT.e);
  // Glazed bow roof: a low hipped lantern with white ribs running from its peak.
  const peak = [at(672, 566)[0], 30.6, at(672, 566)[1]], rimP = [WJ, mid(W0, TIP, .8), mid(W0, TIP, .93), mid(E0, TIP, .93), mid(E0, TIP, .8), EJ].map((p, i) => [p[0], [28.8, 28.9, 30.2, 30.2, 28.9, 28.8][i], p[1]]);
  const nose = [TIP[0], 31, TIP[1]], ridge = t => peak.map((v, k) => mix(v, [nose[0], 31.2, nose[2] - 3][k], t));
  for (const side of [[rimP[1], rimP[2]], [rimP[4], rimP[3]]]) { const f = side[0], g = side[1], n = 9; for (let k = 0; k < n; k++) { const u = t => t < .75 ? f.map((v, m) => mix(v, g[m], t / .75)) : g.map((v, m) => mix(v, nose[m], (t - .75) / .25)), a = k / n, e = (k + 1) / n;
      b.pushQuad(GLASS, ridge(a), ridge(e), u(e), u(a), k % 2 ? 0x3d5160 : 0x465c6c, [0, 1, 0]); ribbon(b, [ridge(a), u(a)].map(p => [p[0], p[1] + .1, p[2]]), .55, WHITE, { across: [0, 0, 1] }); } }
  for (const [p, q] of [[rimP[1], rimP[0]], [rimP[0], rimP[5]], [rimP[5], rimP[4]]]) b.pushTri(GLASS, p, q, peak, 0x465c6c, [0, 1, 0]);
  ribbon(b, [ridge(0), ridge(1)].map(p => [p[0], p[1] + .15, p[2]]), .7, WHITE, { across: [1, 0, 0] }); for (const i of [0, 1, 4, 5]) ribbon(b, [peak, rimP[i]].map(p => [p[0], p[1] + .12, p[2]]), .5, WHITE, { across: [0, 0, 1] });
  // Court roof garden with paving and the glass kite.
  slab(b, [C0, C1, EJ, WJ], FLOOR, 0x77724f); slab(b, [C0, at(612, 300), at(575, 372)], FLOOR + .06, 0xbdb6a6);
  { const K = [at(640, 298), at(708, 340), at(661, 442), at(608, 346)], c = at(655, 345), y = FLOOR + 1; prism(b, K, FLOOR, y, WHITE, { top: false });
    K.forEach((p, i) => { const q = K[(i + 1) % 4], n = 5; b.pushTri(GLASS, [p[0], y, p[1]], [q[0], y, q[1]], [c[0], y + 3, c[1]], i % 2 ? 0x5a8296 : 0x64899b); ribbon(b, [[p[0], y + .1, p[1]], [q[0], y + .1, q[1]]], .5, WHITE, { across: [.7, 0, .7] }); for (let k = 0; k < n; k++) { const m = mid(p, q, k / n); ribbon(k ? d : b, [[m[0], y + .06, m[1]], [c[0], y + 3.06, c[1]]], .16, WHITE, { across: [.7, 0, .7] }); } }); }
  // Cross wing between the arms: lower flat roof, plant boxes, stair drum, long glazed front to the court.
  const bar = [W0, WI, C0, C1, EI, E0, at(878, 142), at(412, 176)], H = 14.5;
  walls(bar, (e, i) => { if (i === 1 || i === 3) { e.quad(b, 0, e.len, FLOOR, H + .7, 0, SILVER[0]); return; } const n = Math.max(2, Math.round(e.len / 5)); if (i === 0 || i === 4) return;
    if (i === 5 || i === 7) { e.quad(b, 0, e.len, -9, H + .7, 0, SILVER[1]); return; }
    const y0 = i === 2 ? FLOOR : -9; e.quad(b, 0, e.len, y0, i === 2 ? FLOOR + .5 : -1, 0, STONE); e.bar(b, 0, e.len, H - 1.2, H + .7, 0, .3, WHITE);
    for (let c = 0; c < n; c++) for (const [a, z] of i === 2 ? [[FLOOR + .5, 10], [10, H - 1.2]] : [[-1, 4], [4, 8.6], [8.6, H - 1.2]]) { const w = e.len / n, on = (c * 5 + a * 2 | 0) % 7 === 0; e.quad(b, c * w, c * w + w, a, z, 0, on ? 0x8f8a78 : (c + (a | 0)) % 2 ? 0x4f6875 : 0x466070, on ? GLOW : GLASS); e.bar(b, c * w, c * w + .25, a, z, 0, .25, WHITE); e.bar(d, c * w, c * w + w, a, a + .3, 0, .18, WHITE); } });
  slab(b, bar, H, 0x8f9089);
  prism(b, [at(575, 270), at(658, 262), at(660, 298), at(577, 303)], H, H + 3.4, 0x9fa19c, { top: 0x7f827d }); lathe(b, ...at(688, 268), [[4.6, H], [4.6, H + 4.4], [0, H + 4.6]], WHITE, { sides: 18 });
  prism(b, [at(735, 250), at(778, 246), at(782, 272), at(738, 278)], H, H + 2.2, 0xa3664f); prism(b, [at(590, 214), at(690, 206), at(692, 226), at(592, 234)], H, H + 1.6, 0x9ea29f);
  // Open white frame along the north front, stepped where the entrance bridge meets it.
  const fr = [at(410, 166), at(628, 146), at(634, 160), at(720, 152), at(888, 136), at(890, 120), at(712, 138), at(655, 142), at(646, 130), at(410, 150)]; prism(b, fr, 12.8, 14.6, WHITE, { bottom: 0xb9bcba });
  for (let k = 0; k <= 9; k++) { const p = at(414 + k * 51.8, 157 - k * 3.1); tube(b, [[p[0], -9, p[1]], [p[0], 12.8, p[1]]], .42, WHITE, { sides: 6 }); }
  // North east block with four ranks of roof lights, joined by a link.
  const NE = [at(712, 78), at(748, -8), at(884, -8), at(872, 72)], HN = 15; prism(b, NE, -9, HN, SILVER[2], { top: ROOF }); prism(b, [at(646, 130), at(712, 74), at(728, 90), at(664, 142)], 4, 12.8, WHITE);
  walls(NE, (e, i) => { const n = Math.round(e.len / 3.4); for (const y of [.5, 4.7, 8.9]) for (let c = 0; c < n; c++) { const w = e.len / n, on = (c * 5 + y * 3 | 0) % 8 === 0; e.quad(b, c * w + .35, c * w + w - .35, y, y + 2.5, .05, on ? 0x8f8a78 : 0x46606e, on ? GLOW : GLASS); e.bar(d, c * w + .3, c * w + w - .3, y - .14, y, .02, .3, 0xb0b5b3); } e.bar(b, 0, e.len, HN, HN + .8, -.3, .2, WHITE); });
  for (let r = 0; r < 4; r++) { const z = 4 + r * 17, x0 = 738 - r * 4, p = (x, y, q) => { const g = at(x, q); return [g[0], y, g[1]]; }; b.pushQuad(GLASS, p(x0, HN + 1.5, z), p(864, HN + 1.5, z), p(864, HN + .1, z + 12), p(x0, HN + .1, z + 12), 0x3f5362, [0, 1, 0]); b.pushQuad(0, p(x0, HN, z), p(864, HN, z), p(864, HN + 1.5, z), p(x0, HN + 1.5, z), WHITE); for (const x of [x0, 864]) b.pushTri(0, p(x, HN, z), p(x, HN + 1.5, z), p(x, HN, z + 12), WHITE); }
  // Curved timber deck between the west arm and the dome.
  const dk = [[340, 142], [408, 166], [398, 190], [526, 424], [456, 447], [440, 415], [398, 378], [409, 344], [411, 312], [402, 276], [380, 225]].map(p => at(...p)), HD = 4.6;
  slab(b, dk, HD, DECK); walls(dk, (e, i) => { if (i === 2) return; e.quad(b, 0, e.len, -8, .4, -.5, STONE); const n = Math.max(1, Math.round(e.len / 4)); for (let c = 0; c < n; c++) e.quad(b, c * e.len / n, (c + 1) * e.len / n - .2, .4, HD - .7, -.4, (c + i) % 4 ? 0x4c6470 : 0x8f8a78, (c + i) % 4 ? GLASS : GLOW); e.bar(b, 0, e.len, HD - .7, HD + .12, -.4, .1, WHITE); ribbon(b, [e.p(0, HD + 1.1, 0), e.p(e.len, HD + 1.1, 0)], .1, STEEL); for (let s = 0; s < e.len; s += 2) ribbon(d, [e.p(s, HD, 0), e.p(s, HD + 1.1, 0)], .07, STEEL, { across: [e.dx, 0, e.dz] }); });
  for (let k = 0; k < 22; k++) { const e = edge(mid(at(398, 190), at(526, 424), k / 22), mid(at(380, 225), at(456, 447), k / 22)); ribbon(d, [e.p(.5, HD + .03), e.p(e.len - .6, HD + .03)], .07, 0x6a5849, { across: [.7, 0, .7] }); }
  // Planetarium: glass ring, broad eaves, ribbed silver dome, little entry box.
  const [cx, cz, R] = DOME; lathe(b, cx, cz, [[R + .6, -8], [R + .6, -.6]], STONE, { sides: 32 }); lathe(b, cx, cz, [[R - .6, -.6], [R - .6, 4]], 0x4b6470, { sides: 32, bucket: GLASS }); lathe(b, cx, cz, [[R + .6, -.6], [R - .6, -.6]], STONE, { sides: 32 });
  lathe(b, cx, cz, [[R - .6, 4], [R + 1, 4], [R + 1, 4.8], [R - .4, 4.9]], WHITE, { sides: 32 });
  const arc = (t, o = 0) => [(R - .4 + o) * cos(t * PI / 2), 4.9 + (12.6 + o) * sin(t * PI / 2)];
  for (let k = 0; k < 7; k++) lathe(b, cx, cz, [arc(k / 7), arc((k + 1) / 7)], k % 2 ? 0xc3c9ca : 0xcbd0cf, { sides: 28 });
  for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI, A = { across: [-sin(a), 0, cos(a)] }; ribbon(b, [[cx + (R - .5) * cos(a), -.6, cz + (R - .5) * sin(a)], [cx + (R - .5) * cos(a), 4, cz + (R - .5) * sin(a)]], .3, WHITE, A); ribbon(d, Array.from({ length: 8 }, (_, k) => { const [r, y] = arc(k / 8, .06); return [cx + r * cos(a), y, cz + r * sin(a)]; }), .12, 0x9aa3a6, A); }
  prism(b, [at(420, 402), at(450, 412), at(440, 436), at(410, 424)], -4, 9.4, WHITE);
  const f1 = r => r.map(p => p.map(v => +v.toFixed(1))), io = (p, k) => { const c = at(660, 400); const l = hypot(p[0] - c[0], p[1] - c[1]); return [p[0] - (p[0] - c[0]) / l * k, p[1] - (p[1] - c[1]) / l * k]; };
  const back = (p, k) => { const l = hypot(p[0] - TIP[0], p[1] - TIP[1]); return [mix(TIP[0], p[0], k / l), mix(TIP[1], p[1], k / l)]; }, PW1 = back(W0, 37), PE1 = back(E0, 37);
  return { L, coll: [{ pts: f1([io(W0, 1), PW1, WJ, WI]), h: 24 }, { pts: f1([io(E0, 1), PE1, EJ, EI]), h: 24 }, { pts: f1([PW1, PE1, EJ, WJ]), h: 24 }, { pts: f1([W0, C0, C1, E0]), h: 14.5 }, { pts: f1([C0, C1, EJ, WJ]), h: 6 }, { pts: f1(NE), h: 15 }, { pts: f1(dk), h: 4.6 },
    { pts: f1(Array.from({ length: 12 }, (_, i) => [cx + (R + .6) * cos(i / 6 * PI), cz + (R + .6) * sin(i / 6 * PI)])), h: 17 }] };
}
