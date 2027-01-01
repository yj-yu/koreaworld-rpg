// Six park places (Jinju, Daegu, Gyeongju, Namhae, Cheongsong, Sangju), each with a standard version and close-up detail.
// Sources and estimates are listed at the top of each file in scripts/lib/r5-parks/. Footprints and roads: OpenStreetMap (ODbL).
// Usage: node scripts/gen-r5-parks-details.mjs [id ...]
import { exportLeveled } from './lib/leveled-kit.mjs';

const BUILD = {
  'zoo-jinju-jinyangho': ['zoo-jinju', 'zooJinju'],
  'zoo-daegu-gachang': ['glasshouse', 'glasshouse'],
  'gyeongju-carousel': ['carousel', 'carousel'],
  'forest-namhae-pyeonbaek': ['cypress-lodges', 'cypressLodges'],
  'waterfall-cheongsong-yongchu': ['yongchu', 'yongchu'],
  'rural-sangju-gyeongcheonseom': ['river-island', 'riverIsland'],
};
const ids = process.argv.slice(2);
for (const id of ids.length ? ids : Object.keys(BUILD)) {
  if (!BUILD[id]) throw Error(`unknown id ${id}`);
  const [file, name] = BUILD[id], mod = await import(`./lib/r5-parks/${file}.mjs`);
  console.log(JSON.stringify(await (mod.write ? mod.write(id) : exportLeveled(mod[name](), id))));
}
