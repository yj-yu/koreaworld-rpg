// What fills a bay between two columns: lattice doors and windows, plank doors, plaster and boarded walls.
import { C, quad } from './parts-site.mjs';

const PAPER = '#e2d6b8', LIT = '#e8c88a';
const bar = 0.026;

// Lattice bars clipped to the pane.
function lattice(f, x0, x1, y0, y1, z, kind, c, bloom) {
  const w = x1 - x0, h = y1 - y0, up = (x, a = y0, b = y1, dz = 0) => quad(f, x - bar / 2, x + bar / 2, a, b, z + dz, c), across = (y, dz = 0.004) => quad(f, x0, x1, y - bar / 2, y + bar / 2, z + dz, c);
  if (kind === 'straight') { // close uprights, three groups of cross bars
    const n = Math.max(3, Math.round(w / 0.13)); for (let i = 1; i < n; i++) up(x0 + w * i / n);
    for (const t of [0.07, 0.13, 0.47, 0.53, 0.87, 0.93]) across(y0 + h * t);
  } else if (kind === 'grid') {
    const n = Math.max(2, Math.round(w / 0.19)), m = Math.max(2, Math.round(h / 0.19));
    for (let i = 1; i < n; i++) up(x0 + w * i / n); for (let j = 1; j < m; j++) across(y0 + h * j / m);
  } else if (kind === 'diag' || kind === 'flower') {
    const p = w / Math.max(1, Math.round(w / 0.3)), s = bar * 0.7;
    for (const q of [1, -1]) for (let a = -h; a < w - 1e-6; a += p) { // the line starts at (a, y0) and climbs at 45 degrees
      const t0 = Math.max(0, -a), t1 = Math.min(h, w - a); if (t1 - t0 < 0.05) continue;
      const X = t => (q > 0 ? x0 + a + t : x1 - a - t), Z = z + (q > 0 ? 0 : 0.004);
      f.poly([[X(t0) - s, y0 + t0, Z], [X(t0) + s, y0 + t0, Z], [X(t1) + s, y0 + t1, Z], [X(t1) - s, y0 + t1, Z]], c);
    }
    if (kind === 'flower') for (let j = 1; j * p / 2 < h; j++) for (let i = j % 2 ? 0.5 : 1; i * p < w - 0.02; i++) {
      const X = x0 + i * p, Y = y0 + j * p / 2, r = 0.055; if (Y > y1 - r) continue;
      f.poly([[X, Y - r, z + 0.012], [X + r, Y, z + 0.012], [X, Y + r, z + 0.012], [X - r, Y, z + 0.012]], bloom);
    }
  }
}

/** Leaves side by side. foot is the share of the height taken by boards, head and sill are timbers of the frame. */
export function leaves(f, x0, x1, y0, y1, { n = 2, kind = 'straight', foot = 0.28, wood = C.timber, paper = PAPER, board = null, bloom = '#c8a27a', lit = false, z = 0.03, studs = false, roundel = null } = {}) {
  const w = (x1 - x0) / n, e = 0.06, fr = 0.075;
  for (let i = 0; i < n; i++) {
    const a = x0 + w * i + 0.012, b = a + w - 0.024, c = f.v(wood, 0.08), dk = c.map(v => v * 0.8), m = y0 + (y1 - y0) * foot;
    quad(f, a, b, y0, y1, z, lit ? LIT : f.v(paper, 0.05), lit ? 2 : 0);
    if (foot > 0.02) { quad(f, a, b, y0, m, z + 0.01, board ? f.v(board, 0.06) : dk); quad(f, a + fr, b - fr, y0 + 0.09, m - 0.05, z + 0.016, board ? dk : c.map(v => v * 0.92)); quad(f, a, b, m - 0.03, m + 0.04, z + 0.03, c); }
    if (roundel) { const r = Math.min(w * 0.26, (m - y0) * 0.33), X = (a + b) / 2, Y = (y0 + m) / 2, R = q => Array.from({ length: 10 }, (_, j) => [X + q * Math.cos(j * Math.PI / 5), Y + q * Math.sin(j * Math.PI / 5), z + 0.024 + (r - q) * 0.03]); f.poly(R(r), roundel[0]); f.poly(R(r * 0.62), roundel[1]); }
    lattice(f, a + e, b - e, m + (foot ? 0.03 : e), y1 - e, z + 0.018, kind, dk, bloom);
    for (const [p, q] of [[a, a + fr], [b - fr, b]]) quad(f, p, q, y0, y1, z + 0.035, c);
    quad(f, a, b, y1 - fr, y1, z + 0.036, c); quad(f, a, b, y0, y0 + fr, z + 0.036, c);
    if (studs) for (const t of [0.12, 0.5, 0.88]) { const s = i % 2 ? b - 0.17 : a; quad(f, s, s + 0.17, y0 + (y1 - y0) * t - 0.03, y0 + (y1 - y0) * t + 0.03, z + 0.045, '#2c2a28'); }
  }
}

/** Solid leaves of upright boards with cross rails. */
export function plankDoor(f, x0, x1, y0, y1, { n = 2, wood = C.board, rails = [0.15, 0.85], z = 0.03, bars = 0 } = {}) {
  const w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const a = x0 + w * i + 0.015, L = w - 0.03, m = Math.max(2, Math.round(L / 0.28)), top = bars ? y1 - (y1 - y0) * bars : y1;
    for (let j = 0; j < m; j++) quad(f, a + L * j / m, a + L * (j + 1) / m, y0, top, z, f.v(wood, 0.13));
    if (bars) { quad(f, a, a + L, top, y1, z - 0.02, '#1f1a17'); for (let j = 0; j <= m; j++) quad(f, a + L * j / m - 0.03, a + L * j / m + 0.03, top, y1, z, f.v(wood, 0.1)); }
    for (const t of rails) f.box(a, a + L, y0 + (y1 - y0) * t - 0.05, y0 + (y1 - y0) * t + 0.05, z, z + 0.05, wood, { skip: 'newb', low: 0.8 });
  }
}

const rail = (f, x0, x1, y, c, h = 0.13, d = 0.07) => f.box(x0, x1, y - h / 2, y + h / 2, 0, d, c, { skip: 'new' });
const post = (f, x, y0, y1, c, w = 0.13, d = 0.065) => f.box(x - w / 2, x + w / 2, y0, y1, 0, d, c, { skip: 'nbt' });

/**
 * Fills x0..x1 by y0..y1 of frame f (z 0 is the wall plane). spec.t:
 *   'door'   sill and head timbers, leaves up to `top`, plaster or boards above
 *   'window' plaster below `sill`
 *   'wall'   plaster (or `fill`) cut by posts and rails
 *   'plank'  boards from sill to head
 *   'dark'   an unlit room seen through an opening
 *   'open'   nothing
 */
export function panel(f, x0, x1, y0, y1, spec) {
  const { t, wood = C.timber, fill = C.plaster, side = 0, sill = 0, top = 0.82, posts = 0, rails = [0.36], over = fill, ...o } = spec, H = y1 - y0;
  if (t === 'open') return;
  if (Array.isArray(spec.parts)) { let x = x0; const W = spec.parts.reduce((s, p) => s + p.w, 0); for (const p of spec.parts) { const e = x + (x1 - x0) * p.w / W; panel(f, x, e, y0, y1, p); if (e < x1 - 0.01) post(f, e, y0, y1, p.wood || wood); x = e; } return; }
  if (t === 'dark') { quad(f, x0, x1, y0, y1, -0.6, '#2b2420'); return; }
  if (t === 'wall') {
    const c = f.v(fill, 0.04), d = c.map(v => v * 0.72); quad(f, x0, x1, y0, y1, 0, [c, c, d, d]);
    for (const r of rails) rail(f, x0, x1, y0 + H * r, wood); for (let i = 1; i <= posts; i++) post(f, x0 + (x1 - x0) * i / (posts + 1), y0, y1, wood);
    rail(f, x0, x1, y0 + 0.07, wood); return;
  }
  const a = x0 + side, b = x1 - side, lo = y0 + (t === 'window' ? H * (sill || 0.36) : sill || 0.12), hi = y0 + H * top, ov = f.v(over, 0.05).map(v => v * 0.8);
  if (side) { for (const [p, q] of [[x0, a], [b, x1]]) quad(f, p, q, y0, y1, 0, f.v(fill, 0.04)); for (const x of [a, b]) post(f, x, y0, y1, wood); }
  quad(f, a, b, hi, y1, 0, ov); rail(f, a, b, hi, wood); rail(f, a, b, lo - 0.05, wood, 0.12, 0.1);
  if (lo - y0 > 0.2) quad(f, a, b, y0, lo - 0.1, 0, f.v(spec.below || fill, 0.04));
  if (t === 'plank') plankDoor(f, a, b, lo, hi - 0.05, { wood, ...o, wood: spec.leaf || C.board }); else leaves(f, a, b, lo, hi - 0.05, { wood: spec.leaf || wood, ...o });
}
