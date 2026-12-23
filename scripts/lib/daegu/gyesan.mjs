// Gyesan Cathedral (1902, enlarged 1918): Latin cross in red and dark grey brick, towers to the west.
import { createLeveled, addBox, addStrut, GLASS, GLOW, slab } from '../leveled-kit.mjs';
import { edge, loft, ngon } from './shapes.mjs';

export function gyesan() {
  const L = createLeveled({ matte: { rough: .9, metal: 0 }, glass: { rough: .3, metal: .1 }, emissive: [1, .8, .5] }), { b, d } = L;
  const C = { red: 0xad7462, redL: 0xb8806c, grey: 0x707074, greyL: 0x87868a, stone: 0xb3aca0, roof: 0x6b7276, roofD: 0x585f63, white: 0xd4d0c6, door: 0x5d4334, glass: 0x4b5f77 };
  const TINT = [0x51677f, 0x6e5b74, 0x57705f, 0x80634a];
  // Round-headed opening on a wall edge: glass, brick ring with keyed colours, reveal, sill.
  const arch = (e, s, w, y0, ys, { ring = .32, o = .16, fill = C.glass, bk = GLASS, hex = C.grey, n = 7, sill = true, bars = true, base = 0 } = {}) => {
    const r = w / 2, P = (a, R, off) => e.p(s - Math.cos(a) * R, ys + Math.sin(a) * R, base + off), out = e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k]);
    b.pushQuad(bk, e.p(s - r, y0, base + .03), e.p(s - r, ys, base + .03), e.p(s + r, ys, base + .03), e.p(s + r, y0, base + .03), fill, out);
    for (let i = 0; i < n; i++) {
      const a = Math.PI * i / n, c = Math.PI * (i + 1) / n;
      b.pushTri(bk, e.p(s, ys, base + .03), P(a, r, .03), P(c, r, .03), fill, out);
      b.pushQuad(0, P(a, r, o), P(a, r + ring, o), P(c, r + ring, o), P(c, r, o), hex, out);
      d.pushQuad(0, P(a, r, .03), P(a, r, o), P(c, r, o), P(c, r, .03), C.greyL); d.pushQuad(0, P(a, r + ring, 0), P(a, r + ring, o), P(c, r + ring, o), P(c, r + ring, 0), hex);
    }
    for (const k of [-1, 1]) { const a = s + k * r, z = s + k * (r + ring); e.quad(b, Math.min(a, z), Math.max(a, z), y0, ys, base + o, hex); d.pushQuad(0, e.p(a, y0, base + .03), e.p(a, ys, base + .03), e.p(a, ys, base + o), e.p(a, y0, base + o), C.greyL); d.pushQuad(0, e.p(z, y0, base), e.p(z, ys, base), e.p(z, ys, base + o), e.p(z, y0, base + o), hex); }
    if (sill) e.bar(b, s - r - ring - .06, s + r + ring + .06, y0 - .24, y0, base, base + o + .12, C.stone);
    if (bars) { e.quad(d, s - .035, s + .035, y0, ys + r * .97, base + .07, C.roofD); for (let y = y0 + .7; y < ys + .1; y += .7) e.quad(d, s - r, s + r, y - .025, y + .025, base + .07, C.roofD); }
  };
  // Brick wall with footing, courses up close and corner strips.
  const wall = (e, y0, y1, { foot = true, hex = C.red, s0 = 0, s1 = e.len } = {}) => {
    e.quad(b, s0, s1, foot ? y0 + .9 : y0, y1, 0, hex);
    if (foot) e.bar(b, s0, s1, -3, y0 + .9, 0, .16, C.stone);
    for (let y = (foot ? y0 + .9 : y0) + .45; y < y1 - .1; y += .45) e.quad(d, s0, s1, y - .012, y + .012, .012, 0x936151);
  };
  const cornice = (e, y, s0 = 0, s1 = e.len, base = 0) => { e.bar(b, s0, s1, y - .55, y - .3, base, base + .14, C.grey); e.bar(b, s0, s1, y - .3, y, base, base + .32, C.greyL); const n = Math.floor((s1 - s0) / .5); for (let k = 0; k < n; k++) e.bar(d, s0 + k * .5 + .12, s0 + k * .5 + .36, y - .82, y - .55, base, base + .14, C.grey); };
  const butt = (e, s, y1, w = .62, base = 0) => { e.bar(b, s - w / 2, s + w / 2, -3, y1 - 1.6, base, base + .72, C.grey); b.pushQuad(0, e.p(s - w / 2, y1 - 1.6, base + .72), e.p(s - w / 2, y1 - .7, base), e.p(s + w / 2, y1 - .7, base), e.p(s + w / 2, y1 - 1.6, base + .72), C.stone); for (const k of [-1, 1]) b.pushTri(0, e.p(s + k * w / 2, y1 - 1.6, base), e.p(s + k * w / 2, y1 - 1.6, base + .72), e.p(s + k * w / 2, y1 - .7, base), C.grey); e.bar(b, s - w / 2 - .05, s + w / 2 + .05, -3, .9, base, base + .82, C.stone); };

  const NW = 3.9, AW = 7.4, X0 = -13.2, T0 = 5.2, T1 = 11.6, TW = 9.7, X1 = 14.2, HA = 6.4, HN = 11.4, HR = 15.8;
  for (const m of [-1, 1]) {
    // Aisle wall, five bays, then the transept arm and one choir bay.
    const e = edge([X0, m * AW], [T0, m * AW], m > 0 ? -1 : 1), bay = e.len / 5;
    wall(e, 0, HA); cornice(e, HA);
    for (let k = 0; k < 5; k++) { const lit = (k + (m > 0 ? 1 : 0)) % 2 === 0; arch(e, (k + .5) * bay, 1.35, 2.1, 4.3, { fill: lit ? 0x88887a : TINT[k % 4], bk: lit ? GLOW : GLASS }); }
    for (let k = 0; k <= 5; k++) butt(e, Math.min(e.len - .31, Math.max(.31, k * bay)), HA + .2);
    b.pushQuad(0, [X0, HA, m * (AW + .45)], [T0, HA, m * (AW + .45)], [T0, 8.6, m * NW], [X0, 8.6, m * NW], C.roof, [0, 1.6, m]);
    const c = edge([X0, m * AW], [X1, m * AW], m > 0 ? -1 : 1); wall(c, 0, HA, { s0: T1 - X0 }); cornice(c, HA, T1 - X0); arch(c, 26.1, 1.1, 2.2, 4.1);
    b.pushQuad(0, [T1, HA, m * (AW + .45)], [X1 + .3, HA, m * (AW + .45)], [X1 + .3, 8.6, m * NW], [T1, 8.6, m * NW], C.roof, [0, 1.6, m]);
    // Clerestory with paired small windows.
    const n = edge([X0, m * NW], [X1, m * NW], m > 0 ? -1 : 1); wall(n, 8.5, HN, { foot: false }); cornice(n, HN);
    for (let k = 0; k < 5; k++) for (const o of [-.62, .62]) arch(n, (k + .5) * bay + o, .72, 9.05, 9.95, { ring: .2, o: .12, n: 5, fill: TINT[(k + 1) % 4], sill: false, bars: false });
    for (let k = 1; k < 5; k++) n.bar(b, k * bay - .25, k * bay + .25, 8.5, HN - .5, 0, .2, C.grey);
    // Transept arm: gable front with a tall triple window and small round window.
    const t = edge([T0, m * TW], [T1, m * TW], m > 0 ? -1 : 1), mid = t.len / 2;
    wall(t, 0, 8.8); b.pushTri(0, t.p(0, 8.8), t.p(mid, 12.7), t.p(t.len, 8.8), C.red, [0, 0, m]);
    for (const [o, h] of [[-1.35, 5.2], [0, 6.2], [1.35, 5.2]]) arch(t, mid + o, .85, 2.3, h, { ring: .22, fill: o ? TINT[2] : 0x88887a, bk: o ? GLASS : GLOW });
    for (const s of [.32, t.len - .32]) butt(t, s, 8.4);
    for (const [s0, s1] of [[0, mid], [t.len, mid]]) { const f = (s, y, o) => t.p(s, y, o), ya = 8.8, yb = 12.7; b.pushQuad(0, f(s0, ya, .22), f(s1, yb, .22), f(s1, yb - .55, .22), f(s0, ya - .55, .22), C.grey, [0, 0, m]); }
    for (const [x, k] of [[T0, -1], [T1, 1]]) { const w = edge([x, m * NW], [x, m * TW], k * m > 0 ? 1 : -1); wall(w, 0, 8.8); cornice(w, 8.8); }
    const xm = (T0 + T1) / 2; for (const k of [-1, 1]) b.pushQuad(0, [xm + k * (3.2 + .45), 8.62, m * (TW + .4)], [xm, 12.85, m * (TW + .4)], [xm, 12.85, 0], [xm + k * (3.2 + .45), 8.62, 0], C.roof, [k * 1.2, 1, 0]);
  }
  // Nave roof with standing seams.
  for (const m of [-1, 1]) { const A = [X0 - .2, HN - .15, m * (NW + .45)], B = [X1 + .35, HN - .15, m * (NW + .45)]; b.pushQuad(0, A, B, [B[0], HR, 0], [A[0], HR, 0], C.roof, [0, 1, m]); for (let x = X0 + .8; x < X1; x += 1.4) d.pushQuad(0, [x - .04, HN - .12, m * (NW + .45)], [x + .04, HN - .12, m * (NW + .45)], [x + .04, HR + .05, 0], [x - .04, HR + .05, 0], C.roofD, [0, 1, m]); for (let x = X0 + .8; x < X1; x += 1.4) if (x < T0 - .3 || x > T1 + .3) d.pushQuad(0, [x - .035, HA + .05, m * (AW + .45)], [x + .035, HA + .05, m * (AW + .45)], [x + .035, 8.64, m * NW], [x - .035, 8.64, m * NW], C.roofD, [0, 1.6, m]); }
  addBox(b, X0, X1 + .35, HR - .1, HR + .14, -.14, .14, C.roofD);
  { b.pushQuad(0, [X1, -3, -NW], [X1, HN, -NW], [X1, HN, NW], [X1, -3, NW], C.red, [1, 0, 0]); b.pushTri(0, [X1, HN, -NW], [X1, HR - .1, 0], [X1, HN, NW], C.red, [1, 0, 0]); for (const m of [-1, 1]) { b.pushQuad(0, [X1, -3, m * NW], [X1, HA, m * NW], [X1, HA, m * AW], [X1, -3, m * AW], C.red, [1, 0, 0]); b.pushTri(0, [X1, HA, m * NW], [X1, 8.6, m * NW], [X1, HA, m * (AW + .45)], C.red, [1, 0, 0]); }
    for (const m of [-1, 1]) { const w = edge([X1, 5.6 - 2], [X1, 5.6 + 2], 1), o = w.p(0, 0, 1)[0] > X1 ? 1 : -1, v = edge([X1, m * 5.75 - 1], [X1, m * 5.75 + 1], o); arch(v, 1, .9, 2.4, 4.4, { ring: .22, fill: TINT[1] }); v.bar(b, -.85, 2.65, -3, .9, 0, .16, C.stone); for (const r of [.55]) { const g = edge([X1, -r], [X1, r], o); arch(g, r, 1, 11.4, 12.6, { ring: .22, fill: TINT[0], sill: true }); } } }
  // Five-sided apse.
  { const P = [[X1, 3.6], [X1 + 2, 3.1], [X1 + 3.4, 1.3], [X1 + 3.4, -1.3], [X1 + 2, -3.1], [X1, -3.6]]; for (let i = 0; i < 5; i++) { const e = edge(P[i], P[i + 1], P[0][1] > 0 ? 1 : -1), k = e.p(e.len / 2, 0, 1)[0] > e.p(e.len / 2, 0)[0] ? e : edge(P[i], P[i + 1], -1); wall(k, 0, 7.4); cornice(k, 7.4); if (i % 4) arch(k, k.len / 2, .95, 2.6, 5, { ring: .24, fill: TINT[i] }); const p = k.p(-.15, 7.4, .3), q = k.p(k.len + .15, 7.4, .3); b.pushTri(0, p, [X1, 10.4, 0], q, C.roof, [q[2] - p[2] ? 1 : 0, 1.2, (p[2] + q[2]) / 4]); } }
  // West front: portal bay between two towers.
  const FX = -17.4, TS = 4.7, zi = 2.75;
  { const e = edge([FX + .5, -zi], [FX + .5, zi], -1), out = e.p(0, 0, 1)[0] < e.p(0, 0, 0)[0] ? e : edge([FX + .5, -zi], [FX + .5, zi], 1), f = out, mid = f.len / 2;
    wall(f, 0, 12.2); b.pushTri(0, f.p(0, 12.2), f.p(mid, 15.6), f.p(f.len, 12.2), C.red, [-1, 0, 0]);
    // Portal: three stepped rings around a timber door.
    for (const [w, o, hex] of [[3.5, .62, C.grey], [2.9, .42, C.redL], [2.35, .22, C.greyL]]) arch(f, mid, w, .5, 3.2, { ring: .3, o, hex, fill: w > 2.4 ? C.redL : C.door, bk: 0, n: 9, sill: false, bars: false });
    arch(f, mid, 2.3, .5, 3.2, { ring: .05, o: .2, hex: C.greyL, fill: C.door, bk: 0, n: 9, sill: false, bars: false, base: .06 });
    f.quad(b, mid - .03, mid + .03, .5, 3.2, .13, 0x33261e); f.quad(b, mid - 1.15, mid + 1.15, 3.15, 3.27, .13, C.stone); for (const k of [-.62, .62]) for (const [y0, y1] of [[.9, 1.7], [1.95, 3]]) f.bar(d, mid + k - .38, mid + k + .38, y0, y1, .09, .14, 0x6d5140);
    // Rose window: grey ring, twelve petals.
    const cy = 8.3, R = 1.75, rp = (a, r, o) => f.p(mid + Math.cos(a) * r, cy + Math.sin(a) * r, o); const N = 24;
    for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, c = (i + 1) / N * Math.PI * 2; b.pushTri(GLOW, rp(0, 0, .05), rp(a, R, .05), rp(c, R, .05), i % 4 < 2 ? 0x8a7568 : 0x73828e, [-1, 0, 0]); b.pushQuad(0, rp(a, R, .22), rp(a, R + .42, .22), rp(c, R + .42, .22), rp(c, R, .22), C.grey, [-1, 0, 0]); b.pushQuad(0, rp(a, R, .05), rp(a, R, .22), rp(c, R, .22), rp(c, R, .05), C.greyL); if (i % 2 === 0) { const g = .055; b.pushQuad(0, rp(a, .4, .12), rp(a + g, R, .12), rp(a - g, R, .12), rp(a - .1, .4, .12), C.white, [-1, 0, 0]); } if (i % 2) d.pushQuad(0, rp(a, R * .62, .1), rp(a, R * .7, .1), rp(c, R * .7, .1), rp(c, R * .62, .1), C.white, [-1, 0, 0]); b.pushTri(0, rp(0, 0, .14), rp(a, .42, .14), rp(c, .42, .14), C.white, [-1, 0, 0]); }
    f.bar(b, 0, f.len, 5.3, 5.6, 0, .28, C.stone); f.bar(b, 0, f.len, 5.05, 5.3, 0, .16, C.grey); cornice(f, 11.6);
    for (const k of [-1.1, 0, 1.1]) arch(f, mid + k, .55, 12.2 - (k ? .1 : 0), 12.9 + (k ? 0 : .7), { ring: .16, o: .1, n: 5, fill: C.greyL, bk: 0, sill: false, bars: false });
    for (const [s0, k] of [[0, 1], [f.len, -1]]) { b.pushQuad(0, f.p(s0, 12.2, .25), f.p(mid, 15.75, .25), f.p(mid, 15.2, .25), f.p(s0, 11.65, .25), C.grey, [-1, 0, 0]); b.pushQuad(0, f.p(s0, 12.2, .25), f.p(mid, 15.75, .25), f.p(mid, 15.75, -3.8), f.p(s0, 12.2, -3.8), C.roof, [0, 1, -k * .9]); }
    addStrut(b, f.p(mid, 15.6, 0), f.p(mid, 17.3, 0), .07, C.white); addStrut(b, f.p(mid - .42, 16.75, 0), f.p(mid + .42, 16.75, 0), .07, C.white);
  }
  for (const m of [-1, 1]) {
    const z0 = m * zi, z1 = m * (zi + TS), cz = (z0 + z1) / 2, cx = FX + TS / 2, h = TS / 2;
    const S = [[cx - h, cz - h], [cx + h, cz - h], [cx + h, cz + h], [cx - h, cz + h]];
    for (let i = 0; i < 4; i++) {
      const e = edge(S[i], S[(i + 1) % 4], 1), front = i === 3, inner = m > 0 ? i === 0 : i === 2, back = i === 1, mid = e.len / 2;
      if (!inner && !back) wall(e, 0, 17.6); else e.quad(b, 0, e.len, 0, 17.6, 0, C.red);
      // Corner strips in dark brick, stage bands.
      for (const s of [.36, e.len - .36]) { e.bar(b, s - .36, s + .36, .9, 17.1, 0, .2, C.grey); if (!inner && !back) for (let y = 1.5; y < 16.8; y += 1.1) e.quad(d, s - .3, s + .3, y, y + .3, .215, C.greyL); }
      for (const y of [5.6, 11.6]) { e.bar(b, 0, e.len, y - .3, y, 0, .3, C.stone); e.bar(b, 0, e.len, y - .55, y - .3, 0, .2, C.grey); }
      if (front) { arch(e, mid, 1.45, .5, 2.9, { fill: C.door, bk: 0, sill: false, bars: false, n: 7 }); e.quad(d, mid - .025, mid + .025, .5, 3.6, .06, 0x33261e); arch(e, mid, 1.15, 6.9, 9.4, { fill: m > 0 ? 0x88887a : TINT[0], bk: m > 0 ? GLOW : GLASS }); }
      else if (!inner && !back) { arch(e, mid, 1.15, 2.1, 4, {}); arch(e, mid, 1.15, 6.9, 9.4, {}); }
      // Belfry: twin louvred arches on every side.
      for (const o of [-.78, .78]) { arch(e, mid + o, 1, 12.5, 15.2, { ring: .24, o: .14, fill: 0x3f4447, bk: 0, bars: false, n: 6 }); for (let k = 0; k < 6; k++) e.bar(d, mid + o - .48, mid + o + .48, 12.65 + k * .43, 12.77 + k * .43, .03, .11, C.greyL); }
      cornice(e, 17.6);
      // Small gable at the foot of the spire.
      b.pushTri(0, e.p(mid - 1.15, 17.6, .18), e.p(mid, 20, .18), e.p(mid + 1.15, 17.6, .18), C.red, e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k])); for (const k of [-1, 1]) { b.pushQuad(0, e.p(mid + k * 1.3, 17.55, .3), e.p(mid, 20.25, .3), e.p(mid, 20.25, -1.2), e.p(mid + k * 1.3, 17.55, -1.2), C.roofD, null); } arch(e, mid, .5, 17.95, 18.5, { ring: .13, o: .08, base: .18, fill: 0x3f4447, bk: 0, sill: false, bars: false, n: 5 });
    }
    slab(b, S, 17.55, C.roof);
    // Octagonal spire with ribs, ball and cross.
    const A = ngon(2.5, 8, cx, cz), B = ngon(.13, 8, cx, cz), K = ngon(1.85, 8, cx, cz); loft(b, A, 17.6, K, 19.6, C.roof); loft(b, K, 19.6, B, 28.4, C.roof);
    for (let i = 0; i < 8; i++) { addStrut(b, [A[i][0], 17.6, A[i][1]], [K[i][0], 19.6, K[i][1]], .07, C.roofD); addStrut(b, [K[i][0], 19.6, K[i][1]], [B[i][0], 28.4, B[i][1]], .055, C.roofD); }
    for (let y = 21; y < 27.5; y += 1.3) { const r = 1.87 - (y - 19.6) * .195, P = ngon(r, 8, cx, cz); for (let i = 0; i < 8; i++) addStrut(d, [P[i][0], y, P[i][1]], [P[(i + 1) % 8][0], y, P[(i + 1) % 8][1]], .03, C.roofD); }
    for (const [x, z] of S) { const p = ngon(.42, 4, cx + (x - cx) * .86, cz + (z - cz) * .86); loft(b, p, 17.6, p, 18.6, C.grey); loft(b, p, 18.6, ngon(.02, 4, cx + (x - cx) * .86, cz + (z - cz) * .86), 20.1, C.roof); }
    addBox(b, cx - .16, cx + .16, 28.3, 28.62, cz - .16, cz + .16, C.white); addStrut(b, [cx, 28.5, cz], [cx, 30.4, cz], .075, C.white); addStrut(b, [cx, 29.75, cz - .5], [cx, 29.75, cz + .5], .075, C.white);
  }
  // Front steps and entrance lamps.
  { const f = edge([FX, -4.6], [FX, 4.6], 1), g = f.p(0, 0, 1)[0] < FX ? f : edge([FX, -4.6], [FX, 4.6], -1); g.bar(b, 0, 9.2, -3, .48, -.5, 1.2, C.stone); g.bar(b, -.35, 9.55, -3, .32, 1.2, 1.55, C.stone); g.bar(b, -.7, 9.9, -3, .16, 1.55, 1.9, C.stone); for (const s of [2.1, 7.1]) { g.bar(b, s - .1, s + .1, 3.7, 4.15, .3, .5, 0xd0c4a0, GLOW); } }
  L.coll = [{ pts: [[-17.5, -7.6], [X0, -7.6], [T0, -7.6], [T0, -9.8], [T1, -9.8], [T1, -7.6], [X1, -7.6], [X1 + 3.4, -1.3], [X1 + 3.4, 1.3], [X1, 7.6], [T1, 7.6], [T1, 9.8], [T0, 9.8], [T0, 7.6], [-17.5, 7.6]], h: 11.4 }, [-17.5, -12.6, -7.5, -2.7, 24], [-17.5, -12.6, 2.7, 7.5, 24]];
  return L;
}
