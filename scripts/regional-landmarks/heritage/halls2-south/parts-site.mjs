// Start and finish of a site in this group: the kit, the ground round it and the values that every place shares.
import { finishSite } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { groundOf, SOURCE } from '../halls-chungcheong/parts-yard.mjs';

/** k is the kit, G(x, z) the ground relative to the origin, f(y) a frame lifted to a floor level. */
export function open({ lat, lon, ry, seed }) {
  const k = new Kit({ seed });
  return { k, G: groundOf(lat, lon, ry), up: y => k.at(0, 0, 0, y) };
}
/** at: { lat, lon, ry }, code: number of the record, the rest goes to finishSite(). */
export const close = (k, at, { code, notes, ...site }) => finishSite(k.b, { lat: at.lat, lon: at.lon, ry: at.ry, town: false, night: .8, ...site, notes: `Record used: ${SOURCE(code)}, compared by eye with its official photographs. ${notes}` });
