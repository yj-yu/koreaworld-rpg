// Garden walls with a tiled cap: a piece with a slatted window, and a gate piece, for lines drawn with wall() of the Wonju kit.
import { C, quad } from './parts-site.mjs';
import { stoneFace } from '../halls-south/parts-yard.mjs';
import { roof } from '../../gangwon/wonju-hanok.mjs';

/** Tiled cap along local x from a to b, foot of the cap at y. t: thickness of the wall below. */
export function cap(f, a, b, y, { t = 0.5, out = 0.28, rise = 0.32, step = 0.34 } = {}) {
  const n = Math.max(1, Math.round((b - a) / step)), D = t / 2 + out;
  for (const s of [1, -1]) {
    const g = s > 0 ? f : f.at(a + b, 0, Math.PI);
    for (let i = 0; i < n; i++) { const u = a + (b - a) * i / n, v = a + (b - a) * (i + 1) / n, lo = f.v(C.tile, 0.12), hi = f.v(C.tileHi, 0.12); g.poly([[u, y, D], [v, y, D], [v, y + rise, 0], [u, y + rise, 0]], [lo, hi, hi, lo]); }
    quad(g, a, b, y - 0.09, y, D, C.ridge); g.poly([[a, y - 0.09, t / 2], [b, y - 0.09, t / 2], [b, y - 0.09, D], [a, y - 0.09, D]], C.ridge);
  }
  f.beam([a, y + rise + 0.06, 0], [b, y + rise + 0.06, 0], 0.2, 0.2, C.ridge, { ends: 'both', under: false });
}

/** Wall from a to b with an opening of w by h above the sill, filled with thin upright slats, seen from both sides. */
export function slatWall(f, a, b, { y = 0, h = 1.9, t = 0.45, sill = 0.75, high = 0.72, inset = 0.45, body = C.earth, slat = 0.085, wood = C.timber } = {}) {
  const u = a + inset, v = b - inset, y0 = y + sill, y1 = y0 + high, top = y + h - 0.35, stone = { size: 0.5, row: 0.26, hex: C.stone, amt: 0.22, deep: 3 };
  for (const s of [1, -1]) {
    const g = s > 0 ? f : f.at(a + b, 0, Math.PI);
    stoneFace(g, a, b, y - 0.2, y + 0.55, t / 2, stone);
    quad(g, a, b, y + 0.55, y0, t / 2, body); for (const [p, q] of [[a, u], [v, b]]) quad(g, p, q, y0, y1, t / 2, body); quad(g, a, b, y1, top, t / 2, body);
    for (const p of [y0, y1]) g.box(u - 0.08, v + 0.08, p - 0.05, p + 0.05, 0, t / 2 + 0.05, wood, { skip: 'n' }); for (const p of [u, v]) g.box(p - 0.05, p + 0.05, y0, y1, 0, t / 2 + 0.05, wood, { skip: 'ntb' });
  }
  const n = Math.round((v - u) / slat); for (let i = 1; i < n; i++) { const x = u + (v - u) * i / n; f.box(x - 0.015, x + 0.015, y0, y1, -0.02, 0.02, wood, { skip: 'tb', amt: 0.12 }); }
  f.box(u, v, y0 + high * 0.48, y0 + high * 0.54, -0.03, 0.03, wood, { skip: 'ew' });
  cap(f, a, b, top, { t });
}

/**
 * Four post gate standing in a garden wall, passage along z of its frame, sill at y 0. open: angle of the leaves, null for closed ones. cols: distance of the rafters, light: a plain tiled cap for a roof, for gates that are only seen in passing.
 */
export function postGate(k, { w = 1.7, d = 0.9, h = 2.15, rise = 0.72, over = 0.62, end = 0.62, r = 0.11, leaf = C.board, open = null, gable = C.board, low = -0.5, cols = 0.4, light = false } = {}) {
  for (const sx of [1, -1]) for (const sz of [1, -1]) { k.cyl(sx * w / 2, sz * d / 2, low, 0.1, 0.2, 0.17, light ? 4 : 6, C.stoneHi, { cap: true }); k.cyl(sx * w / 2, sz * d / 2, 0.09, h, r, r * 0.95, light ? 5 : 8, C.timber, { low: 0.75 }); }
  for (const s of [1, -1]) { k.beam([-w / 2 - 0.3, h - 0.1, s * d / 2], [w / 2 + 0.3, h - 0.1, s * d / 2], 0.13, 0.22, C.timber, { ends: 'both' }); k.beam([s * w / 2, h - 0.16, -d / 2 - 0.25], [s * w / 2, h - 0.16, d / 2 + 0.25], 0.13, 0.2, C.timber, { ends: 'both' }); }
  k.box(-w / 2, w / 2, -0.4, 0.12, -0.12, 0.12, C.stone); k.beam([-w / 2, h - 0.45, 0], [w / 2, h - 0.45, 0], 0.14, 0.14, C.timber, { ends: '' });
  for (const s of [1, -1]) {
    const f = k.at(s * (w / 2 - 0.06), 0, open == null ? (s > 0 ? Math.PI : 0) : s > 0 ? Math.PI + open : -open), L = w / 2 - 0.08;
    f.box(0, L, 0.13, h - 0.52, -0.03, 0.03, leaf, { skip: 'b', amt: 0.1 }); for (const t of [0.45, h - 0.9]) f.box(0.03, L - 0.03, t - 0.05, t + 0.05, -0.065, 0.065, leaf, { skip: 'b', low: 0.7 });
    for (const e of [0.33, 0.66]) for (const q of [1, -1]) { const p = [[L * e - 0.008, 0.14, q * 0.033], [L * e + 0.008, 0.14, q * 0.033], [L * e + 0.008, h - 0.53, q * 0.033], [L * e - 0.008, h - 0.53, q * 0.033]]; f.poly(q > 0 ? p : p.reverse(), C.timberDark); }
  }
  const X = w / 2 + end;
  if (light) cap(k, -X, X, h - 0.02, { t: d, out: over * 0.8, rise, step: 0.42 }); else roof(k, { EX: X, EZ: d / 2 + over, eave: h + 0.12, rise, kind: 'matbae', lift: 0.14, pitch: X / Math.round(X / 0.3), rows: 2, plate: h - 0.05, wallX: w / 2, wallZ: d / 2, rafters: cols, lod: 1, gable });
}
