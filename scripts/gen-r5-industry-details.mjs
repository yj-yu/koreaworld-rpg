#!/usr/bin/env node
// Gumi, Changwon, Ulsan, Pohang, Andong and Geoje landmarks with close-up detail.
// Usage: node scripts/gen-r5-industry-details.mjs [id ...]
// Plans and positions: OpenStreetMap footprints and roads (ODbL) in public/korea.
// Facts: https://www.imaeil.com/page/view/2026052111325455122 (Gumi tower),
// https://www.iusm.co.kr/news/articleView.html?idxno=171695 and
// https://m.joongdo.co.kr/view.php?key=20180619010007071 (Changwon tower).
// Facades, colours, fittings and anything a file header does not name as
// published or mapped are estimated.
import { exportLeveled } from './lib/leveled-kit.mjs';

const make = {
  'tech-gumi-industrial': async () => (await import('./lib/r5-industry/gumi.mjs')).gumi(),
  'tech-changwon-industrial': async () => (await import('./lib/r5-industry/changwon.mjs')).changwon(),
  'tech-ulsan-techno': async () => (await import('./lib/r5-industry/ulsan.mjs')).ulsan(),
  'tech-pohang-technopark': async () => (await import('./lib/r5-industry/pohang.mjs')).pohang(),
  'dam-imha': async () => (await import('./lib/r5-industry/imha.mjs')).imha(),
  'fport-geoje-jisepo': async () => (await import('./lib/r5-industry/jisepo.mjs')).jisepo(),
};
const ids = process.argv.slice(2);
for (const id of ids.length ? ids : Object.keys(make)) {
  if (!make[id]) throw Error(`unknown id ${id}`);
  console.log(JSON.stringify(await exportLeveled((await make[id]()).L, id)));
}
