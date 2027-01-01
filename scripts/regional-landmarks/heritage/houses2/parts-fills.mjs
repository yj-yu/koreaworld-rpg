// Fillings of the bays: papered doors with plain leaves folded back beside them, fret lattices, boards; what closes the strip under a floor.
import { C, quad } from './parts-site.mjs';

/** Fret lattice: nested frames tied together by short bars (jeongja, wanja). */
export function fret(f, x0, x1, y0, y1, { wood = C.timber, paper = '#e4dcc6', lit = false, z = 0.05, rows = 2 } = {}) {
  const c = f.v(wood, 0.06), w = x1 - x0, h = (y1 - y0) / rows, t = 0.014, mx = (x0 + x1) / 2;
  quad(f, x0, x1, y0, y1, z, lit ? '#e8c88a' : f.v(paper, 0.03), lit ? 2 : 0);
  for (const [a, b, p, q] of [[x0, x1, y0, y0 + 0.05], [x0, x1, y1 - 0.05, y1], [x0, x0 + 0.05, y0, y1], [x1 - 0.05, x1, y0, y1]]) quad(f, a, b, p, q, z + 0.02, c);
  for (let j = 0; j < rows; j++) {
    const m = y0 + h * (j + 0.5), a = w * 0.24, b = h * 0.24;
    for (const s of [1, -1]) {
      quad(f, mx - a, mx + a, m + s * b - t, m + s * b + t, z + 0.012, c); quad(f, mx + s * a - t, mx + s * a + t, m - b, m + b, z + 0.012, c);
      quad(f, Math.min(mx + s * a, mx + s * w / 2), Math.max(mx + s * a, mx + s * w / 2), m - t, m + t, z + 0.012, c); quad(f, mx - t, mx + t, Math.min(m + s * b, m + s * h / 2), Math.max(m + s * b, m + s * h / 2), z + 0.012, c);
    }
  }
}

/** Plaster between flat laths: split panels side by side, rails in shares of the height, high: a small barred window under the beam. */
function panels(f, x0, x1, y0, y1, { wood, white, split = 2, rails = [], high = false, lit = false }) {
  const H = y1 - y0, c = f.v(white, 0.03), d = c.map(v => v * 0.84), w = f.v(wood, 0.06), lath = (a, b, p, r, z) => quad(f, a, b, p, r, z, w);
  quad(f, x0, x1, y0, y1, 0, [d, d, c, c]); lath(x0, x1, y0, y0 + 0.11, 0.05);
  for (const r of rails) lath(x0, x1, y0 + H * r - 0.05, y0 + H * r + 0.05, 0.05); for (let i = 1; i < split; i++) { const x = x0 + (x1 - x0) * i / split; lath(x - 0.05, x + 0.05, y0, y1, 0.045); }
  if (!high) return;
  const m = (x0 + x1) / 2, a = y0 + H * 0.64, b = y0 + H * 0.88, e = Math.min(0.6, (x1 - x0) / 2 - 0.2);
  quad(f, m - e, m + e, a, b, 0.03, lit ? '#e8c88a' : '#3a322a', lit ? 2 : 0); for (let i = 0; i <= 5; i++) lath(m - e + e * 0.4 * i - 0.025, m - e + e * 0.4 * i + 0.025, a, b, 0.05); for (const y of [a, b]) lath(m - e - 0.06, m + e + 0.06, y - 0.045, y + 0.045, 0.06);
}

/** Papered window or door leaves with a grid of bars in a panel of plaster. */
function papered(f, x0, x1, y0, y1, { wood, dark = wood, w = 1, h = 0.85, sill = 0.9, cols = 4, rows = 3, lit = false, rails = [0.3], ...o }) {
  panels(f, x0, x1, y0, y1, { wood, split: 1, rails, ...o });
  const m = (x0 + x1) / 2, a = y0 + sill, c = f.v(dark, 0.08), bar = (p, q, r, s, z) => quad(f, p, q, r, s, z, c);
  quad(f, m - w / 2, m + w / 2, a, a + h, 0.065, lit ? '#e8c88a' : f.v('#ddd2b6', 0.04), lit ? 2 : 0);
  for (let i = 0; i <= cols; i++) { const x = m - w / 2 + w * i / cols, e = i % (cols / 2) ? 0.013 : 0.035; bar(x - e, x + e, a, a + h, 0.075); }
  for (let j = 1; j < rows; j++) bar(m - w / 2, m + w / 2, a + h * j / rows - 0.013, a + h * j / rows + 0.013, 0.078);
  for (const y of [a, a + h]) bar(m - w / 2 - 0.1, m + w / 2 + 0.1, y - 0.05, y + 0.05, 0.085);
}

/** Upright boards with rails for stores and stables. door: two leaves with battens, vent: share of the height left as slits, over: plaster above. */
function boards(f, x0, x1, y0, y1, { wood, board, dark = '#251d17', door = false, vent = 0, over = null, width = 0.62 }) {
  const top = over ? y1 - (y1 - y0) * 0.24 : y1, cut = top - (top - y0) * vent, L = x1 - x0, n = Math.max(2, Math.round(L / width)), c = f.v(wood, 0.08), rail = (a, b, y, z = 0.05) => quad(f, a, b, y - 0.055, y + 0.055, z, c);
  for (let i = 0; i < n; i++) quad(f, x0 + L * i / n + 0.008, x0 + L * (i + 1) / n - 0.008, y0, cut, 0.015, f.v(board, 0.15));
  if (vent) { quad(f, x0, x1, cut, top, 0, dark); for (let i = 1; i < n * 1.6; i++) { const x = x0 + L * i / (n * 1.6); quad(f, x - 0.045, x + 0.045, cut, top, 0.02, f.v(board, 0.12)); } }
  if (over) quad(f, x0, x1, top, y1, 0, f.v(over, 0.03));
  for (const y of new Set([y0 + 0.06, cut, top])) rail(x0, x1, y);
  if (door) { const m = (x0 + x1) / 2; quad(f, m - 0.012, m + 0.012, y0, cut, 0.02, dark); for (const s of [1, -1]) for (const t of [0.25, 0.75]) rail(s > 0 ? m + 0.05 : m - 0.75, s > 0 ? m + 0.75 : m - 0.05, y0 + (cut - y0) * t, 0.04); }
}

/** Factory of fillings in one palette. Every entry gives (f, x0, x1, y0, y1). */
export const palette = ({ wood = C.timber, white = '#e2dccd', dark = wood, board = C.board } = {}) => {
  const q = { wood, white };
  return {
    plain: o => (f, a, b, y, t) => panels(f, a, b, y, t, { ...q, split: 2, rails: [0.32], ...o }),
    bare: o => Object.assign((f, a, b, y, t) => panels(f, a, b, y, t, { ...q, split: 1, ...o }), { merge: !o?.high }),
    window: o => (f, a, b, y, t) => papered(f, a, b, y, t, { ...q, ...o }),
    board: o => (f, a, b, y, t) => boards(f, a, b, y, t, { wood, board, ...o }),
    /** Two papered leaves from the floor up; ear: width of the plain leaves that stand open beside them, blank: their paper. */
    door: ({ w = 1.15, h = 1.72, sill = 0.08, ear = 0, blank = '#eeeae0', kind = 'bars', lit = false, cols = 6, rows = 5, rails = [], n = 2, fine = 2 } = {}) => (f, a, b, y, t) => {
      const m = (a + b) / 2, W = Math.min(w, b - a - 0.2), top = Math.min(h, t - y - sill - 0.08);
      if (kind === 'bars') papered(f, a, b, y, t, { ...q, dark, w: W, h: top, sill, cols, rows, lit, rails });
      else { panels(f, a, b, y, t, { ...q, split: 1, rails }); for (let i = 0; i < n; i++) fret(f, m - W / 2 + W * i / n, m - W / 2 + W * (i + 1) / n, y + sill, y + sill + top, { wood: dark, lit, rows: fine }); }
      if (ear) for (const s of [1, -1]) { const p = m + s * (W / 2 + 0.05), e = Math.max(a + 0.02, Math.min(b - 0.02, p + s * ear)); f.box(Math.min(p, e), Math.max(p, e), y + sill, y + sill + top, 0.04, 0.1, blank, { skip: 'nb', amt: 0.03 }); }
    },
    /** Hall closed by board leaves that nearly fill the bay. */
    leaves: ({ n = 3 } = {}) => (f, a, b, y, t) => {
      quad(f, a, b, y, t, 0, f.v(wood, 0.05)); const top = t - 0.1, w = (b - a) / n;
      for (let i = 0; i < n; i++) { const u = a + w * i + 0.03, v = a + w * (i + 1) - 0.03; for (const [p, r] of [[0.03, 0.42], [0.47, 0.98]]) quad(f, u + 0.05, v - 0.05, y + (top - y) * p, y + (top - y) * r, 0.02, f.v(board, 0.12)); }
    },
    dark: () => (f, a, b, y, t) => quad(f, a, b, y, t, -0.5, '#2a221c'),
  };
};

/** Round field stones in white mortar, low walls beside a kitchen or under a raised floor. */
export function pebbles(f, x0, x1, y0, y1, { z = 0.05, mortar = '#d9d3c5', hex = '#7e766b', step = 0.24 } = {}) {
  quad(f, x0, x1, y0, y1, z, mortar);
  const n = Math.max(1, Math.round((x1 - x0) / step)), m = Math.max(1, Math.round((y1 - y0) / (step * 0.8))), w = (x1 - x0) / n, h = (y1 - y0) / m;
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const cx = x0 + w * (i + 0.5 + (j % 2 ? 0.2 : -0.2)), cy = y0 + h * (j + 0.5), a = w * (0.28 + f.rng() * 0.1), b = h * (0.3 + f.rng() * 0.1);
    f.poly([[cx - a, cy, z + 0.02], [cx - a * 0.4, cy - b, z + 0.02], [cx + a * 0.6, cy - b * 0.9, z + 0.02], [cx + a, cy + b * 0.1, z + 0.02], [cx + a * 0.3, cy + b, z + 0.02], [cx - a * 0.7, cy + b * 0.8, z + 0.02]], f.v(hex, 0.25));
  }
}

/** Openwork of curved roof tiles laid like fish scales, the dark crawl space behind it. */
export function tileScreen(f, x0, x1, y0, y1, { rows = 2, step = 0.44, hex = '#8c8b86', dark = '#29231e' } = {}) {
  quad(f, x0, x1, y0, y1, 0, dark);
  const n = Math.max(1, Math.round((x1 - x0) / step)), w = (x1 - x0) / n, h = (y1 - y0) / rows, A = [Math.PI, Math.PI * 0.68, Math.PI * 0.32, 0];
  for (let j = 0; j < rows; j++) for (let i = 0; i < n + (j % 2); i++) {
    const cx = x0 + w * (i + (j % 2 ? 0 : 0.5)), c = f.v(hex, 0.12), P = (t, r) => [Math.max(x0, Math.min(x1, cx + Math.cos(t) * w / 2 * r)), y0 + h * j + Math.sin(t) * h * 1.02 * r, 0.03];
    for (let q = 0; q < 3; q++) f.poly([P(A[q], 1), P(A[q], 0.8), P(A[q + 1], 0.8), P(A[q + 1], 1)], c);
  }
}

/** Red brick in courses with pale joints. */
export function bricks(f, x0, x1, y0, y1, { hex = '#9a4f3f', joint = '#d3cabb', row = 0.09, len = 0.34 } = {}) {
  quad(f, x0, x1, y0, y1, 0, joint); const m = Math.max(1, Math.round((y1 - y0) / row)), n = Math.max(1, Math.round((x1 - x0) / len)), w = (x1 - x0) / n;
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const o = j % 2 ? 0.25 : -0.25, a = Math.max(x0, x0 + w * (i + o)), b = Math.min(x1, x0 + w * (i + 1 + o)) - 0.015; quad(f, a, b, y0 + (y1 - y0) * j / m, y0 + (y1 - y0) * (j + 1) / m - 0.014, 0.012, f.v(hex, 0.12)); }
}

/** The same brick where nobody comes near: one face with pale joints between the courses. */
export function brickBand(f, x0, x1, y0, y1, { hex = '#9a4f3f', joint = '#cfc0ae', n = 3 } = {}) { quad(f, x0, x1, y0, y1, 0, hex); for (let i = 1; i < n; i++) { const y = y0 + (y1 - y0) * i / n; quad(f, x0, x1, y - 0.012, y + 0.012, 0.012, joint); } }
