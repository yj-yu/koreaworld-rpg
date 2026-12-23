// Old main building of the provincial hospital (1928): red brick on granite, arched porch, square tower, dormers, L plan.
import { createLeveled, addStrut, lathe, ribbon } from '../leveled-kit.mjs';
import { frame, hash, pane, GLASS, GLOW } from './kit.mjs';

// Local u runs along the long front (77.4 m from the map), v goes south; the front faces north, v = -8.
export const F = frame([75.2, 18.8], 0, 0);
export function build() {
  const L = createLeveled({ seed: 3, flat: true, emissive: [1, .84, .58] }), { b, d } = L;
  const C = { brick: 0xa96f5c, brickD: 0x8e5b4a, gran: 0xc2bdb1, granD: 0xa19b8f, roof: 0x62686b, roofD: 0x4e5457, sash: 0xd6d3ca, wood: 0x6d4f3a };
  const X = 38.7, V0 = -8, V1 = 7, FL = 1.3, MID = 5.75, EAVE = 10.35, P = F.P;
  const n3 = e => e.p(0, 0, 1).map((v, i) => v - e.p(0, 0, 0)[i]);
  // Brick wall with granite plinth, string courses, frieze of teeth and a cornice.
  const wall = (e, { s0 = 0, s1 = e.len, fine = true } = {}) => {
    e.quad(b, s0, s1, -5, FL, .14, C.granD); b.pushQuad(0, e.p(s0, FL, .14), e.p(s1, FL, .14), e.p(s1, FL, 0), e.p(s0, FL, 0), C.gran, [0, 1, 0]);
    e.quad(b, s0, s1, FL, EAVE, 0, C.brick);
    e.bar(b, s0, s1, MID - .28, MID, 0, .12, C.gran); e.bar(b, s0, s1, 9.62, 9.86, 0, .1, C.gran); e.bar(b, s0, s1, EAVE - .22, EAVE, 0, .45, C.gran);
    for (let y = FL + .35; y < 9.5; y += .56) e.quad(d, s0, s1, y, y + .03, .012, C.brickD);
    if (!fine) return;
    e.quad(d, s0, s1, FL + .62, FL + .8, .03, C.gran); e.quad(d, s0, s1, MID + .62, MID + .78, .03, C.gran);
    for (let y = .25; y < FL - .1; y += .5) e.quad(d, s0, s1, y, y + .04, .15, 0x8a857a);
    const n = Math.round((s1 - s0) / .62); for (let i = 0; i < n; i++) { const s = s0 + (i + .5) * (s1 - s0) / n; e.quad(d, s - .15, s + .15, EAVE - .46, EAVE - .22, .13, C.gran); }
  };
  const bay = (e, m, k, fine) => {
    const lit = q => hash(k, q, 5) < .16, w = .68, o = { glow: 0x5d6a70, sill: null, trim: fine ? .13 : 0, frame: C.brickD, sash: C.sash, glass: 0x4b5a63, cols: 2, rows: 2 };
    pane(L, e, m - w, m + w, FL + .8, FL + 3.1, { ...o, lit: lit(1), rows: 3 });
    pane(L, e, m - w, m + w, MID + .78, MID + 2.6, { ...o, lit: lit(2), arch: w, seg: 5 });
    // Granite key stones: a flat arch below, a wedge above.
    e.quad(b, m - w - .16, m + w + .16, FL + 3.1, FL + 3.42, .05, C.brickD); e.quad(fine ? b : d, m - .13, m + .13, FL + 3.06, FL + 3.5, .1, C.gran); e.quad(d, m - .12, m + .12, MID + 2.6 + w - .04, MID + 2.6 + w + .32, .1, C.gran);
  };
  const run = (e, s0, s1, n, seed, fine) => { const w = (s1 - s0) / n; for (let i = 0; i < n; i++) bay(e, s0 + (i + .5) * w, seed * 40 + i, fine); };
  // Long front, both sides of the centre, with shallow end pavilions.
  const C0 = -6.4, C1 = 6.4, front = (u0, u1, v) => F.E([u0, v], [u1, v], 1);
  for (const [u0, u1, k] of [[-X + 9, C0, 1], [C1, X - 9, 2]]) { const e = front(u0, u1, V0); wall(e); for (let i = 0; i < 6; i++) bay(e, .62 + (e.len - 1.24) * ((i >> 1) + .5) / 3 + (i % 2 ? 1.12 : -1.12), k * 40 + i, true); // windows in pairs between pilasters
    for (const s of [0, 1, 2, 3].map(i => .62 + (e.len - 1.24) * i / 3)) { e.bar(b, s - .3, s + .3, FL, 9.62, 0, .16, C.brickD); e.bar(d, s - .38, s + .38, 9.2, 9.62, 0, .24, C.gran); } }
  for (const [u0, u1, k] of [[-X, -X + 9, 3], [X - 9, X, 4]]) { const v = V0 - .8, e = front(u0, u1, v); wall(e); run(e, .9, e.len - .9, 2, k, true);
    for (const s of [.45, e.len - .45]) e.bar(b, s - .45, s + .45, FL, EAVE, 0, .1, C.brickD); for (let y = FL + .3; y < 9.4; y += 1.1) for (const s of [.45, e.len - .45]) e.quad(d, s - .47, s + .47, y, y + .45, .12, C.gran);
    for (const [q, r] of [[u0, 1], [u1, -1]]) { const w = r > 0 ? F.E([q, V0], [q, v], 1) : F.E([q, v], [q, V0], 1); wall(w, { fine: false }); }
    // Curved parapet over each end pavilion.
    const N = 8, yT = i => EAVE + .5 + 1.5 * Math.sin(Math.PI * i / N); for (let i = 0; i < N; i++) { const a = e.len * i / N, c = e.len * (i + 1) / N; for (const o of [.1, -.35]) b.pushQuad(0, e.p(a, EAVE, o), e.p(a, yT(i), o), e.p(c, yT(i + 1), o), e.p(c, EAVE, o), C.brick, n3(e).map(t => o > 0 ? t : -t)); b.pushQuad(0, e.p(a, yT(i), .22), e.p(a, yT(i), -.45), e.p(c, yT(i + 1), -.45), e.p(c, yT(i + 1), .22), C.gran, [0, 1, 0]); b.pushQuad(0, e.p(a, yT(i) - .22, .22), e.p(a, yT(i), .22), e.p(c, yT(i + 1), .22), e.p(c, yT(i + 1) - .22, .22), C.gran, n3(e)); }
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, c = (i + 1) / 10 * 6.283, m = e.len / 2, y = EAVE + .95, q = (t, r) => e.p(m + Math.cos(t) * r, y + Math.sin(t) * r, .14); b.pushTri(0, e.p(m, y, .14), q(a, .42), q(c, .42), C.gran, n3(e)); }
  }
  // Ends, back and the rear wing at the east end.
  const W0 = X - 15, W1 = 16.4;
  for (const [p, q, n, k] of [[[X, V0], [X, W1], 6, 6], [[-X, V1], [-X, V0], 4, 7], [[W0, V1], [-X, V1], 15, 8], [[X, W1], [W0, W1], 4, 9], [[W0, W1], [W0, V1], 2, 10]]) { const e = F.E(p, q, 1); wall(e, { fine: false }); run(e, .6, e.len - .6, n, k, false); }
  // Centre: projecting brick bay, porch with round arches, stepped gable, square tower.
  const cv = V0 - 1.6, ce = front(C0, C1, cv); wall(ce, { s0: 0, s1: ce.len }); for (const [q, r] of [[C0, 1], [C1, -1]]) wall(r > 0 ? F.E([q, V0], [q, cv], 1) : F.E([q, cv], [q, V0], 1), { fine: false });
  for (const m of [1.25, ce.len - 1.25]) bay(ce, m, 300 + m, true);
  for (const [m, w, r] of [[ce.len / 2 - 2.6, .6, .6], [ce.len / 2, 1.05, 1.05], [ce.len / 2 + 2.6, .6, .6]]) pane(L, ce, m - w, m + w, MID + .78, MID + 2.4, { arch: r, seg: 7, sill: null, frame: C.gran, trim: .2, cols: w > 1 ? 4 : 2, rows: 2, sash: C.sash, glass: 0x4b5a63, glow: 0x5d6a70, lit: w > 1 });
  for (const s of [.32, 4.35 - 2, ce.len - 2.35, ce.len - .32]) { ce.bar(b, s - .3, s + .3, FL, 9.62, 0, .18, C.brickD); ce.bar(b, s - .4, s + .4, 9.2, 9.62, 0, .28, C.gran); ce.bar(d, s - .4, s + .4, FL, FL + .5, 0, .28, C.gran); }
  { // Pediment.
    const m = ce.len / 2, w = 6.4, h = 2.5; for (const o of [.12, -.4]) b.pushTri(0, ce.p(m - w, EAVE, o), ce.p(m, EAVE + h, o), ce.p(m + w, EAVE, o), C.brick, n3(ce).map(t => o > 0 ? t : -t));
    for (const k of [-1, 1]) { const p = ce.p, a = [m + k * (w + .3), EAVE], c = [m, EAVE + h + .12]; b.pushQuad(0, p(...a, -.45), p(...c, -.45), p(...c, .5), p(...a, .5), C.gran, [0, 1, 0]); b.pushQuad(0, p(...a, .5), p(...c, .5), p(c[0], c[1] - .42, .5), p(a[0], a[1] - .3, .5), C.gran, n3(ce)); b.pushQuad(0, p(a[0], a[1] - .3, .5), p(c[0], c[1] - .42, .5), p(c[0], c[1] - .42, .1), p(a[0], a[1] - .3, .1), C.granD, [0, -1, 0]); }
    for (let i = 0; i < 12; i++) { const q = t => ce.p(m + Math.cos(t) * .62, EAVE + 1.05 + Math.sin(t) * .62, .16), r = t => ce.p(m + Math.cos(t) * .42, EAVE + 1.05 + Math.sin(t) * .42, .19); b.pushTri(0, ce.p(m, EAVE + 1.05, .16), q(i * .5236), q((i + 1) * .5236), C.gran, n3(ce)); d.pushTri(0, ce.p(m, EAVE + 1.05, .19), r(i * .5236), r((i + 1) * .5236), 0x59646a, n3(ce)); } }
  const arch = (e, s0, s1, y1, m, r, ys, hex, o = 0, y0 = FL) => { const n = n3(e), N = 8; e.quad(b, s0, m - r, y0, y1, o, hex); e.quad(b, m + r, s1, y0, y1, o, hex); const A = i => [m - Math.cos(i / N * Math.PI) * r, ys + Math.sin(i / N * Math.PI) * r];
    for (let i = 0; i < N; i++) { const p = A(i), q = A(i + 1); b.pushQuad(0, e.p(...p, o), e.p(p[0], y1, o), e.p(q[0], y1, o), e.p(...q, o), hex, n); b.pushQuad(0, e.p(...p, o), e.p(...q, o), e.p(...q, o - .7), e.p(...p, o - .7), C.gran, [0, -1, 0]); const u = i => [m - Math.cos(i / N * Math.PI) * (r + .32), ys + Math.sin(i / N * Math.PI) * (r + .32)]; b.pushQuad(0, e.p(...p, o + .05), e.p(...u(i), o + .05), e.p(...u(i + 1), o + .05), e.p(...q, o + .05), C.gran, n); }
    for (const [s, k] of [[m - r, 1], [m + r, -1]]) { b.pushQuad(0, e.p(s, y0, o), e.p(s, ys, o), e.p(s, ys, o - .7), e.p(s, y0, o - .7), hex, [e.dx * k, 0, e.dz * k]); e.bar(b, s - .2 - (k > 0 ? .15 : -.15), s + .2 - (k > 0 ? .15 : -.15), ys - .25, ys, o, o + .1, C.gran); }
    e.quad(b, m - .22, m + .22, ys + r - .05, ys + r + .55, o + .12, C.gran); };
  { // Porch, 7.6 m wide and 4.6 m deep, one large arch in front and one on each side.
    const w = 3.8, v = cv - 4.6, T = 5.65, f = front(-w, w, v); arch(f, 0, 7.6, T, 3.8, 1.75, 3.35, C.brick); arch(F.E([-w, cv], [-w, v], 1), 0, 4.6, T, 2.2, 1.3, 3.35, C.brick); arch(F.E([w, v], [w, cv], 1), 0, 4.6, T, 2.4, 1.3, 3.35, C.brick);
    for (const s of [.62, 6.98]) { f.bar(b, s - .42, s + .42, FL, T, 0, .22, C.brickD); f.bar(b, s - .52, s + .52, FL, FL + .55, 0, .32, C.gran); f.bar(b, s - .52, s + .52, T - .45, T, 0, .32, C.gran); }
    F.box(b, -w, w, -4.5, FL - .02, v, cv, C.granD); F.box(b, -w - .35, w + .35, T, T + .35, v - .4, cv, C.gran, 0, ''); F.quad(b, [-w, T - .02, v], [w, T - .02, v], [w, T - .02, cv], [-w, T - .02, cv], 0xbdb6a7, 0, [0, -1, 0]);
    // Balustrade on the porch roof.
    for (const [p, q] of [[[-w, v], [w, v]], [[-w, cv], [-w, v]], [[w, v], [w, cv]]]) { const e = F.E(p, q, 1); e.bar(b, 0, e.len, T + 1, T + 1.18, -.15, .1, C.gran); const n = Math.round(e.len / .42); for (let i = 0; i <= n; i++) { const s = i * e.len / n; e.quad(i % 9 === 0 ? b : d, s - .08, s + .08, T + .35, T + 1, .02, C.gran); } }
    for (const u of [-w, 0 - w / 3, w / 3, w]) F.box(b, u - .24, u + .24, T + .35, T + 1.35, v - .16, v + .32, C.gran);
    // Doors under a fanlight, lamp, steps.
    pane(L, ce, 4.75, 8.05, FL + .05, FL + 2.5, { cols: 4, rows: 1, sill: null, frame: C.wood, sash: C.wood, glass: 0x59666c }); pane(L, ce, 4.75, 8.05, FL + 2.75, FL + 2.85, { arch: .95, seg: 8, sill: null, frame: C.wood, sash: C.wood, glow: 0x7a7d74, lit: true, trim: .1 }); ce.quad(b, 4.75, 8.05, FL + 2.5, FL + 2.75, .06, C.wood);
    const [lx, lz] = F.T(0, v + 2.3); lathe(b, lx, lz, [[.05, T - .95], [.26, T - .75], [.2, T - .4], [.04, T - .3]], 0xffe2a8, { sides: 6, bucket: GLOW, hard: true }); addStrut(d, [lx, T - .3, lz], [lx, T, lz], .03, C.roofD);
    for (let i = 0; i < 13; i++) F.box(b, -2.6, 2.6, i === 12 ? -2.5 : FL - (i + 2) * .165, FL - (i + 1) * .165, v - (i + 1) * .34, v - i * .34, 0xb3aea3, 0, 'bs');
    for (const u of [-3.1, 3.1]) { F.box(b, u - .42, u + .42, -3, FL - .3, v - 3.6, v, C.gran); const [x, z] = F.T(u, v - 3.1); addStrut(b, [x, FL - .3, z], [x, FL + 1.5, z], .06, C.roofD); lathe(b, x, z, [[.08, FL + 1.5], [.2, FL + 1.62], [.23, FL + 1.95], [.05, FL + 2.15]], 0xffe2a8, { sides: 6, bucket: GLOW, hard: true }); } }
  // Roofs: hips with a small flare, ridge caps and chimneys.
  const RIDGE = 14.6, hip = (u0, u1, v0, v1, y0, y1, k = 1) => { const m = (v0 + v1) / 2, r = (v1 - v0) / 2 * k, along = u1 - u0 > v1 - v0; if (!along) return; const A = [u0 + r, y1, m], B = [u1 - r, y1, m];
    F.quad(b, [u0, y0, v0], [u1, y0, v0], B, A, C.roof, 0, [0, .85, -.5]); F.quad(b, [u0, y0, v1], A, B, [u1, y0, v1], C.roof, 0, [0, .85, .5]); F.tri(b, [u0, y0, v0], A, [u0, y0, v1], C.roof, 0, [-.5, .85, 0]); F.tri(b, [u1, y0, v0], [u1, y0, v1], B, C.roof, 0, [.5, .85, 0]);
    for (const [p, q] of [[A, B], [A, [u0, y0, v0]], [A, [u0, y0, v1]], [B, [u1, y0, v0]], [B, [u1, y0, v1]]]) addStrut(b, P(...p), P(...q), .13, C.roofD); };
  const o = .5; hip(-X - o, X + o, V0 - o, V1 + o, EAVE, RIDGE);
  { const m = (W0 + X) / 2, r = (X - W0) / 2 + o, A = [m, RIDGE, -.5], B = [m, RIDGE, W1 + o - r]; F.quad(b, [W0 - o, EAVE, V1], [W0 - o, EAVE, W1 + o], B, A, C.roof, 0, [-.5, .85, 0]); F.quad(b, [X + o, EAVE, W1 + o], [X + o, EAVE, V1 - 4], A, B, C.roof, 0, [.5, .85, 0]); F.tri(b, [W0 - o, EAVE, W1 + o], [X + o, EAVE, W1 + o], B, C.roof, 0, [0, .85, .5]); for (const [p, q] of [[A, B], [B, [W0 - o, EAVE, W1 + o]], [B, [X + o, EAVE, W1 + o]]]) addStrut(b, P(...p), P(...q), .13, C.roofD); }
  for (const y of [.25, .5, .75]) for (const [v, s] of [[V0 - o, 1], [V1 + o, -1]]) { const t = y * 8, g = .05; ribbon(d, [P(-X - o + t, EAVE + y * (RIDGE - EAVE) + g, v + s * t), P(X + o - t, EAVE + y * (RIDGE - EAVE) + g, v + s * t)], .06, C.roofD, { across: F.N(0, .5, s) }); }
  // Roof slope: height at a depth from the front eave.
  const slope = (RIDGE - EAVE) / 8;
  for (const u of [-27, -19, -11.5, 11.5, 19, 27]) for (const s of [-1, 1]) { if (s > 0 && (u > W0 - 3 || Math.abs(u) < 15)) continue;
    const v = s < 0 ? V0 + 1.1 : V1 - 1.1, y = EAVE + 1.6 * slope, h = y + 1.35, back = 1.35 / slope + 1, e = s < 0 ? front(u - .95, u + .95, v) : F.E([u + .95, v], [u - .95, v], 1);
    e.quad(b, 0, 1.9, y - .3, h, 0, C.gran); b.pushTri(0, e.p(0, h, 0), e.p(.95, h + .75, 0), e.p(1.9, h, 0), C.gran, n3(e)); pane(L, e, .42, 1.48, y + .15, y + .85, { arch: .45, seg: 5, sill: null, trim: 0, cols: 2, sash: C.sash, glow: 0x5d6a70, lit: hash(u, s) < .3 });
    for (const k of [0, 1]) { b.pushTri(0, e.p(k * 1.9, y - .1, 0), e.p(k * 1.9, h, 0), e.p(k * 1.9, h, -1.45 / slope), C.gran); b.pushQuad(0, e.p(k * 1.9 + (k ? .15 : -.15), h - .1, .2), e.p(.95, h + .75, .2), e.p(.95, h + .75, -back - 1.1), e.p(k * 1.9 + (k ? .15 : -.15), h - .1, -back), C.roofD, [0, 1, 0]); } }
  for (const [u, v] of [[-23, 2.4], [15.5, 2.4], [33, 8]]) { F.box(b, u - .55, u + .55, 12, 16.3, v - .4, v + .4, C.brick); F.box(b, u - .68, u + .68, 16.3, 16.55, v - .53, v + .53, C.gran, 0, ''); }
  // Square tower behind the pediment with a pyramid roof.
  { const w = 3, v0 = V0 - .6, v1 = v0 + 6, y0 = EAVE - .2, y1 = 16.4; for (const [p, q] of [[[-w, v0], [w, v0]], [[w, v0], [w, v1]], [[w, v1], [-w, v1]], [[-w, v1], [-w, v0]]]) { const e = F.E(p, q, 1); e.quad(b, 0, 6, y0, y1, 0, C.brick); for (const s of [.4, 5.6]) e.bar(b, s - .4, s + .4, y0, y1, 0, .14, C.brickD); e.bar(b, 0, 6, 13.25, 13.45, 0, .2, C.gran); e.bar(b, -.35, 6.35, y1 - .25, y1 + .1, 0, .5, C.gran);
      for (const m of [1.75, 3, 4.25]) pane(L, e, m - .4, m + .4, 13.6, 15.1, { arch: .4, seg: 5, sill: null, frame: C.gran, trim: .1, glass: 0x424d53, cols: 1, rows: 3, sash: C.granD }); for (let i = 0; i < 10; i++) e.quad(d, .3 + i * .6 - .15, .3 + i * .6 + .15, y1 - .52, y1 - .25, .16, C.gran);
      const g = .55, m = 3; b.pushTri(0, e.p(-g, y1 + .1, g), e.p(6 + g, y1 + .1, g), e.p(m, 20.6, -m), C.roof, n3(e).map((t, i) => i === 1 ? .7 : t)); ribbon(b, [e.p(-g, y1 + .12, g), e.p(m, 20.65, -m)], .2, C.roofD); }
    const [x, z] = F.T(0, v0 + 3); lathe(b, x, z, [[.3, 20.3], [.32, 20.7], [.12, 21], [.2, 21.25], [.02, 21.6]], C.gran, { sides: 8 }); addStrut(b, [x, 21.5, z], [x, 23.4, z], .04, C.roofD); }
  for (const u of [-X + 9.25, C0 - .2, C1 + .2, X - 9.25]) addStrut(d, P(u, 0, V0 - .16), P(u, EAVE - .3, V0 - .16), .07, 0x6b7173);
  L.coll = [F.at(-X, X, V0 - .4, V1, 12), F.at(W0, X, V1, W1, 12), F.at(C0, C1, cv, V0, 12), F.at(-3.8, -2, cv - 4.6, cv - 3.8, 6), F.at(2, 3.8, cv - 4.6, cv - 3.8, 6), F.at(-3.6, -2.6, cv - 8.3, cv - 4.6, 3), F.at(2.6, 3.6, cv - 8.3, cv - 4.6, 3)];
  L.plat = [{ ...F.at(-2, 2, cv - 4.6, cv, FL) }, { pts: F.at(-2.6, 2.6, cv - 9, cv - 4.6, 0).pts, slope: [FL - .485 * (cv - 4.6), .4707, 0, -.1176] }];
  L.site = [[-X - 1, V0 - 1.5], [-7, V0 - 1.5], [-4.4, cv - 9.3], [4.4, cv - 9.3], [7, V0 - 1.5], [X + 1, V0 - 1.5], [X + 1, W1 + 1], [W0 - 1, W1 + 1], [W0 - 1, V1 + 1], [-X - 1, V1 + 1]].map(p => F.T(...p));
  return L;
}
