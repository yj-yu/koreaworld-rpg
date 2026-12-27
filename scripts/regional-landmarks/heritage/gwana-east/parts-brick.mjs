// Brick panels that the twentieth century set between the posts of the old halls, with barred windows and glazed doors in them.
import { quad } from './parts-site.mjs';

/**
 * Brick from x0 to x1 and y0 to y1 on the wall plane of f. hole: [x0, x1, y0, y1] left open. fine draws the upright joints too.
 * Joints lie on the face as pale lines, the courses are a little wider than real ones to stay calm at a distance.
 */
export function brick(f, x0, x1, y0, y1, { hole = null, hex = '#a8533f', joint = '#c9a08c', row = 0.16, len = 0.44, fine = true, z = 0 } = {}) {
  const parts = hole ? [[x0, hole[0], hole[2], hole[3]], [hole[1], x1, hole[2], hole[3]], [x0, x1, y0, hole[2]], [x0, x1, hole[3], y1]] : [[x0, x1, y0, y1]], g = 0.007;
  for (const [a, b, c, d] of parts) if (b - a > 0.02 && d - c > 0.02) { const top = f.v(hex, 0.05); quad(f, a, b, c, d, z, [top.map(v => v * 0.86), top.map(v => v * 0.86), top, top]); }
  const n = Math.round((y1 - y0) / row);
  for (let j = 0; j < n; j++) {
    const y = y0 + (y1 - y0) * j / n, m = y + (y1 - y0) / n / 2, cut = v => hole && v > hole[2] && v < hole[3], runs = v => (cut(v) ? [[x0, hole[0]], [hole[1], x1]] : [[x0, x1]]);
    if (j) for (const [a, b] of runs(y)) quad(f, a, b, y - g, y + g, z + 0.004, joint);
    if (fine) for (const [a, b] of runs(m)) for (let u = x0 + len * (j % 2 ? 0.5 : 1); u < x1 - 0.06; u += len) if (u > a + 0.04 && u < b - 0.04) quad(f, u - g, u + g, y, y + (y1 - y0) / n, z + 0.004, joint);
  }
}

/** Window set back in a brick panel: dark panes, sashes, iron bars in front, a plain sill. */
export function barredWindow(f, x0, x1, y0, y1, { frame = '#4c5a55', glass = '#39434a', bars = '#2b2b2b', cols = 4, rows = 3, sill = '#b9b2a4', lit = false, z = 0 } = {}) {
  quad(f, x0, x1, y0, y1, z - 0.1, lit ? '#d8bf8c' : f.v(glass, 0.08), lit ? 2 : 0);
  for (const [a, b, p, q] of [[x0, x0, -0.1, 0], [x1, x1, 0, -0.1]]) f.poly([[a, y0, z + p], [b, y0, z + q], [b, y1, z + q], [a, y1, z + p]].map(v => v), '#6f3a2c');
  for (const v of [y0 + 0.03, (y0 + y1) / 2, y1 - 0.03]) quad(f, x0, x1, v - 0.03, v + 0.03, z - 0.08, frame);
  for (const u of [x0 + 0.03, (x0 + x1) / 2, x1 - 0.03]) quad(f, u - 0.03, u + 0.03, y0, y1, z - 0.078, frame);
  for (let i = 1; i < cols * 2; i++) { const u = x0 + (x1 - x0) * i / (cols * 2); quad(f, u - 0.011, u + 0.011, y0, y1, z - 0.02, bars); }
  for (let j = 1; j < rows * 2; j += 2) { const v = y0 + (y1 - y0) * j / (rows * 2); quad(f, x0, x1, v - 0.011, v + 0.011, z - 0.016, bars); }
  f.box(x0 - 0.06, x1 + 0.06, y0 - 0.08, y0, z - 0.1, z + 0.06, sill, { skip: 'n' });
}
