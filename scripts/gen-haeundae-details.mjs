// Haeundae landmarks with a close-up level (L.d) and a standard version (L.b).
// Usage: node scripts/gen-haeundae-details.mjs [id ...]
// Science museum (Blender 4.3.2 on PATH, including both forecourts):
// node scripts/gen-haeundae-details.mjs busan-national-science-museum
// BEXCO alone (Blender 4.3.2 on PATH, includes the local grade and entrance):
// node scripts/gen-haeundae-details.mjs civic-busan-bexco
//
// Plans: OpenStreetMap contributors (ODbL). Facts:
//   cinema      https://en.wikipedia.org/wiki/Busan_Cinema_Center  https://www.world-architects.com/en/projects/view/busan-cinema-center
//   bexco       https://m.etnews.com/200109110157  https://www.aisc.org/globalassets/modern-steel/archives/2002/07/2002v07_pusan.pdf
//   lct         https://ko.wikipedia.org/wiki/해운대_엘시티_더샵
//   daritdol    https://www.telltrip.com/domestic-travel/cheongsapo-daritdol-skywalk-u-shape-expansion/  https://www.ktriptips.com/kor/tourspot/2607943
//   lighthouse  https://ibiblio.org/lighthouse/krbusn.htm
//   gwangalli   shore and road from the map only; the whole square is a design
//   marina      https://www.khan.co.kr/article/202511241550011/ (shown as before the rebuild that began in November 2025)
//   centum      map outline and height only
//   songjeong   https://www.ktriptips.com/kor/tourspot/126080
//   science     https://junglim.com/busan-science-museum/  https://www.busan.go.kr/news/storyreport/view?dataNo=67858
//   dadaepo     https://news-wa.com/article/travel/tour-korea/2026/11/25/20261125500049
// Estimated: facades, colours, lit windows, roof waves and cone of the cinema centre, north part of the BEXCO plan,
// LCT wing curvature, balcony depth and roof plant, curve and piers of the skywalk, breakwater shape,
// everything above the outlines of the beach buildings and aquarium.
import { exportLeveled } from './lib/leveled-kit.mjs';
import { cinema } from './lib/haeundae/cinema.mjs';
import { registerFiles } from './watermark-assets.mjs';
import { registerBexco } from './lib/haeundae/bexco-ground.mjs';
import { bexco } from './lib/haeundae/bexco.mjs';
import { lct } from './lib/haeundae/lct.mjs';
import { daritdol } from './lib/haeundae/daritdol.mjs';
import { lighthouse } from './lib/haeundae/lighthouse.mjs';
import { beach } from './lib/haeundae/beach.mjs';
import { aquarium } from './lib/haeundae/aquarium.mjs';
import { gwangalli } from './lib/haeundae/gwangalli.mjs';
import { marina } from './lib/haeundae/marina.mjs';
import { centum } from './lib/haeundae/centum.mjs';
import { songjeong } from './lib/haeundae/songjeong.mjs';
import { registerScience } from './lib/haeundae/science-ground.mjs';
import { science } from './lib/haeundae/science.mjs';
import { dadaepo } from './lib/haeundae/dadaepo.mjs';

const MODELS = { 'busan-cinema-center': cinema, 'civic-busan-bexco': bexco, 'haeundae-lct': lct, 'sky-busan-cheongsapo': daritdol, 'busan-cheongsapo-lighthouse': lighthouse,
  'beach-busan-haeundae': beach, 'aqua-busan-haeundae': aquarium,
  'beach-busan-gwangalli': gwangalli, 'marina-busan-suyeongman': marina,
  'tech-busan-centum': centum, 'beach-busan-songjeong': songjeong,
  'busan-national-science-museum': science, 'beach-busan-dadaepo': dadaepo };
const want = process.argv.slice(2);
for (const id of want.length ? want : Object.keys(MODELS)) {
  const { L, coll, finish, ...rest } = MODELS[id]();
  const stats = await exportLeveled(L, id, {finish});
  if (id === 'haeundae-lct') registerFiles(['public/models/heroes/'+id+'.glb']);
  if (id === 'civic-busan-bexco' || id === 'busan-national-science-museum') {
    (id === 'civic-busan-bexco' ? registerBexco : registerScience)({coll,...rest});
    registerFiles(['public/models/heroes/'+id+'.glb']);
    console.log(JSON.stringify(stats));
  } else console.log(JSON.stringify(stats), JSON.stringify({coll,...rest}));
}
