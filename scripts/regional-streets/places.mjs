import { DISTRICTS } from '../../public/props-ext/storefronts.js';
// Shopping streets outside Seoul whose walls and shop fronts follow the real street. Files: data/<name>/<area>.json (walls), data/<name>/fronts/<name>-<area>.json (fronts).
import * as jeongja from '../jeongja/areas.mjs';
import * as dongseongno from '../dongseongno/areas.mjs';
import * as seomyeon from '../seomyeon/areas.mjs';
import * as ingye from '../ingye/areas.mjs';
export const PLACES = { ingye, seomyeon, dongseongno };
/** The place a point belongs to and its area there, or null */
export function placeOf(x, z) {
  for (const [name, p] of Object.entries(PLACES)) {
    const area = p.areaOf(x, z);
    if (area) return { name, area };
  }
  return null;
}

// A single rectangular area needs only its runtime box. Keep custom street borders above.
for (const { place, files, box: BOX } of DISTRICTS) {
  if (!place) continue;
  if (files.length !== 1 || !files[0].startsWith(place + '-') || PLACES[place]) throw Error('Invalid storefront district: ' + place);
  const area = files[0].slice(place.length + 1);
  PLACES[place] = { BOX, AREAS: [area], areaOf: (x, z) => inBox(BOX, area, x, z) };
}

function inBox([west, east, north, south], area, x, z) {
  if (x >= west && x <= east && z >= north && z <= south) return area;
  return null;
}

PLACES.jeongja = jeongja;
