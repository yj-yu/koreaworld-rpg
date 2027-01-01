// Walls that belong to single houses: field stones in mortar under a strip of plaster, brick gables with fret work, grey panels with signs, doors standing open.
import { C, quad, rubble } from '../houses2/parts-site.mjs';

/** Bay of a gate range: stones in ochre mortar up to share, plaster above. high: small barred window in the plaster. */
export const stoneBay = ({ wood = C.timber, white = '#dcc79a', share = 0.58, step = 0.55, hex = '#a08a6c', mortar = '#c3a271', high = false, lit = false } = {}) => (f, a, b, y, t) => {
  const m = y + (t - y) * share, c = f.v(wood, 0.06), bar = (p, q, r, s, z) => quad(f, p, q, r, s, z, c); rubble(f, a, b, y, m, 0.04, { size: step, row: step * 0.62, hex, amt: 0.22, joint: mortar, deep: 0.3 - y });
  quad(f, a, b, m, t, 0, f.v(white, 0.03)); bar(a, b, m - 0.05, m + 0.06, 0.07);
  if (!high) return;
  const x = (a + b) / 2, w = Math.min(0.55, (b - a) / 2 - 0.2), lo = m + (t - m) * 0.22, hi = m + (t - m) * 0.82; quad(f, x - w, x + w, lo, hi, 0.02, lit ? '#e8c88a' : '#33291f', lit ? 2 : 0);
  for (let i = 0; i <= 6; i++) bar(x - w + w * i / 3 - 0.022, x - w + w * i / 3 + 0.022, lo, hi, 0.04); for (const v of [lo, hi]) bar(x - w - 0.06, x + w + 0.06, v - 0.04, v + 0.04, 0.05);
};

/** Opening of a hall whose white leaves are folded back against the posts, the room behind it dark. */
export const openLeaves = ({ wood = C.timber, white = '#e9e6dc', wall = '#d8b98a', w = 1.7, h = 1.75, ear = 0.62, sill = 0.1, dark = '#2b231c' } = {}) => (f, a, b, y, t) => {
  const m = (a + b) / 2, top = y + sill + h, W = Math.min(w, b - a - 2 * ear), c = f.v(wood, 0.06);
  quad(f, a, b, y, t, 0, wall); quad(f, m - W / 2, m + W / 2, y + sill, top, 0.012, dark);
  for (const [p, q, r, s] of [[a, b, top, top + 0.11], [a, b, y, y + sill], [m - W / 2 - 0.05, m - W / 2 + 0.04, y, top], [m + W / 2 - 0.04, m + W / 2 + 0.05, y, top]]) quad(f, p, q, r, s, 0.05, c);
  for (const q of [1, -1]) { const p = m + q * (W / 2 + 0.06), e = p + q * ear; f.box(Math.min(p, e), Math.max(p, e), y + sill + 0.04, top - 0.03, 0.06, 0.11, white, { skip: 'nb', amt: 0.03 }); }
};

/** Line of points as a flat stroke of width w on the plane z. */
function stroke(f, P, w, z, c) {
  P.slice(1).forEach(([x1, y1], i) => { const [x0, y0] = P[i], L = Math.hypot(x1 - x0, y1 - y0) || 1, u = (x1 - x0) / L * w / 2, v = (y1 - y0) / L * w / 2; f.poly([[x0 - u + v, y0 - v - u, z], [x1 + u + v, y1 + v - u, z], [x1 + u - v, y1 + v + u, z], [x0 - u - v, y0 - v + u, z]], c); });
}

/** Brick in the gable of a finished wing with hipped ends: courses with pale joints, a fret of crossed hooks in the middle. side: 1 for the right end, -1 for the left. */
export function brickGable(w, side, { hex = '#7e6a5c', joint = '#c9bfae', row = 0.2 } = {}) {
  const Z0 = w.EZ * (1 - w.split), g = (side > 0 ? w.b : -w.a) - w.split * w.EZ, f = w.f.at(side * (g - 0.41), 0, side * Math.PI / 2), up = z => w.roof.at(z) - 0.16, lo = up(Z0) + 0.1, hi = up(0), half = y => { let a = 0, b = Z0; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (up(m) > y) a = m; else b = m; } return a; };
  f.poly([[-Z0, lo, 0], [Z0, lo, 0], [Z0 / 2, up(Z0 / 2), 0], [0, hi, 0], [-Z0 / 2, up(Z0 / 2), 0]], hex);
  for (let y = lo + row; y < hi - 0.15; y += row) { const x = half(y); quad(f, -x, x, y - 0.012, y + 0.012, 0.012, joint); }
  const r = Math.min((hi - lo) * 0.27, 0.42), m = lo + r * 1.25, c = f.v(joint, 0.03); quad(f, -r * 1.12, r * 1.12, m - r * 1.12, m + r * 1.12, 0.02, hex);
  for (let i = 0; i < 4; i++) { const t = i * Math.PI / 2, P = ([x, y]) => [r * (x * Math.cos(t) - y * Math.sin(t)), m + r * (x * Math.sin(t) + y * Math.cos(t))]; stroke(f, [[0, 0], [0.55, 0], [0.55, 0.55], [0, 0.55]].map(P), r * 0.13, 0.032, c); stroke(f, [[1, -1], [1, 1]].map(P), r * 0.13, 0.032, c); }
}

const SIGNS = {
  octagon: [[[-0.4, -1], [0.4, -1], [1, -0.4], [1, 0.4], [0.4, 1], [-0.4, 1], [-1, 0.4], [-1, -0.4], [-0.4, -1]], [[-0.22, -0.55], [0.22, -0.55], [0.55, -0.22], [0.55, 0.22], [0.22, 0.55], [-0.22, 0.55], [-0.55, 0.22], [-0.55, -0.22], [-0.22, -0.55]]],
  long: [[[-0.8, 0.9], [0.8, 0.9]], [[0, 1], [0, 0.35]], [[-0.8, 0.35], [0.8, 0.35], [0.8, 0]], [[-0.8, 0], [0.8, 0]], [[-0.8, 0], [-0.8, -0.9], [-0.2, -0.9], [-0.2, -0.35]], [[0.2, -0.35], [0.8, -0.35], [0.8, -0.9], [0.2, -0.9], [0.2, -0.35]]],
  luck: [[[-0.85, 0.7], [-0.25, 0.7], [-0.25, 0.2], [-0.85, -0.2]], [[-0.55, 1], [-0.55, -0.95]], [[0, 0.9], [0.9, 0.9]], [[0.1, 0.55], [0.8, 0.55], [0.8, 0.15], [0.1, 0.15], [0.1, 0.55]], [[0, -0.15], [0.9, -0.15], [0.9, -0.95], [0, -0.95], [0, -0.15]], [[0.45, -0.15], [0.45, -0.95]], [[0, -0.55], [0.9, -0.55]]],
};
/** Bay of brick courses that carries signs side by side: names of SIGNS. The signs suggest characters, they do not copy them. */
export const signBay = (names, { hex = '#87766a', joint = '#d2c7b4', rows = 9, white = '#dcb873', top = 0.22 } = {}) => (f, a, b, y, t) => {
  const h = y + (t - y) * (1 - top), n = names.length, w = (b - a) / n, r = Math.min(w * 0.34, (h - y) * 0.28); quad(f, a, b, y, h, 0.01, hex); quad(f, a, b, h, t, 0, white); quad(f, a, b, h - 0.05, h + 0.05, 0.06, C.timber);
  for (let i = 1; i < rows; i++) { const v = y + (h - y) * i / rows; quad(f, a, b, v - 0.012, v + 0.012, 0.02, joint); }
  names.forEach((name, i) => { const g = f.at(a + w * (i + 0.5), 0), m = (y + h) / 2, c = f.v(joint, 0.04); quad(g, -r * 1.2, r * 1.2, m - r * 1.2, m + r * 1.2, 0.028, hex); for (const P of SIGNS[name]) stroke(g, P.map(([x, v]) => [x * r, m + v * r]), r * 0.13, 0.04, c); });
};
