// Bays of houses of the 1930s and 1940s: Korean posts and beams filled with glazed sliding doors, transoms and boarded aprons.
import { quad } from './parts-site.mjs';

// Glass with flat bars: cheap enough for a house that has thirty of them.
function pane(f, x0, x1, y0, y1, { cols = 4, rows = 3, wood, lit = false, t = 0.05 }) {
  const c = f.v(wood, 0.08), n = cols, w = x1 - x0;
  quad(f, x0, x1, y0, y1, 0.02, lit ? '#8f8a78' : '#46535a', lit ? 2 : 1);
  for (let i = 0; i <= n; i++) { const x = x0 + w * i / n, e = i % 2 ? t * 0.28 : t; quad(f, Math.max(x0, x - e), Math.min(x1, x + e), y0, y1, 0.045, c); }
  for (let j = 0; j <= rows; j++) { const y = y0 + (y1 - y0) * j / rows, e = j % rows ? t * 0.28 : t; quad(f, x0, x1, Math.max(y0, y - e), Math.min(y1, y + e), 0.05, c); }
}

/** Sliding doors with a board apron and a row of tilting panes above them. n leaves, apron and transom in shares of the height. */
export function glazedBay(f, x0, x1, y0, y1, { n = 2, rows = 3, apron = 0.26, transom = 0.18, wood = '#4a382c', white = '#dcd8cc', lit = false, frosted = 0 } = {}) {
  const H = y1 - y0, w = x1 - x0, d0 = y0 + H * apron, d1 = y1 - H * (transom + 0.06), t0 = d1 + H * 0.05;
  quad(f, x0, x1, y0, d0, 0.02, f.v(wood, 0.1)); for (let i = 0; i < n; i++) { const a = x0 + w * i / n; quad(f, a + 0.09, a + w / n - 0.09, y0 + 0.08, d0 - 0.07, 0.03, f.v(wood, 0.08).map(v => v * 0.75)); }
  pane(f, x0, x1, d0, d1, { cols: n * 2, rows, wood, lit });
  for (let i = 0; i < n * 2; i++) if (f.rng() < frosted) quad(f, x0 + 0.09 + (w - 0.18) * i / n / 2, x0 + 0.05 + (w - 0.18) * (i + 1) / n / 2, d0 + 0.05, d0 + (d1 - d0) / rows - 0.03, 0.03, '#d6d9d4');
  if (transom) pane(f, x0, x1, t0, t0 + H * transom, { cols: n * 2, rows: 1, wood, lit });
  quad(f, x0, x1, t0 + H * transom + 0.03, y1, 0.005, white); f.box(x0, x1, d1 + 0.02, t0 - 0.02, 0, 0.09, wood, { skip: 'new' });
}

/** Plaster panels between dark laths, with a small high window when `high` is set. */
export function panelBay(f, x0, x1, y0, y1, { wood = '#4a382c', white = '#dcd8cc', split = 2, rails = [0.32], high = false, lit = false } = {}) {
  const H = y1 - y0, c = f.v(white, 0.03); quad(f, x0, x1, y0, y1, 0, [c.map(v => v * 0.85), c.map(v => v * 0.85), c, c]);
  for (const r of [0.025, ...rails]) f.box(x0, x1, y0 + H * r - 0.05, y0 + H * r + 0.05, 0, 0.06, wood, { skip: 'new' });
  for (let i = 1; i < split; i++) { const x = x0 + (x1 - x0) * i / split; f.box(x - 0.05, x + 0.05, y0, y1, 0, 0.055, wood, { skip: 'nbt' }); }
  if (!high) return;
  const m = (x0 + x1) / 2, w = Math.min(1.2, x1 - x0 - 0.3) / 2, a = y0 + H * 0.66, b = y0 + H * 0.88;
  pane(f, m - w, m + w, a, b, { cols: 4, rows: 1, wood, lit }); for (const y of [a, b]) f.box(m - w - 0.08, m + w + 0.08, y - 0.05, y + 0.05, 0, 0.1, wood, { skip: 'n' });
}

/** Draws the bays of one side of hall(): list of functions (f, x0, x1), seen from outside from left to right. */
export const bays = (F, r, list) => F.P.slice(1).forEach((x, i) => list[i % list.length]?.(F.f.at(0, F.d), F.P[i] + r, x - r));

/** Upright boards between two rails, for stores and stables. door: two leaves with battens, vent: share of the height left as slits. */
export function boardBay(f, x0, x1, y0, y1, { wood = '#5f4634', dark = '#251d17', door = false, vent = 0, width = 0.48, over = null } = {}) {
  const H = y1 - y0, top = over ? y1 - H * 0.24 : y1, cut = top - (top - y0) * vent, n = Math.max(2, Math.round((x1 - x0) / width)), w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) quad(f, x0 + w * i + 0.008, x0 + w * (i + 1) - 0.008, y0, cut, 0.015, f.v(wood, 0.15));
  if (vent) { quad(f, x0, x1, cut, top, 0, dark); for (let i = 1; i < Math.ceil(n * 1.3); i++) { const x = x0 + (x1 - x0) * i / Math.ceil(n * 1.3); quad(f, x - 0.045, x + 0.045, cut, top, 0.02, f.v(wood, 0.12)); } }
  if (over) quad(f, x0, x1, top, y1, 0, over);
  for (const y of [y0 + 0.06, cut, ...(over ? [top] : [])]) f.box(x0, x1, y - 0.06, y + 0.06, 0, 0.07, wood, { skip: 'new', low: 0.7 });
  if (door) { const m = (x0 + x1) / 2; quad(f, m - 0.012, m + 0.012, y0, cut, 0.02, dark); for (const s of [1, -1]) for (const t of [0.25, 0.75]) f.box(s > 0 ? m + 0.05 : m - 0.75, s > 0 ? m + 0.75 : m - 0.05, y0 + (cut - y0) * t - 0.045, y0 + (cut - y0) * t + 0.045, 0.015, 0.06, wood, { skip: 'new', low: 0.6 }); }
}

/** Plaster bay with a papered lattice window in the middle: w and h in metres, sill above the floor. */
export function windowBay(f, x0, x1, y0, y1, { wood = '#5f4634', white = '#cfa467', paper = '#ddd2b6', w = 1, h = 0.85, sill = 0.9, cols = 4, rows = 3, lit = false, rails = [0.3] } = {}) {
  panelBay(f, x0, x1, y0, y1, { wood, white, split: 1, rails });
  const m = (x0 + x1) / 2, a = y0 + sill, c = f.v(wood, 0.08);
  quad(f, m - w / 2, m + w / 2, a, a + h, 0.065, lit ? '#e8c88a' : f.v(paper, 0.04), lit ? 2 : 0);
  for (let i = 0; i <= cols; i++) { const x = m - w / 2 + w * i / cols, e = i % (cols / 2) ? 0.013 : 0.035; quad(f, x - e, x + e, a, a + h, 0.075, c); }
  for (let j = 1; j < rows; j++) quad(f, m - w / 2, m + w / 2, a + h * j / rows - 0.013, a + h * j / rows + 0.013, 0.078, c);
  for (const y of [a, a + h]) f.box(m - w / 2 - 0.1, m + w / 2 + 0.1, y - 0.05, y + 0.05, 0, 0.11, wood, { skip: 'n' });
}
