// Haeundae landmarks with a close-up level (L.d) and a standard version (L.b).
// Usage: node scripts/gen-haeundae-details.mjs [id ...]
//
// Plans: OpenStreetMap contributors (ODbL). Facts:
//   cinema      https://en.wikipedia.org/wiki/Busan_Cinema_Center  https://www.world-architects.com/en/projects/view/busan-cinema-center
//   bexco       https://m.etnews.com/200109110157  https://www.aisc.org/globalassets/modern-steel/archives/2002/07/2002v07_pusan.pdf
//   lct         https://ko.wikipedia.org/wiki/해운대_엘시티_더샵
//   daritdol    https://www.telltrip.com/domestic-travel/cheongsapo-daritdol-skywalk-u-shape-expansion/  https://www.ktriptips.com/kor/tourspot/2607943
//   lighthouse  https://ibiblio.org/lighthouse/krbusn.htm
// Estimated: facades, colours, lit windows, roof waves and cone of the cinema centre, north part of the BEXCO plan,
// curve and piers of the skywalk, breakwater shape, everything above the outlines of the beach buildings and aquarium.
import { exportLeveled } from './lib/leveled-kit.mjs';
import { cinema } from './lib/haeundae/cinema.mjs';
import { bexco } from './lib/haeundae/bexco.mjs';
import { lct } from './lib/haeundae/lct.mjs';
import { daritdol } from './lib/haeundae/daritdol.mjs';
import { lighthouse } from './lib/haeundae/lighthouse.mjs';
import { beach } from './lib/haeundae/beach.mjs';
import { aquarium } from './lib/haeundae/aquarium.mjs';

const MODELS = { 'busan-cinema-center': cinema, 'civic-busan-bexco': bexco, 'haeundae-lct': lct, 'sky-busan-cheongsapo': daritdol, 'busan-cheongsapo-lighthouse': lighthouse,
  'beach-busan-haeundae': beach, 'aqua-busan-haeundae': aquarium };
const want = process.argv.slice(2);
for (const id of want.length ? want : Object.keys(MODELS)) {
  const { L, coll, ...rest } = MODELS[id]();
  console.log(JSON.stringify(await exportLeveled(L, id)), JSON.stringify({ coll, ...rest }));
}
