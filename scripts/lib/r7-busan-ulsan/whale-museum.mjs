// Jangsaengpo Whale Museum in Ulsan (2005) with the whale catcher boat standing on its forecourt.
// Curved wall of silver panels over a brick arcade, blue ring door, brick and glass end, a flared lower box and a flat
// upper canopy on slanted struts, boat shape and colours: visitor photos (Korea Tourism Organization), looked at only.
// Outline, roofs and boat place from aerial views (the OSM box is too coarse). Estimated: heights (panel rows taken
// as 1.2 m), the south and west sides, the low blocks, boat size from the aerial view.
import { createLeveled, addBox, addPolyFrustum, edge, ribbon, slab, tube, ringArea, GLASS, GLOW } from '../leveled-kit.mjs';
import { faces, rect, tone, curtain, parapet, doors, letters, rail, rows } from './kit.mjs';
import { range } from './shared.mjs';

const SIL = 0xcac9c5, SEAM = 0x9d9c98, BR = 0x935f4b, BR2 = 0x7a4c3c, PINK = 0xb98d86, TEAL = 0x3fa39b, WH = 0xd6d4cf, GR = 0x4d8f66, STONE = 0xa39f96;
const TOP = 18.4, B0 = 4, ROOF = 17.6;
/** Flat shape on a face, convex pieces only. */
const patch = (b, e, s, y, pts, o, hex, k = 1) => { const f = pts.map(([u, v]) => e.p(s + u * k, y + v * k, o)), n = e.p(0, 0, 1).map((v, i) => v - e.p(0, 0, 0)[i]); for (let i = 1; i < f.length - 1; i++) b.pushTri(0, f[0], f[i], f[i + 1], hex, n); };

function drum({ b, d }) {
  const S = [[5, 19], [6.4, 14.5], [7.4, 10], [8, 5], [8.3, 0], [8.3, -5.5]], N = [[8.95, -5.5], [9.1, -9.3], [8.9, -13.2], [8.5, -17.2]];
  const run = (P, k0) => P.slice(1).map((q, i) => [edge(P[i], q, -1), k0 + i]);
  const wall = ([e]) => { e.quad(b, 0, e.len, B0, TOP, 0, SIL); for (let y = B0 + 1.2; y < TOP - .1; y += 1.2) e.quad(d, 0, e.len, y - .02, y + .02, .012, SEAM); const n = Math.round(e.len / 1.25); for (const i of range(n)) e.quad(d, i * e.len / n, i * e.len / n + .035, B0, TOP, .012, SEAM);
    b.pushQuad(0, e.p(0, B0, 0), e.p(e.len, B0, 0), e.p(e.len, B0, -1.7), e.p(0, B0, -1.7), 0x8d8c88, [0, -1, 0]); b.pushQuad(0, e.p(0, TOP, 0), e.p(e.len, TOP, 0), e.p(e.len, TOP, -.35), e.p(0, TOP, -.35), WH, [0, 1, 0]); b.pushQuad(0, e.p(0, ROOF, -.35), e.p(e.len, ROOF, -.35), e.p(e.len, TOP, -.35), e.p(0, TOP, -.35), 0xaaa9a5, [-e.dz, 0, e.dx]);
    e.quad(b, 0, e.len, -3, B0, -1.6, BR); for (let y = .3; y < B0; y += .45) e.quad(d, 0, e.len, y, y + .03, -1.59, BR2); };
  [...run(S, 0), ...run(N, 5)].forEach(wall);
  // Step between the two shells, ends of the wall.
  for (const [p, q] of [[[8.95, -5.5], [8.0, -5.5]]]) edge(p, q, 1).quad(b, 0, .95, B0, TOP, 0, tone(SIL, .9));
  const z = -17.2, n = edge([8.5, z], [-3.4, z], -1), g = 3.2; n.quad(b, .7, 11.9, -3, .4, 0, BR); n.quad(b, .7, g, .4, 17.5, 0, BR); for (let y = .6; y < 17.4; y += .45) n.quad(d, .7, g, y, y + .03, .012, BR2); n.quad(b, 0, .75, B0, TOP, .02, tone(SIL, .95));
  curtain({ b, d }, n, g, 11.4, .4, 17.3, { cols: 4, levels: range(7).map(i => 2.5 + i * 2.11), glass: 0x3f6f9a, frame: 0x44586a, depth: 0, w: .045 });
  // Green pattern strip on the first glass bay.
  for (const i of range(8)) { const y = .6 + i * 2.11; n.quad(b, g + .08, g + 2, y, y + 1.9, .02, i % 2 ? 0x4f9d98 : 0x67aca4, GLASS); for (const r of [.75, .42]) for (const k of range(8)) { const [a, c] = [k, k + 1].map(t => t / 8 * Math.PI * 2), P = (t, q) => n.p(g + 1.04 + Math.cos(t) * q, y + .95 + Math.sin(t) * q, .04); d.pushQuad(0, P(a, r - .1), P(c, r - .1), P(c, r), P(a, r), i % 2 ? 0x8cc5bd : 0x2c7c7c, [0, 0, -1]); } }
  n.quad(b, 11.4, 11.9, .4, 17.5, 0, 0x6a7580); n.quad(b, .7, 11.9, 17.3, 17.75, .05, WH);
  const s = edge([-3.6, 18.6], [5, 19], -1); s.quad(b, 0, s.len, -3, B0, 0, BR); s.quad(b, 0, s.len, B0, TOP, 0, tone(SIL, .96)); for (let y = B0 + 1.2; y < TOP; y += 1.2) s.quad(d, 0, s.len, y - .02, y + .02, .012, SEAM);
  const inner = [[-3.4, -17.2], [-2.2, -11], [.2, -5.5], [1, 1], [.4, 7], [-1.2, 13], [-3.6, 18.6]]; inner.slice(1).forEach((q, i) => edge(inner[i], q, 1).quad(b, 0, edge(inner[i], q, 1).len, i ? 7 : -1, ROOF, 0, i ? 0xb5b2aa : BR));
  slab(b, [...inner, [5, 19], ...S.slice(1), ...N.slice(1)], ROOF, 0x9d9d97); slab(b, [[-2.2, -11], [.2, -5.5], [8.6, -5.5], [8.9, -13.2], [8.4, -17], [-3.2, -17]], ROOF + .03, 0x73777a);
  // Brick piers of the arcade, sign wall and ring door.
  for (const [x, z1] of [[4.7, 18.2], [6.2, 13.6], [7.1, 9], [7.6, 4.2], [7.8, -.6], [7.9, -5]]) addBox(b, x - .7, x + .5, -3, B0, z1 - .45, z1 + .45, BR);
  addBox(b, 7, 10, -1, 5.2, -17.6, -12.2, BR); addBox(b, 6.9, 10.1, 5.2, 5.35, -17.7, -12.1, WH); { const e = edge([10, -12.2], [10, -17.6], -1); e.quad(b, .7, 4.7, 1, 4, .03, 0x5d3a62); e.quad(d, .6, 4.8, .9, 4.1, .02, 0x33363a); for (const i of range(12)) { const a = -.4 + i * .33; d.pushTri(0, e.p(2.4, 1.6, .045), e.p(2.4 + Math.cos(a) * 1.3 - .05, 1.8 + Math.sin(a) * 1.5, .045), e.p(2.4 + Math.cos(a) * 1.3 + .05, 1.8 + Math.sin(a) * 1.5, .045), 0xd98fc0, [1, 0, 0]); } for (let y = .2; y < 5; y += .45) for (const [u, v] of y > .8 && y < 4.1 ? [[0, .6], [4.8, 5.4]] : [[0, 5.4]]) e.quad(d, u, v, y, y + .03, .012, BR2); }
  { const c = -8.9, R = 2.35, y0 = 1.55, M = 18; for (const i of range(M)) { const [a, q] = [i, i + 1].map(k => -.72 + k / M * (Math.PI + 1.44)), P = (t, r, x) => [x, y0 + Math.sin(t) * r, c + Math.cos(t) * r]; b.pushQuad(0, P(a, R - .45, 9.9), P(q, R - .45, 9.9), P(q, R, 9.9), P(a, R, 9.9), 0x3a86ad, [1, 0, 0]); b.pushQuad(0, P(a, R, 9.9), P(q, R, 9.9), P(q, R, 7.3), P(a, R, 7.3), 0x2f7196, [0, Math.sin((a + q) / 2), Math.cos((a + q) / 2)]); b.pushQuad(0, P(a, R - .45, 9.9), P(q, R - .45, 9.9), P(q, R - .45, 7.3), P(a, R - .45, 7.3), 0x4f9cc0, [0, -Math.sin((a + q) / 2), -Math.cos((a + q) / 2)]); }
    const e = edge([7.42, -7], [7.42, -10.8], -1); e.quad(b, 0, 3.8, 0, 3.5, 0, 0x3c464c, GLASS); doors({ b, d }, e, 2.4, .02, { w: 2, h: 2.4, o: .04 }); e.quad(b, .3, 1.2, .3, 2.6, .05, 0xb5a987, GLOW); }
  // Letters and the two whales in relief on the north shell.
  const e = edge(N[1], N[2], -1); letters(b, e, '장생포고래박물관', -1.7, 15.7, .82, .3, 0x34383b, { weight: .13, gap: 1.16 }); e.quad(b, -1.2, 5.4, 15.12, 15.34, .1, 0x5c5f61);
  for (const [s1, y, k] of [[2.6, 11.4, 1], [.5, 9.3, .47]]) { for (const [o, hex] of [[.34, TEAL]]) { const T = (pts, q = o, h = hex) => patch(b, e, s1, y, pts, q, h, k);
    T([[-.75, .7], [-.6, -.8], [-.25, -2], [.05, -2], [.6, -.6], [.8, .9], [.3, 1.1], [-.3, 1.05]]); T([[-.25, -1.9], [-.6, -2.75], [0, -2.45], [.5, -2.8], [.1, -1.9]]); T([[-.7, .8], [-1.05, .95], [-1.0, .7], [-.72, .4]]); T([[.75, .9], [1.1, .5], [.95, .3], [.72, .3]]);
    for (const [u, v, x, z2] of [[-.62, 1, -.2, 2.9], [.68, 1, .15, 2.9], [-.1, 1, .02, 2.4], [-.45, 1.75, .5, 1.75]]) { const l = Math.hypot(x - u, z2 - v), a = (z2 - v) / l * .1, c = (x - u) / l * .1; T([[u - a, v + c], [u + a, v - c], [x + a, z2 - c], [x - a, z2 + c]]); } }
    patch(d, e, s1 + .16, y - .14, [[-.75, .7], [-.6, -.8], [-.25, -2.6], [.05, -2.6], [.6, -.6], [.8, .9], [.4, 2.4], [-.3, 2.4]], .02, 0x9b9a97, k); }
  for (const [x, z2, h] of [[7.4, -16, 2.2], [6.2, -16.6, 1.9], [4.4, -16.6, 2.1], [3.6, -16.6, 1.8], [8, -10.5, 1.9], [8.2, -9.6, 2.6], [8.2, -7, 1.4], [7.5, 3, 1.2]]) { addBox(b, x - .05, x + .05, ROOF, TOP + h, z2 - .05, z2 + .05, 0x8d9294); addBox(b, x - .17, x + .17, TOP + h - 1.4, TOP + h, z2 - .17, z2 + .17, 0xcfd1cf); }
  for (const z1 of [16, 12, 7, 2, -3]) { const x = z1 > 14 ? 5.9 : z1 > 9 ? 7 : z1 > 4 ? 7.8 : 8.3; addBox(d, x - .1, x + .7, TOP + .05, TOP + .16, z1 - .06, z1 + .06, 0x55595c); addBox(d, x + .45, x + .8, TOP - .1, TOP + .2, z1 - .2, z1 + .2, 0x55595c); }
}

function hall(L) {
  const { b, d } = L, P = 4.4;
  // Middle block under the canopy, its recessed front and terrace level.
  const g = faces(-28.5, .9, -11, 6.5); for (const k of ['k', 'l', 'f']) { g[k].quad(b, 0, g[k].len, -3, P, 0, BR); if (k === 'k') g[k].quad(b, 0, g[k].len, P, 8.6, 0, tone(PINK, .8)); else g[k].quad(b, 0, g[k].len, P, 14.8, 0, k === 'l' ? tone(SIL, .92) : tone(PINK, .95)); g[k].quad(b, 0, g[k].len, 14.8, 16.8, 0, PINK); }
  parapet(b, rect(-28.5, .9, -11, 6.5), 16.4, .4, PINK, GR);
  addBox(b, -12, -2.2, 14.8, 16.8, -16, -11, PINK, 0); slab(b, rect(-12, -2.2, -16, -10.8), 16.82, GR); slab(b, rect(-12, -2.2, -16, -11), 14.78, tone(PINK, .8), { down: true });
  for (const i of range(3)) g.l.quad(b, 2.5 + i * 5, 5.5 + i * 5, 6.5, 9, .02, 0x566a74, GLASS);
  g.k.quad(b, 10.4, 17.4, P, 7.6, .03, 0x4c5c64, GLASS); for (const s of [10.4, 12.7, 15]) { doors(L, g.k, s + 1.1, P, { w: 1.9, h: 2.6, o: .05 }); g.k.quad(b, s + 1.4, s + 2.1, P + .1, P + 2.5, .09, 0xc98a38, GLOW); } g.k.quad(b, 4.8, 9, P + .3, 7.4, .05, 0xc7c3b8); g.k.quad(d, 5, 8.8, P + .5, 7.2, .06, 0x5a6b74);
  // Lower box: soffit bends down and back from a thin lip; ribbed east cheek.
  const X0 = -25.4, X1 = -9.8, C = [[-22, 14.7], [-19.5, 12.4], [-17, 10.6], [-14, 9.2], [-11, 8.5]], TP = [-22, 15.3];
  for (let i = 0; i < 4; i++) { const [z0, y0] = C[i], [z1, y1] = C[i + 1], q = [0, -(z1 - z0), y1 - y0]; b.pushQuad(0, [X0, y0, z0], [X1, y0, z0], [X1, y1, z1], [X0, y1, z1], [0xb0a798, 0xa99f91, 0xa0978a, 0x968d81][i], q); ribbon(d, [[X0, y1 - .02, z1], [X1, y1 - .02, z1]], .04, 0x857d72, { across: [0, 0, 1] }); for (let x = X0 + 1.56; x < X1; x += 1.56) d.pushQuad(0, [x, y0 - .015, z0], [x + .04, y0 - .015, z0], [x + .04, y1 - .015, z1], [x, y1 - .015, z1], 0x857d72, q); }
  b.pushQuad(0, [X0, 14.7, -22], [X1, 14.7, -22], [X1, 15.3, -22], [X0, 15.3, -22], WH, [0, 0, -1]); b.pushQuad(0, [X0, 15.3, -22], [X1, 15.3, -22], [X1, 14.8, -11], [X0, 14.8, -11], 0x7f949c, [0, 1, 0]);
  for (const [x, s] of [[X0, -1], [X1, 1]]) { for (let i = 0; i < 4; i++) b.pushQuad(0, [x, C[i][1], C[i][0]], [x, C[i + 1][1], C[i + 1][0]], [x, 14.8 + (C[i + 1][0] + 11) * -.045, C[i + 1][0]], [x, 14.8 + (C[i][0] + 11) * -.045, C[i][0]], 0x67727c, [s, 0, 0]); for (let z = -20.5; z < -11; z += .7) { const u = C.findIndex(([v]) => v > z), y = C[u - 1][1] + (C[u][1] - C[u - 1][1]) * (z - C[u - 1][0]) / (C[u][0] - C[u - 1][0]); ribbon(d, [[x + s * .02, y, z], [x + s * .02, 14.9, z]], .16, 0x8b97a0, { across: [0, 0, 1] }); } }
  // Drawn rock carving on the soffit: a panel outline and small whale marks.
  { const at = (u, v) => { const t = Math.max(0, Math.min(2.999, v * 3)), i = Math.floor(t), f = t - i; return [X1 - 1.5 - u * 12.6, C[i][1] + (C[i + 1][1] - C[i][1]) * f - .04, C[i][0] + (C[i + 1][0] - C[i][0]) * f]; }, dn = [0, -1, -.6]; let a = 11; const rnd = () => (a = (a * 1103515245 + 12345) % 2147483648) / 2147483648;
    const line = (p, q, w) => { const n = Math.ceil(Math.abs(p[1] - q[1]) * 3 + .01); for (const i of range(n)) { const m = t => at(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t), u = m(i / n), v = m((i + 1) / n), l = Math.hypot(v[0] - u[0], v[2] - u[2]) || 1, k = [-(v[2] - u[2]) / l * w, 0, (v[0] - u[0]) / l * w]; d.pushQuad(0, u.map((c, j) => c - k[j]), v.map((c, j) => c - k[j]), v.map((c, j) => c + k[j]), u.map((c, j) => c + k[j]), 0x4c453e, dn); } };
    const O = [[.08, .3], [.2, .1], [.6, .08], [.92, .16], [.9, .42], [.62, .5]]; O.forEach((p, i) => i < 5 && line(p, O[i + 1], .05));
    for (const i of range(34)) { const u = .3 + (rnd() + rnd()) * .3, v = .2 + (1 - (u - .3) / .6) * .45 * rnd() + .1 + .15 * rnd(), g0 = rnd() * 3, r = .02 + rnd() * .03; b.pushTri(0, at(u, v), at(u + Math.cos(g0) * r, v + Math.sin(g0) * r * 1.6), at(u + Math.cos(g0 + .7) * r * .8, v + Math.sin(g0 + .7) * r * 1.3), 0x4c453e, dn); } }
  // West side wall holding the box, the upper canopy and its struts.
  addBox(b, -26.6, -25.4, -1, 13, -19.2, -11, tone(SIL, .9)); addBox(b, -26.9, -24.9, 13, 17.2, -17.6, -14.8, 0xb4b1a9);
  { const R = [[-30.4, -18.4], [-13.3, -18.4], [-12.9, -8], [-11.4, 3.6], [-16.6, 3.6], [-17, 5.8], [-23, 5.8], [-24, 3.6], [-28.2, 3.6], [-29.6, -6]], y = z => 23.6 - (z + 18.4) * .07, T = R.map(([x, z]) => [x, y(z), z]);
    const s = [0, 1, .07]; for (const [o, hex, nr] of [[0, 0xdedcd6, s], [-.95, 0xa69c8c, s.map(v => -v)]]) for (const t of [[0, 1, 2, 9], [9, 2, 3, 8], [4, 5, 6, 7]]) { const q = t.map(i => [T[i][0], T[i][1] + o, T[i][2]]); b.pushQuad(0, ...q, hex, nr); }
    b.pushQuad(0, ...[8, 3, 4, 7].map(i => [T[i][0], T[i][1] - .5, T[i][2] - .02]), 0xa69c8c, [0, -1, 0]);
    R.forEach((p, i) => { const q = R[(i + 1) % 10], u = T[i], v = T[(i + 1) % 10], l = Math.hypot(q[0] - p[0], q[1] - p[1]); b.pushQuad(0, [u[0], u[1] - .95, u[2]], [v[0], v[1] - .95, v[2]], v, u, 0xcfccc4, [(q[1] - p[1]) / l, 0, -(q[0] - p[0]) / l]); });
    for (let x = -29; x < -13; x += 1.5) ribbon(d, [[x, y(-18.2) - .97, -18.2], [x + .4, y(3.4) - .97, 3.4]], .04, 0x857d72, { across: [1, 0, 0] }); for (let z = -16.8; z < 3; z += 1.5) ribbon(d, [[-29.7, y(z) - .97, z], [-13, y(z) - .97, z]], .04, 0x857d72, { across: [0, 0, 1] });
    for (const [x, z, y0, k] of [[-14.8, -13.6, 15, 1], [-25.9, -16.2, 17.2, -1], [-14.4, -5, 16.4, 1], [-26, -5, 16.4, -1], [-14, 1.6, 16.4, 1], [-25.4, 1.6, 16.4, -1]]) { const t = y(z) - .95; addPolyFrustum(b, { cx: x, cz: z, y0, y1: t, r0: .24, r1: .24, sides: 8, hex: WH }); for (const [u, v] of [[1.5 * k, -1.6], [-1.5 * k, -1.2]]) tube(b, [[x, y0 + .2, z], [x + u, y(z + v) - .95, z + v]], .09, WH, { sides: 5 }); } }
  // Low blocks on the harbour side (heights estimated).
  const w = { wall: BR, frame: 0xc4c6c2, glass: 0x52656f, cols: 5, pier: 1.4, sill: 1, head: .8 };
  const q = faces(-28.5, -3, 5.8, 15.6); for (const k of ['f', 'l']) { q[k].quad(b, 0, q[k].len, -4, 0, .02, STONE); rows(L, q[k], 0, q[k].len, [0, 4, 8], { ...w, cols: k === 'f' ? 6 : 2 }); } parapet(b, rect(-28.5, -3, 5.8, 15.6), 8, .5, 0xcdb9a0, GR); addBox(b, -23.8, -22, 8, 8.6, 6, 15.4, 0xc4a77e); addBox(b, -8.5, -6.5, 8, 9.6, 11, 14, 0xb7b9b6); addBox(b, -6, -4, 8, 9.4, 10, 13, 0xb7b9b6);
  // Raised garden: landing, stair along the glass, planted banks.
  slab(b, rect(-25.4, -3.4, -19.4, -11), P, 0xa79f92); edge([-3.4, -19.4], [-25.4, -19.4], -1).quad(b, 0, 22, -1, P, 0, BR); rail(b, [[-9.4, -19.3], [-16, -19.3], [-25, -19.3]], P, 0xb8bcbc);
  { const n = 26, x0 = 5, x1 = -5.2, r = (x1 - x0) / n, h = P / n; for (const i of range(n)) { const x = x0 + i * r, y = i * h; b.pushQuad(0, [x, y, -20.6], [x, y, -17.4], [x, y + h, -17.4], [x, y + h, -20.6], 0x8f8980, [1, 0, 0]); b.pushQuad(0, [x, y + h, -20.6], [x, y + h, -17.4], [x + r, y + h, -17.4], [x + r, y + h, -20.6], 0xb3ada1, [0, 1, 0]); }
    b.pushTri(0, [x0, 0, -20.6], [x1, P, -20.6], [x1, 0, -20.6], BR, [0, 0, -1]); b.pushQuad(0, [x0, -1, -20.6], [x1, -1, -20.6], [x1, 0, -20.6], [x0, 0, -20.6], BR, [0, 0, -1]); slab(b, rect(-9.4, x1, -20.6, -19.4), P, 0xa79f92); addBox(b, -9.4, x1, -1, P - .02, -20.6, -19.4, BR);
    for (const z of [-20.5, -19]) { for (const v of [.5, 1]) ribbon(b, [[x0, v, z], [x1, P + v, z]], .06, 0xbfc3c4); for (const t of [0, .25, .5, .75, 1]) ribbon(b, [[x0 + (x1 - x0) * t, P * t, z], [x0 + (x1 - x0) * t, P * t + 1, z]], .06, 0xbfc3c4, { across: [1, 0, 0] }); }
    for (const t of [.12, .45, .78]) { const x = x0 + (x1 - x0) * t, y = P * t + 1.9, F = [[-1, -.5], [-.2, .1], [.7, .55], [1.1, .9], [1, .35], [.3, -.15], [-.5, -.45]]; const f = F.map(([u, v]) => [x - u, y + v, -20.55]); for (const s of [-1, 1]) for (let i = 1; i < 6; i++) b.pushTri(0, f[0], f[i], f[i + 1], 0xcdb58c, [0, 0, s]); ribbon(b, [[x, y - 1, -20.55], [x, y, -20.55]], .06, 0x7a6a52, { across: [1, 0, 0] }); } }
  for (const [r, y0, y1, hex] of [[3.4, 1.9, 4.1, 0x4c5f33], [6.4, .6, 2.7, 0x566b38], [9, -.4, 1.5, 0x4a6131]]) { const M = 9, A = i => { const t = i / M; return [-26.5 + t * (16 + r * .8), -20.8 - Math.sin(Math.min(1, t * 1.15) ** .8 * Math.PI) * r * .35 - r * .62]; }, D = i => { const [x, z] = A(i); return [x, z + 3.3]; };
    for (const i of range(M)) { const [p, q1, u, v] = [A(i), A(i + 1), D(i), D(i + 1)], j = i % 2 ? .12 : -.1; b.pushQuad(0, [p[0], y0 - 1.2, p[1]], [q1[0], y0 - 1.2, q1[1]], [q1[0], y1 - .3, q1[1]], [p[0], y1 - .3, p[1]], tone(hex, .8), [0, .3, -1]); b.pushQuad(0, [p[0], y1 - .3, p[1]], [q1[0], y1 - .3, q1[1]], [v[0], y1 + j, v[1] - 2.2], [u[0], y1 + j, u[1] - 2.2], hex, [0, 1, -.3]); b.pushQuad(0, [u[0], y1 + j, u[1] - 2.2], [v[0], y1 + j, v[1] - 2.2], v[1] ? [v[0], y1 - .5, v[1]] : v, [u[0], y1 - .5, u[1]], tone(hex, .92), [0, 1, .2]); }
    for (const i of [0, M]) { const p = A(i), u = D(i); b.pushQuad(0, [p[0], y0 - 1.2, p[1]], [u[0], y0 - 1.2, u[1]], [u[0], y1 - .5, u[1]], [p[0], y1 - .3, p[1]], tone(hex, .8), [i ? 1 : -1, 0, 0]); } }
}

/** Whale catcher boat on concrete blocks: t runs from stern (0) to bow (1). */
function ship({ b, d }) {
  const O = [14.4, 32.4], Q = [26.3, 5.8], l = Math.hypot(Q[0] - O[0], Q[1] - O[1]), ux = (Q[0] - O[0]) / l, uz = (Q[1] - O[1]) / l, G = -1.75, K = G + 1.1;
  const at = (s, w, y) => [O[0] + ux * s - uz * w, y, O[1] + uz * s + ux * w], NS = 12, BL = 0x24457f, RD = 0x8f2f33;
  const deck = t => K + 3.5 + 2.7 * Math.max(0, (t - .35) / .65) ** 2 + .5 * Math.max(0, .3 - t), half = t => 3.05 * Math.min(1, .62 + t * 1.6) * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - .45) / .55) ** 2.4)) + .06, long = (t, v) => l * t - (1 - v) * (t > .8 ? 3.4 * (t - .8) / .2 : 0) + (1 - v) * (t < .12 ? 1.8 * (1 - t / .12) : 0);
  const V = [0, .3, .52, 1], ring = (t, s) => V.map((v, i) => { const h = half(t); return at(long(t, v), s * h * [.08, .72 - .3 * t, .88 - .2 * t, 1][i], K + (deck(t) - K) * v); });
  for (const s of [-1, 1]) for (const i of range(NS)) { const [p, q] = [ring(i / NS, s), ring((i + 1) / NS, s)]; for (const j of range(3)) { const m = (i + .5) / NS, nx = -uz * s, nz = ux * s, f = m > .5 ? (m - .5) * 1.6 : 0; b.pushQuad(0, p[j], q[j], q[j + 1], p[j + 1], j < 2 ? RD : BL, [nx + ux * f, [-.8, -.35, -.12][j], nz + uz * f]); }
    b.pushQuad(0, p[3], q[3], [q[3][0], q[3][1] + .12, q[3][2]], [p[3][0], p[3][1] + .12, p[3][2]], 0x2f5a9c, [-uz * s, 0, ux * s]);
    // Painted waves and stars.
    const w = (u, v) => { const t = Math.min(.999, u), h = [0, 1].map(k => ring(t, s)[k + 2]), y = v; return h[0].map((c, k) => c + (h[1][k] - c) * y + (k === 0 ? -uz * s * .04 : k === 2 ? ux * s * .04 : 0)); }, nn = [-uz * s, -.1, ux * s];
    if (i > 1 && i < NS) for (const r of [0, 1, 2]) for (const k of [0, 1]) { const u = (i + k * .5) / NS, o = r * .13 + .06, e = .5 / NS; if (r === 2 && i < 6) continue; d.pushQuad(0, w(u, o), w(u + e / 2, o + .09), w(u + e / 2, o + .12), w(u, o + .03), 0xd8dade, nn); d.pushQuad(0, w(u + e / 2, o + .09), w(u + e, o), w(u + e, o + .03), w(u + e / 2, o + .12), 0xd8dade, nn); }
    if (i % 2) { const u = (i + .5) / NS, c = .72; for (const k of range(5)) { const a = k * 1.2566 + 1.57, z = r => 1 - 0 * r; const P = (g, r) => w(u + Math.cos(g) * r * .02 * z(r), c + Math.sin(g) * r * .16); (i > 6 ? b : d).pushTri(0, P(a, 1), P(a - .63, .4), P(a + .63, .4), 0xe4e4e2, nn); d.pushTri(0, w(u, c), P(a - .63, .4), P(a + .63, .4), 0xe4e4e2, nn); } } }
  for (const i of range(NS)) { const [p, q, u, v] = [ring(i / NS, -1), ring((i + 1) / NS, -1), ring(i / NS, 1), ring((i + 1) / NS, 1)].map(r => r[3]); b.pushQuad(0, p, q, v, u, 0x8b7a62, [0, 1, 0]); }
  { const p = ring(0, -1), q = ring(0, 1); for (const j of range(3)) b.pushQuad(0, p[j], q[j], q[j + 1], p[j + 1], j < 2 ? RD : BL, [-ux, -.1, -uz]); }
  const box = (s0, s1, w, y0, y1, hex, to = b) => { const c = [[s0, -w], [s1, -w], [s1, w], [s0, w]], P = c.map(([s, v]) => at(s, v, y0)), T = c.map(([s, v]) => at(s, v, y1)), m = at((s0 + s1) / 2, 0, y0); range(4).forEach(i => { const j = (i + 1) % 4, n = [(P[i][0] + P[j][0]) / 2 - m[0], 0, (P[i][2] + P[j][2]) / 2 - m[2]]; to.pushQuad(0, P[i], P[j], T[j], T[i], hex, n); }); to.pushQuad(0, ...T, tone(hex, 1.05), [0, 1, 0]); };
  const Y = 0xc79a35, y0 = K + 3.5; box(3.2, 13.5, 1.9, y0, y0 + 1.9, Y); box(8.6, 13, 1.75, y0 + 1.9, y0 + 4.1, Y); box(8.3, 13.3, 1.95, y0 + 4.1, y0 + 4.25, 0xd9b65a); box(9.4, 12, 1.4, y0 + 4.25, y0 + 5, Y); box(4.6, 6, .7, y0 + 1.9, y0 + 4.2, Y);
  for (const w of [-1, 1]) for (const i of range(4)) { const s = 8.95 + i * 1; const p = at(s, w * 1.77, y0 + 3), q = at(s + .75, w * 1.77, y0 + 3); b.pushQuad(0, p, q, [q[0], q[1] + .75, q[2]], [p[0], p[1] + .75, p[2]], 0x35444d, [-uz * w, 0, ux * w]); } { const p = at(13.02, -1.5, y0 + 3), q = at(13.02, 1.5, y0 + 3); b.pushQuad(0, p, q, [q[0], q[1] + .75, q[2]], [p[0], p[1] + .75, p[2]], 0x35444d, [ux, 0, uz]); }
  // Foremast with its black bands and stays, radar mast, bow platform and gun.
  const mast = (s, a, c, r, hex) => { const p = at(s, 0, 0); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: a, y1: c, r0: r, r1: r * .7, sides: 8, hex }); }, TM = y0 + 13; mast(19.5, y0, TM, .23, 0xc48a2c); for (const y of [8, 9.6, 11.2]) mast(19.5, y0 + y, y0 + y + .4, .4, 0x2c2c2c); mast(10.6, y0 + 5, y0 + 8, .1, 0xc48a2c); box(10.4, 10.8, 1.1, y0 + 6.6, y0 + 6.75, 0xc48a2c);
  for (const [s, w, y] of [[13.4, 1.8, y0 + 2], [13.4, -1.8, y0 + 2], [l - .5, .3, deck(.98)], [16, 2.9, deck(.5)], [16, -2.9, deck(.5)]]) tube(d, [at(19.5, 0, TM - .6), at(s, w, y)], .025, 0x4d4d4d, { sides: 3 });
  { const y = deck(1) + .1, p = at(l - 1.2, 0, 0); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: y - .3, y1: y + .75, r0: .5, r1: .3, sides: 8, hex: 0x2b2d30 }); tube(b, [at(l - 2.3, 0, y + .95), at(l - .2, 0, y + 1.35)], .2, 0x2b2d30, { sides: 6 }); tube(b, [at(l - .2, 0, y + 1.35), at(l + 1.1, 0, y + 1.6)], .07, 0x8a3a34, { sides: 5 });
    for (const w of [-1, 1]) { const pts = range(7).map(i => { const t = .62 + i * .058; return at(l * t, w * half(t), deck(t) + .95); }); ribbon(b, pts, .07, 0x3f77b5); ribbon(d, pts.map(q => [q[0], q[1] - .4, q[2]]), .05, 0x3f77b5); pts.forEach((q, i) => i % 2 || ribbon(b, [[q[0], q[1] - .95, q[2]], q], .06, 0x3f77b5, { across: [ux, 0, uz] })); } }
  for (const s of [6, 14, 21.5]) { box(s - 1, s + 1, 1.3, G - 1.2, K + .15, 0x8fa9bd); } for (const [s, w] of [[9, 1], [9, -1], [18, 1], [18, -1]]) tube(b, [at(s, w * 3.6, G - .3), at(s, w * 2.8, K + 2.4)], .1, 0x7b2f33, { sides: 6 });
}

export function build() {
  const L = createLeveled({ flat: true, seed: 74, emissive: [1, .85, .6], matte: { rough: .72, metal: .03 } });
  drum(L); hall(L); ship(L);
  return L;
}
