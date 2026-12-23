// Shared parts of the two harbour lights: gallery with rails, lantern, tetrapods.
import { lathe, ribbon, tube, GLASS, GLOW } from '../leveled-kit.mjs';
const { cos, sin, PI } = Math, T = PI * 2;
export const circle = (r, y, n) => Array.from({ length: n + 1 }, (_, i) => [r * cos(i / n * T), y, r * sin(i / n * T)]);

/** Round gallery deck at y with brackets below and a rail of posts and bars. */
export function gallery({ b, d }, y, r, neck, hex, rail) {
  lathe(b, 0, 0, [[neck, y - .9], [neck + (r - neck) * .55, y - .3], [r, y], [r, y + .22], [0, y + .24]], hex, { sides: 20 });
  for (const h of [.42, .76, 1.12]) ribbon(h > 1 ? b : d, circle(r - .1, y + .22 + h, 20), h > 1 ? .09 : .045, rail);
  for (let i = 0; i < 20; i++) { const a = i / 20 * T, p = [(r - .1) * cos(a), y + .22, (r - .1) * sin(a)]; ribbon(i % 2 ? d : b, [p, [p[0], p[1] + 1.12, p[2]]], .07, rail, { across: [-sin(a), 0, cos(a)] }); }
}
/** Lantern standing on y: wall, glass, lamp, cap, mast. */
export function lantern({ b, d }, y, r, hex, glow, frame) {
  lathe(b, 0, 0, [[r, y], [r, y + .75]], hex, { sides: 16 });
  lathe(b, 0, 0, [[r - .04, y + .75], [r - .04, y + 1.95]], 0x7fa0a8, { sides: 16, bucket: GLASS });
  lathe(b, 0, 0, [[r + .01, y + 1.1], [r + .01, y + 1.55]], glow, { sides: 16, bucket: GLOW });
  for (let i = 0; i < 8; i++) { const a = i / 8 * T, q = [(r + .03) * cos(a), y + .75, (r + .03) * sin(a)]; ribbon(b, [q, [q[0], y + 1.95, q[2]]], .08, frame, { across: [-sin(a), 0, cos(a)] }); }
  lathe(b, 0, 0, [[r, y + 1.95], [r + .22, y + 1.95], [r + .22, y + 2.08], [r * .72, y + 2.42], [r * .2, y + 2.62], [r * .2, y + 2.85], [0, y + 2.92]], hex, { sides: 16 });
  tube(b, [[0, y + 2.85, 0], [0, y + 4.1, 0]], .03, 0x8f9496, { sides: 4 }); for (const k of [0, 1]) ribbon(d, [[k ? 0 : -.35, y + 3.7, k ? -.35 : 0], [k ? 0 : .35, y + 3.7, k ? .35 : 0]], .05, 0x8f9496);
  return y + 4.1;
}
/** One tetrapod: four stubs from a middle, turned by yaw and tilt. */
export function tetrapod(b, c, yaw, tilt, size, hex) {
  for (const v of [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]]) {
    const [x, q, z] = v.map(k => k / Math.sqrt(3)), y1 = q * cos(tilt) - z * sin(tilt), z1 = q * sin(tilt) + z * cos(tilt), u = [x * cos(yaw) + z1 * sin(yaw), y1, -x * sin(yaw) + z1 * cos(yaw)];
    const side = Math.abs(u[1]) > .9 ? [1, 0, 0] : (l => [u[2] / l, 0, -u[0] / l])(Math.hypot(u[0], u[2])), up = [u[1] * side[2], u[2] * side[0] - u[0] * side[2], -u[1] * side[0]];
    const e = (s, r) => Array.from({ length: 5 }, (_, i) => c.map((k, m) => k + (u[m] * s + (side[m] * cos(i * T / 5) + up[m] * sin(i * T / 5)) * r) * size));
    const lo = e(0, .42), hi = e(1.3, .27);
    for (let i = 0; i < 5; i++) { const j = (i + 1) % 5; b.pushQuad(0, lo[i], lo[j], hi[j], hi[i], hex, side.map((k, m) => k * cos((i + .5) * T / 5) + up[m] * sin((i + .5) * T / 5))); }
    for (let i = 1; i < 4; i++) b.pushTri(0, hi[0], hi[i], hi[i + 1], hex, u);
  }
}
