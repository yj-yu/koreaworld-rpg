// Board doors and windows of the schools: framed leaves with sunk panels, twin windows with a post between the leaves.
import { C, quad } from './parts-site.mjs';

const rim = (f, x0, x1, y0, y1, w, z, c) => { for (const [a, b, p, q] of [[x0, x0 + w, y0, y1], [x1 - w, x1, y0, y1], [x0 + w, x1 - w, y0, y0 + w], [x0 + w, x1 - w, y1 - w, y1]]) quad(f, a, b, p, q, z, c); };

/** Leaves made of a frame with cols by rows sunk panels, as [x0, x1] by [y0, y1] on the wall plane, inside a timber frame. */
export function panelLeaves(f, x0, x1, y0, y1, { n = 2, cols = 2, rows = 3, wood = C.timber, leaf = '#8a5f3f', z = 0.03, frame = 0.12 } = {}) {
  const w = (x1 - x0) / n;
  if (frame) { f.box(x0 - frame, x1 + frame, y1, y1 + frame, 0, z + 0.07, wood, { skip: 'n' }); f.box(x0 - frame, x1 + frame, y0 - frame, y0, 0, z + 0.09, wood, { skip: 'n', low: 0.7 }); for (const [a, b] of [[x0 - frame, x0], [x1, x1 + frame]]) f.box(a, b, y0, y1, 0, z + 0.06, wood, { skip: 'nbt' }); }
  for (let i = 0; i < n; i++) {
    const a = x0 + w * i + 0.01, b = a + w - 0.02, c = f.v(leaf, 0.06), e = 0.08, pw = (b - a - e) / cols, ph = (y1 - y0 - e) / rows;
    quad(f, a, b, y0, y1, z, c);
    for (let j = 0; j < cols; j++) for (let m = 0; m < rows; m++) { const u = a + e + pw * j, v = y0 + e + ph * m; quad(f, u, u + pw - e, v, v + ph - e, z + 0.005, f.v(leaf, 0.08).map(q => q * 0.72)); }
  }
}

/** Bay of plaster with a board window or door in it. at: middle of the leaves as a share of the bay, w: their width, sill and head: heights over y0. rail: heights of the wall timbers. */
export function boardBay(f, x0, x1, y0, y1, { fill = C.plaster, wood = C.timber, leaf, w = 1.5, at = 0.5, sill = 0.5, head = 2, n = 2, cols = 1, rows = 1, post = false, rail = [], over = fill, frame } = {}) {
  const c = f.v(fill, 0.03), m = x0 + (x1 - x0) * at; quad(f, x0, x1, y0, y0 + head, 0, c); quad(f, x0, x1, y0 + head, y1, 0, f.v(over, 0.03).map(v => v * 0.82));
  for (const y of rail) f.box(x0, x1, y0 + y - 0.07, y0 + y + 0.07, 0, 0.07, wood, { skip: 'new' });
  panelLeaves(f, m - w / 2, m + w / 2, y0 + sill, y0 + head, { n, cols, rows, wood, leaf, frame });
  if (post) f.box(m - 0.06, m + 0.06, y0 + sill, y0 + head, 0, 0.12, wood, { skip: 'nbt' });
}

/** Lattice windows or doors propped up on hooks under the eaves: thin leaves that lie level, hinged at y. */
export function liftedLeaves(f, x0, x1, y, z, { len = 1.7, n = 2, wood = C.timber, paper = '#d9cda9', tilt = 0.12 } = {}) {
  const w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const a = x0 + w * i + 0.03, b = a + w - 0.06, Y = d => y + tilt * d, P = (p, q, s, t, o, c) => { const v = [[p, Y(s) + o, z + s], [q, Y(s) + o, z + s], [q, Y(t) + o, z + t], [p, Y(t) + o, z + t]]; f.poly(o < 0 ? v : v.reverse(), c); };
    for (const o of [-0.025, 0.025]) { P(a, b, 0, len, o, o < 0 ? f.v(paper, 0.05).map(v => v * 0.8) : wood); for (const [p, q, s, t] of [[a, a + 0.07, 0, len], [b - 0.07, b, 0, len], [a, b, 0, 0.07], [a, b, len - 0.07, len], [a, b, len * 0.68, len * 0.72]]) if (o < 0) P(p, q, s, t, -0.032, wood); }
    f.poly([[a, Y(len) - 0.025, z + len], [b, Y(len) - 0.025, z + len], [b, Y(len) + 0.025, z + len], [a, Y(len) + 0.025, z + len]], wood);
    f.beam([(a + b) / 2, Y(len * 0.9), z + len * 0.9], [(a + b) / 2, y + 0.55, z + len * 0.9], 0.03, 0.03, '#2c2723', { ends: '' });
  }
}
