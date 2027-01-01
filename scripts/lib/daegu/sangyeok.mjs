// Daegu city hall, Sangyeok building: the 1960s provincial office, a long four storey block between two wings.
import { createLeveled, addBox, addStrut, ribbon } from '../leveled-kit.mjs';
import { panelWall, finWall, roofRim, block, doors, edge, walls, slab, GLASS, GLOW } from './facade.mjs';
import { steps } from './shapes.mjs';

const W = [[-75, -33.6], [-50.9, -34.1], [-50.3, -6.5], [-49.9, 14.3], [-49.5, 33.6], [-74, 34.1]];
const M = [[-50.3, -6.5], [48, -8.5], [54, -8.6], [54.4, 12.2], [48.4, 12.3], [-49.9, 14.3]];
const E = [[53.3, -43.3], [73.3, -43.8], [74.9, 19.2], [54.9, 19.7]];
export function sangyeok() {
  const L = createLeveled({ flat: true, matte: { rough: .82, metal: .02 }, emissive: [1, .92, .74] }), { b, d } = L;
  const C = { wall: 0xcdc7b8, fin: 0xd6d2c6, dark: 0x8d867a, glass: 0x566a75, frame: 0xb9bdbb, stone: 0x99948a, roof: 0x9a9890, brick: 0x9a6f5a };
  const F = .9, H = 16.1, P = 1; // ground floor over the lawn, eaves
  const lit = (a, k) => (c, r) => (c * 5 + r * 7 + a) % k === 0;
  const base = (e, s0 = 0, s1 = e.len) => { e.quad(b, s0, s1, -9, F, 0, C.stone); for (let u = s0 + 3; u < s1 - 3; u += 7) { e.quad(b, u, u + 3, -2.9, -1.3, .04, C.glass); e.quad(d, u + 1.46, u + 1.54, -2.9, -1.3, .07, C.frame); } e.bar(b, s0, s1, F - .25, F, 0, .3, C.dark); };
  // Main block: north and south fronts of fins, the middle bays set forward as a tower.
  walls(M, (e, i) => {
    if (i === 2 || i === 5) return;
    base(e); e.quad(b, 0, e.len, H, H + P, 0, C.wall);
    if (e.len < 9) return finWall(L, e, { y0: F, y1: H, rows: 4, bay: 3, wall: C.wall, fin: C.fin, glass: C.glass });
    finWall(L, e, { y0: F, y1: H, rows: 4, bay: 3.52, wall: C.wall, fin: C.fin, glass: C.glass, lit: lit(i, 23) });
    e.bar(b, 0, e.len, H, H + .35, 0, .9, C.fin);
  });
  // The south front seen from the lawn.
  const s = edge(M[4], M[5], 1), t = { u0: 41, u1: 57 };
  s.bar(b, t.u0, t.u1, -7, H + 5.4, 0, 2.6, C.wall); s.bar(b, t.u0 - .4, t.u1 + .4, H + 5.4, H + 6, -8, 3, C.fin);
  s.quad(b, t.u0, t.u1, H, H + 5.4, -8, C.wall); for (const u of [t.u0, t.u1]) b.pushQuad(0, s.p(u, H, 0), s.p(u, H + 5.4, 0), s.p(u, H + 5.4, -8), s.p(u, H, -8), C.wall, [s.dx * (u > 45 ? 1 : -1), 0, s.dz * (u > 45 ? 1 : -1)]);
  { const e = { ...s, p: (u, y, o = 0) => s.p(u, y, o + 2.6), quad: (k, a, z, y0, y1, o, h, m) => s.quad(k, a, z, y0, y1, o + 2.6, h, m), bar: (k, a, z, y0, y1, o0, o1, h, m) => s.bar(k, a, z, y0, y1, o0 + 2.6, o1 + 2.6, h, m) };
    e.quad(b, 43, 55, 6, H + 1.4, .02, C.glass, GLASS); for (let k = 0; k <= 6; k++) e.bar(b, 42.8 + k * 2, 43.2 + k * 2, 5.6, H + 1.8, 0, .7, C.fin); for (const y of [5.6, 9.2, 13, H + 1.4]) e.bar(b, 43, 55, y, y + .4, 0, .4, C.fin);
    for (let k = 0; k < 6; k++) { for (const y of [7.6, 11.2, 15.2]) e.quad(d, 43.2 + k * 2, 44.8 + k * 2, y, y + .08, .06, C.frame); if (k % 2) e.quad(b, 43.25 + k * 2, 44.75 + k * 2, 9.7, 12.9, .05, 0x8f8b7c, GLOW); }
    // City emblem place kept blank: a plain round disc.
    const c = e.p(49, H + 3.6, .12), n = 16; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, z = (k + 1) / n * Math.PI * 2; b.pushTri(0, c, [c[0] + Math.cos(a) * 1.05 * s.dx, c[1] + Math.sin(a) * 1.05, c[2] + Math.cos(a) * 1.05 * s.dz], [c[0] + Math.cos(z) * 1.05 * s.dx, c[1] + Math.sin(z) * 1.05, c[2] + Math.cos(z) * 1.05 * s.dz], 0x6f8796); }
    // Porch: a deep slab on four columns, drive-through, steps to the lawn.
    e.bar(b, 37, 61, 4.7, 5.5, 0, 8.6, C.fin); for (const u of [38.4, 45, 53, 59.6]) for (const o of [7.6]) e.bar(b, u - .4, u + .4, -7, 4.7, o - .8, o, C.wall);
    e.bar(b, 36, 62, -7, F, 0, 9, C.stone); steps(b, e, 40, 58, F, 6, { o: 9, rise: .15, run: .4, hex: 0xaaa59a });
    doors(L, e, 49, 9, F, 2.7, .1); for (const u of [41.8, 56.2]) { e.quad(b, u - .7, u + .7, F, F + 3.6, .06, C.glass, GLASS); }
    for (let k = 0; k < 3; k++) e.bar(b, 42.4 + k * 5.4, 44.2 + k * 5.4, 4.62, 4.7, 3.6, 4.2, 0xdcd8c8, GLOW);
    for (const u of [36.3, 61.7]) { for (const h of [.6, 1.05]) ribbon(d, [e.p(u, F + h, .4), e.p(u, F + h, 8.8)], .05, C.dark); for (let k = 0; k < 6; k++) { const q = e.p(u, F, .6 + k * 1.6); addBox(d, q[0] - .03, q[0] + .03, F, F + 1.05, q[2] - .03, q[2] + .03, C.dark); } }
    // Flag poles, bare.
    for (let k = 0; k < 3; k++) { const q = e.p(66 + k * 2.2, 0, 14); addStrut(b, [q[0], -3, q[2]], [q[0], 11.5 + (k === 1), q[2]], .07, 0xc3c7c7); }
    e.bar(b, 65, 71.6, -4, .35, 13.2, 14.8, C.stone);
  }
  // End wings: stair towers of brick at the corners, windows on the long sides.
  for (const [ring, a, long] of [[W, 3, [1, 3, 5]], [E, 11, [1, 3]]]) walls(ring, (e, i) => {
    if (ring === W && i === 2) return; base(e); e.quad(b, 0, e.len, H, H + P, 0, C.wall); e.bar(b, 0, e.len, H, H + .35, 0, .6, C.fin);
    if (long.includes(i)) return finWall(L, e, { y0: F, y1: H, rows: 4, bay: 3.5, wall: C.wall, fin: C.fin, glass: C.glass, lit: lit(a + i, 19) });
    const m = e.len / 2, w = 3.4; panelWall(L, e, F, H, C.wall, { s0: 0, s1: m - w, w: 2.4, h: 1.9, joint: 0xb1ab9d, tone: 0xc5bfb0 }); panelWall(L, e, F, H, C.wall, { s0: m + w, s1: e.len, w: 2.4, h: 1.9, joint: 0xb1ab9d, tone: 0xc5bfb0 });
    finWall(L, e, { s0: m - w, s1: m + w, y0: F, y1: H, rows: 4, bay: 3.4, wall: C.brick, fin: C.brick, glass: C.glass });
  });
  // Side doors of the wings, each under a small canopy.
  for (const [p, q] of [[W[3], W[4]], [E[2], E[3]]]) { const e = edge(p, q, 1), u = e.len / 2; e.bar(b, u - 2.6, u + 2.6, F + 3, F + 3.35, 0, 2.6, C.fin); e.bar(b, u - 2.6, u + 2.6, -7, F, 0, 2.8, C.stone); e.quad(b, u - 1.6, u + 1.6, F, F + 2.7, .49, 0x33434d); e.quad(b, u - 1.5, u + 1.5, F + 2.72, F + 2.95, .5, 0xdcd8c8, GLOW); for (const k of [-1.6, 0, 1.6]) e.bar(d, u + k - .05, u + k + .05, F, F + 2.7, .49, .56, C.frame); steps(b, e, u - 2.6, u + 2.6, F, 5, { o: 2.8, rise: .16, run: .35, hex: 0xaaa59a }); }
  // Roofs, plant rooms, tanks.
  for (const r of [W, M, E]) roofRim(b, r, H, { hex: C.fin, top: C.roof, out: 0, rise: P + .05, t: .35 });
  const box = (x0, x1, z0, z1, h, hex = C.wall) => addBox(b, x0, x1, H, H + h, z0, z1, hex);
  box(-68, -58, -20, -10, 3.2); box(-66, -60, 14, 22, 3); box(59, 69, -30, -22, 3.2); box(60, 68, 4, 11, 3); box(-34, -26, 0, 6, 2.6); box(22, 30, -2, 4, 2.6);
  for (let k = 0; k < 6; k++) { box(-20 + k * 3, -17.8 + k * 3, -4, -1.8, 1.5, 0x8c9294); addBox(d, -19.6 + k * 3, -18.2 + k * 3, H + 1.5, H + 1.75, -3.6, -2.2, 0x5f6668); }
  for (const [x, z] of [[-55, -28], [64, 15]]) addStrut(b, [x, H, z], [x, H + 7, z], .08, 0xb9bdbb);
  for (const [r, i, n] of [[M, 3, 0], [M, 0, 5], [W, 5, 4], [E, 1, 4]]) { const e = edge(r[i], r[(i + 1) % r.length], 1); for (let k = 1; k < n; k++) e.bar(d, e.len * k / n - .06, e.len * k / n + .06, F, H, .46, .6, 0xaaa698); }
  const q = v => +v.toFixed(1), ring = r => r.map(p => p.map(q));
  L.coll = [{ pts: ring(W), h: H + P }, { pts: ring(M), h: H + P }, { pts: ring(E), h: H + P }, { pts: ring([[t.u0, 0], [t.u1, 0], [t.u1, 2.6], [t.u0, 2.6]].map(([u, o]) => { const p = s.p(u, 0, o); return [p[0], p[2]]; })), h: H + 6 }];
  L.plat = [{ pts: ring([[36, 2.6], [62, 2.6], [62, 11.6], [36, 11.6]].map(([u, o]) => { const p = s.p(u, 0, o); return [p[0], p[2]]; })), h: F }];
  L.site = [[-76, -34.6], [-50, -35], [-49.4, -7.5], [52.4, -9.6], [52.4, -44.3], [74.2, -44.8], [76, 20.2], [54, 20.7], [53.9, 13.2], [-48.8, 15.3], [-48.5, 34.6], [-75, 35.1]];
  return L;
}
