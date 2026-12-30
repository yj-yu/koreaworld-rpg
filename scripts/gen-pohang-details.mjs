// Landmarks around Pohang, Yeongdeok and Uljin (North Gyeongsang coast), two levels each.
// Usage: node scripts/gen-pohang-details.mjs [id ...]
// Sources and estimates are listed at the top of each file in scripts/lib/pohang/.
// Site plans: OpenStreetMap through the map tiles in public/korea (ODbL).
import { exportLeveled } from './lib/leveled-kit.mjs';

const MODELS = {
  'pohang-space-walk': 'space-walk',
  'yeongdeok-changpomal-lighthouse': 'changpomal',
  'pohang-guryongpo-lighthouse': 'lighthouses',
  'uljin-jukbyeon-lighthouse': 'lighthouses',
  'sky-pohang-igari-anchor': 'skywalks',
  'sky-yeongdeok-samsa-walk': 'skywalks',
  'sky-uljin-deunggisan': 'skywalks',
  'station-ktx-pohang': 'station',
  'pohang-jukdo-market': 'market',
  'beach-pohang-yeongildae': 'sea-pavilion',
  'civic-pohang-city-hall': 'city-hall',
  'terminal-pohang': 'bus-terminal',
};
const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(MODELS);
for (const id of ids) {
  if (!MODELS[id]) throw Error(`unknown id ${id}`);
  const L = (await import(`./lib/pohang/${MODELS[id]}.mjs`)).build(id);
  const stats = await exportLeveled(L, id, { finish: L.finish });
  L.register?.(stats);
  console.log(JSON.stringify(stats), L.note || '');
  if (L.coll && process.env.COLL) console.log(JSON.stringify(L.coll.map(c => c.map(v => typeof v === 'number' ? +v.toFixed(1) : v))));
}
