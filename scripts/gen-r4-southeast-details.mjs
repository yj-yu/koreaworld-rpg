#!/usr/bin/env node
// Gijang, Songjeong, Miryang, Jinju, Ulsan and Sacheon landmarks with close-up detail.
// Usage: node scripts/gen-r4-southeast-details.mjs [id ...]
// Plans and positions: OpenStreetMap footprints (ODbL) in public/korea where mapped.
// Facts: https://ibiblio.org/lighthouse/krbusn.htm (Daebyeon and Songjeong lights),
// https://www.busan.go.kr/news/storyreport/view?dataNo=66974 (ball of 5 m),
// https://localsegye.co.kr/news/view/1065566083900504 (Daebyeon light raised to 20 m),
// https://encykorea.aks.ac.kr/Article/E0020433 (Miryang school), E0054928 (Jinju school),
// E0026014 (Seonjinri fort), https://knnews.co.kr/news/articleView.php?idxno=1067407
// (Seonjinri gate). Heights, colours, joinery and anything a file header
// does not name as published are estimated.
import { exportLeveled } from './lib/leveled-kit.mjs';

const make = {
  'fport-busan-daebyeon': async () => (await import('./lib/southeast/daebyeon.mjs')).daebyeon(),
  'busan-songjeong-lighthouse': async () => (await import('./lib/southeast/songjeong-light.mjs')).songjeongLight(),
  'hyanggyo-miryang': async () => (await import('./lib/southeast/miryang.mjs')).miryang(),
  'hyanggyo-jinju': async () => (await import('./lib/southeast/jinju.mjs')).jinju(),
  'eco-ulsan-grandpark': async () => (await import('./lib/southeast/ulsan-eco.mjs')).ulsanEco(),
  'fort-sacheon-seonjinri': async () => (await import('./lib/southeast/seonjinri.mjs')).seonjinri(),
};
const ids = process.argv.slice(2);
for (const id of ids.length ? ids : Object.keys(make)) {
  if (!make[id]) throw Error(`unknown id ${id}`);
  console.log(JSON.stringify(await exportLeveled((await make[id]()).L, id)));
}
