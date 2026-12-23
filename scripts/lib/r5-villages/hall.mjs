// Raised pavilion room of a men's hall: stone footings, open sides with a railing, corner props, own hipped roof.
import { addBox, addPolyFrustum } from '../leveled-kit.mjs';
import { C, balustrade, tone } from './hanok.mjs';
import { place, wing, board } from './parts.mjs';

/** Frame: z = 0 at the hall's front posts, +z outward. y floor, foot ground under it, stone top of the footings. */
export function pavilionRoom(L, { w = 2.35, u = 2.25, y, foot = -.4, stone = 1.5, X = 4.05, Z = 3.45, zc = -.35, h = 2.6, rise = 2.15, gap = 1.2, sign = true }) {
  const { b } = L, W = tone(C.wood, .94), G = 0xa7a094;
  for (const x of [-w, 0, w]) for (const z of [0, u]) { addPolyFrustum(b, { cx: x, cz: z, y0: foot, y1: stone, r0: .3, r1: .22, sides: 5, hex: G }); addPolyFrustum(b, { cx: x, cz: z, y0: stone, y1: y + h, r0: .16, r1: .15, sides: 4, hex: W, capTop: false }); }
  addBox(b, -w - .4, w + .4, y - .2, y + .02, -1.6, u + .4, W, 0, { bottom: true }); addBox(b, -w + .1, w - .1, foot + 1.1, y - .2, -.9, 0, tone(W, .86));
  addBox(b, -w - .1, w + .1, y + h - .3, y + h, u - .1, u + .1, W, 0, { bottom: true }); for (const x of [-w, w]) addBox(b, x - .1, x + .1, y + h - .3, y + h, -1.6, u, W, 0, { bottom: true });
  balustrade(L, [[-w - .32, y, -.9], [-w - .32, y, u + .32], [w + .32, y, u + .32], [w + .32, y, -1.2]], { h: .52, gap: 2.4 });
  for (const x of [-w, w]) { const p = [x * 1.32, u + .75]; addPolyFrustum(b, { cx: p[0], cz: p[1], y0: foot + .7, y1: foot + 1.4, r0: .22, r1: .16, sides: 5, hex: G }); addPolyFrustum(b, { cx: p[0], cz: p[1], y0: foot + 1.4, y1: y + h + .12, r0: .08, r1: .08, sides: 4, hex: W, capTop: false }); }
  place(L, { z: zc, ry: Math.PI / 2 }, () => wing(L, X, Z, y + h - .1, rise, { kind: 'paljak', nu: 4, wx: X - 1.45, wz: w, g: .5, gap, lift: .42, ridgeLift: .16, rafters: 1.6 }));
  if (sign) board(L, 0, y + h - .5, u + .12, 1.3, .46);
}
