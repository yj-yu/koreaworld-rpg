// Daegu landmarks, round 6. Usage: node scripts/gen-r6-daegu-details.mjs [id ...]
// Sources: map footprints (OpenStreetMap, ODbL) for plans and bearings;
// daegu-modern-history-museum: https://encykorea.aks.ac.kr/Article/E0067432
//   (two storeys, concrete, granite and tile, porches south and west, leaf panels). Heights and bays estimated.
// daegu-switzer-house, daegu-chamness-house: https://encykorea.aks.ac.kr/Article/E0028623 and E0028624,
//   https://www.ktriptips.com/kor/tourspot/1613870, https://www.ktriptips.com/eng/tourspot/2418692. Heights, window places estimated.
// daegu-gyeongsang-gamyeong: https://encykorea.aks.ac.kr/Article/E0028982 (6 by 4 bays). Heights, doors, painting estimated.
// daegu-donghwasa-buddha: height 33 m from https://www.telltrip.com/domestic-travel/daegu-palgongsan-donghwasa-temple-buddha/;
//   base and pagodas from the map. Carving, tiers and pagoda heights estimated.
// daegu-old-jeil-church: https://www.yeongnam.com/web/view.php?key=20151010.010040745350001 (tower, spire, windows). Wall heights estimated.
// gyeongsan-gatbawi: https://www.ktriptips.com/kor/tourspot/126019. Figure size, rocks and terrace estimated.
import { exportLeveled } from './lib/leveled-kit.mjs';

const MODELS = {
  'daegu-modern-history-museum': 'museum',
  'daegu-switzer-house': 'switzer',
  'daegu-gyeongsang-gamyeong': 'gamyeong',
  'daegu-donghwasa-buddha': 'buddha-site',
  'daegu-chamness-house': 'chamness',
  'daegu-old-jeil-church': 'church',
  'gyeongsan-gatbawi': 'gatbawi',
};
// The old town centre holds many models in one view, so these draw in one call.
const ONE_DRAW = new Set(['daegu-gyeongsang-gamyeong', 'daegu-old-jeil-church', 'daegu-switzer-house', 'daegu-chamness-house']);
const want = process.argv.slice(2);
for (const id of want.length ? want : Object.keys(MODELS)) {
  const { build } = await import(`./lib/r6-daegu/${MODELS[id]}.mjs`);
  const levels = build();
  if (ONE_DRAW.has(id)) levels.b.flat = 'all';
  console.log(JSON.stringify(await exportLeveled(levels, id)));
}
