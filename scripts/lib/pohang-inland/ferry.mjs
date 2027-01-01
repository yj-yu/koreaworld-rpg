// Pohang ferry terminal, 44 Haean-ro, Hanggu-dong: two floors, 2,916 m2
// (https://pohang.mof.go.kr/ko/page.do?menuIdx=2743), boats to Ulleungdo and Dokdo. Read off an
// aerial view (viewed only): two white flat-roofed blocks, the metal barrel vault that runs through
// between them toward the quay, the stepped street side, the blue glass wedge at the east end and
// the glass canopies on the quay. Estimated: heights, openings, stone joints, letters, colours.
import { createLeveled, GLASS, GLOW } from '../leveled-kit.mjs';
import { reader, slab, walls, edge, tube, ribbon, ringWall, grow, roof, panels, curtain, punched, plant, shade, frame, prism } from '../r7-a8/blocks.mjs';
import { letters } from '../pohang/common.mjs';

const WHITE = 0xd8d6cf, STONE = 0xc9bca6, STONE2 = 0xa3988a, METAL = 0xb3ac9c, SEAM = 0x8f897c, PANE = 0x44677c, BLUE = 0x5b8fc0, STEEL = 0x9ba4a8, DARK = 0x454d52;
const p = reader(800, 49.09), H = 9.8;
export const WESTB = [p(105, 235), p(200, 250), p(178, 310), p(300, 337), p(262, 478), p(65, 430), p(88, 310)];
export const EASTB = [p(384, 356), p(520, 390), p(540, 335), p(590, 326), p(735, 362), p(722, 415), p(672, 448), p(632, 577), p(338, 503)];
export const WING = [p(12, 312), p(88, 296), p(78, 366), p(4, 350)];
const N = p(352, 292), S = p(293, 546), LEN = Math.hypot(S[0] - N[0], S[1] - N[1]), A = Math.atan2(S[1] - N[1], S[0] - N[0]);
export const VAULT = frame(...N, A), HW = 5.4;

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .62, metal: .08 }, emissive: [1, .88, .66], seed: 6 }), { b, d } = L, F0 = .4;
  for (const R of [WESTB, EASTB, WING]) ringWall(b, grow(R, .25), -3, F0, STONE2);
  const face = (R, h, quay) => { const list = []; walls(R, e => list.push(e)); for (const [i, e] of list.entries()) {
    if (quay.includes(i)) { curtain(L, e, F0, h, { floors: 2, bay: 4.2, band: 1.3, pier: .8, out: .35, hex: STONE, glass: PANE, lit: .2, top: 1.6 }); continue; }
    if (e.len < 5) { panels(L, e, F0, h, { hex: STONE, w: 3, h: 3 }); continue; }
    punched(L, e, F0, h, h > 7 ? [[1.5, 3.6], [5.8, 7.9]] : [[1.4, 3.3]], { hex: STONE, bay: 3.6, win: 1.9, glass: PANE, lit: .14, w: 3.6, h: 2.4 });
    if (h > 7) e.bar(b, 0, e.len, 4.5, 4.9, 0, .14, WHITE); } };
  face(WESTB, H, [4]); face(EASTB, H, [7]); face(WING, 5.6, []);
  roof(L, WESTB, H, { h: .9, cap: WHITE, hex: 0xcfcec8, w: .4 }); roof(L, EASTB, H, { h: .9, cap: WHITE, hex: 0xcfcec8, w: .4 }); roof(L, WING, 5.6, { h: .6, cap: WHITE, hex: 0xc4c3bd });
  // Blue glass wedge rising over the east end, and its small porch.
  { const a = p(655, 452), c = p(735, 392), g = p(662, 372), t = p(590, 372), Y = H + .9; for (const [q0, q1, k] of [[a, c, 0], [c, g, 1]]) b.pushQuad(GLASS, [q0[0], F0 + (k ? H : 0), q0[1]], [q0[0], Y + (k ? 0 : 2.4), q0[1]], [q1[0], Y + (k ? 2.4 : 0), q1[1]], [q1[0], F0 + (k ? H : 0), q1[1]], BLUE);
    b.pushTri(0, [a[0], Y + 2.4, a[1]], [c[0], Y, c[1]], [t[0], Y, t[1]], 0x7fa3c0, [0, 1, 0]); b.pushTri(0, [a[0], Y + 2.4, a[1]], [t[0], Y, t[1]], [a[0], Y, a[1]], WHITE); const r = [p(668, 470), p(742, 446), p(748, 470), p(676, 502)]; prism(b, r, 3.4, 3.8, BLUE, { under: true }); for (const q of [r[1], r[2]]) tube(b, [[q[0], -1, q[1]], [q[0], 3.4, q[1]]], .13, STEEL, { sides: 6 }); const e = edge(a, c, 1); for (const y of [2.8, 5.4, 8]) ribbon(d, [e.p(.1, y, .05), e.p(e.len - .1, y, .05), ], .1, WHITE); for (let s = 1.4; s < e.len; s += 1.6) for (const o of [-.05, .05]) ribbon(d, [e.p(s, F0, o), e.p(s, H, o)], .07, WHITE, { across: [e.dx, 0, e.dz] }); }
  // Barrel vault: straight foot walls, metal half pipe with seams, glazed ends.
  const V = (u, a, r = HW) => { const [x, z] = VAULT(u, Math.cos(a) * r); return [x, 8.6 + Math.sin(a) * r * 1.06, z]; }, K = 14, U0 = -1.2, U1 = LEN + 1;
  for (let k = 0; k < K; k++) { const a = Math.PI * k / K, c = Math.PI * (k + 1) / K, m = (a + c) / 2, n = [0, 1, 2].map(i => V(0, m)[i] - [VAULT(0, 0)[0], 8.6, VAULT(0, 0)[1]][i]), l = Math.hypot(...n); for (let j = 0; j < 4; j++) { const u = U0 + (U1 - U0) * j / 4, v = U0 + (U1 - U0) * (j + 1) / 4; b.pushQuad(0, V(u, a), V(u, c), V(v, c), V(v, a), shade(METAL, .94 + ((k * 3 + j * 5) % 4) * .03), n.map(x => x / l)); } b.pushQuad(0, V(U0 + .1, a, HW - .3), V(U0 + .1, c, HW - .3), V(U1 - .1, c, HW - .3), V(U1 - .1, a, HW - .3), 0x9a958a, n.map(x => -x / l)); for (const u of [U0, U1]) b.pushQuad(0, V(u, a), V(u, c), V(u, c, HW - .5), V(u, a, HW - .5), WHITE); }
  for (let j = 1; j < 18; j++) { const u = U0 + (U1 - U0) * j / 18; for (let k = 0; k < K; k += 2) ribbon(d, [V(u, Math.PI * k / K, HW + .04), V(u, Math.PI * (k + 1) / K, HW + .05), V(u, Math.PI * (k + 2) / K, HW + .04)], .09, SEAM, { across: [Math.cos(A), 0, Math.sin(A)] }); }
  for (const s of [-1, 1]) { const q0 = VAULT(U0, s * HW), q1 = VAULT(U1, s * HW), e = edge(s > 0 ? q1 : q0, s > 0 ? q0 : q1, 1); for (const o of [0]) { e.quad(b, 0, e.len, -3, 8.6, o, STONE); } }
  // Ends set back: tall glass, a fan of bars and the doors.
  for (const [u, s] of [[.6, -1], [LEN - .8, 1]]) { const w = HW - .4, P = (v, y, o = 0) => { const [x, z] = VAULT(u + s * o, v); return [x, y, z]; }; b.pushQuad(GLASS, P(-w, F0), P(-w, 8.6), P(w, 8.6), P(w, F0), PANE); for (let k = 0; k < K; k++) { const g = a => P(Math.cos(a) * w, 8.6 + Math.sin(a) * w * 1.06); b.pushTri(GLASS, P(0, 8.6), g(Math.PI * k / K), g(Math.PI * (k + 1) / K), PANE); } b.pushQuad(GLOW, P(-w + .3, F0 + .1, .04), P(-w + .3, 3.5, .04), P(w - .3, 3.5, .04), P(w - .3, F0 + .1, .04), 0xa9a898);
    const bar = (k, v0, y0, v1, y1, t, hex) => { const l = Math.hypot(v1 - v0, y1 - y0) || 1, a = (y1 - y0) / l * t, c = -(v1 - v0) / l * t; k.pushQuad(0, P(v0 - a, y0 - c, .1), P(v1 - a, y1 - c, .1), P(v1 + a, y1 + c, .1), P(v0 + a, y0 + c, .1), hex); };
    for (const y of [3.7, 6.1, 8.6]) bar(b, -w, y, w, y, .12, WHITE); for (const v of [-3.3, -1.1, 1.1, 3.3]) bar(b, v, F0, v, 8.6 + Math.sqrt(w * w - v * v) * 1.06, .08, WHITE); for (const v of [-2.2, 0, 2.2]) bar(d, v, F0, v, 3.6, .05, DARK); for (const v of [-.35, .35]) bar(d, v, 1.1, v, 2, .03, STEEL);
    prism(b, [VAULT(u + s * .2, -4.4), VAULT(u + s * 4.6, -4.4), VAULT(u + s * 4.6, 4.4), VAULT(u + s * .2, 4.4)], -2, .28, 0xaaa599); }
  // Name over the street end.
  { const s = -1, T = { pushQuad: (k, ...r) => b.pushQuad(k, ...r.slice(0, 4).map(([x, y, z]) => { const [X, Z] = VAULT(U0 + s * z, x); return [X, y, Z]; }), r[4]) }; letters(T, '포항', 0, 9.6, .12, 1.5, 0xe9e6da, GLOW, { gap: 1.2, w: .12 }); }
  // Quay canopies: tilted blue glass on steel posts.
  for (const [r, y] of [[[p(82, 452), p(258, 492), p(246, 524), p(76, 488)], 3.6], [[p(350, 520), p(470, 545), p(462, 574), p(340, 548)], 3.6], [[p(470, 548), p(584, 566), p(574, 620), p(478, 606)], 3.4], [[p(574, 624), p(704, 650), p(698, 682), p(566, 654)], 3.2]]) {
    const G = r.map(([x, z], i) => [x, y + (i > 1 ? .5 : 0), z]); b.pushQuad(GLASS, ...G, 0x6d93ad, [0, 1, 0]); const m = (a, c, t) => a.map((v, i) => v + (c[i] - v) * t);
    for (let i = 0; i <= 8; i++) ribbon(i % 4 ? d : b, [m(G[0], G[1], i / 8), m(G[3], G[2], i / 8)].map(q => [q[0], q[1] + .03, q[2]]), .1, 0xd0d4d4, { across: [1, 0, 0] }); for (const [a, c] of [[G[0], G[1]], [G[3], G[2]]]) { ribbon(b, [a, c], .22, 0xc3c8c9); for (const t of [.02, .34, .66, .98]) { const q = m(a, c, t); tube(b, [[q[0], -1.5, q[2]], q], .08, STEEL, { sides: 5 }); } } }
  // Roof fittings.
  { const G = frame(...p(170, 385), .24), Q = frame(...p(560, 450), .24); plant(L, G, -9, 4, 2.4, 1.6, H, 1.6); plant(L, G, -5.5, 4.4, 2, 1.6, H, 1.4); plant(L, Q, 5, 8.6, 3, 1.8, H, 1.6); plant(L, Q, 14, -9, 3.2, 2.4, H, 1.9); prism(b, [Q(7, -4), Q(13.5, -4), Q(13.5, 1), Q(7, 1)], H, H + 2.3, STONE, { top: WHITE }); }
  L.info = { top: 8.6 + HW * 1.06 }; return L;
}
