// Upper rooms: a small storey over the roof of a gate range, and the second eaves that shelter a raised room.
import { deck } from '../houses/parts-floor.mjs';
import { mortarTips } from '../churches-east/parts-hanok.mjs';
import { sash } from '../gwana-west/parts-openings.mjs';
import { tileRoof } from '../houses2/parts-roof.mjs';
import { C, quad } from '../houses2/parts-site.mjs';
import { fretRail } from '../houses2/parts-fretrail.mjs';

/**
 * Storey of one bay over a finished range: posts through its roof, windows on four sides, a narrow walk with a railing, a hipped roof whose corners rise.
 * x: place along the range w, W, D: size, H: height, sink: how far its floor lies below the ridge of the range.
 */
export function upperRoom(s, w, { x, W = 2.7, D = 2.5, H = 1.75, sink = 0.15, over = 1.15, rise = 1.75, white = '#dfe2dd', glass = '#7f979d', rail = true } = {}) {
  const f = w.f.at(x, 0), y = w.ridge - sink, X = W / 2, Z = D / 2, r = 0.12, o = 0.5;
  f.box(-X, X, w.plate, y, -Z * 0.92, Z * 0.92, C.board, { skip: 'tb', low: 0.6 }); deck(f, [-X - o, X + o], [-Z - o, Z + o], y, { t: 0.18, gap: 0.45 });
  if (rail) fretRail(f, [[-X - o + 0.05, -Z - o + 0.05], [-X - o + 0.05, Z + o - 0.05], [X + o - 0.05, Z + o - 0.05], [X + o - 0.05, -Z - o + 0.05], [-X - o + 0.05, -Z - o + 0.05]], y, { gap: 1.35, h: 0.42, c: C.timber });
  for (const a of [-X, X]) for (const b of [-Z, Z]) f.cyl(a, b, w.plate - 0.2, y + H, r, r * 0.95, 6, C.timber, { low: 0.8 });
  for (const [t, half, d] of [[0, X, Z], [1, Z, X], [2, X, Z], [3, Z, X]]) {
    const g = f.at(0, 0, t * Math.PI / 2).at(0, d - 0.04); quad(g, -half, half, y, y + H, 0, white);
    for (let i = 0, n = t === 2 ? 2 : 3; i < n; i++) { const a = -half + r + (2 * half - 2 * r) * i / n, b = -half + r + (2 * half - 2 * r) * (i + 1) / n; sash(g, a, b, y + 0.12, y + H - 0.22, { cols: 1, rows: 2, frame: white, glass, bar: 0.045 }); }
    g.box(-half - 0.2, half + 0.2, y + H - 0.2, y + H + 0.12, -0.1, 0.14, C.timber, { skip: 'n', low: 0.75 });
  }
  const roof = tileRoof(f, { a: -X - over, b: X + over, ends: ['hip', 'hip'], end: over, Z, over, plate: y + H + 0.1, rise, split: 0.5, lift: 0.6, course: 0.5, rear: 0.8, rafters: 0.6 });
  for (const [t, L, d] of [[0, X + over, roof.EZ], [1, roof.EZ, X + over], [3, roof.EZ, X + over]]) mortarTips(f.at(0, 0, t * Math.PI / 2), [-L + 0.15, roof.eave, d + 0.02], [L - 0.15, roof.eave, d + 0.02], { step: 0.5, r: 0.08, bend: u => 0.6 * Math.abs(u) ** 5 });
  return { f, y, roof };
}

/** Lean-to eaves round a raised room of half size X, Z in the frame f: tiles from the wall at y down to y - drop, reach metres out. sides: which of s, e, n, w. props: thin posts under the corners down to that level. */
export function eyebrow(f, { X, Z, y, reach = 1.1, drop = 0.5, sides = 'sew', course = 0.4, props = null }) {
  const has = q => sides.includes(q);
  'senw'.split('').forEach((q, i) => {
    if (!has(q)) return;
    const [half, d] = i % 2 ? [Z, X] : [X, Z], g = f.at(0, 0, i * Math.PI / 2), near = 'senw', l = has(near[(i + 3) % 4]) ? reach : 0.1, r = has(near[(i + 1) % 4]) ? reach : 0.1, n = Math.round((2 * half + l + r) / course);
    const top = u => Math.max(-half, Math.min(half, u)), lift = u => 0.12 * Math.abs(u / (half + reach)) ** 5; // the outer strips close the corner
    for (let j = 0; j < n; j++) {
      const a = -half - l + (2 * half + l + r) * j / n, b = -half - l + (2 * half + l + r) * (j + 1) / n, c = g.v(C.tile, 0.12), h = g.v(C.tileHi, 0.12), A = [a, y - drop + lift(a), d + reach], B = [b, y - drop + lift(b), d + reach];
      g.poly([A, B, [top(b), y, d], [top(a), y, d]], [c, h, h, c]); g.poly([[a, A[1] - 0.13, d + reach], [b, B[1] - 0.13, d + reach], B, A], C.tile); g.poly([[top(a), y - 0.16, d], [top(b), y - 0.16, d], [b, B[1] - 0.13, d + reach], [a, A[1] - 0.13, d + reach]], C.soffit);
    }
    g.beam([-half, y + 0.05, d + 0.05], [half, y + 0.05, d + 0.05], 0.2, 0.18, C.ridge, { ends: 'both', under: false });
    for (let u = -half; u <= half + 0.01; u += 2 * half / Math.max(1, Math.round(2 * half / 0.6))) g.spar([u, y - 0.22, d], [u, y - drop - 0.18, d + reach - 0.12], 0.09, 0.09, C.red, C.greenHi);
    if (has(near[(i + 1) % 4])) g.beam([half, y + 0.08, d], [half + reach, y - drop + 0.2, d + reach], 0.18, 0.16, C.ridge, { ends: 'q', under: false });
  });
  if (props != null) for (const a of [-1, 1]) for (const b of [-1, 1]) { if (!has(b > 0 ? 's' : 'n') || !has(a > 0 ? 'e' : 'w')) continue; const x = a * (X + reach - 0.3), z = b * (Z + reach - 0.3); f.box(x - 0.16, x + 0.16, props - 0.4, props + 0.2, z - 0.16, z + 0.16, C.stoneHi); f.cyl(x, z, props + 0.18, y - drop + 0.02, 0.07, 0.07, 6, C.timber, { low: 0.8 }); }
}
