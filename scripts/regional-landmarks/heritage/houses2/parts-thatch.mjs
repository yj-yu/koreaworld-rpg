// Cottage of three bays under straw, as it stood outside the walls of large houses for the people who worked there.
import { deck } from '../houses/parts-floor.mjs';
import { base, C } from './parts-site.mjs';

const STRAW = ['#a59a88', '#8b806e', '#776c5b'];
/** Straw roof with rounded corners: a thick rim, a slope that flattens towards a short ridge, ropes laid over it. */
function straw(f, { hx, hz, ridge, y, h, t = 0.32, n = 18 }) {
  const lv = [[0, 0], [0.4, 0.55], [0.8, 0.92], [1, 1]], e = (c, p = 0.45) => Math.sign(c) * Math.abs(c) ** p;
  const at = (i, u, v) => { const a = (i + 0.5) / n * 2 * Math.PI, X = e(Math.sin(a)), Z = e(Math.cos(a)); return [X * (hx + (ridge - hx) * u), y + h * v + (u ? 0 : 0.05 * Math.sin(i * 5)), Z * (hz + (0.12 - hz) * u)]; };
  for (let i = 0; i < n; i++) {
    const c = f.v(STRAW[i % 3], 0.12), lo = c.map(q => q * 0.6), A = at(i, 0, 0), B = at(i + 1, 0, 0), low = p => [p[0] * 0.965, p[1] - t, p[2] * 0.94];
    for (let j = 1; j < lv.length; j++) f.poly([at(i, ...lv[j - 1]), at(i + 1, ...lv[j - 1]), at(i + 1, ...lv[j]), at(i, ...lv[j])], c.map(q => q * (0.9 + 0.1 * j)));
    f.poly([low(A), low(B), B, A], [lo, lo, c, c]); f.poly([[A[0] * 0.72, y - 0.05, A[2] * 0.55], [B[0] * 0.72, y - 0.05, B[2] * 0.55], low(B), low(A)], '#54432f');
    if (i % 2) for (let j = 1; j < 3; j++) { const p = at(i, ...lv[j - 1]), q = at(i, ...lv[j]), w = 0.03, d = Math.abs(p[2]) > hz * (j > 1 ? 0.5 : 0.85) ? [w, 0, 0] : [0, 0, w], s = p[2] > 0 ? 1 : -1, m = (r, g) => [r[0] + g * s * d[0], r[1] + 0.035, r[2] + g * d[2]]; f.poly([m(p, -1), m(p, 1), m(q, 1), m(q, -1)], '#5b4e3c'); }
  }
  f.beam([-ridge, y + h, 0], [ridge, y + h, 0], 0.5, 0.18, STRAW[1], { ends: 'both', under: false });
}

/** x, z, turn: middle and front. bx: bays, D: depth, front, rear, ends: fillings. The straw hangs low over a floor along the front. */
export function cottage(s, { x, z, turn = 0, y = 0.35, H = 2.15, bx, D = 2.7, front, rear, ends, zone }) {
  const f = s.k.at(x, z, turn), X = bx.reduce((a, b) => a + b, 0) / 2, r = 0.09;
  let u = -X; const P = [u, ...bx.map(b => (u += b))];
  for (const [g, half, d, list, L] of [[f, X, D / 2, front, P], [f.at(0, 0, Math.PI), X, D / 2, rear, P.map(v => -v).reverse()], [f.at(0, 0, Math.PI / 2), D / 2, X, ends, [-D / 2, D / 2]], [f.at(0, 0, -Math.PI / 2), D / 2, X, ends, [-D / 2, D / 2]]]) {
    L.slice(1).forEach((b, i) => { list[i % list.length](g.at(0, d), L[i] + r, b - r, y, y + H); g.box(L[i] - r, L[i] + r, y, y + H, d - r, d + r, C.timber, { skip: 'ntb', low: 0.8 }); });
    g.box(-half - 0.1, half + 0.1, y + H - 0.05, y + H + 0.3, d - 0.1, d + 0.1, zone, { skip: 'nb' });
  }
  deck(f, [P[1], X], [D / 2 + 0.08, D / 2 + 0.8], y + 0.42, { t: 0.1, along: 'x', gap: 0.36, hex: '#8a7459' });
  straw(f, { hx: X + 1.05, hz: D / 2 + 1.05, ridge: X * 0.62, y: y + H + 0.3, h: 1.5 });
  base(s, f, -X - 0.8, X + 0.8, -D / 2 - 0.7, D / 2 + 1, y, { faces: 'sew', size: 1.3, hex: '#a0958a' }); s.block(f, -X, X, -D / 2, D / 2, y + H + 1);
}
