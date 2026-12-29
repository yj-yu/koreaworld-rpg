// Shopping streets outside Seoul whose walls and shop fronts follow the real street. Files: data/<name>/<area>.json (walls), data/<name>/fronts/<name>-<area>.json (fronts).
import * as dongseongno from '../dongseongno/areas.mjs';
import * as seomyeon from '../seomyeon/areas.mjs';
import * as cheonghak from '../cheonghak/areas.mjs';
export const PLACES = { seomyeon, dongseongno, cheonghak };
/** The place a point belongs to and its area there, or null */
export function placeOf(x, z) {
  for (const [name, p] of Object.entries(PLACES)) { const area = p.areaOf(x, z); if (area) return { name, area }; }
  return null;
}
