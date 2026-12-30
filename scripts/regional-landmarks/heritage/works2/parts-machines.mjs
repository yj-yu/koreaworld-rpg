// Old pumping machinery kept outdoors: the snail shaped casing of a centrifugal pump with its belt wheel, and a horizontal valve body.
import { hexToLinear } from '../../../lib/heritage-park-kit.mjs';
import { range } from '../works/parts-site.mjs';

const { PI, cos, sin, hypot } = Math, IRON = '#6f6353', RUST = '#7c5a41';
/** Turned body along the z axis of the frame: profile [[radius, z], ...] in the order in which its outside is passed, smooth round. */
export function turned(f, P, hex, n = 16) {
  const c = hexToLinear(hex);
  P.slice(1).forEach(([r1, z1], j) => { const [r0, z0] = P[j], l = hypot(r1 - r0, z1 - z0) || 1, u = (z1 - z0) / l, w = (r0 - r1) / l, t = f.rng() * .12 + .9, h = c.map(v => v * t);
    range(n, i => { const [a, b] = [i, i + 1].map(q => q / n * 2 * PI), p = (r, z, q) => [r * cos(q), r * sin(q), z], N = q => [u * cos(q), u * sin(q), w]; f.poly([p(r0, z0, a), p(r0, z0, b), p(r1, z1, b), p(r1, z1, a)], h, 0, [N(a), N(b), N(b), N(a)]); }); });
}
/** Pump casing of radius R standing on a cut drum, suction flange and spoked belt wheel towards +z. */
export function pump(k, x, z, y, R = .75, turn = 0) {
  const f = k.at(x, z, turn, y + R * 1.42), n = 20, w = R * .28, spiral = a => R * (.92 + .16 * a / (2 * PI));
  for (const [s, hex] of [[1, IRON], [-1, RUST]]) range(n, i => { const [a, b] = [i, i + 1].map(q => q / n * 2 * PI), p = (q, r, d) => [r * cos(q), r * sin(q), s * d], Q = [p(a, R * .4, w * 1.5), p(a, spiral(a) * .82, w), p(b, spiral(b) * .82, w), p(b, R * .4, w * 1.5)], E = [p(a, spiral(a) * .82, w), p(a, spiral(a), 0), p(b, spiral(b), 0), p(b, spiral(b) * .82, w)]; for (const q of [Q, E]) f.poly(s > 0 ? q : q.reverse(), f.v(hex, .08)); });
  range(8, i => { const a = i * PI / 4 + .2, c = [cos(a) * R * .8, sin(a) * R * .8]; f.box(c[0] - .035, c[0] + .035, c[1] - .035, c[1] + .035, w, w + .06, '#4d443a', { skip: 'n' }); });
  turned(f, [[R * .42, w], [R * .42, w + .16], [R * .56, w + .16], [R * .56, w + .5], [R * .5, w + .5], [R * .48, w + .2], [.1, w + .2]], RUST); f.poly(range(12, i => [.13 * cos(i * PI / 6), .13 * sin(i * PI / 6), w + .3]), '#6b3f2c');
  range(5, i => { const a = i * 2 * PI / 5, u = [cos(a), sin(a)], v = [-u[1] * .05, u[0] * .05], q = (r, g) => [u[0] * r + v[0] * g, u[1] * r + v[1] * g, w + .34]; f.poly([q(.1, -1), q(R * .5, -1), q(R * .5, 1), q(.1, 1)], '#5d5346'); });
  k.at(x, z, turn, y).cyl(0, 0, -.4, R * .55, R * .72, R * .72, 16, '#7f7766', { cap: true });
}
/** Valve body lying along the x axis: flanged barrel, filler neck on top, on two sleepers. */
export function barrel(k, x, z, y, turn = 0) {
  const g = k.at(x, z, turn, y); for (const u of [-.4, .4]) g.box(u - .1, u + .1, -.4, .16, -.4, .4, '#6d5c48', { skip: 'b' });
  const f = k.at(x, z, turn, y + .5); turned(f, [[.02, -.72], [.4, -.72], [.4, -.62], [.31, -.6], [.31, .3], [.42, .32], [.42, .4], [.34, .42], [.42, .5], [.42, .58], [.3, .58], [.28, .5], [.02, .5]], IRON); g.cyl(0, -.1, .74, .98, .09, .13, 8, RUST, { cap: true });
}
