// Column heads of government offices (ikgong): carved tongues that leave the wall one above the other, a cross arm with bearing
// blocks, the beam end over them, and the lotus boards that stand on the lintel between two columns.
import { arm, loft, tongue } from '../halls-south/parts-brackets.mjs';

/** One head on the wall frame f at x; d wall plane, y top of the lintel, H height up to the plate. wings 1 or 2, fine: bearing blocks and rounder tongues. */
export function head(f, x, d, y, H, { wings = 2, pal, reach = 0.5, bud = false, fine = true }) {
  f.box(x - 0.2, x + 0.2, y - 0.02, y + 0.14, d - 0.02, d + 0.2, pal.seat, { skip: 'nt', low: 0.6 });
  tongue(f, x, y + 0.06, d + 0.05, reach, 0.16, { w: 0.13, h: 0.24, c: pal.wing, n: fine ? 3 : 2 });
  if (wings > 1) tongue(f, x, y + 0.06 + H * 0.42, d + 0.05, reach + 0.16, -0.14, { w: 0.13, h: 0.24, c: pal.wing2 ?? pal.wing, n: fine ? 3 : 2 });
  arm(f, x, y + H * 0.36, d + 0.08, 0.5, pal.arm, pal.block, { h: 0.16, t: 0.12, blocks: fine && 'front' });
  loft(f, x, [[d, y + H * 0.86, 0.2, 0.26], [d + 0.3, y + H * 0.86, 0.2, 0.24], [d + 0.42, y + H * 0.92, 0.18, 0.12]], pal.beam);
  if (bud) loft(f, x, [[d + reach + 0.05, y + 0.3, 0.05, 0.05], [d + reach + 0.11, y + 0.36, 0.15, 0.14], [d + reach + 0.22, y + 0.44, 0.03, 0.03]], bud, { cap: false });
}

/** Lotus board between two columns: a stem that opens into three lobes, seen from the front and the back. */
export function lotusBoard(f, x, d, y, H, { hex, heart, w = 0.42 }) {
  const P = [[-0.18, 0], [0.18, 0], [0.3, 0.3], [0.62, 0.42], [1, 0.72], [0.72, 1], [-0.72, 1], [-1, 0.72], [-0.62, 0.42], [-0.3, 0.3]].map(([u, v]) => [x + u * w, y + v * H]);
  const c = f.v(hex, 0.05); f.poly(P.map(([u, v]) => [u, v, d + 0.06]), c); f.poly(P.map(([u, v]) => [u, v, d - 0.06]).reverse(), c);
  if (heart) f.poly(Array.from({ length: 8 }, (_, i) => [x + H * 0.2 * Math.cos(i * Math.PI / 4), y + H * (0.68 + 0.2 * Math.sin(i * Math.PI / 4)), d + 0.07]), heart);
}

/**
 * Heads on all columns of the chosen sides of a hall, lotus boards between them, a fan of diagonal tongues at the outer corners.
 * h: result of hall(). between: lotus boards in a bay, corners: [sx, sz] pairs.
 */
export function headRow(k, h, { sides = 'sewn', between = 0, corners = [[1, 1], [1, -1], [-1, 1], [-1, -1]], board, ...o }) {
  const H = h.plate - h.top;
  for (const s of sides) {
    const { f, d, P } = h.S[s];
    P.forEach((x, i) => {
      head(f, x, d, h.top, H, o);
      if (i) for (let j = 1; j <= between; j++) lotusBoard(f, P[i - 1] + (x - P[i - 1]) * j / (between + 1), d, h.top + 0.02, H - 0.04, board);
    });
  }
  for (const [sx, sz] of corners) {
    const f = k.at(sx * h.X, sz * h.Z, Math.atan2(sx, sz));
    for (let i = 0; i < (o.wings ?? 2); i++) tongue(f, 0, h.top + 0.06 + H * 0.42 * i, 0.05, (o.reach ?? 0.5) * 1.5 + 0.16 * i, i ? -0.16 : 0.2, { w: 0.15, h: 0.26, c: o.pal.wing, n: 3 });
    loft(f, 0, [[0, h.top + H * 0.88, 0.24, 0.28], [0.62, h.top + H * 0.94, 0.22, 0.24], [0.8, h.top + H, 0.18, 0.12]], o.pal.beam);
  }
}
