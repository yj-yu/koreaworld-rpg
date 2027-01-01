import { boundaryTowns } from '../lib/country/town-boundaries.mjs';
import { standaloneSigns } from './shop-landmarks.mjs';

function ruralSign({ name, category, x, z }, locate) {
  if (!Number.isFinite(x) || !Number.isFinite(z) || typeof name !== 'string') return;
  // The regional renderer hides all shop labels containing 서울. A plain
  // 방앗간 can also be a café or pub, even in the food category.
  if (!/^[가-힣 ]{5,11}$/.test(name)) return;
  const key = name.replaceAll(' ', '');
  if (/서울|카페|커피|주점|포차|참새|식당|호프/.test(key)) return;
  const rounded = { x: Math.round(x), z: Math.round(z) };
  const area = locate(x, z);
  if (!area || area.startsWith('서울|') || !/[읍면]$/.test(area) ||
      locate(rounded.x, rounded.z) !== area) return;
  // Some businesses use a former mill as their café or exhibition name.
  // Accept 정미소 only as a retail sign named for this exact township.
  const town = area.split('|')[2];
  if (!(category === 0 && /^.+떡방앗간$/.test(key)) &&
      !(category === 1 && town && key === town.slice(0, -1) + '정미소')) return;
  return { ...rounded, name, key };
}

export function* mills(candidates, groups, locate = boundaryTowns()) {
  const signs = candidates.map(candidate => ruralSign(candidate, locate)).filter(Boolean);
  yield* standaloneSigns('mill', signs, groups);
}
