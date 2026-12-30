// Estimated retail sign positions, from the same September 2026 SEMAS slots
// as community.mjs. No inference about inventory or business hours.
import { boundaryTowns } from '../lib/country/town-boundaries.mjs';
import { groundAt } from '../lib/korea-landcover.mjs';
import { groceryEnding, standaloneSigns } from './shop-landmarks.mjs';

const mixed = /서울|카페|커피|주점|포차|호프|치킨|식당|민박|펜션|주유소|부동산/;

export function* grocers(candidates, groups, locate = boundaryTowns(), terrain = groundAt) {
  const signs = [];
  for (const sign of candidates) {
    const { name, category } = sign;
    if (category !== 1 || typeof name !== 'string' || !/^[가-힣0-9 ]{3,11}$/.test(name)) continue;
    const compact = name.replaceAll(' ', '');
    const match = groceryEnding.exec(compact);
    if (!match || !match.index || mixed.test(compact)) continue;
    if (!Number.isFinite(sign.x) || !Number.isFinite(sign.z)) continue;
    const x = Math.round(sign.x), z = Math.round(sign.z);
    const area = locate(x, z);
    if (!area || area.startsWith('서울|') || !/[읍면]$/.test(area) || locate(sign.x, sign.z) !== area) continue;
    if (terrain(x, z).some(c => c === 13 || c === 255)) continue;
    // Keep the sign as written, but treat spelling variants of the same
    // shop as one destination when adjoining slots repeat it.
    signs.push({ name, x, z, key: compact.slice(0, match.index) + '슈퍼' });
  }
  yield* standaloneSigns('grocer', signs, groups);
}
