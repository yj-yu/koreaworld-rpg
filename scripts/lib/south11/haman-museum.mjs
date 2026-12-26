// Haman Museum: jar shaped tower in fired clay, concrete wing on posts north of the walk, stone clad wing south of it.
// Frame: u along the front (south south east), v into the hill. u = v = 0 is the north west corner of the stone wing.
import { lathe } from '../leveled-kit.mjs';
import { toner, frame, face, panels, joints, recess, bars, around, coping, post, prism, slab, ribbon } from './util.mjs';

const STONE = 0xd2bd98, CONC = 0xafada7, DARK = 0x4a4c4e, GLASS = 0x3f5a68, STEEL = 0x8d9296, CLAY = 0xbb7f5e, ROOF = 0xb4b8b8, FOOT = -5;

export function hamanMuseum(L) {
  const { b, d } = L, tone = toner(b.rng), P = frame(-11, 9, 21, 48);
  const rect = (u0, u1, v0, v1) => [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)];
  const ring4 = (u0, u1, v0, v1) => { const r = rect(u0, u1, v0, v1), c = P((u0 + u1) / 2, (v0 + v1) / 2); return { r, W: face(r[0], r[1], c), S: face(r[1], r[2], c), E: face(r[3], r[2], c), N: face(r[0], r[3], c) }; };
  const wall = (e, y0, y1, { line = true, ...o } = {}) => {
    const q = { y0, y1, hex: STONE, tone, a: .018, w: 8, h: 4.8, ...o }; panels(b, e, q);
    if (line) joints(d, e, { ...q, w: q.hex === CONC ? 3.6 : 2.4, h: 1.2, hex: q.hex === CONC ? 0x8f8d88 : 0xb5a07e });
  };
  const win = (e, s0, s1, y0, y1, nx, ny, side = STONE) => { recess(b, e, s0, s1, y0, y1, .3, { side, pane: GLASS }); bars(d, e, s0, s1, y0, y1, -.24, nx, ny, 0x6d7478); };

  // South wing: long stone box carried over the forecourt.
  const F = ring4(0, 52, 0, 9.5), lo = 4.8, hi = 14.3;
  const holes = [[7.1, 10.1, lo, 10.2], [21, 25.6, 5.5, 10.1], [39, 41.2, lo, 12.6]];
  wall(F.W, lo, hi, { holes });
  recess(b, F.W, 7.1, 10.1, lo, 10.2, 1.6, { side: 0xb7a27f, pane: 0x8f8168, floor: false }); F.W.quad(b, 7.1, 10.1, 7.6, 8.9, -.5, DARK);
  F.W.quad(b, 39, 41.2, 9.3, 12.6, -.2, 0x3a8296); F.W.quad(b, 39, 41.2, lo, 9.3, -.2, 0x3d4a50); bars(d, F.W, 39, 41.2, lo, 12.6, -.15, 1, 5, STEEL);
  // Bay window box in grey metal.
  { const e = F.W, q = (s0, s1, y0, y1, o) => e.quad(b, s0, s1, y0, y1, o, 0x8b8f92);
    q(21, 21.5, 5.5, 10.1, 1.5); q(25.1, 25.6, 5.5, 10.1, 1.5); q(21.5, 25.1, 9.3, 10.1, 1.5); q(21.5, 25.1, 5.5, 6.1, 1.5);
    e.quad(b, 21.5, 25.1, 6.1, 9.3, 1.35, GLASS); bars(d, e, 21.5, 25.1, 6.1, 9.3, 1.4, 2, 1, 0x6d7478);
    for (const [y, n] of [[10.1, 1], [5.5, -1]]) b.pushQuad(0, e.p(21, y, 0), e.p(25.6, y, 0), e.p(25.6, y, 1.5), e.p(21, y, 1.5), 0x9a9ea0, [0, n, 0]);
    for (const [s, n] of [[21, -1], [25.6, 1]]) b.pushQuad(0, e.p(s, 5.5, 0), e.p(s, 10.1, 0), e.p(s, 10.1, 1.5), e.p(s, 5.5, 1.5), 0x7e8285, [e.dx * n, 0, e.dz * n]); }
  for (const s of [30.5, 33.2, 44, 46.5]) F.W.quad(d, s, s + .28, 11.6, 11.8, .03, DARK);
  wall(F.N, lo, hi); wall(F.S, FOOT, hi, { holes: [[3.2, 5, 6.4, 10.6]] }); win(F.S, 3.2, 5, 6.4, 10.6, 1, 3);
  wall(F.E, 5.2, hi, { s0: 0, s1: 39, holes: [[12, 26, 6.4, 9]] }); win(F.E, 12, 26, 6.4, 9, 7, 1);
  slab(b, F.r, lo, 0x9c9a94, { down: true });
  slab(b, F.r, 13.5, 0xa9a59c); coping(b, F.r, hi, 13.5, .5, 0xc9c5bb);
  // Solar panels laid in rows over the wing.
  for (let i = 0; i < 10; i++) { const u = 17.5 + i * 2.15; b.pushQuad(0, [...P(u, 1.6)].toSpliced(1, 0, 13.75), [...P(u + 1.9, 1.6)].toSpliced(1, 0, 13.75), [...P(u + 1.9, 8)].toSpliced(1, 0, 14.6), [...P(u, 8)].toSpliced(1, 0, 14.6), tone(0x39444f, .06), [0, 1, 0]);
    for (const k of [.33, .66]) ribbon(d, [[...P(u, 1.6 + 6.4 * k)].toSpliced(1, 0, 13.77 + .85 * k), [...P(u + 1.9, 1.6 + 6.4 * k)].toSpliced(1, 0, 13.77 + .85 * k)], .05, 0x9fa7ac, { across: [1, 0, 0] }); }
  for (const u of [2.3, 14, 25.4]) post(b, P(u, .9), FOOT, lo, .42, 0xb4b3ae, 8);
  for (const u of [8.4, 20, 31.5]) post(b, P(u, 6.6), FOOT, lo, .42, 0xa5a49f, 6);
  // Low concrete box at the south end, and the stair that drops out of the notch.
  { const C = ring4(37, 51.4, -3, 4); for (const e of [C.W, C.S, C.N]) wall(e, FOOT, 4.75, { hex: CONC, a: .03 }); slab(b, C.r, 4.78, 0xb9b8b2);
    C.W.quad(b, 1, 2.1, .6, 2.9, .03, 0x5b6165); C.W.quad(d, 8, 10.4, 2.6, 3.4, .03, DARK); for (let k = 0; k < 5; k++) C.W.quad(d, 8, 10.4, 2.68 + k * .15, 2.74 + k * .15, .05, 0x8d9296); }
  { const n = 13, u0 = 6.8, y = i => lo - i * (lo - 1) / n; for (let i = 0; i < n; i++) { const a = u0 + i * .42, t = y(i + 1); b.pushQuad(0, [...P(a, 1.2)].toSpliced(1, 0, t), [...P(a + .42, 1.2)].toSpliced(1, 0, t), [...P(a + .42, 2.9)].toSpliced(1, 0, t), [...P(a, 2.9)].toSpliced(1, 0, t), 0xb5b4ae, [0, 1, 0]); b.pushQuad(0, [...P(a, 1.2)].toSpliced(1, 0, t), [...P(a, 2.9)].toSpliced(1, 0, t), [...P(a, 2.9)].toSpliced(1, 0, y(i)), [...P(a, 1.2)].toSpliced(1, 0, y(i)), 0x9d9c96); }
    const e = P(u0 + n * .42, 1.2), s = P(u0, 1.2); b.pushQuad(0, [s[0], lo - .4, s[1]], [e[0], .6, e[1]], [e[0], 2, e[1]], [s[0], lo + .9, s[1]], 0xc2c1bb); prism(b, rect(12.3, 15.6, 1.1, 4.2), FOOT, 1, 0xbdbcb6); }
  // Entrance storey set back under the box: glass between concrete piers.
  { const e = face(P(9, 7.6), P(37, 7.6), P(20, 20)), N = face(P(9, 7.6), P(9, 30), P(20, 20)); e.quad(b, 0, e.len, FOOT, .3, 0, 0x8f8d87);
    for (let i = 0; i < 9; i++) { const s = i * e.len / 9, w = e.len / 9; e.quad(b, s, s + .5, .3, lo, .1, CONC); e.quad(b, s + .5, s + w, .3, lo, 0, tone(GLASS, .1)); if (i % 2 === 0) e.quad(d, s + .5 + (w - .5) / 2 - .04, s + .5 + (w - .5) / 2 + .04, .3, lo, .04, STEEL); e.quad(d, s + .5, s + w, 2.7, 2.8, .04, STEEL); }
    wall(N, FOOT, 5.2, { hex: CONC, holes: [[4, 9, .4, 3.2], [13, 15, .4, 2.8]] }); win(N, 4, 9, .4, 3.2, 4, 1, CONC); win(N, 13, 15, .4, 2.8, 2, 1, CONC); }
  // Low middle part: a sunken court in its terrace, then the south range at full height.
  { const T = rect(9, 39, 9.5, 29), H = rect(19, 32, 13, 24); slab(b, T, 5.2, 0xc4b594, { holes: [H] }); slab(b, H, 1.2, 0xa89c84);
    const c = P(25, 18); H.forEach((p, i) => { const e = face(p, H[(i + 1) % 4], P(100, 100)), q = H[(i + 1) % 4], m = face(p, q, c); const len = m.len, inn = (y, o = 0) => [m.p(0, y, -o), m.p(len, y, -o)], [a1, b1] = inn(1.2), [a2, b2] = inn(5.2); b.pushQuad(0, a1, a2, b2, b1, GLASS, [-m.p(0, 0, 1)[0] + m.p(0, 0, 0)[0], 0, -m.p(0, 0, 1)[2] + m.p(0, 0, 0)[2]]); }); }
  { const S = ring4(39, 52, 9.5, 29); wall(S.S, FOOT, 13.2, { holes: [[4, 12, 8.4, 10.4], [15, 16.4, .6, 3]] }); win(S.S, 4, 12, 8.4, 10.4, 5, 1); S.S.quad(b, 15, 16.4, .6, 3, -.1, 0x5b6165); wall(S.N, 5.2, 13.2, { holes: [[3, 14, 6.6, 10.2]] }); win(S.N, 3, 14, 6.6, 10.2, 6, 2); slab(b, S.r, 12.6, 0xb7b0a0); coping(b, S.r, 13.2, 12.6, .4, 0xc9c5bb);
    prism(b, rect(43, 47, 14, 17), 12.6, 14, 0x8f9496); for (let k = 0; k < 4; k++) { const [x, z] = P(44 + k * .8, 13.95); post(d, [x, z], 12.7, 13.8, .06, DARK, 3); } }
  // Back range on the hill side: lower north half, taller south half with a wide window over the roofs.
  { const A = ring4(10, 29, 28, 40), B = ring4(29, 52, 29, 40);
    wall(A.N, FOOT, 13.4, { holes: [[3, 8, 6.4, 9.6]] }); win(A.N, 3, 8, 6.4, 9.6, 4, 2); wall(A.W, 5.2, 13.4, { holes: [[4, 15, 6.4, 9.6]] }); win(A.W, 4, 15, 6.4, 9.6, 6, 1);
    wall(A.E, FOOT, 13.4, { holes: [[3, 6.6, 3.2, 6.6], [10, 15, 8.6, 10.6]] }); A.E.quad(b, 3, 6.6, 3.2, 6.6, -.1, 0x6f7478); for (let k = 0; k < 8; k++) A.E.quad(d, 3, 6.6, 3.5 + k * .4, 3.54 + k * .4, -.07, 0x565b5f); win(A.E, 10, 15, 8.6, 10.6, 4, 1);
    slab(b, A.r, 12.7, 0xaeaaa0); coping(b, A.r, 13.4, 12.7, .4, 0xc9c5bb); prism(b, rect(14, 26, 32, 36), 12.7, 13.6, ROOF);
    wall(B.W, 12.6, 18, { holes: [[7.6, 18.4, 13.4, 16.9]] }); recess(b, B.W, 7.6, 18.4, 13.4, 16.9, .9, { side: STONE, pane: GLASS }); bars(d, B.W, 7.6, 18.4, 13.4, 16.9, -.82, 5, 1, STEEL);
    wall(B.W, 5.2, 12.6, { s0: 0, s1: 10 }); wall(B.N, 12.7, 18); wall(B.S, FOOT, 18, { holes: [[2, 3.6, 3.4, 5.8], [5.5, 9, 9, 11]] }); B.S.quad(b, 2, 3.6, 3.4, 5.8, -.1, 0x5b6165); win(B.S, 5.5, 9, 9, 11, 3, 1);
    wall(B.E, FOOT, 18, { holes: [[2, 6, 7.4, 9.6], [9, 13, 7.4, 9.6], [16, 20, 7.4, 9.6], [9, 13, 12.4, 14.6], [17, 18.2, 3.2, 5.6]] }); for (const [s, y] of [[2, 7.4], [9, 7.4], [16, 7.4], [9, 12.4]]) win(B.E, s, s + 4, y, y + 2.2, 3, 1); B.E.quad(b, 17, 18.2, 3.2, 5.6, -.1, 0x5b6165);
    for (const [s, y] of [[14.6, 17.4], [.4, 17.4]]) B.E.quad(d, s, s + .14, FOOT, y, .1, 0x9a968c);
    for (let k = 0; k < 6; k++) B.E.quad(d, 3, 5.6, 13 + k * .26, 13.14 + k * .26, .04, 0x8b8a84); B.E.bar(b, 16.4, 18.8, 5.9, 6.05, 0, 1.3, 0x7d8285);
    slab(b, B.r, 17.4, 0xb9b8b2); coping(b, B.r, 18, 17.4, .45, 0xcfccc4);
    for (let i = 0; i < 6; i++) { const u = 36 + i * 2.4, q = (a, v, y) => [...P(a, v)].toSpliced(1, 0, y); b.pushQuad(0, q(u, 30.6, 17.9), q(u + 2.2, 30.6, 17.9), q(u + 2.2, 38.6, 18.9), q(u, 38.6, 18.9), tone(0x39444f, .06), [0, 1, 0]); } }

  // North wing in board marked concrete: end box on posts, louvred gallery, south end, back range with roof lights.
  const conc = (e, y0, y1, o = {}) => wall(e, y0, y1, { hex: CONC, a: .03, w: 7, h: 4, ...o });
  const cw = (e, s0, s1, y0, y1, nx, ny) => win(e, s0, s1, y0, y1, nx, ny, 0x9b9993);
  { const N = ring4(-48.8, -39.5, 25, 64); conc(N.W, 4.7, 13); conc(N.N, 4.7, 13, { holes: [[12, 26, 7, 9], [31, 34, 7, 9]] }); cw(N.N, 12, 26, 7, 9, 7, 1); cw(N.N, 31, 34, 7, 9, 2, 1); conc(N.S, 4.7, 13, { holes: [[13, 30, 6.4, 9.4]] }); cw(N.S, 13, 30, 6.4, 9.4, 8, 1); conc(N.E, FOOT, 13, { holes: [[4, 6.4, 4.2, 6.6]] }); N.E.quad(b, 4, 6.4, 4.2, 6.6, -.1, 0x5b6165);
    slab(b, N.r, 4.7, 0x94928c, { down: true }); slab(b, N.r, 12.95, ROOF); coping(b, N.r, 13.05, 12.95, .3, 0xc2c6c6);
    for (let i = 1; i < 12; i++) ribbon(d, [[...P(-48.8, 25 + i * 3.25)].toSpliced(1, 0, 13.02), [...P(-39.5, 25 + i * 3.25)].toSpliced(1, 0, 13.02)], .1, 0x98a0a2, { across: [P(0, 1)[0] - P(0, 0)[0], 0, P(0, 1)[1] - P(0, 0)[1]] });
    for (const u of [-47.5, -40.8]) for (const v of [26.6, 36]) post(b, P(u, v), FOOT, 4.7, .38, 0xb4b3ae, 8);
    // Ground storey under the deeper half.
    const G = ring4(-48, -40.5, 40, 63); for (const e of [G.W, G.N, G.S]) conc(e, FOOT, 4.7, { holes: e === G.W ? [] : [[3, 14, 1.4, 3.8]] }); G.W.quad(b, 1, 6.5, .3, 3.6, .04, GLASS); bars(d, G.W, 1, 6.5, .3, 3.6, .08, 4, 1, STEEL); cw(G.N, 3, 14, 1.4, 3.8, 6, 1); cw(G.S, 3, 14, 1.4, 3.8, 6, 1); }
  { // The gallery bends back behind the jar.
    const V = u => 28.6 + 4.4 * Math.sin(Math.PI * (u + 39.5) / 31), n = 6, X = [...Array(n + 1)].map((_, i) => -39.5 + i * 31 / n), c = P(-24, 33.5), at = (u, v, y) => [...P(u, v)].toSpliced(1, 0, y);
    for (let i = 0; i < n; i++) { const [u0, u1] = [X[i], X[i + 1]], e = face(P(u0, V(u0)), P(u1, V(u1)), c), k = face(P(u0, V(u0) + 4), P(u1, V(u1) + 4), P(-24, 20));
      e.quad(b, 0, e.len, 4.7, 5.5, .04, tone(CONC)); e.quad(b, 0, e.len, 9.6, 9.95, .04, 0xc2c6c6);
      for (let j = 0; j < 4; j++) e.quad(b, j * e.len / 4, (j + 1) * e.len / 4, 5.5, 9.6, 0, tone(0x5a5654, .12));
      for (let j = 0; j < 13; j++) e.quad(d, (j + .35) * e.len / 13, (j + .6) * e.len / 13, 5.5, 9.6, .07, 0x7d7873);
      k.quad(b, 0, k.len, 4.7, 9.95, 0, tone(CONC)); k.quad(b, .5, k.len - .5, 6, 8.8, .03, GLASS); bars(d, k, .5, k.len - .5, 6, 8.8, .06, 3, 0, STEEL);
      b.pushQuad(0, at(u0, V(u0), 9.95), at(u1, V(u1), 9.95), at(u1, V(u1) + 4, 9.95), at(u0, V(u0) + 4, 9.95), ROOF, [0, 1, 0]); b.pushQuad(0, at(u0, V(u0), 4.7), at(u1, V(u1), 4.7), at(u1, V(u1) + 4, 4.7), at(u0, V(u0) + 4, 4.7), 0x8f8d87, [0, -1, 0]); }
    for (const u of [-37, -20.5, -12.5]) post(b, P(u, V(u) + .9), FOOT, 4.7, .38, 0xb4b3ae, 8);
    for (const u of [-33, -24, -16]) post(b, P(u, V(u) + 3.2), FOOT, 4.7, .3, 0xa3a29c, 6); }
  { const S = ring4(-14, -5.5, 29, 68); conc(S.W, 4.7, 12.6, { holes: [[1, 1.7, 6, 11]] }); S.W.quad(b, 1, 1.7, 6, 11, -.1, DARK); conc(S.S, 4.7, 12.6, { holes: [[6, 9, 6, 9], [15, 29, 6, 9.4]] }); cw(S.S, 6, 9, 6, 9, 2, 1); cw(S.S, 15, 29, 6, 9.4, 7, 1); conc(S.N, 4.7, 12.6, { holes: [[7, 24, 6, 9.4]] }); cw(S.N, 7, 24, 6, 9.4, 8, 1); conc(S.E, FOOT, 12.6, { holes: [[3, 5, 4, 6.4]] }); S.E.quad(b, 3, 5, 4, 6.4, -.1, 0x5b6165);
    slab(b, S.r, 4.7, 0x94928c, { down: true }); slab(b, S.r, 12, 0xb0b3b2); coping(b, S.r, 12.6, 12, .4, 0xc2c6c6);
    prism(b, rect(-12, -8, 46, 50), 12, 13.4, 0x8f9496); prism(b, rect(-11.6, -9, 54, 56), 12, 13, 0x9a9ea0);
    for (const v of [30.6, 38]) for (const u of [-12.6, -6.8]) post(b, P(u, v), FOOT, 4.7, .38, 0xb4b3ae, 8);
    const G = ring4(-13, -6.4, 42, 67); for (const e of [G.W, G.S, G.N]) conc(e, FOOT, 4.7, { holes: e === G.S ? [[2, 12, .4, 3.6]] : [] }); cw(G.S, 2, 12, .4, 3.6, 5, 1); G.W.quad(b, 1, 5.6, .3, 3, .04, GLASS); }
  { const M = ring4(-39.5, -14, 54, 64); conc(M.E, FOOT, 11, { holes: [[5, 9, 6.6, 8.6], [15, 19, 6.6, 8.6]] }); cw(M.E, 5, 9, 6.6, 8.6, 3, 1); cw(M.E, 15, 19, 6.6, 8.6, 3, 1); conc(M.W, FOOT, 11, { holes: [[2, 23, .6, 4]] }); cw(M.W, 2, 23, .6, 4, 9, 1); slab(b, M.r, 11, ROOF);
    for (const [u, w, v, h] of [[-36, 5.4, 48, 15.4], [-28, 6, 46, 16.2], [-19.4, 4, 47, 14.4]]) { const R = ring4(u, u + w, v, v + 15); conc(R.W, 4.5, h, { holes: [[1, w - 1, 11, 13]] }); cw(R.W, 1, w - 1, 11, 13, 3, 1); const at = (a, c, y) => [...P(a, c)].toSpliced(1, 0, y);
      for (const [e, a] of [[R.S, 0], [R.N, 0]]) { b.pushQuad(0, e.p(0, 4.5, 0), e.p(0, h, 0), e.p(e.len, h - 2.6, 0), e.p(e.len, 4.5, 0), tone(CONC), [e.p(0, 0, 1)[0] - e.p(0, 0, 0)[0], 0, e.p(0, 0, 1)[2] - e.p(0, 0, 0)[2]]); if (e === R.S) { e.quad(b, 2, 9, 11.2, 12.4, .03, GLASS); bars(d, e, 2, 9, 11.2, 12.4, .06, 4, 0, STEEL); } }
      R.E.quad(b, 0, R.E.len, 9, h - 2.6, 0, tone(CONC)); b.pushQuad(0, at(u, v, h), at(u + w, v, h), at(u + w, v + 15, h - 2.6), at(u, v + 15, h - 2.6), ROOF, [0, 1, 0]); } }

  // Glazed footbridge between the two wings.
  { const A = [45.4, -20.6], B = [31.5, 5], c = 1.7, l = Math.hypot(B[0] - A[0], B[1] - A[1]), n = [-(B[1] - A[1]) / l * c, (B[0] - A[0]) / l * c], T = t => [A[0] + (B[0] - A[0]) * t, 6 - .4 * t, A[1] + (B[1] - A[1]) * t];
    for (const s of [1, -1]) { const q = (t, y) => { const p = T(t); return [p[0] + n[0] * s, p[1] + y, p[2] + n[1] * s]; }, N = [n[0] * s, 0, n[1] * s];
      b.pushQuad(0, q(0, -.7), q(0, .5), q(1, .5), q(1, -.7), 0x9fa4a6, N); b.pushQuad(0, q(0, .5), q(0, 3.3), q(1, 3.3), q(1, .5), 0x3d7082, N); b.pushQuad(0, q(0, 3.3), q(0, 3.9), q(1, 3.9), q(1, 3.3), 0xa9aeb0, N);
      for (let i = 0; i <= 10; i++) { const t = i / 10, w = .05 / l; const f = (t, y) => { const p = T(t); return [p[0] + n[0] * s * 1.03, p[1] + y, p[2] + n[1] * s * 1.03]; }; d.pushQuad(0, f(t - w, .5), f(t - w, 3.3), f(t + w, 3.3), f(t + w, .5), 0xb9bec0, N); } }
    const q = (t, y, s) => { const p = T(t); return [p[0] + n[0] * s, p[1] + y, p[2] + n[1] * s]; }; b.pushQuad(0, q(0, 3.9, 1), q(1, 3.9, 1), q(1, 3.9, -1), q(0, 3.9, -1), 0xa3a8aa, [0, 1, 0]); b.pushQuad(0, q(0, -.7, 1), q(1, -.7, 1), q(1, -.7, -1), q(0, -.7, -1), 0x85898b, [0, -1, 0]);
    for (const t of [.2, .5, .8]) for (const s of [.7, -.7]) { const p = q(t, 0, s); post(b, [p[0], p[2]], FOOT, p[1] - .7, .2, 0xa5a9ab, 5); } }

  // Jar stand of baked clay: arched door, flame shaped cut, flared lip.
  { const [x, z] = P(-31, 27.2), prof = [[5.3, FOOT], [5.25, 0], [4.7, 5], [4.1, 10], [3.55, 15], [3.2, 17.6], [3.5, 18.5], [3.95, 18.9], [3.95, 19.7], [3.45, 19.8], [3.15, 18.6]], rad = y => { for (let i = 0; i + 1 < prof.length; i++) if (y <= prof[i + 1][1]) return prof[i][0] + (prof[i + 1][0] - prof[i][0]) * (y - prof[i][1]) / (prof[i + 1][1] - prof[i][1]); return 3; };
    lathe(b, x, z, prof, CLAY, { sides: 24 }); { const r = []; for (let i = 0; i < 14; i++) r.push([x + Math.cos(i / 14 * 6.2832) * 3.2, z + Math.sin(i / 14 * 6.2832) * 3.2]); slab(b, r, 18.6, 0x6b4a38); }
    const o = P(0, -1), q = P(0, 0), A = Math.atan2(o[1] - q[1], o[0] - q[0]);     // toward the square
    const at = (a, y, k = .05) => { const r = rad(y) + k, t = A + a / r; return [x + Math.cos(t) * r, y, z + Math.sin(t) * r]; };
    const mask = (rows, hex, k) => { for (let i = 0; i + 1 < rows.length; i++) { const [w, y] = rows[i], [W, Y] = rows[i + 1]; for (const s of [-1, 1]) for (let c = 0; c < (w > 1 ? 4 : 1); c++) { const n = w > 1 ? 4 : 1, f = c / n, g = (c + 1) / n; b.pushQuad(0, at(s * w * f, y, k), at(s * w * g, y, k), at(s * W * g, Y, k), at(s * W * f, Y, k), hex, [o[0] - q[0], .1, o[1] - q[1]]); } } };
    mask([[2.2, FOOT], [2.2, 3.2], [1.9, 3.9], [1.5, 4.2]], 0x9a6446, .14); mask([[1.7, FOOT], [1.7, 3], [1.4, 3.6]], 0x35261f, .24);
    mask([[.1, 7.9], [.75, 8.3], [1, 9], [.8, 9.9], [.3, 10.6], [.16, 11.6], [.12, 14]], 0x7a4a33, .08); mask([[.05, 8.2], [.6, 8.5], [.8, 9], [.62, 9.7], [.2, 10.3], [.08, 11.4]], 0x3d271d, .16);
    for (const y of [2.2, 6.4, 12.4, 16]) { const r = rad(y) + .05, pts = []; for (let i = 0; i <= 20; i++) pts.push([x + Math.cos(i / 20 * 6.2832) * r, y, z + Math.sin(i / 20 * 6.2832) * r]); ribbon(d, pts, .07, 0x9a6040); } }
  // Planted strip and shallow pool below the gallery.
  { const r = rect(-46, -9.5, 18.6, 29); around(r, e => { e.quad(b, 0, e.len, FOOT, .28, 0, 0x9d9b95); }); slab(b, r, .28, 0x6c6f4e, { holes: [rect(-43, -37.5, 21, 28), rect(-24.5, -12, 21, 28)] }); slab(b, rect(-43, -37.5, 21, 28), .2, 0x3f4c48); slab(b, rect(-24.5, -12, 21, 28), .2, 0x3f4c48); }
  prism(b, rect(-2.2, -.9, 1, 1.5), FOOT, 2.1, 0x35706d);
}
