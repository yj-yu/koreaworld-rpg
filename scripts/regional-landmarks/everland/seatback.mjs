// Small things that many moving parts share: a seat with its back, and a bulb.
import { LIT, bar } from './kit.mjs';

export const seatback = (b, x, y, z, hex, q = null, w = .24, high = .78) => { const P = p => (q ? q(p) : p); bar(b, P([x, y - .08, z - .22]), P([x, y + high, z - .34]), w, hex, { r2: .07, caps: true }); bar(b, P([x, y - .1, z - .22]), P([x, y - .1, z + .26]), w, hex, { r2: .07, caps: true }); };
export const lamp = (b, p, r = .1, hex = '#ffd98a') => bar(b, [p[0], p[1] - r, p[2]], [p[0], p[1] + r, p[2]], r, hex, { bucket: LIT, caps: true });
