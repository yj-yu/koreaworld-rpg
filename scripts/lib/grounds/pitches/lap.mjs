// The running track that a mapped ring stands for: straights, radius of the inner edge, lanes and lap.
//   The ring can be the outer edge, the inner edge or a line between them; which one it is follows from the lap that comes out nearest to 400, 300, 200 or 150 m.
import { LANE, LAPS, STANDARD, lapOf, radiusFor } from '../../../../public/grounds/pitches/sizes.js';

const TINY = 7; // metres: a bend sharper than this is no track

/** rect: { long, wide } of the ring. { straight, radius, lanes, lap (0 if it is no usual one), inner (the ring was the inner edge) } or null */
export function lapFrom({ long, wide }) {
  if (wide < 24 || long < 45 || long > 215 || long / wide < 1.05) return null;
  const straight = long - wide;
  let best = null;
  for (let n = 0; n <= 9; n++) {
    const radius = wide / 2 - n * LANE;
    if (radius < TINY) break;
    const measured = lapOf(straight, radius);
    for (const [lap, usual] of LAPS) {
      const off = Math.abs(measured / lap - 1);
      if (off > .035) continue;
      const cost = off + (n ? .012 * Math.abs(n - usual) : .06);
      if (!best || cost < best.cost) best = { cost, lap, straight, radius, lanes: n || usual, inner: !n };
    }
  }
  if (!best) {
    const lanes = Math.max(2, Math.min(wide > 70 ? 6 : 4, Math.floor((wide / 2 - TINY) / LANE)));
    return { straight, radius: wide / 2 - lanes * LANE, lanes, lap: 0, inner: false };
  }
  const { cost, ...t } = best;
  if (t.lap === STANDARD.lap && Math.abs(t.straight - STANDARD.straight) < 5) return { ...t, straight: STANDARD.straight, radius: STANDARD.radius };
  const exact = radiusFor(t.lap, t.straight);
  return exact > TINY ? { ...t, radius: exact } : t;
}
