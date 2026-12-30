// SEMAS mapped signs only. A 민박 label does not establish availability,
// licensing or an entrance. A garage label does not imply repair gameplay.
import { boundaryTowns } from '../lib/country/town-boundaries.mjs';
import { groundAt } from '../lib/korea-landcover.mjs';
import { standaloneSigns } from './shop-landmarks.mjs';

const repair = /(?:카센[터타]|자동차공업사)$/;
const mixed = /서울|식당|카페|횟집|슈퍼|마트|부동산|건설|상회|낚시/;

// Keep the original stream intact for the other providers. Category 5
// includes other lodging and category 4 includes unrelated services.
export function* collectTravelSigns(signs, candidates) {
  for (const sign of signs) {
    const { category, name } = sign;
    if (typeof name === 'string') {
      if (category === 5 && name.endsWith('민박')) candidates.homestay.push(sign);
      if (category === 4 && repair.test(name)) candidates.garage.push(sign);
    }
    yield sign;
  }
}

export function* travelSigns(candidates, groups, locate = boundaryTowns(), terrain = groundAt) {
  for (const kind of ['homestay', 'garage']) {
    const signs = [];
    for (const sign of candidates[kind]) {
      const { name } = sign;
      if (!/^[가-힣0-9 ]{3,11}$/.test(name)) continue;
      const compact = name.replaceAll(' ', '');
      if (mixed.test(compact)) continue;
      const stem = compact.replace(kind === 'garage' ? repair : /민박$/, '');
      if (!stem || stem === compact) continue;
      if (!Number.isFinite(sign.x) || !Number.isFinite(sign.z)) continue;
      const x = Math.round(sign.x), z = Math.round(sign.z);
      const area = locate(x, z);
      if (!area || area.startsWith('서울|') || !/[읍면]$/.test(area) || locate(sign.x, sign.z) !== area) continue;
      if (terrain(x, z).some(c => c === 13 || c === 255)) continue;
      // Fold spelling variants for duplicate detection, preserving the sign
      // itself and keeping separate establishments in different villages.
      const key = compact.replace(/카센타$/, '카센터');
      signs.push({ name, x, z, key });
    }
    yield* standaloneSigns(kind, signs, groups);
  }
}
