// Painted sash windows and doors that offices of the twentieth century set into the old halls, barred windows of the gate ranges.
import { quad } from './parts-site.mjs';

/** Glazed sash with cols by rows panes on the wall plane. apron: height of a boarded lower part (doors), blind: share of panes that are covered. */
export function sash(f, x0, x1, y0, y1, { cols = 3, rows = 3, frame = '#e8e6df', glass = '#55666b', apron = 0, blind = 0, lit = false, z = 0.02, bar = 0.035 } = {}) {
  const g = y0 + apron, w = (x1 - x0) / cols, h = (y1 - g) / rows;
  quad(f, x0, x1, g, y1, z, lit ? '#d8c79a' : f.v(glass, 0.06), lit ? 2 : 0);
  if (apron) { quad(f, x0, x1, y0, g, z + 0.02, frame); quad(f, (x0 + x1) / 2 - 0.012, (x0 + x1) / 2 + 0.012, y0, y1, z + 0.055, '#8d8b84'); }
  if (blind) quad(f, x0, x0 + (x1 - x0) * blind, g, y1, z + 0.01, '#d9d6cc');
  for (let i = 1; i < cols; i++) quad(f, x0 + w * i - bar / 2, x0 + w * i + bar / 2, g, y1, z + 0.03, frame);
  for (let j = 1; j < rows; j++) quad(f, x0, x1, g + h * j - bar / 2, g + h * j + bar / 2, z + 0.034, frame);
  for (const [a, b, c, d] of [[x0 - 0.05, x1 + 0.05, y0 - 0.05, y0 + 0.04], [x0 - 0.05, x1 + 0.05, y1 - 0.04, y1 + 0.05]]) f.box(a, b, c, d, 0, z + 0.06, frame, { skip: 'n' });
  for (const x of [x0, x1]) f.box(x - 0.04, x + 0.04, y0, y1, 0, z + 0.06, frame, { skip: 'ntb' });
}

/** Boarded shutters between two white strips over a plastered foot, a rail along the sill: front bays of an old residence. */
export function shutterBay(f, x0, x1, y0, y1, { wood = '#6b5240', white = '#e6e2d8', board = '#5a4434', foot = 0.5, strip = 0.2, bars = false } = {}) {
  const m = y0 + (y1 - y0) * foot, a = x0 + strip, b = x1 - strip, n = Math.max(3, Math.round((b - a) / 0.3)), c = f.v(white, 0.03);
  quad(f, x0, x1, y0, m, 0, [c.map(v => v * 0.8), c.map(v => v * 0.8), c, c]); quad(f, x0, a, m, y1, 0, c); quad(f, b, x1, m, y1, 0, c);
  for (let i = 0; i < n; i++) quad(f, a + (b - a) * i / n + 0.006, a + (b - a) * (i + 1) / n - 0.006, m, y1, 0.02, f.v(board, 0.14));
  if (bars) for (let i = 1; i < 9; i++) { const x = a + (b - a) * i / 9; f.box(x - 0.015, x + 0.015, m - (m - y0) * 0.42, m, 0.06, 0.09, wood, { skip: 'ntb' }); }
  if (bars) quad(f, a, b, m - (m - y0) * 0.42, m, 0.01, '#3a2d24');
  for (const y of [y0 + 0.05, m, ...(bars ? [m - (m - y0) * 0.42] : [])]) f.box(x0, x1, y - 0.06, y + 0.06, 0, 0.1, wood, { skip: 'new', low: 0.75 });
  for (const x of [a, b]) f.box(x - 0.04, x + 0.04, m, y1, 0, 0.08, wood, { skip: 'ntb' });
}

/** White bay with a wide barred window over two rails, as on the street side of a gate range. */
export function barredBay(f, x0, x1, y0, y1, { wood = '#4c3a2d', white = '#e9e6de', n = 12, lit = false } = {}) {
  const H = y1 - y0, c = f.v(white, 0.02), a = x0 + (x1 - x0) * 0.14, b = x1 - (x1 - x0) * 0.14, s = y0 + H * 0.6, e = y0 + H * 0.93;
  quad(f, x0, x1, y0, y1, 0, [c.map(v => v * 0.82), c.map(v => v * 0.82), c, c]); quad(f, a, b, s, e, 0.02, lit ? '#d9bd84' : '#3a3632', lit ? 2 : 0);
  for (let i = 1; i < n; i++) { const x = a + (b - a) * i / n; quad(f, x - 0.02, x + 0.02, s, e, 0.05, wood); }
  for (const [y, u, v] of [[y0 + H * 0.24, x0, x1], [s - 0.03, x0, x1], [e, a, b]]) f.box(u, v, y - 0.05, y + 0.05, 0, 0.08, wood, { skip: 'new', low: 0.8 });
  for (const x of [a, b]) f.box(x - 0.04, x + 0.04, s, e, 0, 0.08, wood, { skip: 'ntb' });
}
