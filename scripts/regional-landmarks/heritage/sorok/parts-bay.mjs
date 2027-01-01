// A many sided bay: brick below, a white band as sill, tall dark framed windows round it, and a low roof of narrow tiled fields.
import { fill, pierce } from '../churches-east/parts-walls.mjs';
import { slope } from '../modern-east/parts-roofs.mjs';
import { fit, win } from './parts-fabric.mjs';

const { PI, atan2, cos, hypot, sin } = Math;

/**
 * f: frame of the wall the bay stands on (z 0, looking out). r: half width, depth: how far it comes out, faces: number of sides.
 * brick is a skin of parts-fabric.mjs, roof a COVER, top the height at which the roof meets the wall.
 */
export function bayWindow(f, { r, depth, floor, sill, head, brick, base, band, frame, roof, top, faces = 6, over = .55 }) {
  const P = q => Array.from({ length: faces + 1 }, (_, i) => { const a = PI * (i / faces - 1); return [(r + q) * cos(a), -(depth + q) * sin(a)]; }), A = P(0), B = P(.12), C = P(over), H = head + .4;
  for (let i = 0; i < faces; i++) {
    const [p, q] = [A[i], A[i + 1]], L = hypot(q[0] - p[0], q[1] - p[1]), g = f.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, atan2(-(q[1] - p[1]), q[0] - p[0])), w = L / 2, W = win(0, sill, L - .16, head - sill, { tw: 0, frame, sillHex: null, glass: '#333c40', warm: '#8f7a52', nv: L > 1.3 ? 2 : 1, nh: 1, d: .08, bar: .09, edge: .09 }), O = [[-w, -4], [w, -4], [w, H], [-w, H]];
    pierce(g, O, [W], base, { t: .1 }); brick(g, [[-w, floor], [w, floor], [w, sill], [-w, sill]], []); g.box(-w, w, -4, floor, 0, .05, '#a59f94', { skip: 'nb' });
    fill(g, [[-w, head], [w, head], [w, H], [-w, H]], .012, frame); fit(g, [W], {}, 0); for (const m of [-1, 1]) g.box(m > 0 ? w - .08 : -w, m > 0 ? w : .08 - w, sill, head, 0, .03, frame, { skip: 'nb' });
    // Band and eave turn the corners with their own outline.
    const [s, t] = [B[i], B[i + 1]], quad = (a, b, y0, y1, c) => f.poly([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], c);
    quad(s, t, sill - .26, sill - .02, band); f.poly([[s[0], sill - .02, s[1]], [t[0], sill - .02, t[1]], [q[0], sill - .02, q[1]], [p[0], sill - .02, p[1]]], band);
    const [u, v] = [C[i], C[i + 1]]; quad(u, v, H - .12, H + .12, frame); f.poly([[p[0], H - .12, p[1]], [q[0], H - .12, q[1]], [v[0], H - .12, v[1]], [u[0], H - .12, u[1]]], '#6b4a44');
    slope(f, [u[0], H + .12, u[1]], [v[0], H + .12, v[1]], [0, top, -.4], [0, top, -.4], { ...roof, rows: 3 }); f.beam([0, top + .05, -.4], [v[0], H + .18, v[1]], .16, .14, roof.ridge, { ends: 'q', under: false });
  }
}
