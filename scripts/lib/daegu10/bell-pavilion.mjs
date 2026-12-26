// Dalgubeol bell pavilion in the National Debt Redemption Movement park. Own frame: the stairs face +v.
import { createLeveled, slab, edge, ribbon, lathe, addBox } from '../leveled-kit.mjs';
import { signText } from '../hangul-mesh.mjs';
import { turn, wallsOf, rect } from './util.mjs';
import { paljak, ridgeEnd } from './roof.mjs';

export const ANGLE = -2.09;
const RED = 0x7a322a, TEAL = 0x2d6257, PALE = 0x86ad9f, STONE = 0xb9b8b2, STONE2 = 0x9f9f99, NIGHT = 0x26333a;

export function bellPavilion() {
  const L = createLeveled({ flat: 'all', matte: { rough: .72, metal: .03 } }), { b, d } = L, Y = 1.55, C = [-4.7, -2.2, 2.2, 4.7];
  // Stone base with framed panels, floor and front stairs.
  wallsOf(b, rect(-7, 7, -6.6, 6.6), -1.5, Y - .2, STONE); wallsOf(b, rect(-7.15, 7.15, -6.75, 6.75), Y - .2, Y, STONE2);
  slab(b, rect(-7.15, 7.15, -6.75, 6.75), Y, 0xa6a59e);
  for (const [p, q] of [[[-7, 6.6], [7, 6.6]], [[7, 6.6], [7, -6.6]], [[7, -6.6], [-7, -6.6]], [[-7, -6.6], [-7, 6.6]]]) {
    const e = edge(p, q, -1); for (let s = 1.15; s < e.len; s += 2.35) { if (p[1] > 0 && q[1] > 0 && s > 4 && s < 10) continue; ribbon(b, [e.p(s, .05, .03), e.p(s, Y - .2, .03)], .22, STONE2, { across: [e.dx, 0, e.dz] }); } ribbon(b, [e.p(0, .12, .04), e.p(e.len, .12, .04)], .24, STONE2);
  }
  for (let i = 0; i < 6; i++) { const y0 = i ? Y * i / 6 : -.8, y1 = Y * (i + 1) / 6, v = 8.75 - i * .36; b.pushQuad(0, [-2.1, y0, v], [2.1, y0, v], [2.1, y1, v], [-2.1, y1, v], STONE2, [0, 0, 1]); b.pushQuad(0, [-2.1, y1, v], [2.1, y1, v], [2.1, y1, v - .36], [-2.1, y1, v - .36], STONE, [0, 1, 0]); }
  b.pushQuad(0, [-.75, .2, 8.8], [.75, .2, 8.8], [.75, Y + .08, 6.85], [-.75, Y + .08, 6.85], 0x9a9b96, [0, .7, .7]);
  const guard = (k, s, o) => { // stone guardian beast on its block
    addBox(b, s * 2.45 - .32, s * 2.45 + .32, -.8, .55, 8.35, 9.05, STONE); const x = s * 2.45;
    lathe(b, x, 8.6, [[.3, .55], [.33, .85], [.22, 1.2]], STONE2, { sides: 6 }); lathe(b, x, 8.75, [[0, 1.12], [.22, 1.22], [.26, 1.42], [.16, 1.6], [0, 1.64]], STONE, { sides: 6 });
    for (const q of [-.13, .13]) addBox(d, x + q - .07, x + q + .07, .55, 1.05, 8.82, 8.97, STONE); };
  for (const s of [-1, 1]) { guard(b, s); const u = s * 2.1, w = s * 2.75; for (const x of [u, w]) b.pushQuad(0, [x, -.8, 6.6], [x, -.8, 8.35], [x, .5, 8.35], [x, Y, 6.6], STONE, [x === u ? -s : s, 0, 0]); b.pushQuad(0, [u, Y, 6.6], [w, Y, 6.6], [w, .5, 8.35], [u, .5, 8.35], STONE, [0, .8, .5]); }
  // White stone railing, open at the stairs.
  const rail = pts => { for (let i = 0; i + 1 < pts.length; i++) { const e = edge(pts[i], pts[i + 1], 1), n = Math.max(2, Math.round(e.len / 1.5));
    e.bar(b, 0, e.len, Y + .74, Y + .9, -.08, .08, 0xc6c5bf); b.pushQuad(0, e.p(0, Y + .9, -.08), e.p(e.len, Y + .9, -.08), e.p(e.len, Y + .74, -.08), e.p(0, Y + .74, -.08), 0xb4b3ad); for (const o of [.07, -.07]) e.quad(b, 0, e.len, Y, Y + .3, o, 0xbfbeb8);
    for (let k = 0; k < n; k++) { const s = e.len * (k + .5) / n; ribbon(b, [e.p(s, Y + .3), e.p(s, Y + .74)], .46, 0xb6b5ae, { across: [e.dx, 0, e.dz] }); } } };
  const post = ([x, z]) => { addBox(b, x - .17, x + .17, Y, Y + 1.12, z - .17, z + .17, 0xc4c3bd); lathe(b, x, z, [[.1, Y + 1.12], [.2, Y + 1.3], [0, Y + 1.5]], 0xc9c8c2, { sides: 5 }); };
  const G = [[2.45, 6.45], [6.85, 6.45], [6.85, -6.45], [-6.85, -6.45], [-6.85, 6.45], [-2.45, 6.45]]; rail(G); G.forEach(post); [[6.85, 0], [-6.85, 0], [0, -6.45]].forEach(post);
  // Columns, painted collars, beams and the carved hangings beside them.
  const col = (x, z, k) => { lathe(d, x, z, [[.42, Y], [.4, Y + .16]], STONE, { sides: 8 }); lathe(b, x, z, [[.25, Y], [.24, 5]], RED, { sides: 7 }); lathe(b, x, z, [[.255, 5], [.255, 5.3]], 0xb9c4ba, { sides: 6 }); lathe(b, x, z, [[.255, 5.3], [.255, 6]], k, { sides: 6 }); };
  for (const x of C) for (const z of C) col(x, z, Math.max(Math.abs(x), Math.abs(z)) > 3 ? TEAL : 0x24483f);
  const arm = (e, s, w, y0, y1, o0, o1, hex) => { // front, underside and cheeks
    e.quad(b, s - w, s + w, y0, y1, o1, hex); b.pushQuad(0, e.p(s - w, y0, o0), e.p(s - w, y0, o1), e.p(s + w, y0, o1), e.p(s + w, y0, o0), hex, [0, -1, 0]);
    for (const k of [-1, 1]) b.pushQuad(0, e.p(s + k * w, y0, o0), e.p(s + k * w, y1, o0), e.p(s + k * w, y1, o1), e.p(s + k * w, y0, o1), hex, [e.dx * k, 0, e.dz * k]); };
  const W = 4.7; for (const [p, q] of [[[-W, W], [W, W]], [[W, W], [W, -W]], [[W, -W], [-W, -W]], [[-W, -W], [-W, W]]]) {
    const e = edge(p, q, -1), at = [0, 2.5, 6.9, 9.4];
    for (const o of [.13, -.13]) e.quad(b, 0, e.len, 5.55, 6, o, TEAL); e.quad(b, 0, e.len, 6, 6.18, .28, RED); b.pushQuad(0, e.p(0, 5.55, .13), e.p(e.len, 5.55, .13), e.p(e.len, 5.55, -.13), e.p(0, 5.55, -.13), 0x24483f, [0, -1, 0]);
    for (let i = 0; i < 3; i++) { const a = at[i] + .26, c = at[i + 1] - .26, m = (a + c) / 2; ribbon(b, [e.p(a, 5.78, .15), e.p(c, 5.78, .15)], .16, PALE);
      ribbon(b, [e.p(a, 5.3), e.p(a + .5, 5.44), e.p(m, 5.5), e.p(c - .5, 5.44), e.p(c, 5.3)], .26, PALE);
      for (const [s, g] of [[a, 1], [c, -1]]) { ribbon(b, [e.p(s + g * .13, 5.35), e.p(s + g * .1, 3.7)], .22, PALE, { across: [e.dx, 0, e.dz] }); for (let y = 3.8; y < 5.2; y += .4) ribbon(d, [e.p(s + g * .22, y), e.p(s + g * .34, y + .16), e.p(s + g * .2, y + .3)], .09, PALE); }
      for (let s = a + .3; s < c; s += .55) ribbon(d, [e.p(s, 5.58, .16), e.p(s + .28, 5.97, .16)], .07, [0xa8573f, 0xc2b27a][Math.round(s) % 2]); }
    // Bracket sets: two arms stepping out under the eaves.
    for (const s of [0, 1.25, 2.5, 4, 5.4, 6.9, 8.15, 9.4]) { const m = at.includes(s), w = m ? .24 : .17; arm(e, s, w, 6.18, 6.5, .1, .55, TEAL); arm(e, s, w * 2.4, 6.5, 6.72, .1, 1, m ? PALE : TEAL); e.quad(d, s - w * .8, s + w * .8, 6.24, 6.42, .57, PALE); }
    e.quad(b, 0, e.len, 6.18, 7.3, .06, 0x24483f);
  }
  slab(b, rect(-W, W, -W, W), 6, 0x2c4a42, { down: true });
  // Roof.
  const R = paljak(L, { ex: 7.95, ez: 7.35, rx: 4.3, tg: .64, eave: 6.95, ridge: 10.9, lift: 1.25, ridgeLift: .35, sag: .34, rows: 32, spans: 2, tile: 0x33443f, row: 0x7f8d8a, cap: 0x2b5049, edge: 0x3c6e63, under: 0x2a5a50, gable: 0x55402f, wallX: 4.9, wallZ: 4.9, wallY: 7.15, rafters: 30 });
  for (const s of [-1, 1]) ridgeEnd(b, [s * (R.ridgeEnd[0] - .1), R.ridgeEnd[1] + .15, 0], s, 1.35, 0x2b5049);
  for (const s of [-1, 1]) for (const z of [-1, 1]) for (let k = 0; k < 4; k++) { const p = R.at(z)(s, .06 + k * .05); addBox(d, p[0] - .08, p[0] + .08, p[1] + .25, p[1] + .62, p[2] - .08, p[2] + .08, 0x35584f); }
  // Name board: Dalgubeol Daejong in gilt letters.
  const f = (u, y, o = 0) => [u, y, 5.95 + o + (y - 6.1) * .12];
  b.pushQuad(0, f(-1.65, 5.85), f(1.65, 5.85), f(1.65, 6.85), f(-1.65, 6.85), 0x4b2a22, [0, 0, 1]); b.pushQuad(0, f(-1.55, 5.94, .03), f(1.55, 5.94, .03), f(1.55, 6.76, .03), f(-1.55, 6.76, .03), 0x1d2638, [0, 0, 1]);
  signText(b, f, '달구벌대종', 0, 6.36, .5, { d: .06, hex: 0xc9a64e });
  // The bell on its frame, over a hollow in the floor.
  lathe(b, 0, 0, [[1.02, 1.85], [1.1, 2.0], [1.06, 2.3], [1.04, 3.2], [.94, 4.2], [.78, 4.85], [.45, 5.12], [0, 5.16]], NIGHT, { sides: 12 });
  for (const y of [2.12, 4.55]) lathe(b, 0, 0, [[y < 3 ? 1.115 : .9, y], [y < 3 ? 1.1 : .86, y + .2]], 0x3f4d4d, { sides: 12 });
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4, x = Math.cos(a), z = Math.sin(a); d.pushQuad(0, [x * 1.02 - z * .25, 3.85, z * 1.02 + x * .25], [x * 1.02 + z * .25, 3.85, z * 1.02 - x * .25], [x * .9 + z * .22, 4.5, z * .9 - x * .22], [x * .9 - z * .22, 4.5, z * .9 + x * .22], 0x4a5856); }
  addBox(b, -.16, .16, 5.1, 6, -.16, .16, NIGHT); addBox(b, -3.4, -1.55, 2.6, 2.86, -.13, .13, 0x6b4a32);
  turn(L, ANGLE); return L;
}
