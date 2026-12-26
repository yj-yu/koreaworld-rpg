// Museum of Korean medicine in Donguibogam village: tiled hall on an orange deck, white flat roofed wing with sunken
// louvred courts, bridge to the garden, and the golden turtle in its blue basin. x east, z south.
import { surface } from '../leveled-kit.mjs';
import { hanok, edge, slab, ribbon } from './hanok.mjs';
import { toner, face, panels, joints, recess, bars, around, coping, post, prism } from './util.mjs';

const C = { stone: 0x9b9790, cap: 0xaeaaa2, joint: 0x7b776f, low: 0xa79f92, wall: 0xcdc6b6, wood: 0x5f4532, panel: 0x6b4f3a, door: 0xc9bb9c, lattice: 0x4c3727, floor: 0x7c5f45, gate: 0x5a4030, green: 0x5f4a38, green2: 0x7a614a,
  fence: 0xb0a895, fenceLine: 0x8f8776, tile: [0x4c4b49, 0x545250, 0x474645, 0x504f4c], line: 0x2f2e2d, ridge: 0x706d68, soffit: 0x7a6552, fascia: 0x5c5853, gable: 0x8c7b66, rafter: 0x4b3829 };
const WHITE = 0xc9ccca, WALL = 0x8d908e, GLASS = 0x4d626c, ORANGE = 0xb87a5c, STEEL = 0x7d8488, FOOT = -8;

export function sancheongMuseum(L) {
  let du = -2.1; // The north wing stands 2.1 m further west than the deck line.
  const { b, d } = L, tone = toner(b.rng), K = Math.hypot(1, .057), P = (u, v) => [(u + du - v * .057) / K, (v + (u + du) * .057) / K], Y = 4.6;
  const f = (a, c, m) => face(P(...a), P(...c), P(...m)), rect = (u0, u1, v0, v1) => [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)];
  const side = (u0, u1, v0, v1) => { const m = [(u0 + u1) / 2, (v0 + v1) / 2]; return { N: f([u0, v0], [u1, v0], m), S: f([u0, v1], [u1, v1], m), W: f([u0, v0], [u0, v1], m), E: f([u1, v0], [u1, v1], m), r: rect(u0, u1, v0, v1) }; };
  const wall = (e, y0, y1, hex, holes = [], o = {}) => { panels(b, e, { y0, y1, w: 9, h: 9, hex, tone, a: .02, holes, ...o }); joints(d, e, { y0, y1, w: 1.8, h: 1.2, hex: 0x757876, holes }); };
  const win = (e, h, nx, ny) => { recess(b, e, ...h, .25, { side: 0x9fa3a1, pane: GLASS }); bars(d, e, ...h, -.18, nx, ny, STEEL); };

  // White wing. Two courts are cut into its roof and shaded by raised dark louvres.
  { const T = side(-14.5, 12.5, -55, -17), y = Y + .9, holes = [rect(-8.6, 3.2, -53, -41.3), rect(-9.4, 2.2, -39, -25.6)];
    slab(b, T.r, y - .25, 0xbec2c1, { holes }); coping(b, T.r, y, y - .25, .55, WHITE);
    for (const [k, h] of holes.entries()) { h.forEach((p, i) => { const q = h[(i + 1) % 4], e = face(p, q, [999, 999]), c = [(h[0][0] + h[2][0]) / 2, (h[0][1] + h[2][1]) / 2], g = edge(p, q, 1), m = g.p(g.len / 2, 0, 1), o = Math.hypot(m[0] - c[0], m[2] - c[1]) < Math.hypot(g.p(g.len / 2, 0, -1)[0] - c[0], g.p(g.len / 2, 0, -1)[2] - c[1]) ? g : edge(p, q, -1); o.quad(b, 0, o.len, .6, y - .25, 0, i % 2 ? GLASS : 0x9ea2a0); });
      slab(b, h, .6, 0x6d6f68); const [u0, u1, v0, v1] = k ? [-9, 1.6, -38.2, -26.2] : [-8, 2.6, -52.4, -42]; slab(b, rect(u0, u1, v0, v1), y + .75, 0x565c61); const S = side(u0, u1, v0, v1); for (const e of [S.N, S.S, S.W, S.E]) e.quad(b, 0, e.len, y + .5, y + .75, 0, 0x6d7478); for (let i = 1; i < 12; i++) { const u = u0 + (u1 - u0) * i / 12, a = P(u, v0), c = P(u, v1); ribbon(d, [[a[0], y + .78, a[1]], [c[0], y + .78, c[1]]], .1, 0x858d91, { across: [1, 0, 0] }); } for (const u of [u0 + .3, u1 - .3]) for (const v of [v0 + .3, v1 - .3]) post(d, P(u, v), y - .3, y + .5, .07, STEEL, 4); }
    prism(b, rect(-1, 8, -23, -19.6), y - .25, y + .5, 0x9ca1a2); for (let i = 0; i < 4; i++) { const a = P(-.4 + i * 2.1, -19.55); prism(d, [a, [a[0] + 1.5, a[1]], [a[0] + 1.5, a[1] + .05], [a[0], a[1] + .05]], y - .1, y + .35, 0x5b6165); }
    for (const e of [T.W, T.N, T.E, T.S]) e.quad(b, 0, e.len, y - 1.1, y, .06, WHITE);
    const hw = [[4, 10, 0, 2.8], [14, 20, 0, 2.8], [24, 30, 0, 2.8]]; wall(T.W, FOOT + 6, y - 1.1, WALL, hw); hw.forEach(h => win(T.W, h, 5, 1));
    const hn = [[3, 9, .4, 3], [15, 24, .4, 3]]; wall(T.N, FOOT, y - 1.1, WALL, hn); hn.forEach(h => win(T.N, h, 5, 1)); T.N.quad(b, 11, 12.4, FOOT, -.4, .05, 0x5b6165); for (let k = 0; k < 5; k++) T.N.quad(d, 25, 26.4, 1 + k * .3, 1.14 + k * .3, .04, 0x5b6165);
    // Street side: glass between white fins under the roof band.
    for (let i = 0; i < 12; i++) { const w = T.E.len / 12, s = i * w; T.E.quad(b, s, s + w, FOOT, -2.6, 0, tone(C.stone)); T.E.quad(b, s, s + w, -2.6, y - 1.1, -.35, tone(GLASS, .08)); T.E.bar(b, s, s + .35, -2.6, y - 1.1, -.35, .1, WHITE); for (const k of [.4, .7]) T.E.quad(d, s + w * k - .03, s + w * k + .03, -2.6, y - 1.1, -.3, STEEL); T.E.quad(d, s + .35, s + w, .8, .95, -.28, WHITE); } }
  // Link between wing and hall: pale folded roof, dark service court and a white framed glass entrance.
  { const y = Y + .5, S = side(-14.5, 12, -17, -5); slab(b, rect(-15, 12, -17, -5), Y - .1, 0xa9adab); for (const e of [S.W, S.E]) wall(e, e === S.E ? FOOT : FOOT + 6, Y, e === S.E ? 0xa5a8a5 : WALL, e === S.E ? [[2, 10, -3, 0], [2, 10, .8, 3.6]] : []); for (const h of [[2, 10, -3, 0], [2, 10, .8, 3.6]]) win(S.E, h, 6, 1);
    const p = (u, v, h) => { const q = P(u, v); return [q[0], h, q[1]]; }; b.pushQuad(0, p(-5.4, -17, y + .4), p(6.4, -17, y + .4), p(5.6, -7.6, y + .2), p(-3.4, -10, y + .2), 0xc3c8c7, [0, 1, 0]); b.pushTri(0, p(-3.4, -10, y + .2), p(5.6, -7.6, y + .2), p(.4, -6.2, y - .4), 0xb1b7b7);
    prism(b, rect(-14, -6.6, -16, -9), Y - .1, Y + .35, 0x555d61);
    const G = side(-5.6, -1.4, -13.4, -6.6); for (const e of [G.N, G.S, G.W, G.E]) { e.quad(b, 0, e.len, Y, Y + 3.6, 0, tone(GLASS, .06)); e.quad(b, 0, e.len, Y + 3.2, Y + 3.7, .08, WHITE); for (const s of [0, e.len - .35]) e.quad(b, s, s + .35, Y, Y + 3.2, .08, WHITE); const n = Math.round(e.len / 1.3); for (let i = 1; i < n; i++) e.quad(d, i / n * e.len - .03, i / n * e.len + .03, Y, Y + 3.2, .05, STEEL); e.quad(d, 0, e.len, Y + 2.2, Y + 2.28, .05, STEEL); } slab(b, G.r, Y + 3.7, WHITE);
    prism(b, rect(-12.6, -8.6, -23.6, -19.4), Y + .6, Y + 3, 0x5a5856); }
  // Deck in orange tiles with its white parapet, and the open bridge to the garden path.
  du = 0;
  { const D = side(-17.2, 14.6, -5, 34); slab(b, rect(-16.4, -5.4, -5, 33), Y, ORANGE); slab(b, rect(-5.4, 14.6, -5, 34), Y - .02, 0xa39d92);
    for (let i = 1; i < 13; i++) { const v = -5 + i * 2.95, a = P(-16.4, v), c = P(-5.4, v); ribbon(d, [[a[0], Y + .02, a[1]], [c[0], Y + .02, c[1]]], .07, 0xc99476, { across: [0, 0, 1] }); } for (const u of [-13.6, -10.9, -8.2]) { const a = P(u, -5), c = P(u, 33); ribbon(d, [[a[0], Y + .02, a[1]], [c[0], Y + .02, c[1]]], .07, 0xc99476, { across: [1, 0, 0] }); }
    const W1 = f([-17.2, -5], [-17.2, 7.7], [0, 0]), W2 = f([-17.2, 17.7], [-17.2, 34], [0, 0]);
    for (const e of [W1, W2, D.S]) { wall(e, e === D.S ? FOOT : FOOT + 6, Y - .3, WALL); e.quad(b, 0, e.len, Y - .3, Y + .85, .08, WHITE); b.pushQuad(0, e.p(0, Y + .85, .08), e.p(e.len, Y + .85, .08), e.p(e.len, Y + .85, -.7), e.p(0, Y + .85, -.7), WHITE, [0, 1, 0]); b.pushQuad(0, e.p(0, Y, -.7), e.p(0, Y + .85, -.7), e.p(e.len, Y + .85, -.7), e.p(e.len, Y, -.7), 0xb8bbb9); }
    D.S.quad(b, 6, 9, FOOT, .2, .05, GLASS); D.S.quad(b, 18, 26, -1.4, 1.2, .05, GLASS); bars(d, D.S, 18, 26, -1.4, 1.2, .08, 6, 1, STEEL);
    const hs = [[3, 11, -2.6, 1.4], [14, 17.4, -4.4, -.4], [20.5, 28.5, -2.6, 1.4], [31, 36, -2.6, 1.4]]; wall(D.E, FOOT, Y - .2, 0xa39c90, hs, { w: 6, h: 5 }); hs.forEach((h, i) => win(D.E, h, i === 1 ? 3 : 6, 1)); D.E.bar(b, 13.2, 18.2, -.2, .1, 0, 2, WHITE); D.E.quad(b, 0, D.E.len, Y - .2, Y + .25, .1, WHITE); for (const s of [1, 12.4, 29.8]) D.E.quad(d, s, s + .12, FOOT, Y - .2, .1, 0x8b8f90);
    const g = D.E.p, n = Math.round(D.E.len / 1.6); for (const h of [.5, .85, 1.2]) ribbon(h > 1 ? b : d, [g(0, Y + h, -.1), g(D.E.len, Y + h, -.1)], h > 1 ? .08 : .04, 0x9aa0a2); for (let i = 0; i <= n; i++) ribbon(d, [g(i / n * D.E.len, Y, -.1), g(i / n * D.E.len, Y + 1.2, -.1)], .06, 0x9aa0a2, { across: [0, 0, 1] });
    slab(b, rect(-33, -16.4, 8.3, 17.1), Y + .02, ORANGE); for (const v of [7.7, 17.7]) for (const s of [1, -1]) { const o = v + s * .3, e = f([-33, o], [-17.2, o], [-25, o - s]); e.quad(b, 0, e.len, FOOT + 8, Y + .85, 0, s === (v === 7.7 ? 1 : -1) ? 0xb8bbb9 : WHITE); if (s > 0) b.pushQuad(0, e.p(0, Y + .85, 0), e.p(e.len, Y + .85, 0), e.p(e.len, Y + .85, -.6), e.p(0, Y + .85, -.6), WHITE, [0, 1, 0]); }
    for (let i = 0; i < 6; i++) for (const v of [10.1, 15.3]) post(b, P(-31 + i * 2.7, v), Y, Y + 1.9, .2, tone(0x9c7a5f, .08), 5); }
  // The hall: seven bays, doors toward the deck and the street.
  const { hall } = hanok(L, C), c = P(5.4, 11.6), H = hall({ c, turn: 93.3, len: 32.4, dep: 20, y: Y, h: 3.5, rise: 6, over: 2.1, plinth: .5, lip: .9, foot: .6, faces: ['PDDDDDP', 'PDDDP', 'DDDDDDD', 'PDDDP'], w: 2.2, seg: 3, lift: .75, rw: .5, band: true, col: .2, rafters: 2.4, roof: { sag: .42, thick: .28 } });
  // Turtle, 20 m long and 4.7 m high, looking east north east over the basin.
  { const o = [-57.2, 10.9], y0 = 9.9, h = Math.hypot(8, 5), fx = 8 / h, fz = -5 / h, GOLD = 0xc4a04a, G2 = 0xa98636, at = (x, y, z) => [o[0] + fx * x - fz * z, y0 + y, o[1] + fz * x + fx * z], ring = (r, k = 20) => [...Array(k)].map((_, i) => [-57.4 + Math.cos(i / k * 6.2832) * r, 10.8 + Math.sin(i / k * 6.2832) * r]);
    around(ring(13), e => e.quad(b, 0, e.len, y0 - 4, y0 + .3, 0, 0xaaa79f)); coping(b, ring(13), y0 + .3, y0 + .05, .5, 0xb7b4ac); slab(b, ring(12.5), y0 + .05, 0x3f86a6);
    const rx = 6.6, rz = 5.2, sh = (u, v) => { const a = -u * 6.2832; return at(-1.4 + Math.cos(a) * rx * (v < .02 ? 1.04 : Math.sqrt(1 - v * v)) , .9 + 2.7 * v, Math.sin(a) * rz * (v < .02 ? 1.04 : Math.sqrt(1 - v * v))); };
    surface(b, sh, 20, 6, (u, v) => (Math.round(u * 20) + Math.round(v * 6)) % 2 ? GOLD : 0xb8933f);
    const rim = [...Array(20)].map((_, i) => { const a = i / 20 * 6.2832; return [Math.cos(a), Math.sin(a)]; }); rim.forEach(([x, z], i) => { const [X, Z] = rim[(i + 1) % 20], p = (q, w, k, y) => at(-1.4 + q * rx * k, y, w * rz * k); b.pushQuad(0, p(x, z, 1.1, .75), p(x, z, 1.02, 1.05), p(X, Z, 1.02, 1.05), p(X, Z, 1.1, .75), G2, [0, 1, 0]); b.pushQuad(0, p(x, z, .8, .1), p(x, z, 1.1, .75), p(X, Z, 1.1, .75), p(X, Z, .8, .1), 0x8d7030, [at(x, 0, z)[0] - o[0], -.4, at(x, 0, z)[2] - o[1]]); });
    // Shell plates drawn as raised lines.
    const line = q => ribbon(d, q.map(([u, v]) => { const p = sh(u, v); return [p[0], p[1] + .05, p[2]]; }), .1, 0x8a6b2b, { across: [fx, 0, fz] }); for (let i = 0; i < 10; i++) line([[i / 10, .05], [i / 10 + .012, .3], [i / 10, .55], [i / 10 + .05, .8]]); for (const v of [.3, .55, .8]) line([...Array(21)].map((_, i) => [i / 20, v + (i % 2 ? .05 : 0)]));
    // Neck rises to a raised head.
    const N = [[3.6, 1.3, 1.25], [5.4, 1.9, 1.05], [6.7, 3, .9], [7.5, 4, 1], [8.5, 4.35, .85], [9.4, 4, .35]], cir = ([x, y, r], a) => at(x - Math.sin(a) * r * .5, y + Math.sin(a) * r * .75, Math.cos(a) * r); surface(b, (u, v) => { const t = Math.min(N.length - 1.001, v * (N.length - 1)), i = Math.floor(t), k = t - i; return cir(N[i].map((q, j) => q + (N[i + 1][j] - q) * k), u * 6.2832); }, 9, 10, GOLD);
    for (const s of [1, -1]) { const e = at(8.7, 4.6, s * .7); b.pushTri(0, [e[0] - .2, e[1], e[2]], [e[0] + .2, e[1], e[2] + .1], [e[0], e[1] + .3, e[2]], 0x3a2e1c);
      const flip = (P4, hx) => { const q = P4.map(p => at(p[0], p[1], p[2] * s)); for (let i = 1; i + 1 < q.length; i++) b.pushTri(0, q[0], q[i], q[i + 1], tone(hx, .04)); for (let i = 0; i < q.length; i++) { const a = q[i], c2 = q[(i + 1) % q.length]; b.pushQuad(0, a, [a[0], y0 + .05, a[2]], [c2[0], y0 + .05, c2[2]], c2, 0x9a7a34); } };
      flip([[3.6, 1, 3.4], [5.6, .9, 5], [5.2, .5, 7.2], [2.6, .35, 8.2], [1, .6, 5.6]], GOLD); flip([[-6, .9, 2.4], [-5.2, .8, 4.6], [-7.4, .4, 6], [-9.4, .35, 4.8], [-7.4, .7, 2.2]], GOLD); }
    { const q = [[-7.8, 1, .7], [-7.8, 1, -.7], [-10.2, .5, 0]].map(p => at(...p)); b.pushTri(0, ...q, G2); } }
}
