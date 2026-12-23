// Seolli skywalk: 79.4 m deck, 36 m back span from the round hilltop court and 43 m free over the slope, with the swing at its tip.
// Published: 79.4 m long, 4.5 m wide, 43 m free, about 36 m over the slope (weekly.khan.co.kr 202304071145001). Plan of the court,
// direction, pylon place, side frames at the tip and the second footbridge follow an aerial view (viewed only). The pylon of four bowed red and white
// ribs on a white drum, delta shaped glass platform, swing portal and green lift tower follow public tourism photographs (viewed only). Sizes of those parts are estimated.
import { createLeveled, addBox, addStrut, tube, lathe, slab, GLASS, GLOW } from '../leveled-kit.mjs';
import { placedL, lamp } from './kit.mjs';

export const RY = Math.atan2(-.9905, .138), PIER = { x: -37.7, y: -7.5, z: -10.5 }; // the free end points west to the sea; local z runs along the deck, 0 at the pylon
const WHITE = 0xd2d3d0, STEEL = 0xb6bdc1, GREY = 0x858f95, CONC = 0xaaa69c, WOOD = 0xa98360, Y = 14, HW = 2.25, TAU = Math.PI * 2;

export function seolliSkywalk() {
  const R = createLeveled({ seed: 14, emissive: [.78, .9, 1] }), L = placedL(R, { ...PIER, ry: RY }), { b, d } = L;
  // Shallow box girders, curving down to the drum on the sea side only.
  const depth = z => 1 + (z > 2.6 ? 4.2 * Math.max(0, 1 - (z - 2.6) / 13) ** 2 : 0), zs = Array.from({ length: 27 }, (_, i) => -36 + 79 * i / 26);
  for (let i = 0; i + 1 < zs.length; i++) { const p = zs[i], q = zs[i + 1], y0 = Y - .3, a = Y - .3 - depth(p), c = Y - .3 - depth(q);
    for (const s of [1, -1]) { const X = s * (HW - .15), I = s * (HW - .95);
      const f = (x, k) => { const g = [[x, a, p], [x, c, q], [x, y0, q], [x, y0, p]]; b.pushQuad(0, ...(k < 0 ? g : g.reverse()), k * s > 0 ? WHITE : 0xc2c6c5); };
      f(X, s); f(I, -s); const u = [[X, a, p], [X, c, q], [I, c, q], [I, a, p]]; b.pushQuad(0, ...(s > 0 ? u : u.reverse()), 0xb9bfc0, [0, -1, 0]); }
    addBox(i % 2 ? d : b, -HW + .9, HW - .9, Y - .62, Y - .34, p - .1, p + .1, STEEL, 0, { bottom: true }); 
    if (i % 2 === 0) addStrut(d, [-HW + .95, a + .3, p], [HW - .95, Math.min(y0 - .3, c + .3), q], .06, STEEL); }
  for (const s of [1, -1]) { addBox(b, s * HW - .12, s * HW + .12, Y - .42, Y + .12, -36, 43, WHITE, 0, { bottom: true }); addBox(b, s * (HW + .13) - .015, s * (HW + .13) + .015, Y - .28, Y - .14, -8, 43, 0xcfe6ff, GLOW, { bottom: true }); }
  addBox(b, -HW, HW, Y - .42, Y + .12, 42.8, 43, WHITE, 0, { bottom: true });
  // Floor: timber walk on both sides, laminated glass down the middle beyond the pier.
  addBox(b, -HW + .12, HW - .12, Y - .1, Y, -36, -3.4, WOOD, 0, { bottom: true });
  for (const s of [1, -1]) addBox(b, Math.min(s * 1.45, s * (HW - .12)), Math.max(s * 1.45, s * (HW - .12)), Y - .1, Y, 3.4, 42.8, WOOD, 0, { bottom: true });
  b.pushQuad(GLASS, [-1.45, Y - .02, 42.8], [1.45, Y - .02, 42.8], [1.45, Y - .02, 4.5], [-1.45, Y - .02, 4.5], 0x86b3c0, [0, 1, 0]); 
  for (let k = 0; k <= 20; k++) addBox(b, -1.45, 1.45, Y - .06, Y, 7 + k * 1.79 - .04, 7 + k * 1.79 + .04, STEEL); addBox(b, -.04, .04, Y - .06, Y, 7, 42.8, STEEL);
  for (let k = 0; k < 60; k++) addBox(d, -HW + .12, HW - .12, Y, Y + .005, -35.5 + k * .48, -35.48 + k * .48, 0x7d5f45);
  // Glass parapets with a steel handrail.
  const guard = (p, q, B = b) => { const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.9)), at = (t, y) => [p[0] + (q[0] - p[0]) * t, Y + y, p[1] + (q[1] - p[1]) * t]; b.pushQuad(GLASS, at(0, .12), at(1, .12), at(1, 1.25), at(0, 1.25), 0xb7d0d3); addStrut(b, at(0, 1.32), at(1, 1.32), .05, STEEL); for (let k = 0; k <= n; k++) addStrut(k % 4 ? d : B, at(k / n, 0), at(k / n, 1.32), .04, STEEL); };
  for (const s of [1, -1]) { guard([s * HW, 4.1], [s * HW, 25.5]); guard([s * HW, 40.6], [s * HW, 43]); guard([s * HW, -4.1], [s * HW, -25]); }
  guard([-HW, 42.95], [-.9, 42.95]); guard([.9, 42.95], [HW, 42.95]);
  // White drum, wider at the top, and four bowed ribs that meet over the deck and open again like petals.
  const DT = Y - 5.3, RED = 0xb23038, TOP = Y + 16.8;
  lathe(b, 0, 0, [[3.75, -12], [3.95, -4], [4.65, DT - .25], [4.72, DT - .2], [4.72, DT], [0, DT]], WHITE, { sides: 32 });
  lathe(d, 0, 0, [[3.97, -3.4], [4.0, -3.1]], 0xa9abaa, { sides: 32 }); lathe(d, 0, 0, [[4.42, DT - 3], [4.43, DT - 2.95]], 0xb4b6b4, { sides: 32 });
  addBox(d, -.7, .7, -4.2, -2.2, 3.7, 4.12, 0x7f888c);
  const K = [[0, 3.45], [.12, 3.85], [.26, 4.02], [.42, 3.55], [.58, 2.5], [.72, 1.4], [.82, .95], [.9, 1.25], [1, 2.4]];
  const rad = t => { let i = 0; while (i < K.length - 2 && K[i + 1][0] < t) i++; const [[a, u], [c, v]] = [K[i], K[i + 1]], f = (t - a) / (c - a), m0 = i ? (v - K[i - 1][1]) / (c - K[i - 1][0]) : (v - u) / (c - a), m1 = i + 2 < K.length ? (K[i + 2][1] - u) / (K[i + 2][0] - a) : (v - u) / (c - a), h = c - a; return u * (1 + 2 * f) * (1 - f) ** 2 + m0 * h * f * (1 - f) ** 2 + v * f * f * (3 - 2 * f) + m1 * h * f * f * (f - 1); };
  for (let q = 0; q < 4; q++) { const A = Math.PI / 4 + q * Math.PI / 2, ca = Math.cos(A), sa = Math.sin(A), n = 16, H0 = DT, H1 = TOP + (q % 2 ? .4 : -.3);
    const at = (t, w, o) => { const y = H0 + (H1 - H0) * t, e = .001, sl = (rad(Math.min(1, t + e)) - rad(Math.max(0, t - e))) / ((Math.min(1, t + e) - Math.max(0, t - e)) * (H1 - H0)), l = Math.hypot(1, sl), R0 = rad(t) + o / l; return [ca * R0 - sa * w, y - o * sl / l, sa * R0 + ca * w]; };
    const wd = t => .78 - .26 * t, th = t => .85 - .4 * t;
    for (let i = 0; i < n; i++) { const t = i / n, u = (i + 1) / n, w = wd(t), v = wd(u), o = th(t), m = th(u);
      b.pushQuad(0, at(t, -w, 0), at(u, -v, 0), at(u, v, 0), at(t, w, 0), RED, [-ca, 0, -sa]);
      b.pushQuad(0, at(t, -w, o), at(u, -v, m), at(u, v, m), at(t, w, o), WHITE, [ca, 0, sa]);
      for (const k of [-1, 1]) { b.pushQuad(0, at(t, k * w, 0), at(u, k * v, 0), at(u, k * v, m), at(t, k * w, o), i % 2 ? 0xc64a4e : WHITE, [-sa * k, 0, ca * k]);
        const h = (t + u) / 2, wh = wd(h), oh = th(h); b.pushTri(0, at(t, k * (w + .012), o * .1), at(h, k * (wh + .012), oh), at(u, k * (v + .012), m * .1), i % 2 ? WHITE : RED, [-sa * k, 0, ca * k]); }
      // Slanting red strips over the white outer lattice.
      for (const f of [0, .5]) { const g = t + f / n, e = g + .55 / n; b.pushQuad(0, at(g, -wd(g), th(g) + .02), at(g + .2 / n, -wd(g), th(g) + .02), at(e + .2 / n, wd(e), th(e) + .02), at(e, wd(e), th(e) + .02), f ? 0xbd4147 : RED, [ca, 0, sa]); } }
    b.pushQuad(0, at(1, -wd(1), 0), at(1, wd(1), 0), at(1, wd(1), th(1)), at(1, -wd(1), th(1)), RED, [0, 1, 0]);
    addBox(b, ca * 3.75 - .95, ca * 3.75 + .95, DT, DT + .35, sa * 3.75 - .95, sa * 3.75 + .95, 0x8e2b32);
    lathe(d, ca * 2.6, sa * 2.6, [[.16, DT], [.16, DT + .2]], 0xffe9c8, { sides: 8, bucket: GLOW }); }
  for (const y of [.8, .85]) tube(b, Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU, t = y; return [Math.cos(a) * (rad(t) + .2), DT + (TOP - DT) * t, Math.sin(a) * (rad(t) + .2)]; }), .13, RED, { sides: 5, closed: true });
  tube(b, [[0, TOP - 2, 0], [0, TOP + 2.6, 0]], .035, STEEL, { sides: 4 }); addBox(b, -.12, .12, TOP + 2.5, TOP + 2.75, -.12, .12, 0xff8a6a, GLOW);
  const stay = (p, q, B = b) => { const n = 1; for (const a of [[0, 1, 0], [1, 0, 0]]) B.pushQuad(0, ...[[p, -1], [q, -1], [q, 1], [p, 1]].map(([v, k]) => v.map((c, m) => c + a[m] * .06 * k)), STEEL, a[0] ? [0, 1, 0] : [1, 0, 0]); };
  for (const s of [1, -1]) { for (const [k, z] of [11, 17, 23, 40].entries()) stay([s * .75, TOP - 3.6 - k * .45, .8], [s * HW, Y + .1, z]); for (const [k, z] of [-10, -16, -22, -28, -34].entries()) stay([s * .75, TOP - 3.6 - k * .5, -.8], [s * HW, Y + .1, z]); }
  // Delta shaped platform at the tip: glass floor on white joists, an edge beam and a parapet all round.
  for (const s of [1, -1]) { const A = [s * HW, 25.5], T = [s * 15.2, 31], C = [s * HW, 40.6], m = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t), g = [s * (HW + 4.2), 32.2], v3 = (p, y) => [p[0], y, p[1]];
    b.pushTri(GLASS, v3(A, Y - .02), v3(T, Y - .02), v3(C, Y - .02), 0x8fc0c0, [0, 1, 0]);
    for (const [p, q] of [[A, T], [T, C]]) { const e = [q[1] - p[1], p[0] - q[0]], k = s; for (const [y0, y1, hex] of [[Y - .75, Y + .08, WHITE]]) b.pushQuad(0, v3(p, y0), v3(p, y1), v3(q, y1), v3(q, y0), hex, [e[0] * k, 0, e[1] * k]);
      const pi = m(p, g, .05), qi = m(q, g, .05); b.pushQuad(0, v3(p, Y + .08), v3(q, Y + .08), v3(qi, Y + .08), v3(pi, Y + .08), WHITE, [0, 1, 0]); b.pushQuad(0, v3(pi, Y - .75), v3(pi, Y + .08), v3(qi, Y + .08), v3(qi, Y - .75), 0xb9bfc0, [-e[0] * k, 0, -e[1] * k]); b.pushQuad(0, v3(p, Y - .75), v3(q, Y - .75), v3(qi, Y - .75), v3(pi, Y - .75), 0xaeb4b5, [0, -1, 0]); guard(p, q); }
    for (const f of [.36, .68]) { const P = [A, T, C].map(p => m(p, g, f)); for (let k = 0; k < 3; k++) { const [p, q] = [P[k], P[(k + 1) % 3]]; addStrut(b, v3(p, Y - .1), v3(q, Y - .1), .11, WHITE); } }
    for (let k = 1; k < 9; k++) addStrut(k % 2 ? d : b, v3(m(A, T, k / 9), Y - .14), v3(m(C, T, k / 9), Y - .14), .07, STEEL);
    for (const [k, [p, q, t]] of [[T, A, 0], [T, A, .3], [T, A, .6], [T, C, .35]].entries()) stay([s * .6, TOP - 3.4 - k * .35, 1], v3(m(p, q, t), Y + .1)); }
  // Swing under a tall white portal, reached by a low timber stage.
  addBox(b, -1.5, 1.5, Y, Y + .5, 33.4, 37.6, WOOD, 0); for (let k = 0; k < 3; k++) addBox(b, -1.5, 1.5, Y, Y + .13 * (3 - k), 33.4 - .35 * (k + 1), 33.4 - .35 * k, WOOD);
  for (const x of [-1.45, 1.45]) { addStrut(b, [x, Y + 1.5, 33.5], [x, Y + 1.5, 37.5], .05, STEEL); for (let k = 0; k < 4; k++) addStrut(b, [x, Y + .4, 33.5 + k * 1.33], [x, Y + 1.5, 33.5 + k * 1.33], .04, STEEL); }
  for (const s of [1, -1]) { tube(b, [[s * 1.95, Y - .3, 38.4], [s * 1.95, Y + 8.6, 38.4]], .24, WHITE, { sides: 10 }); lathe(b, s * 1.95, 38.4, [[.24, Y + 8.6], [0, Y + 8.72]], WHITE, { sides: 10 }); }
  addStrut(b, [-1.95, Y + 8.3, 38.4], [1.95, Y + 8.3, 38.4], .17, WHITE);
  for (const s of [1, -1]) tube(b, [[s * 1.2, Y + 8.2, 38.4], [s * .45, Y + 1.1, 38.4]], .03, 0x6c7376, { sides: 4 });
  addBox(b, -.6, .6, Y + 1, Y + 1.09, 38.15, 38.65, 0x8a5c40, 0, { bottom: true }); addBox(b, -.6, .6, Y + 1.5, Y + 1.8, 38.62, 38.68, 0x8a5c40);
  // Round hilltop court, level with the deck, with a crescent cafe house on its east side.
  const cx = 15, cz = -16, G = 6.5, r = 17, B = R.b, D = R.d, P = (a, q, y) => [cx + Math.cos(a) * q, y, cz + Math.sin(a) * q];
  lathe(B, cx, cz, [[r + .35, -9], [r, G - .5]], 0xa79f90, { sides: 40 }); lathe(B, cx, cz, [[r, G - .5], [r + .25, G - .45], [r + .25, G + .05], [0, G + .05]], 0xbab5a9, { sides: 40 });
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; D.pushQuad(0, P(a - .002, r + .33, G - 5), P(a + .002, r + .33, G - 5), P(a + .002, r + .1, G - .6), P(a - .002, r + .1, G - .6), 0x857d70); }
  for (const y of [1, 3, 5]) lathe(D, cx, cz, [[r + .36 - (y + 9) * .023, y], [r + .36 - (y + 9) * .023, y + .06]], 0x857d70, { sides: 40 });
  for (const q of [9.4, 12.6, 15.6]) lathe(D, cx, cz, [[q + .06, G + .07], [q, G + .07]], 0x8f897d, { sides: 40 });
  // Planted ring garden on the sea side.
  lathe(B, 4.8, -17, [[6.2, G + .05], [6.2, G + .5], [5.8, G + .5], [5.8, G + .32], [2.6, G + .36]], 0xc4bfb3, { sides: 28 }); lathe(B, 4.8, -17, [[5.8, G + .36], [2.7, G + .44], [2.6, G + .2]], 0x86845a, { sides: 24 }); lathe(B, 4.8, -17, [[1.5, G + .06], [1.4, G + .5], [0, G + .7]], 0x7c7d52, { sides: 14 });
  for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + .2; lathe(D, 4.8 + Math.cos(a) * 4.2, -17 + Math.sin(a) * 4.2, [[.1, G + .3], [.62, G + .6], [.5, G + 1], [0, G + 1.25]], k % 2 ? 0x6e7650 : 0x7e8259, { sides: 7 }); }
  // Cafe: glass front toward the sea along the inner arc, solid outer wall, thin roof.
  const a0 = -1.05, a1 = 1.75, ri = 10.4, ro = 16.4, N = 18, H = G + 4.1, at = i => a0 + (a1 - a0) * i / N;
  for (let i = 0; i < N; i++) { const p = at(i), q = at(i + 1), n = [-Math.cos((p + q) / 2), 0, -Math.sin((p + q) / 2)], lit = i % 4 === 1;
    B.pushQuad(lit ? GLOW : GLASS, P(p, ri, G + .1), P(q, ri, G + .1), P(q, ri, H - .5), P(p, ri, H - .5), lit ? 0xe6d9bd : 0x4d6974, n); B.pushQuad(0, P(p, ri, H - .5), P(q, ri, H - .5), P(q, ri, H), P(p, ri, H), WHITE, n);
    B.pushQuad(0, P(p, ro, G), P(q, ro, G), P(q, ro, H), P(p, ro, H), i % 6 > 3 ? 0xa5653f : 0x63676a, n.map(v => -v)); if (i % 3 === 1) B.pushQuad(GLASS, P(p, ro + .04, G + 1.2), P(q, ro + .04, G + 1.2), P(q, ro + .04, G + 2.9), P(p, ro + .04, G + 2.9), 0x4d6974, n.map(v => -v));
    addStrut(i % 2 ? D : B, P(p, ri - .06, G + .05), P(p, ri - .06, H - .4), .07, STEEL); D.pushQuad(0, P(p, ri - .05, G + 2.5), P(q, ri - .05, G + 2.5), P(q, ri - .05, G + 2.58), P(p, ri - .05, G + 2.58), STEEL, n);
    B.pushQuad(0, P(p, ri - 1.3, H + .35), P(q, ri - 1.3, H + .35), P(q, ro + .3, H + .35), P(p, ro + .3, H + .35), 0xcfcbc1, [0, 1, 0]); B.pushQuad(0, P(p, ri - 1.3, H), P(q, ri - 1.3, H), P(q, ro + .3, H), P(p, ro + .3, H), 0xb9b4a8, [0, -1, 0]);
    B.pushQuad(0, P(p, ri - 1.3, H), P(q, ri - 1.3, H), P(q, ri - 1.3, H + .35), P(p, ri - 1.3, H + .35), WHITE, n); B.pushQuad(0, P(p, ro + .3, H), P(q, ro + .3, H), P(q, ro + .3, H + .35), P(p, ro + .3, H + .35), WHITE, n.map(v => -v)); }
  for (const [a, s] of [[a0, -1], [a1, 1]]) { const n = [-Math.sin(a) * s, 0, Math.cos(a) * s]; B.pushQuad(0, P(a, ri, G), P(a, ro, G), P(a, ro, H), P(a, ri, H), 0x63676a, n); B.pushQuad(0, P(a, ri - 1.3, H), P(a, ro + .3, H), P(a, ro + .3, H + .35), P(a, ri - 1.3, H + .35), WHITE, n); }
  // Railing round the open part of the court; gaps at the two bridges.
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, c = a + TAU / 40, m = (a + c) / 2, x = Math.cos(m) * r, z = Math.sin(m) * r, sa = Math.atan2(z, x); if (sa > a0 - .05 && sa < a1 + .05 || Math.abs(z - .7) < 2.4 && x < 0 || Math.abs(sa + 2.13) < .16) continue;
    B.pushQuad(GLASS, P(a, r - .1, G + .1), P(c, r - .1, G + .1), P(c, r - .1, G + 1.15), P(a, r - .1, G + 1.15), 0xb7d0d3); addStrut(B, P(a, r - .1, G + 1.2), P(c, r - .1, G + 1.2), .045, STEEL); addStrut(D, P(a, r - .1, G), P(a, r - .1, G + 1.2), .04, STEEL); }
  // Second footbridge to the lift tower at the car park.
  const p0 = [5.6, -30.6], p1 = [-12, -55.5], l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), F = placedL(R, { x: p0[0], z: p0[1], y: G, ry: Math.atan2(p1[0] - p0[0], p1[1] - p0[1]) });
  addBox(F.b, -1.9, 1.9, -.75, -.05, 0, l, WHITE, 0, { bottom: true }); addBox(F.b, -1.6, 1.6, -.05, .03, 0, l, 0xa39e93);
  for (const s of [1, -1]) { F.b.pushQuad(GLASS, [s * 1.75, .05, 0], [s * 1.75, .05, l], [s * 1.75, 1.15, l], [s * 1.75, 1.15, 0], 0xb7d0d3); addStrut(F.b, [s * 1.75, 1.2, 0], [s * 1.75, 1.2, l], .05, STEEL); for (let k = 0; k <= 16; k++) addStrut(k % 4 ? F.d : F.b, [s * 1.75, 0, l * k / 16], [s * 1.75, 1.2, l * k / 16], .04, STEEL); }
  tube(F.b, [[0, -13, l * .52], [0, -.7, l * .52]], .55, CONC, { sides: 10 });
  const E = placedL(R, { x: -14.5, z: -58.9, y: G, ry: Math.atan2(p1[0] - p0[0], p1[1] - p0[1]) });
  addBox(E.b, -2.6, 2.6, -14, 4.2, -2.4, 2.6, 0x4d7c78, GLASS); addBox(E.b, -2.9, 2.9, 4.2, 4.6, -2.7, 2.9, WHITE, 0, { bottom: true }); for (const [x, z] of [[-2.6, -2.4], [2.6, -2.4], [-2.6, 2.6], [2.6, 2.6]]) addBox(E.b, x - .16, x + .16, -14, 4.2, z - .16, z + .16, 0x3d7a63);
  for (let y = -12; y < 4; y += 1.9) for (const s of [1, -1]) { addBox(E.d, s * 2.62 - .05, s * 2.62 + .05, y, y + .18, -2.4, 2.6, 0x3d7a63); addBox(E.d, -2.6, 2.6, y, y + .1, (s > 0 ? 2.62 : -2.42) - .03, (s > 0 ? 2.62 : -2.42) + .03, STEEL); }
  lamp(E, 0, 3.9, -2.7, 1.6, .1, .3); addBox(E.b, 2.6, 7.6, -7.5, -7.2, -2, 2.2, WHITE, 0, { bottom: true }); for (const z of [-1.7, 1.9]) addBox(E.b, 7.2, 7.4, -13, -7.5, z - .1, z + .1, STEEL);
  return R;
}
