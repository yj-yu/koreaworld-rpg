// Gwanpungnu in Dalseong Park: open two storey pavilion, three bays by two. Own frame: the front faces +v.
import { createLeveled, slab, edge, ribbon, lathe, addBox, tube } from '../leveled-kit.mjs';
import { turn, wallsOf, rect } from './util.mjs';
import { paljak } from './roof.mjs';

export const ANGLE = 40 * Math.PI / 180;
const RED = 0x843428, DEEP = 0x5e2a23, GREEN = 0x2f6352, PALE = 0x8fa391, STONE = 0xa8a69f, WOOD = 0x6e4f3a;

export function gwanpungnu() {
  const L = createLeveled({ flat: 'all', matte: { rough: .78, metal: .02 } }), { b, d } = L, F = .42, D = 3.1, U = [-4.8, -1.8, 1.8, 4.8], V = [-2.8, 0, 2.8];
  // Granite edge round a floor of fired bricks, with two low steps before the middle bay.
  wallsOf(b, rect(-6, 6, -4, 4), -1.2, F, STONE); slab(b, rect(-6, 6, -4, 4), F, STONE, { holes: [rect(-5.55, 5.55, -3.55, 3.55)] }); slab(b, rect(-5.55, 5.55, -3.55, 3.55), F, 0x877a6d);
  for (let u = -5; u < 6; u += 1.2) for (const v of [4.02, -4.02]) ribbon(d, [[u, -.1, v], [u, F, v]], .04, 0x7f7d77, { across: [1, 0, 0] });
  for (const [v, y] of [[4.35, .21], [4.7, 0]]) if (y) { b.pushQuad(0, [-1.7, y, 4], [1.7, y, 4], [1.7, y, v], [-1.7, y, v], STONE, [0, 1, 0]); b.pushQuad(0, [-1.7, -.6, v], [1.7, -.6, v], [1.7, y, v], [-1.7, y, v], 0x94928b, [0, 0, 1]); for (const s of [-1.7, 1.7]) b.pushQuad(0, [s, -.6, 4], [s, -.6, v], [s, y, v], [s, y, 4], 0x94928b, [Math.sign(s), 0, 0]); }
  // Round red columns: thick below the floor, thinner above it. None stands in the middle of the upper room.
  for (const u of U) for (const v of V) {
    lathe(d, u, v, [[.4, F], [.34, F + .22]], STONE, { sides: 8 }); lathe(b, u, v, [[.21, F], [.2, D - .1]], RED, { sides: 7 });
    if (v || Math.abs(u) > 3) lathe(b, u, v, [[.17, D], [.165, 5.45]], RED, { sides: 6 });
  }
  // Floor frame seen from below, deck and skirting.
  const X = 5.55, Z = 3.55; slab(b, rect(-X, X, -Z, Z), D, WOOD); slab(b, rect(-X, X, -Z, Z), D - .14, DEEP, { down: true });
  for (const v of V) { b.pushQuad(0, [-4.8, D - .52, v + .14], [4.8, D - .52, v + .14], [4.8, D - .14, v + .14], [-4.8, D - .14, v + .14], RED, [0, 0, 1]); b.pushQuad(0, [-4.8, D - .52, v - .14], [4.8, D - .52, v - .14], [4.8, D - .14, v - .14], [-4.8, D - .14, v - .14], RED, [0, 0, -1]); b.pushQuad(0, [-4.8, D - .52, v - .14], [4.8, D - .52, v - .14], [4.8, D - .52, v + .14], [-4.8, D - .52, v + .14], DEEP, [0, -1, 0]); }
  for (let i = 0; i < 9; i++) { const u = -4.8 + i * 1.2; ribbon(i % 2 ? d : b, [[u, D - .28, -3.5], [u, D - .28, 3.5]], .24, RED); }
  const deck = [[[-X, Z], [X, Z]], [[X, Z], [X, -Z]], [[X, -Z], [-X, -Z]], [[-X, -Z], [-X, Z]]];
  for (const [p, q] of deck) {
    const e = edge(p, q, -1), n = Math.round(e.len / .5);
    e.quad(b, 0, e.len, D - .14, D + .16, .02, RED); e.quad(b, 0, e.len, D + .16, D + .36, .05, PALE); ribbon(b, [e.p(-.1, D + .41, .1), e.p(e.len + .1, D + .41, .1)], .1, RED);
    e.quad(b, 0, e.len, D, D + .4, -.04, RED);
    // Railing on bent brackets with a round top rail.
    for (let i = 0; i <= n; i++) { const s = e.len * i / n; ribbon(b, [e.p(s, D - .1, .07), e.p(s, D + .3, .2), e.p(s, D + .82, .3)], .12, i % 2 ? RED : 0x742d24, { across: [e.dx, 0, e.dz] }); ribbon(d, [e.p(s, D + .72, .31), e.p(s, D + .86, .31)], .2, PALE, { across: [e.dx, 0, e.dz] }); }
    tube(b, [e.p(-.35, D + .95, .3), e.p(e.len + .35, D + .95, .3)], .055, 0x8c7d63, { sides: 4 });
  }
  // Wooden stair from the back up through the middle bay.
  const st = (t, o = 0) => [1.5 - t * 2.9, F + t * (D - F) + o, 0];
  for (const v of [-2.3, -1.2]) { ribbon(b, [0, 1].map(t => { const p = st(t, .05); return [p[0], p[1], v]; }), .42, DEEP); ribbon(b, [0, 1].map(t => { const p = st(t, 1); return [p[0], Math.min(p[1], D + 1), v]; }), .09, DEEP); for (let k = 0; k < 4; k++) { const p = st(k / 4 + .1); ribbon(d, [[p[0], p[1], v], [p[0], p[1] + .95, v]], .07, DEEP, { across: [1, 0, 0] }); } }
  for (let k = 0; k < 14; k++) { const p = st((k + .5) / 14); b.pushQuad(0, [p[0] - .13, p[1], -2.3], [p[0] + .13, p[1], -2.3], [p[0] + .13, p[1], -1.2], [p[0] - .13, p[1], -1.2], WOOD, [0, 1, 0]); }
  // Painted beams, wing brackets at the column heads and red boards between.
  for (const [p, q, at] of [[[-4.8, 2.8], [4.8, 2.8], [0, 3, 6.6, 9.6]], [[4.8, 2.8], [4.8, -2.8], [0, 2.8, 5.6]], [[4.8, -2.8], [-4.8, -2.8], [0, 3, 6.6, 9.6]], [[-4.8, -2.8], [-4.8, 2.8], [0, 2.8, 5.6]]]) {
    const e = edge(p, q, -1);
    for (const o of [.12, -.12]) { e.quad(b, 0, e.len, 5.35, 5.68, o, GREEN); e.quad(b, 0, e.len, 5.98, 6.45, o, GREEN); } b.pushQuad(0, e.p(0, 5.35, -.12), e.p(0, 5.35, .12), e.p(e.len, 5.35, .12), e.p(e.len, 5.35, -.12), 0x24493f, [0, -1, 0]);
    e.quad(b, 0, e.len, 5.68, 5.98, .02, 0x6a3428);
    for (let i = 0; i + 1 < at.length; i++) { const a = at[i], c = at[i + 1];
      for (const [s, g] of [[a, 1], [c, -1]]) { for (const [y0, y1] of [[5.38, 5.65], [6.03, 6.4]]) { e.quad(b, Math.min(s + g * .25, s + g * .62), Math.max(s + g * .25, s + g * .62), y0, y1, .14, PALE); e.quad(d, Math.min(s + g * .68, s + g * .76), Math.max(s + g * .68, s + g * .76), y0, y1, .14, 0xb06a4a); } ribbon(b, [e.p(s, 5.72, .2), e.p(s + g * .45, 5.8, .2), e.p(s + g * .8, 5.98, .2)], .2, 0x9aa79c); }
      e.quad(b, (a + c) / 2 - .32, (a + c) / 2 + .32, 5.72, 5.95, .1, 0x7d9080); }
    for (const s of at) { ribbon(b, [e.p(s, 5.62, .1), e.p(s, 5.75, .72)], .2, 0xa3aca0); ribbon(b, [e.p(s, 5.95, .1), e.p(s, 6.1, .95)], .24, 0xa3aca0); ribbon(d, [e.p(s, 5.62, .72), e.p(s, 6.2, .75)], .2, PALE, { across: [e.dx, 0, e.dz] }); }
  }
  slab(b, rect(-4.8, 4.8, -2.8, 2.8), 6.4, 0x5d4a38, { down: true }); for (let u = -4.2; u < 4.8; u += .85) ribbon(d, [[u, 6.36, -2.7], [u, 6.36, 2.7]], .3, 0xa09378, { across: [1, 0, 0] });
  // Name board with three plain gilt patches where the old characters stand.
  b.pushQuad(0, [-.98, 5.62, 3.0], [.98, 5.62, 3.0], [.98, 6.3, 3.16], [-.98, 6.3, 3.16], 0x5e3426, [0, 0, 1]); b.pushQuad(0, [-.88, 5.69, 3.04], [.88, 5.69, 3.04], [.88, 6.23, 3.17], [-.88, 6.23, 3.17], 0x2b2624, [0, 0, 1]);
  const cap = 0xb7b1a3;
  const R = paljak(L, { ex: 6.55, ez: 4.75, rx: 3.95, tg: .52, eave: 6.75, ridge: 9.35, lift: 1.05, ridgeLift: .35, sag: .3, rows: 36, spans: 2, tile: 0x3a3d3e, row: 0x6e706d, cap, edge: 0xbfae94, band: GREEN, under: 0x4a4a38, gable: 0x6b3b2c, wallX: 4.85, wallZ: 2.85, wallY: 6.5, rafters: 34, thick: .2, capR: .15 });
  for (const s of [-1, 1]) { const [x, y] = R.ridgeEnd; addBox(b, s * x - .16, s * x + .16, y, y + .72, -.17, .17, 0x55575a); addBox(b, s * (x - .22) - .12, s * (x - .22) + .12, y + .3, y + .6, -.12, .12, 0x55575a); }
  for (const s of [-1, 1]) for (const z of [-1, 1]) for (let k = 0; k < 6; k++) { const p = R.at(z)(s, .03 + k * .055), h = k ? .32 : .5; addBox(d, p[0] - .06, p[0] + .06, p[1] + .2, p[1] + .2 + h, p[2] - .06, p[2] + .06, 0x34373a); }
  turn(L, ANGLE); return L;
}
