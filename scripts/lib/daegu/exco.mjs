// EXCO: north hall with a sagging dark roof and a bowed green glass front, white south hall with sawtooth folds,
// round glass drum at the corner, and the 2021 east hall. Plan, roof forms and colours read from an aerial view.
import { createLeveled, surface, slab, tube, GLASS, GLOW } from '../leveled-kit.mjs';
import { edge, loft, curtain } from './shapes.mjs';

const U = [.869, -.494], V = [-.494, -.869]; // across the front (east-northeast), toward the front road
const G = (u, v) => [U[0] * u + V[0] * v, U[1] * u + V[1] * v];
const P3 = (u, v, y) => { const p = G(u, v); return [p[0], y, p[1]]; };

export function exco() {
  const L = createLeveled({ matte: { rough: .62, metal: .1 }, emissive: [1, .9, .74] }), { b, d } = L;
  const C = { roof: 0xb7bec2, slate: 0x6d757d, pv: 0x343d48, roofW: 0xd3d2cc, white: 0xd6d6d2, pan: 0xbfc4c5, panD: 0x9aa3a8, con: 0xaeaba3, glass: 0x3f5d70, glassL: 0x5a7b8c, steel: 0xc9cdce, dark: 0x5d676d, warm: 0xb39b7c };
  // Edge between two local points, facing away from local centre c.
  const E = (a, z, c) => { const A = G(...a), Z = G(...z), Q = G(...c); let e = edge(A, Z, 1); const o = e.p(0, 0, 1), v = [o[0] - A[0], o[2] - A[1]]; if (v[0] * (A[0] - Q[0]) + v[1] * (A[1] - Q[1]) < 0) e = edge(Z, A, 1); return e; };
  const nrm = e => e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k]);
  // North hall: u -53..37, v 4..95. The roof hangs between two high edges.
  const X0 = -53, X1 = 37, Y0 = 4, Y1 = 95, c0 = [-8, 49.5], GR = 0x44696a, GR2 = 0x527a78;
  const topY = u => 30.5 + 6.5 * ((u + 8) / 45) ** 2;
  const rf = (x, t, dy = 0) => { const u = -55 + x * 93.5; return P3(u, Y0 - 1.5 + t * 94, topY(u) + dy); };
  surface(b, (x, t) => rf(x, t), 16, 1, C.slate); surface(b, (x, t) => rf(1 - x, t, -1), 8, 1, C.pan);
  for (let i = 0; i < 16; i++) for (const [t, k] of [[0, -1], [1, 1]]) { const p = rf(i / 16, t), q = rf((i + 1) / 16, t); b.pushQuad(0, p, q, [q[0], q[1] - 1.3, q[2]], [p[0], p[1] - 1.3, p[2]], C.white, [V[0] * k, 0, V[1] * k]); }
  for (const [x, k] of [[0, -1], [1, 1]]) { const p = rf(x, 0), q = rf(x, 1); b.pushQuad(0, p, q, [q[0], q[1] - 1.6, q[2]], [p[0], p[1] - 1.6, p[2]], C.white, [U[0] * k, 0, U[1] * k]); }
  // Solar rows with service lanes, two fields.
  const pv = (at, u0, u1, v0, v1, rowsN, cols, skip = () => false) => { for (let r = 0; r < rowsN; r++) for (let c = 0; c < cols; c++) { if (skip(c, r)) continue; const a = u0 + (u1 - u0) * (r + .06) / rowsN, z = u0 + (u1 - u0) * (r + .82) / rowsN, s0 = v0 + (v1 - v0) * (c + .03) / cols, s1 = v0 + (v1 - v0) * (c + .97) / cols, q = [at(a, s0), at(z, s0), at(z, s1), at(a, s1)]; b.pushQuad(0, ...q, (r + c) % 5 ? C.pv : 0x2b333c, [0, 1, 0]); for (const k of [.5]) d.pushQuad(0, q[0].map((v, m) => v + (q[3][m] - v) * k), q[1].map((v, m) => v + (q[2][m] - v) * k), q[1].map((v, m) => v + (q[2][m] - v) * (k + .012)), q[0].map((v, m) => v + (q[3][m] - v) * (k + .012)), 0x7d868d, [0, 1, 0]); } };
  const onN = (u, v) => P3(u, v, topY(u) + .35); pv(onN, -50, -19, 8, 91, 10, 6); pv(onN, -14, 34, 8, 91, 15, 6, (c, r) => (r * 5 + c * 3) % 11 === 0 || r === 7);
  const yAt = (e, k, o = 0) => { const p = e.p(k, 0, o); return topY(p[0] * U[0] + p[2] * U[1]) - .9; };
  // Hall walls: stone base, ribbed metal panels between white piers, window strips per hall level.
  const hall = (a, z, back) => {
    const e = E(a, z, c0), n = Math.round(e.len / 8), w = e.len / n, N = nrm(e);
    e.quad(b, 0, e.len, -8, .6, .1, C.con);
    for (let k = 0; k < n; k++) {
      const s0 = k * w, s1 = s0 + w, ya = yAt(e, s0), yb = yAt(e, s1), dock = back && k % 3 === 1;
      if (dock) { e.quad(b, s0, s1, .6, 6, -.5, C.dark); for (let y = 1; y < 6; y += .5) e.quad(d, s0 + .8, s1 - .8, y, y + .06, -.46, 0x7d878c); e.bar(b, s0, s1, 6, 6.5, -.5, 2.4, C.white); }
      else { e.quad(b, s0, s1, .6, 1.4, 0, C.con); e.quad(b, s0, s1, 1.4, 5.2, 0, C.glass, GLASS); if (k % 3 === 0) e.quad(b, s0 + .7, s1 - .7, 1.5, 4.2, .04, 0x7c8582, GLOW); e.quad(b, s0, s1, 5.2, 6.5, 0, C.white); for (const m of [.25, .5, .75]) e.quad(d, s0 + w * m - .05, s0 + w * m + .05, 1.4, 5.2, .08, C.steel); }
      e.quad(b, s0, s1, 6.5, 13.6, 0, k % 2 ? C.pan : C.panD); e.quad(b, s0, s1, 13.6, 15.4, -.25, C.glass, GLASS); e.bar(b, s0, s1, 13.3, 13.6, -.25, .25, C.white);
      e.quad(b, s0, s1, 15.4, 22.6, 0, k % 2 ? C.panD : C.pan); e.quad(b, s0, s1, 22.6, 24.4, -.25, C.glass, GLASS); e.bar(b, s0, s1, 22.3, 22.6, -.25, .25, C.white);
      b.pushQuad(0, e.p(s0, 24.4), e.p(s0, ya), e.p(s1, yb), e.p(s1, 24.4), C.pan, N);
      for (const m of [2, 4, 6]) { e.quad(d, s0 + m * w / 8 - .04, s0 + m * w / 8 + .04, 6.5, 13.3, .05, C.dark); e.quad(d, s0 + m * w / 8 - .04, s0 + m * w / 8 + .04, 15.4, 22.3, .05, C.dark); }
      e.bar(b, s0 - .35, s0 + .35, -8, Math.min(ya, yb), 0, .75, C.white);
    }
  };
  hall([X1, Y0], [X1, Y1], true); hall([X0, Y1], [X1, Y1], true);
  { const e = E([X0, Y0], [X1, Y0], c0), n = 12, w = e.len / n; for (let k = 0; k < n; k++) { b.pushQuad(0, e.p(k * w, 16), e.p(k * w, yAt(e, k * w)), e.p(k * w + w, yAt(e, k * w + w)), e.p(k * w + w, 16), k % 2 ? C.pan : C.panD, nrm(e)); for (let y = 21; y < 29; y += 1.1) e.quad(d, k * w + .3, k * w + w - .3, y, y + .3, .06, C.dark); } }
  // West front: green glass leaning out toward its foot, white curved fins, glazed ground floor.
  const bow = (v, y, o = 0) => P3(X0 - o - 11 * Math.cos(Math.min(1, Math.max(0, (y - 6) / 29)) * Math.PI / 2) ** .8, v, y), HW = 35, NV = 14, NW = [-U[0], .35, -U[1]], yb = [6, 10, 15, 20, 25, 30, HW];
  for (let i = 0; i < NV; i++) { const v0 = Y0 + 91 * i / NV, v1 = v0 + 91 / NV;
    for (let r = 0; r < 6; r++) { const on = (i * 5 + r * 3) % 11 === 0; b.pushQuad(on ? GLOW : GLASS, bow(v0, yb[r]), bow(v0, yb[r + 1]), bow(v1, yb[r + 1]), bow(v1, yb[r]), on ? 0x6f8a80 : (i + r) % 4 ? GR : GR2, NW); for (const y of [yb[r], (yb[r] + yb[r + 1]) / 2]) { const [p, q] = [bow(v0, y, .12), bow(v1, y, .12)]; d.pushQuad(0, p, [p[0], p[1] + .14, p[2]], [q[0], q[1] + .14, q[2]], q, C.steel, NW); } }
    for (const k of [.33, .66]) for (let r = 0; r < 6; r++) { const v = v0 + 6.5 * k, a = bow(v - .05, yb[r], .1), q = bow(v + .05, yb[r + 1], .1); d.pushQuad(0, a, bow(v - .05, yb[r + 1], .1), q, bow(v + .05, yb[r], .1), C.steel, NW); }
    const fin = o => yb.map(y => bow(v0, y, o)), f0 = fin(.05), f1 = fin(1.3); for (let r = 0; r < 6; r++) b.pushQuad(0, f0[r], f0[r + 1], f1[r + 1], f1[r], C.white, [V[0], 0, V[1]]);
    const door = i > 2 && i < 10; b.pushQuad(door ? GLOW : GLASS, P3(X0 - 9.5, v0, .2), P3(X0 - 9.5, v0, 5), P3(X0 - 9.5, v1, 5), P3(X0 - 9.5, v1, .2), door ? 0x838b87 : GR, NW); d.pushQuad(0, P3(X0 - 9.6, v0 + 3.1, .2), P3(X0 - 9.6, v0 + 3.1, 5), P3(X0 - 9.6, v0 + 3.3, 5), P3(X0 - 9.6, v0 + 3.3, .2), C.steel, NW); }
  b.pushQuad(0, P3(X0 - 11.4, Y0, 5), P3(X0 - 11.4, Y0, 6.1), P3(X0 - 11.4, Y1, 6.1), P3(X0 - 11.4, Y1, 5), C.white, NW); b.pushQuad(0, P3(X0 - 11.4, Y0, 5), P3(X0 - 9, Y0, 5), P3(X0 - 9, Y1, 5), P3(X0 - 11.4, Y1, 5), C.white, [0, -1, 0]); b.pushQuad(0, P3(X0 - 9.5, Y0, -8), P3(X0 - 9.5, Y0, .2), P3(X0 - 9.5, Y1, .2), P3(X0 - 9.5, Y1, -8), C.con, NW);
  for (const [v, k] of [[Y0, -1], [Y1, 1]]) { const s = [0, 6, ...yb.slice(1)]; for (let r = 0; r + 1 < s.length; r++) { const [p, q] = [s[r], s[r + 1]].map(y => y < 6 ? P3(X0 - 9.5, v, y) : bow(v, y)); b.pushQuad(r % 2 ? GLASS : 0, P3(X0, v, s[r]), P3(X0, v, s[r + 1]), q, p, r % 2 ? GR : C.pan, [V[0] * k, 0, V[1] * k]); } }
  // White lattice canopies on the plaza.
  for (let i = 0; i < 5; i++) { const v0 = 8 + i * 11, u0 = X0 - 24 + (i % 2) * 2, u1 = X0 - 11; for (let k = 0; k <= 5; k++) { const u = u0 + (u1 - u0) * k / 5, y = 6.4 - k * .1; b.pushQuad(0, P3(u - .16, v0, y), P3(u + .16, v0, y), P3(u + .16, v0 + 9, y + .8), P3(u - .16, v0 + 9, y + .8), C.white, [0, 1, 0]); } for (const [v, y] of [[v0, 0], [v0 + 4.5, .4], [v0 + 9, .8]]) b.pushQuad(0, P3(u0, v - .16, 6.42 + y), P3(u0, v + .16, 6.42 + y), P3(u1, v + .16, 5.92 + y), P3(u1, v - .16, 5.92 + y), C.white, [0, 1, 0]); for (const v of [v0 + 1, v0 + 8]) tube(b, [P3(u0 + 1.5, v, -4), P3(u0 + 1.5, v, 6.6)], .18, C.white, { sides: 4 }); if (i % 2) b.pushQuad(GLASS, P3(u0, v0 + .3, 6.5), P3(u0 + 7, v0 + .3, 6.2), P3(u0 + 7, v0 + 8.7, 7), P3(u0, v0 + 8.7, 7.3), 0x7fa0bb, [0, 1, 0]); }

  // South hall: white metal roof, three shallow triangular folds along the east edge.
  const S = [[-55, 3], [40, 3], [40, -145], [-86, -146]], HS = 18.5, cs = [-20, -70], wu = v => -55 + 31 * (v - 3) / 149;
  slab(b, S.map(q => G(...q)), HS, C.roofW);
  for (let i = 0; i < 4; i++) { const a = S[i], z = S[(i + 1) % 4], e = E(a, z, cs), n = Math.round(e.len / 9), w = e.len / n; if (!i) continue;
    e.quad(b, 0, e.len, -8, .5, .08, C.con); e.quad(b, 0, e.len, .5, HS + 1.1, 0, C.roofW); e.quad(b, 0, e.len, HS, HS + 1.1, -.5, C.pan); b.pushQuad(0, e.p(0, HS + 1.1, 0), e.p(0, HS + 1.1, -.5), e.p(e.len, HS + 1.1, -.5), e.p(e.len, HS + 1.1, 0), C.white, [0, 1, 0]);
    for (let k = 0; k < n; k++) { const s0 = k * w; if (i === 1 && k % 3 === 1) { e.bar(b, s0 + 1.5, s0 + w - 1.5, .1, 5, 0, .12, C.dark); e.bar(b, s0 + 1, s0 + w - 1, 5.2, 5.6, 0, 2.6, C.steel); for (let y = .7; y < 5; y += .5) e.quad(d, s0 + 1.6, s0 + w - 1.6, y, y + .06, .16, 0x7d878c); } else { e.quad(b, s0 + .8, s0 + w - .8, 1, 4.8, .05, k % 3 ? C.glass : 0x7c8582, k % 3 ? GLASS : GLOW); for (const m of [.35, .65]) e.quad(d, s0 + w * m - .05, s0 + w * m + .05, 1, 4.8, .1, C.steel); }
      if (i !== 1) { e.quad(b, s0 + .8, s0 + w - .8, 7.4, 9.6, .05, C.glass, GLASS); e.quad(b, s0 + .8, s0 + w - .8, 12.2, 14.4, .05, C.glassL, GLASS); } else e.quad(b, 0, e.len, 13, 14.2, .05, C.glassL, GLASS);
      e.quad(b, s0 - (k ? .12 : 0), s0 + .12, .5, HS, .1, C.pan); for (let m = 1; m < 6; m++) e.quad(d, s0 + m * w / 6 - .03, s0 + m * w / 6 + .03, 5, HS, .04, 0xaeb2b2); } }
  for (const v1 of [-16, -60, -104]) { const a = P3(40, v1, HS), z = P3(40, v1 - 41, HS + .1), t = P3(40, v1 - 30, HS + 3.4), i0 = P3(-12, v1 - 34, HS); b.pushTri(0, a, t, i0, C.roofW, [.2, 1, 0]); b.pushTri(0, t, z, i0, 0xc3c6c6, [0, 1, .4]); b.pushTri(0, a, z, t, C.pan, [U[0], 0, U[1]]); }
  // Roof lights in a grid, seams, the open well with its white grid.
  for (let r = 0; r < 12; r++) for (let c = 0; c < 6; c++) { const v = -14 - r * 11 - (c % 2) * 3, u = Math.max(-32 - r * 1.8, wu(v) + 9) + c * 9.2; if (u > 6 || Math.hypot(u + 71, v + 91.6) < 31) continue; const q = [[-.9, -1.1], [.9, -1.1], [.9, 1.1], [-.9, 1.1]].map(([x, y]) => P3(u + x, v + y, HS + .5)); b.pushQuad(0, ...q, 0x9fa9ae, [0, 1, 0]); for (let k = 0; k < 4; k++) { const [m, o] = [q[k], q[(k + 1) % 4]]; d.pushQuad(0, m, o, [o[0], HS, o[2]], [m[0], HS, m[2]], C.panD); } }
  for (let k = 1; k < 30; k++) { const v = 3 - k * 149 / 30, a = wu(v); d.pushQuad(0, P3(a + .6, v, HS + .03), P3(39, v, HS + .03), P3(39, v + .12, HS + .03), P3(a + .6, v + .12, HS + .03), 0xb4b9b9, [0, 1, 0]); }
  { const q = (u0, u1, v0, v1, y, hex) => b.pushQuad(0, P3(u0, v0, y), P3(u1, v0, y), P3(u1, v1, y), P3(u0, v1, y), hex, [0, 1, 0]); q(-53, -40, -42, -10, HS + .06, 0x4d4f4a); for (let k = 0; k <= 5; k++) q(-53, -40, -42 + k * 6.3, -41.3 + k * 6.3, HS + .5, C.white); for (const u of [-53, -47, -40.6]) q(u, u + .6, -42, -10, HS + .52, C.white); }
  { const r = [[-55, 3], [40, 3], [40, -8], [-55, -8]].map(q => G(...q)); slab(b, r, HS + 1.6, C.pan); loft(b, r, HS, r, HS + 1.6, C.white); for (let k = 1; k < 32; k++) { const u = -55 + k * 95 / 32; d.pushQuad(0, P3(u, 2, HS + 1.64), P3(u + .5, 2, HS + 1.64), P3(u + .5, -7, HS + 1.64), P3(u, -7, HS + 1.64), 0x8e979b, [0, 1, 0]); } }
  // Drum: glass cylinder, white crown of posts and rings, pale roof with a glazed strip.
  { const [cx, cz] = G(-71.4, -91.6), R = 24.5, HD = 21, Rg = (r, n = 32) => Array.from({ length: n }, (_, i) => [cx + Math.cos(i / n * Math.PI * 2) * r, cz + Math.sin(i / n * Math.PI * 2) * r]), A = Rg(R);
    loft(b, A, -8, A, .6, C.con); for (const [y0, y1, hex] of [[.6, 5.2, C.glass], [6.2, 10.4, GR2], [11.4, 15.6, GR2], [16.6, 19.6, GR2]]) loft(b, A, y0, A, y1, hex, GLASS); for (const y of [5.2, 10.4, 15.6, 19.6]) { const o = Rg(R + .3); loft(b, o, y, o, y + (y > 19 ? 1.4 : 1), C.white); } 
    slab(b, A, HD, 0xb9b5a9); for (let i = 0; i < 32; i += 1) { const [x, z] = A[i], n = [Math.cos(i / 32 * Math.PI * 2), Math.sin(i / 32 * Math.PI * 2)], t = [-n[1] * .14, n[0] * .14], o = i % 2 ? d : b; o.pushQuad(0, [x + n[0] * .4 - t[0], .6, z + n[1] * .4 - t[1]], [x + n[0] * .4 - t[0], HD, z + n[1] * .4 - t[1]], [x + n[0] * .4 + t[0], HD, z + n[1] * .4 + t[1]], [x + n[0] * .4 + t[0], .6, z + n[1] * .4 + t[1]], C.white, [n[0], 0, n[1]]);
      const P = (r, y, w) => [cx + n[0] * r + t[0] * w, y, cz + n[1] * r + t[1] * w]; b.pushQuad(0, P(R - .4, HD + 1.5, -1), P(R - .4, HD + 1.5, 1), P(R + 3, HD + 2.2, 1), P(R + 3, HD + 2.2, -1), C.white, [0, 1, 0]); b.pushQuad(0, P(R, HD - .4, -1), P(R, HD - .4, 1), P(R + 3, HD + 2.2, 1), P(R + 3, HD + 2.2, -1), C.white, [n[0], -.5, n[1]]); if (i % 6 === 0) loft(b, [[x - .01, z], [x, z + .01], [x + .01, z]], HD, [[x - .01, z], [x, z + .01], [x + .01, z]], HD + .02, C.white); }
    for (const [r, y] of [[R - .4, HD + 1.55], [R + 1.5, HD + 1.9], [R + 3, HD + 2.25]]) { const p = Rg(r), q = Rg(r + .45); p.forEach((v, i) => { const j = (i + 1) % 32; b.pushQuad(0, [v[0], y, v[1]], [q[i][0], y, q[i][1]], [q[j][0], y, q[j][1]], [p[j][0], y, p[j][1]], C.white, [0, 1, 0]); }); }
    for (const [v, w, hex] of [[4, 9, 0x8c9695], [-9, 2.4, 0x7a7d7c]]) { const q = [[-16, v - w / 2], [16, v - w / 2], [16, v + w / 2], [-16, v + w / 2]].map(([a, c]) => [cx + a * .97 + c * .24, HD + .4, cz - a * .24 + c * .97]); b.pushQuad(0, ...q, hex, [0, 1, 0]); for (let k = 1; k < 12; k++) { const m = (p, o, t) => p.map((x, i) => x + (o[i] - x) * t); d.pushQuad(0, m(q[0], q[1], k / 12), m(q[0], q[1], k / 12 + .01), m(q[3], q[2], k / 12 + .01), m(q[3], q[2], k / 12), C.steel, [0, 1, 0]); } } }

  // East hall, 114 x 191 m, ground about 5 m lower. The long eave faces the main building.
  const B = -1.5, W0 = 97, W1 = 198, S0 = -101, S1 = 89, ce = [148, -6], H = 20;
  const roofE = (u, v) => B + H + 4.4 * Math.sin(Math.PI * Math.min(1, Math.max(0, (u - 86) / 114)) ** .8);
  surface(b, (x, t) => { const u = 87 + x * 113, v = S0 - 2 + t * 194; return P3(u, v, roofE(u, v)); }, 12, 1, 0xaab2b6);
  for (let i = 0; i < 12; i++) for (const [v, s] of [[S0 - 2, -1], [S1 + 3, 1]]) { const u = 87 + i * 113 / 12, w = u + 113 / 12, p = P3(u, v, roofE(u)), q = P3(w, v, roofE(w)); b.pushQuad(0, p, q, [q[0], q[1] - 1.5, q[2]], [p[0], p[1] - 1.5, p[2]], C.steel, [V[0] * s, 0, V[1] * s]); }
  { const f = E([87, S0 - 2], [87, S1 + 3], ce), g = roofE(87); f.quad(b, 0, f.len, g - 1.1, g, 0, C.steel); f.quad(b, 1, f.len - 1, g - .75, g - .6, .04, 0xc8c2b0, GLOW); f.quad(b, 0, f.len, g - 1.1, g - 1.1 + .01, 0, C.steel); b.pushQuad(0, P3(87, S0 - 2, g - 1.1), P3(87, S1 + 3, g - 1.1), P3(W0, S1 + 3, g - 1.4), P3(W0, S0 - 2, g - 1.4), C.warm, [0, -1, 0]); for (let k = 1; k < 48; k++) { const v = S0 - 2 + k * 194 / 48; d.pushQuad(0, P3(87.2, v - .1, g - 1.16), P3(87.2, v + .1, g - 1.16), P3(W0, v + .1, g - 1.46), P3(W0, v - .1, g - 1.46), 0x8b775d, [0, -1, 0]); }
    for (let k = 0; k <= 12; k++) { const p = P3(89, S0 + 2 + k * 15.5, 0); tube(b, [[p[0], B - 6, p[2]], [p[0], g - 1.1, p[2]]], .42, C.white, { sides: 8 }); } }
  { const f = E([W0, S0], [W0, S1], ce); f.quad(b, 0, f.len, B - 6, B + .2, 0, C.con); curtain(L, f, { y0: B + .2, y1: B + 5.4, bay: 7.6, rows: 1, glass: C.glass, lit: c => c % 3 !== 0 }); f.bar(b, 0, f.len, B + 5.4, B + 6.2, 0, .5, C.white); curtain(L, f, { y0: B + 6.2, y1: B + H - 1, bay: 7.6, rows: 3, glass: C.glassL, lit: (c, r) => (c + r * 4) % 9 === 0 }); for (let k = 0; k < 4; k++) { const s = 24 + k * 47; f.bar(b, s - 5, s + 5, B, B + 4.4, 0, 3.4, C.white); f.quad(b, s - 4.4, s + 4.4, B + .1, B + 3.8, 3.43, 0x838b87, GLOW); for (const m of [-2.2, 0, 2.2]) f.quad(d, s + m - .06, s + m + .06, B + .1, B + 3.8, 3.48, C.steel); } }
  for (const [a, z] of [[[W0, S1], [W1, S1]], [[W1, S1], [W1, S0]], [[W1, S0], [W0, S0]]]) {
    const f = E(a, z, ce), n = Math.round(f.len / 12), w = f.len / n, N = nrm(f);
    f.quad(b, 0, f.len, B - 6, B + 1.2, .08, C.con);
    for (let k = 0; k < n; k++) { const s0 = k * w, s1 = s0 + w, y = s => { const p = f.p(s, 0); return roofE(p[0] * U[0] + p[2] * U[1]) - .1; }; f.quad(b, s0, s1, B + 1.2, B + 13, 0, k % 2 ? C.pan : C.panD); f.quad(b, s0, s1, B + 13, B + 15, -.2, C.glass, GLASS); b.pushQuad(0, f.p(s0, B + 15), f.p(s0, y(s0)), f.p(s1, y(s1)), f.p(s1, B + 15), C.white, N); if (k % 3 === 1) { f.bar(b, s0 + 3, s1 - 3, B, B + 5, 0, .15, C.dark); f.bar(b, s0 + 2.4, s1 - 2.4, B + 5.2, B + 5.6, 0, 2.4, C.white); } for (let m = 1; m < 8; m++) f.quad(d, s0 + m * w / 8 - .05, s0 + m * w / 8 + .05, k % 3 === 1 ? B + 5.7 : B + 1.2, B + 13, .05, C.dark); f.bar(b, s0 - .3, s0 + .3, B - 2, B + 15, 0, .6, C.white); }
  }
  // Solar field on the east hall, service lanes between the blocks.
  pv((u, v) => P3(u, v, roofE(u) + .45), 115, 188, -76, 65, 16, 9, (c, r) => r === 8 || (r * 7 + c * 5) % 9 === 0);
  const r1 = q => G(...q).map(v => +v.toFixed(1));
  L.coll = [{ pts: [[X0 - 9.5, Y0], [X1, Y0], [X1, Y1], [X0 - 9.5, Y1]].map(r1), h: 34 }, { pts: S.map(r1), h: 19 }, { pts: Array.from({ length: 10 }, (_, i) => r1([-71.4 + Math.cos(i * Math.PI / 5) * 24.5, -91.6 + Math.sin(i * Math.PI / 5) * 24.5])), h: 22 }, { pts: [[W0, S0], [W1, S0], [W1, S1], [W0, S1]].map(r1), h: B + H + 2 }];
  L.poly = [[X0 - 25, Y0 - 1], [X0 - 25, Y1 + 2], [38, Y1 + 2], [40, 60], [86, S1 + 4], [200, S1 + 4], [200, S0 - 3], [84, S0 - 3], [44, -60], [42, -147], [-88, -148], [-99, -92], [-72, -50]].map(r1);
  return L;
}
