// Fillings that the open pavilions share: twin board windows with a post between the leaves, barred openings, board
// walls, papered doors.
import { C, quad } from './parts-site.mjs';
import { leaves, plankDoor } from '../halls-south/parts-doors.mjs';

const post = (f, x, y0, y1, w, c, d = 0.08) => f.box(x - w / 2, x + w / 2, y0, y1, 0, d, c, { skip: 'nbt' });
const rail = (f, x0, x1, y, h, c, d = 0.08) => f.box(x0, x1, y - h / 2, y + h / 2, 0, d, c, { skip: 'new' });

/** Bay with a twin window (yeongssangchang): two leaves of boards that shut against a post in the middle. Panels left and right. */
export function twinWindow(f, x0, x1, y0, y1, { w = 1.3, sill = 0.5, head = 0.25, wood = C.timber, leaf = C.board, panel = C.plaster, low = panel, open = false, mid = 0.1 } = {}) {
  const m = (x0 + x1) / 2, a = m - w / 2, b = m + w / 2, lo = y0 + sill, hi = y1 - head;
  for (const [p, q] of [[x0, a], [b, x1]]) quad(f, p, q, y0, y1, 0, f.v(panel, 0.04));
  quad(f, a, b, y0, lo, 0, f.v(low, 0.04)); quad(f, a, b, hi, y1, 0, f.v(panel, 0.04));
  for (const x of [a, b]) post(f, x, y0, y1, 0.11, wood); for (const y of [lo, hi]) rail(f, x0, x1, y, 0.11, wood);
  if (open) quad(f, a, b, lo, hi, -0.02, '#241c16'); else for (const [p, q] of [[a + 0.05, m - mid / 2], [m + mid / 2, b - 0.05]]) plankDoor(f, p, q, lo + 0.05, hi - 0.05, { n: 1, wood: leaf, rails: [0.12, 0.88] });
  post(f, m, lo, hi, mid, wood, 0.1);
}

/** Upright bars in a frame; the dark behind them only where nothing can be seen through. */
export function barred(f, x0, x1, y0, y1, { step = 0.17, bar = 0.06, wood = C.timber, dark = null, sill = 0, rails = [] } = {}) {
  const n = Math.max(2, Math.round((x1 - x0) / step));
  if (dark) quad(f, x0, x1, y0, y1, -0.1, dark);
  for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n; f.box(x - bar / 2, x + bar / 2, y0 + sill, y1, -bar / 2, bar / 2, wood, { skip: 'tb', amt: 0.1 }); }
  for (const y of [y0 + sill, y1, ...rails.map(t => y0 + (y1 - y0) * t)]) f.box(x0, x1, y - 0.06, y + 0.06, -0.06, 0.06, wood, { skip: 'ew', low: 0.7 });
}

/** Wall of lying or upright boards between two posts with rails. */
export function boardWall(f, x0, x1, y0, y1, { hex = C.board, wood = C.timber, board = 0.3, rails = [0.05, 0.5, 0.95], lying = false } = {}) {
  const L = lying ? y1 - y0 : x1 - x0, n = Math.max(1, Math.round(L / board));
  for (let i = 0; i < n; i++) { const a = i / n * L, b = (i + 1) / n * L; if (lying) quad(f, x0, x1, y0 + a, y0 + b, 0, f.v(hex, 0.16)); else quad(f, x0 + a, x0 + b, y0, y1, 0, f.v(hex, 0.16)); }
  for (const t of rails) rail(f, x0, x1, y0 + (y1 - y0) * t, 0.1, wood);
}

/** Paper doors that fill a bay from floor to lintel with plaster above. */
export function paperDoors(f, x0, x1, y0, y1, { top = 2, n = 2, side = 0, wood = C.timber, over = C.plaster, wall = over, ...o } = {}) {
  const hi = Math.min(y1 - 0.1, y0 + top), a = x0 + side, b = x1 - side;
  if (side) { quad(f, x0, a, y0, y1, 0, f.v(wall, 0.04)); quad(f, b, x1, y0, y1, 0, f.v(wall, 0.04)); for (const x of [a, b]) post(f, x, y0, y1, 0.1, wood); }
  quad(f, a, b, hi, y1, 0, f.v(over, 0.04)); rail(f, x0, x1, hi, 0.12, wood); rail(f, x0, x1, y0 + 0.06, 0.12, wood);
  leaves(f, a + 0.05, b - 0.05, y0 + 0.12, hi - 0.05, { n, wood, ...o });
}
