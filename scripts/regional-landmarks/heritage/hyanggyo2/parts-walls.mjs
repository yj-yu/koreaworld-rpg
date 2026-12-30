// Lower walls that stand before the timber frame: a skin of brick or of rubble in light mortar on the sides and the back of a hall.
import { floor } from '../academies/parts-site.mjs';
import { stoneFace } from '../halls-south/parts-yard.mjs';
import { quad } from './parts-site.mjs';

/**
 * h: result of a hall, y: foot, high: height of the skin. kind: 'brick' (courses with staggered joints) or 'rubble'. from, to: share of a side that is covered, given for e and w from the front to the back.
 */
export function apron(h, { sides = 'new', y, high = 1.4, t = 0.16, kind = 'brick', hex = '#cbb894', joint = '#a08f72', from = 0, to = 1, size = 0.55 }) {
  for (const s of sides) {
    const { f, d, half } = h.S[s], L = 2 * half, [a, b] = s === 'e' ? [-half + from * L, -half + to * L] : s === 'w' ? [half - to * L, half - from * L] : [-half, half], z = d + t, g = f.at(0, 0);
    if (kind === 'rubble') stoneFace(g, a, b, y, y + high, z, { size, row: 0.32, hex, joint, deep: -y + 0.3, amt: 0.26 });
    else {
      quad(g, a, b, y - 0.2, y + high, z, [hex, hex, hex, hex].map(c => f.v(c, 0.03)));
      const n = Math.round(high / 0.34), m = Math.max(2, Math.round((b - a) / 1.3));
      for (let i = 1; i < n; i++) quad(g, a, b, y + high * i / n - 0.012, y + high * i / n + 0.012, z + 0.006, joint);
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const u = a + (b - a) * (j + (i % 2 ? 0.25 : 0.75)) / m; quad(g, u - 0.012, u + 0.012, y + high * i / n, y + high * (i + 1) / n, z + 0.006, joint); }
    }
    floor(g, a, b, d, z, y + high, hex);
    for (const [u, r] of [[a, -1], [b, 1]]) quad(g.at(u, 0, r * Math.PI / 2), r > 0 ? -z : d, r > 0 ? -d : z, y - 0.2, y + high, 0, f.v(joint, 0.05));
  }
}
