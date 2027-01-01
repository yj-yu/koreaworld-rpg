// School yard furniture: the vaulted covered walk between buildings, benches and bracketed lamps.
import { addBox, addStrut, shade } from '../../../lib/honam-kit.mjs';

const { PI, cos, hypot, round, sin } = Math;

// Vaulted translucent roof on pairs of steel posts along a straight line [x0, z0] to [x1, z1], w wide, springing at h.
export function coveredWalk(b, [x0, z0], [x1, z1], { w = 2.6, h = 2.5, rise = .55, hex = 0x6d8a9b, post = 0xb9b7ae, step = 5.2, seg = 3, floor = 0x5f7f86 } = {}) {
  const L = hypot(x1 - x0, z1 - z0), n = Math.max(1, round(L / step)), dx = (x1 - x0) / L, dz = (z1 - z0) / L;
  const P = (l, s, y) => [x0 + dx * l - dz * s, y, z0 + dz * l + dx * s], arc = i => { const a = PI * i / seg; return [-cos(a) * w / 2, h + sin(a) * rise]; };
  for (let k = 0; k < seg; k++) {
    const [s, y] = arc(k), [t, v] = arc(k + 1), q = [P(0, s, y), P(0, t, v), P(L, t, v), P(L, s, y)];
    b.pushQuad(1, ...q, shade(hex, .9 + k * .06)); b.pushQuad(0, ...q.map(p => [p[0], p[1] - .03, p[2]]).reverse(), shade(hex, .7));
  }
  for (let i = 0; i <= n; i++) {
    const l = Math.min(L - .1, Math.max(.1, L * i / n));
    for (let k = 0; k < seg; k++) addStrut(b, P(l, ...arc(k)), P(l, ...arc(k + 1)), .035, post);
    for (const s of [-1, 1]) addStrut(b, P(l, s * w / 2, -.8), P(l, s * w / 2, h), .05, post);
  }
  for (const s of [-1, 1]) addStrut(b, P(0, s * w / 2, h), P(L, s * w / 2, h), .05, post);
  b.pushQuad(0, P(0, w / 2, .03), P(L, w / 2, .03), P(L, -w / 2, .03), P(0, -w / 2, .03), floor);
}

export function bench(b, x, z, hex = 0x9a5a35) {
  addBox(b, x - .9, x + .9, .42, .48, z - .22, z + .22, hex, 0, { bottom: true }); addBox(b, x - .9, x + .9, .6, .95, z - .3, z - .25, hex, 0, { bottom: true });
  for (const s of [-.7, .7]) addBox(b, x + s - .04, x + s + .04, -.4, .8, z - .24, z + .16, 0x4a4b4a);
}
