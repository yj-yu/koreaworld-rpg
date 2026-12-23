#!/usr/bin/env node
// Western inland South Gyeongsang: Hamyang, Hapcheon, Changnyeong, Sancheong.
// Sources: AKS heritage wiki and Encyclopedia of Korean Culture (Geoyeonjeong, Hambyeongnu, Yi family house, Namsa walls),
// Journal survey of Hamyang pavilions (koreascience JAKO202210242827028), tourism listing points, OSM derived footprints (ODbL).
// Estimated: all heights and bay sizes, colours, rocks, trees, the Geoyeonjeong footbridge, the exact Nongwoljeong spot,
// every storey and finish of the Hapcheon hall above its mapped outline, and the whole Bugok foot bath design and place.
// node scripts/gen-r4-west-inland-details.mjs [id ...]
import { createLeveled, exportLeveled } from './lib/leveled-kit.mjs';
import { geoyeonjeong, nongwoljeong, hambyeongnu } from './lib/r4-west-inland/pavilion.mjs';
import { hapcheonHall } from './lib/r4-west-inland/water-hall.mjs';
import { footBath } from './lib/r4-west-inland/foot-bath.mjs';
import { namsa } from './lib/r4-west-inland/namsa.mjs';

const PLACES = {
  'pavilion-hamyang-geoyeonjeong': [geoyeonjeong, {}],
  'pavilion-hamyang-nongwoljeong': [nongwoljeong, {}],
  'pavilion-hapcheon-hambyeongnu': [hambyeongnu, {}],
  'dam-hapcheon': [hapcheonHall, {}],
  'spa-changnyeong-bugok': [footBath, {}],
  'folk-sancheong-namsa-yedamchon': [namsa, {}],
};

const ids = process.argv.slice(2);
for (const [id, [build, opt]] of Object.entries(PLACES)) {
  if (ids.length && !ids.includes(id)) continue;
  const L = createLeveled({ flat: true, matte: { rough: .82, metal: .02 }, ...opt });
  build(L);
  console.log(JSON.stringify(await exportLeveled(L, id)));
}
