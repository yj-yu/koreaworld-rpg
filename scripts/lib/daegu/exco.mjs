// EXCO: main halls with a glass atrium under a swept roof, and the east hall with its long eave.
import { createLeveled, surface, slab, tube, GLASS, GLOW } from '../leveled-kit.mjs';
import { edge, loft, curtain } from './shapes.mjs';

const U = [.869, -.494], V = [-.494, -.869]; // across the front (east-northeast), toward the front road
const G = (u, v) => [U[0] * u + V[0] * v, U[1] * u + V[1] * v];
const P3 = (u, v, y) => { const p = G(u, v); return [p[0], y, p[1]]; };

export function exco() {
  const L = createLeveled({ matte: { rough: .62, metal: .1 }, emissive: [1, .9, .74] }), { b, d } = L;
  const C = { roof: 0xb7bec2, white: 0xd6d6d2, pan: 0xbfc4c5, panD: 0x9aa3a8, con: 0xaeaba3, glass: 0x3f5d70, glassL: 0x5a7b8c, steel: 0xc9cdce, dark: 0x5d676d, warm: 0xb39b7c };
  // Edge between two local points, facing away from local centre c.
  const E = (a, z, c) => { const A = G(...a), Z = G(...z), Q = G(...c); let e = edge(A, Z, 1); const o = e.p(0, 0, 1), v = [o[0] - A[0], o[2] - A[1]]; if (v[0] * (A[0] - Q[0]) + v[1] * (A[1] - Q[1]) < 0) e = edge(Z, A, 1); return e; };
  const nrm = e => e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k]);
  const X0 = -51.5, X1 = 51.5, Y0 = -48.7, Y1 = 48.7, c0 = [0, 0];
  // Swept main roof: low at the back, rising to a thin front visor, bowed along the front.
  const topY = (u, v) => 27 + 11.5 * Math.max(0, (v - Y0) / 104) ** 1.6 + 2.6 * Math.cos(u / 56 * Math.PI / 2);
  const visor = u => 55 + 4.5 * Math.cos(u / 56 * Math.PI / 2);
  const rf = (x, t, dy = 0) => { const u = -54 + x * 108, v = Y0 - 2 + t * (visor(u) - Y0 + 2); return P3(u, v, topY(u, v) + dy); };
  surface(b, (x, t) => rf(x, t), 20, 12, C.roof); surface(b, (x, t) => rf(1 - x, .8 + t * .2, -1), 20, 2, C.white);
  for (let i = 0; i < 20; i++) for (const [t, s] of [[0, -1], [1, 1]]) { const p = rf(i / 20, t), q = rf((i + 1) / 20, t); b.pushQuad(0, p, q, [q[0], q[1] - 1, q[2]], [p[0], p[1] - 1, p[2]], C.white, [V[0] * s, 0, V[1] * s]); }
  for (let j = 0; j < 12; j++) for (const [x, s] of [[0, -1], [1, 1]]) { const p = rf(x, j / 12), q = rf(x, (j + 1) / 12); b.pushQuad(0, p, q, [q[0], q[1] - 1.6, q[2]], [p[0], p[1] - 1.6, p[2]], C.white, [U[0] * s, 0, U[1] * s]); }
  for (let i = 1; i < 27; i++) for (let j = 0; j < 12; j++) d.pushQuad(0, rf(i / 27 - .0014, j / 12, .07), rf(i / 27 + .0014, j / 12, .07), rf(i / 27 + .0014, (j + 1) / 12, .07), rf(i / 27 - .0014, (j + 1) / 12, .07), 0x98a1a6, [0, 1, 0]);
  for (const x of [.2, .38, .56, .74]) { for (let j = 2; j < 7; j++) { b.pushQuad(GLASS, rf(x, j / 12, .5), rf(x + .07, j / 12, .5), rf(x + .07, (j + 1) / 12, .5), rf(x, (j + 1) / 12, .5), C.glassL, [0, 1, 0]); for (const [q, s] of [[x, -1], [x + .07, 1]]) b.pushQuad(0, rf(q, j / 12, -.1), rf(q, j / 12, .5), rf(q, (j + 1) / 12, .5), rf(q, (j + 1) / 12, -.1), C.white, [U[0] * s, 0, U[1] * s]); } for (const j of [2, 7]) b.pushQuad(0, rf(x, j / 12, -.1), rf(x, j / 12, .5), rf(x + .07, j / 12, .5), rf(x + .07, j / 12, -.1), C.white, [V[0] * (j > 4 ? 1 : -1), 0, V[1] * (j > 4 ? 1 : -1)]); }
  const yAt = (e, s, o = 0) => { const p = e.p(s, 0, o); return topY(p[0] * U[0] + p[2] * U[1], p[0] * V[0] + p[2] * V[1]) - .9; };
  // Hall walls: stone base, ribbed metal panels between white piers, window strips per hall level.
  const hall = (a, z, back) => {
    const e = E(a, z, c0), n = Math.round(e.len / 8), w = e.len / n, N = nrm(e);
    e.quad(b, 0, e.len, -8, .6, .1, C.con);
    for (let k = 0; k < n; k++) {
      const s0 = k * w, s1 = s0 + w, ya = yAt(e, s0), yb = yAt(e, s1);
      const dock = back && k % 3 === 1;
      if (dock) { e.quad(b, s0, s1, .6, 6, -.5, C.dark); for (let y = 1; y < 6; y += .5) e.quad(d, s0 + .8, s1 - .8, y, y + .06, -.46, 0x7d878c); e.bar(b, s0, s1, 6, 6.5, -.5, 2.4, C.white); }
      else { e.quad(b, s0, s1, .6, 1.4, 0, C.con); e.quad(b, s0, s1, 1.4, 5.2, 0, C.glass, GLASS); if (k % 3 === 0) e.quad(b, s0 + .7, s1 - .7, 1.5, 4.2, .04, 0x7c8582, GLOW); e.quad(b, s0, s1, 5.2, 6.5, 0, C.white); for (const m of [.25, .5, .75]) e.quad(d, s0 + w * m - .05, s0 + w * m + .05, 1.4, 5.2, .08, C.steel); }
      e.quad(b, s0, s1, 6.5, 13.6, 0, k % 2 ? C.pan : C.panD); e.quad(b, s0, s1, 13.6, 15.4, -.25, C.glass, GLASS); e.bar(b, s0, s1, 13.3, 13.6, -.25, .25, C.white);
      e.quad(b, s0, s1, 15.4, 22.6, 0, k % 2 ? C.panD : C.pan); e.quad(b, s0, s1, 22.6, 24.4, -.25, C.glass, GLASS); e.bar(b, s0, s1, 22.3, 22.6, -.25, .25, C.white);
      b.pushQuad(0, e.p(s0, 24.4), e.p(s0, ya), e.p(s1, yb), e.p(s1, 24.4), C.pan, N);
      for (const m of [1, 2, 3, 4, 5, 6, 7]) { e.quad(d, s0 + m * w / 8 - .04, s0 + m * w / 8 + .04, 6.5, 13.3, .05, C.dark); e.quad(d, s0 + m * w / 8 - .04, s0 + m * w / 8 + .04, 15.4, 22.3, .05, C.dark); }
      e.bar(b, s0 - .35, s0 + .35, -8, Math.min(ya, yb), 0, .75, C.white);
    }
  };
  hall([X0, Y1], [X0, Y0], false); hall([X1, Y0], [X1, Y1], false); hall([X0, Y0], [X1, Y0], true);
  // Front: two gallery blocks and a bowed glass atrium between them.
  const AT = 21;
  for (const [a, z] of [[X0, -AT], [AT, X1]]) {
    const e = E([a, Y1], [z, Y1], c0), n = 5, w = e.len / n, N = nrm(e);
    e.quad(b, 0, e.len, -8, .2, .1, C.con);
    curtain(L, e, { y0: .2, y1: 6.2, bay: w / 2, rows: 2, glass: C.glass, lit: (c, r) => r === 0 && c % 3 !== 1 });
    e.bar(b, 0, e.len, 6.2, 7.4, 0, 2.6, C.white); e.quad(b, .3, e.len - .3, 6.24, 6.34, 2.63, 0xc8c2b0, GLOW);
    for (let r = 0; r < 3; r++) { const y = 7.4 + r * 7.4; e.quad(b, 0, e.len, y, y + 1.6, 0, C.white); curtain(L, e, { y0: y + 1.6, y1: y + 7.4, bay: w / 2, rows: 3, glass: C.glass, lit: (c, k) => (c * 3 + k * 5 + r) % 11 === 0 }); e.bar(b, 0, e.len, y + 1.2, y + 1.6, 0, 1.1, C.steel); for (let q = 1; q < 5; q++) e.bar(d, 0, e.len, y + 1.6 + q * 1.16 - .06, y + 1.6 + q * 1.16 + .06, .5, .9, C.steel); }
    for (let k = 0; k < n; k++) b.pushQuad(0, e.p(k * w, 29.6), e.p(k * w, yAt(e, k * w)), e.p(k * w + w, yAt(e, k * w + w)), e.p(k * w + w, 29.6), C.pan, N);
    for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .3, Math.max(.3, k * w)); e.bar(b, s - .25, s + .25, 7.4, 29.6, 0, 1.2, C.white); const q = e.p(s, 0, 5.4); tube(b, [[q[0], -8, q[2]], [q[0], yAt(e, s, 5.4) + .1, q[2]]], .36, C.white, { sides: 8 }); }
  }
  // Atrium: glass bows out and leans, slim ribs, glazed doors.
  const bow = (x, y) => { const u = -AT + 2 * AT * x; return P3(u, Y1 + 7.4 * Math.sin(Math.PI * x) ** .75 * (1 - Math.max(0, y - 6) * .012), y); };
  const M = 16, ya = x => { const u = -AT + 2 * AT * x; return topY(u, Y1 + 6 * Math.sin(Math.PI * x)) - .9; };
  for (let i = 0; i < M; i++) {
    const a = i / M, z = (i + 1) / M, n = [V[0] + U[0] * (a + z - 1) * .9, 0, V[1] + U[1] * (a + z - 1) * .9], rows = 7;
    for (let r = 0; r < rows; r++) { const f = x => 5.4 + (ya(x) - 5.4) * r / rows, g = x => 5.4 + (ya(x) - 5.4) * (r + 1) / rows, on = (i * 5 + r * 3) % 9 === 0; b.pushQuad(on ? GLOW : GLASS, bow(a, f(a)), bow(a, g(a)), bow(z, g(z)), bow(z, f(z)), on ? 0x7c8784 : (i + r) % 5 ? C.glassL : C.glass, n); if (r) { const t = (x, o) => { const p = bow(x, f(x) + o); return [p[0] + V[0] * .16, p[1], p[2] + V[1] * .16]; }; d.pushQuad(0, t(a, -.06), t(a, .06), t(z, .06), t(z, -.06), C.steel, n); } }
    const door = i > 3 && i < 12; b.pushQuad(door ? GLOW : GLASS, bow(a, .2), bow(a, 4.6), bow(z, 4.6), bow(z, .2), door ? 0x838b87 : C.glass, n); b.pushQuad(0, bow(a, -8), bow(a, .2), bow(z, .2), bow(z, -8), C.con, n); b.pushQuad(0, bow(a, 4.6), bow(a, 5.4), bow(z, 5.4), bow(z, 4.6), C.white, n);
    if (i % 2 === 0) { const pts = [0, .5, 1].map(t => { const p = bow(a, t * ya(a)); return [p[0] + V[0] * .25, p[1], p[2] + V[1] * .25]; }); tube(b, pts, .2, C.white, { sides: 4 }); } else { const p = bow(a, 0), q = bow(a, 4.6); d.pushQuad(0, [p[0] + V[0] * .1 - U[0] * .06, .2, p[2] + V[1] * .1 - U[1] * .06], [q[0] + V[0] * .1 - U[0] * .06, 4.6, q[2] + V[1] * .1 - U[1] * .06], [q[0] + V[0] * .1 + U[0] * .06, 4.6, q[2] + V[1] * .1 + U[1] * .06], [p[0] + V[0] * .1 + U[0] * .06, .2, p[2] + V[1] * .1 + U[1] * .06], C.steel, n); }
  }
  { // entrance canopy and blank sign board
    const e = E([-13, Y1 + 7], [13, Y1 + 7], c0); e.bar(b, 0, e.len, 4.7, 5.3, 0, 6.6, C.white); e.quad(b, .3, e.len - .3, 4.95, 5.1, 6.63, 0xc8c2b0, GLOW); for (const s of [1.5, 9, 17, 24.5]) { const p = e.p(s, 0, 5.8); tube(b, [[p[0], -8, p[2]], [p[0], 4.7, p[2]]], .22, C.steel, { sides: 6 }); }
    e.bar(b, 0, e.len, -8, .02, -1, 8, 0xa7a198);
  }
  // Roof plant at the back.
  for (const [u, v] of [[-36, -40], [-14, -41], [12, -41], [36, -40]]) { const y = topY(u, v) - .6, r = [[-5, -3], [5, -3], [5, 3], [-5, 3]].map(([a, q]) => G(u + a, v + q)); loft(b, r, y, r, y + 3, C.panD); slab(b, r, y + 3, C.con); for (let k = 0; k < 4; k++) { const g = [[-5.05, -3.05], [5.05, -3.05], [5.05, 3.05], [-5.05, 3.05]].map(([a, q]) => G(u + a, v + q)); loft(d, g, y + .5 + k * .6, g, y + .75 + k * .6, C.dark); } }

  // East hall, 114 x 191 m, ground about 5 m lower. The long eave faces the main building.
  const B = -5.5, W0 = 97, W1 = 198, S0 = -101, S1 = 89, ce = [148, -6], H = 20;
  const roofE = (u, v) => B + H + 4.4 * Math.sin(Math.PI * Math.min(1, Math.max(0, (u - 86) / 114)) ** .8);
  surface(b, (x, t) => { const u = 87 + x * 113, v = S0 - 2 + t * 194; return P3(u, v, roofE(u, v)); }, 12, 6, C.white);
  for (let i = 0; i < 12; i++) for (const [v, s] of [[S0 - 2, -1], [S1 + 3, 1]]) { const u = 87 + i * 113 / 12, w = u + 113 / 12, p = P3(u, v, roofE(u)), q = P3(w, v, roofE(w)); b.pushQuad(0, p, q, [q[0], q[1] - 1.5, q[2]], [p[0], p[1] - 1.5, p[2]], C.steel, [V[0] * s, 0, V[1] * s]); }
  { const f = E([87, S0 - 2], [87, S1 + 3], ce), g = roofE(87); f.quad(b, 0, f.len, g - 1.1, g, 0, C.steel); f.quad(b, 1, f.len - 1, g - .75, g - .6, .04, 0xc8c2b0, GLOW); f.quad(b, 0, f.len, g - 1.1, g - 1.1 + .01, 0, C.steel); b.pushQuad(0, P3(87, S0 - 2, g - 1.1), P3(87, S1 + 3, g - 1.1), P3(W0, S1 + 3, g - 1.4), P3(W0, S0 - 2, g - 1.4), C.warm, [0, -1, 0]); for (let k = 1; k < 48; k++) { const v = S0 - 2 + k * 194 / 48; d.pushQuad(0, P3(87.2, v - .1, g - 1.16), P3(87.2, v + .1, g - 1.16), P3(W0, v + .1, g - 1.46), P3(W0, v - .1, g - 1.46), 0x8b775d, [0, -1, 0]); }
    for (let k = 0; k <= 12; k++) { const p = P3(89, S0 + 2 + k * 15.5, 0); tube(b, [[p[0], B - 6, p[2]], [p[0], g - 1.1, p[2]]], .42, C.white, { sides: 8 }); } }
  { const f = E([W0, S0], [W0, S1], ce); f.quad(b, 0, f.len, B - 6, B + .2, 0, C.con); curtain(L, f, { y0: B + .2, y1: B + 5.4, bay: 7.6, rows: 1, glass: C.glass, lit: c => c % 3 !== 0 }); f.bar(b, 0, f.len, B + 5.4, B + 6.2, 0, .5, C.white); curtain(L, f, { y0: B + 6.2, y1: B + H - 1, bay: 7.6, rows: 3, glass: C.glassL, lit: (c, r) => (c + r * 4) % 9 === 0 }); for (let k = 0; k < 4; k++) { const s = 24 + k * 47; f.bar(b, s - 5, s + 5, B, B + 4.4, 0, 3.4, C.white); f.quad(b, s - 4.4, s + 4.4, B + .1, B + 3.8, 3.43, 0x838b87, GLOW); for (const m of [-2.2, 0, 2.2]) f.quad(d, s + m - .06, s + m + .06, B + .1, B + 3.8, 3.48, C.steel); } }
  for (const [a, z] of [[[W0, S1], [W1, S1]], [[W1, S1], [W1, S0]], [[W1, S0], [W0, S0]]]) {
    const f = E(a, z, ce), n = Math.round(f.len / 12), w = f.len / n, N = nrm(f);
    f.quad(b, 0, f.len, B - 6, B + 1.2, .08, C.con);
    for (let k = 0; k < n; k++) { const s0 = k * w, s1 = s0 + w, y = s => { const p = f.p(s, 0); return roofE(p[0] * U[0] + p[2] * U[1]) - .1; }; f.quad(b, s0, s1, B + 1.2, B + 13, 0, k % 2 ? C.pan : C.panD); f.quad(b, s0, s1, B + 13, B + 15, -.2, C.glass, GLASS); b.pushQuad(0, f.p(s0, B + 15), f.p(s0, y(s0)), f.p(s1, y(s1)), f.p(s1, B + 15), C.white, N); if (k % 3 === 1) { f.bar(b, s0 + 3, s1 - 3, B, B + 5, 0, .15, C.dark); f.bar(b, s0 + 2.4, s1 - 2.4, B + 5.2, B + 5.6, 0, 2.4, C.white); } for (let m = 1; m < 8; m++) f.quad(d, s0 + m * w / 8 - .05, s0 + m * w / 8 + .05, k % 3 === 1 ? B + 5.7 : B + 1.2, B + 13, .05, C.dark); f.bar(b, s0 - .3, s0 + .3, B - 2, B + 15, 0, .6, C.white); }
  }
  // Rooflight strips on the east hall.
  for (let k = 0; k < 6; k++) { const v = -84 + k * 29; for (let i = 0; i < 4; i++) { const u0 = 112 + i * 18, u1 = u0 + 18; b.pushQuad(GLASS, P3(u0, v, roofE(u0) + .5), P3(u0, v + 4, roofE(u0) + .5), P3(u1, v + 4, roofE(u1) + .5), P3(u1, v, roofE(u1) + .5), C.glassL, [0, 1, 0]); for (const [q, s] of [[v, -1], [v + 4, 1]]) b.pushQuad(0, P3(u0, q, roofE(u0) - .2), P3(u0, q, roofE(u0) + .5), P3(u1, q, roofE(u1) + .5), P3(u1, q, roofE(u1) - .2), C.steel, [V[0] * s, 0, V[1] * s]); } }
  const r1 = q => G(...q).map(v => +v.toFixed(1));
  L.coll = [{ pts: [[X0, Y0], [X1, Y0], [X1, Y1], [AT, Y1], [9, Y1 + 7], [-9, Y1 + 7], [-AT, Y1], [X0, Y1]].map(r1), h: 32 }, { pts: [[W0, S0], [W1, S0], [W1, S1], [W0, S1]].map(r1), h: B + H + 2 }];
  return L;
}
