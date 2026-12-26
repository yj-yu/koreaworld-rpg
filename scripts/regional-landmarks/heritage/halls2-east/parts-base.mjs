// Framed stone base of the old kind: ground sill, short posts with slabs between them, a coping whose corners are single angled stones.
import { flat } from '../../../lib/modern-kit.mjs';
import { quad } from '../halls-chungcheong/parts-doors.mjs';

const { max, min, round } = Math;
/** Rectangle x0..x1 by z0..z1 with its floor at y. h: height of the framed part; below it field stones down to `deep`. gap: [from, to] left free for stairs. */
export function framedBase(k, x0, x1, z0, z1, y, { h = 1, slab = 1.25, tone = '#b0a895', floorHex = '#b7a98e', deep = 4, sides = 'sew', gap = null } = {}) {
  const X = (x1 - x0) / 2, Z = (z1 - z0) / 2, c = k.at((x0 + x1) / 2, (z0 + z1) / 2);
  flat(k.b, [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], y - .012, floorHex);
  for (const [s, turn, half, d] of [['s', 0, X, Z], ['e', Math.PI / 2, Z, X], ['w', -Math.PI / 2, Z, X], ['n', Math.PI, X, Z]]) {
    const f = c.at(0, 0, turn), n = max(2, round(2 * half / slab)), w = 2 * half / n;
    quad(f, -half, half, -deep, y - h, d + .04, k.v('#8f8775', .05)); if (!sides.includes(s)) { quad(f, -half, half, y - h, y, d, tone); continue; }
    f.box(-half - .12, half + .12, y - h, y - h + .2, d - .3, d + .14, tone, { skip: 'nb', low: .8 });
    for (let i = 0; i < n; i++) {
      const a = -half + w * i, m = a + w / 2; if (s === 's' && gap && m > gap[0] && m < gap[1]) continue;
      quad(f, a + .1, a + w - .1, y - h + .2, y - .2, d - .05, k.v(tone, .1).map(v => v * .88)); f.box(a - .1, a + .1, y - h + .2, y - .2, d - .06, d + .03, tone, { skip: 'ntb' });
    }
    for (let a = -half; a < half - .05;) { const e = a === -half || half - a < 1.6 ? min(half, a + 1.5) : min(half - 1.4, a + 1.7); f.box(a + (a === -half ? -.09 : .006), e + (e === half ? .09 : -.006), y - .2, y, d - .45, d + .09, k.v(tone, .07), { skip: 'n', low: .8 }); a = e; }
  }
}
