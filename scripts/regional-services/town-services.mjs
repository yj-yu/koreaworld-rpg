// These are rendered town props, not an address register. Use the exact
// placement of the board or yard and verify its town against SGIS offline.
import { readFileSync } from 'node:fs';
import { boundaryTowns } from '../lib/country/town-boundaries.mjs';
import { createPlaces } from '../../public/countryside/town/places.js';

const file = new URL('../../public/data/country/towns.json', import.meta.url);

export function* townServices(rows = JSON.parse(readFileSync(file)).towns, locate = boundaryTowns()) {
  const seen = new Set();
  for (const row of rows) {
    const [, cx, cz, steps] = row;
    if (![cx, cz].every(Number.isSafeInteger) || !Array.isArray(steps) ||
        steps.length % 3 || !steps.every(Number.isSafeInteger)) throw Error('Invalid town service group');
    const district = locate(cx, cz);
    if (!district) continue;
    const [province, , town] = district.split('|');
    if (province === '서울' || !town) continue;
    // The renderer decodes relative offsets and packed roles. Use its reader
    // so an office, clinic or monument never stands in for a missing board.
    const places = createPlaces([row]).near(cx, cz, 600);
    for (const { role, x, z } of places) {
      if (role !== 'notice' && role !== 'rental') continue;
      if (role === 'notice' && !/[읍면]$/.test(town)) continue;
      if (locate(x, z) !== district) continue;
      const key = role + ':' + x + ',' + z;
      if (seen.has(key)) continue;
      seen.add(key);
      const kind = role === 'notice' ? 'board' : 'machinery';
      const name = town + (kind === 'board' ? ' 안내판' : ' 농기계 임대소');
      yield { name, x, z, kind, source: 'townProps' };
    }
  }
}
