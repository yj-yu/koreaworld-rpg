// Iron railings with spear heads round a monument, and an upright notice board.
import { lerp, range } from '../works/parts-site.mjs';
import { strut } from '../works/parts-steel.mjs';

const { hypot, max, round } = Math;
/** Railings along [x, z] points; ground(x, z) gives the foot. gaps: numbers of the runs that stay open. */
export function spearFence(k, pts, { ground = () => 0, h = 1.25, post = 2.1, bar = .2, hex = '#222426', gaps = [] } = {}) {
  for (let s = 0; s + 1 < pts.length; s++) {
    if (gaps.includes(s)) continue;
    const [a, b] = [pts[s], pts[s + 1]], L = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(L / post)), P = (t, y) => { const x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t); return [x, ground(x, z) + y, z]; };
    range(n + 1, i => { strut(k, P(i / n, -1.2), P(i / n, h + .08), .1, hex); const [x, y, z] = P(i / n, h + .08); k.cyl(x, z, y, y + .14, .075, .01, 4, hex); });
    range(n, i => {
      for (const y of [.18, h - .22]) strut(k, P(i / n, y), P((i + 1) / n, y), .045, hex);
      const m = max(2, round(L / n / bar)); for (let j = 1; j < m; j++) {
        const t = (i + j / m) / n, [x, y, z] = P(t, .05), u = (b[0] - a[0]) / L * .014, w = (b[1] - a[1]) / L * .014, top = y + h - .13;
        for (const o of [1, -1]) { const q = [[x - u * o, y, z - w * o], [x + u * o, y, z + w * o], [x + u * o, top, z + w * o], [x, top + .13, z], [x - u * o, top, z - w * o]]; k.poly(q, hex); } // flat bar with a point, seen from both sides
      }
    });
  }
}
/** Board on two posts: coloured frame, pale panel with lines of text drawn as bars. */
export function notice(k, x, z, y, { w = 1.1, h = 1.5, foot = .55, hex = '#2f5b46', face = '#d9d7cc', lines = 7 } = {}) {
  for (const s of [-1, 1]) k.box(x + s * w / 2 - .04, x + s * w / 2 + .04, y - 1, y + foot + h + .06, z - .04, z + .04, hex, { skip: 'b' });
  k.box(x - w / 2, x + w / 2, y + foot, y + foot + h, z - .025, z + .025, hex, { skip: '' }); const f = k.at(x, z + .03, 0, y + foot); f.poly([[-w * .42, h * .06, 0], [w * .42, h * .06, 0], [w * .42, h * .8, 0], [-w * .42, h * .8, 0]], face);
  range(lines, i => { const v = h * (.72 - i * .09), e = w * (.36 - (i === lines - 1 ? .25 : .04 * (i % 3))); f.poly([[-w * .36, v, .004], [e, v, .004], [e, v + .03, .004], [-w * .36, v + .03, .004]], '#77776f'); }); f.poly([[-w * .3, h * .86, .004], [w * .3, h * .86, .004], [w * .3, h * .94, .004], [-w * .3, h * .94, .004]], '#eceadf');
}
