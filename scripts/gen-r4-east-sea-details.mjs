// Six more places on Ulleungdo and the Uljin coast (North Gyeongsang), two levels each.
// Usage: node scripts/gen-r4-east-sea-details.mjs [id ...]
// Sources and estimates are listed at the top of each file in scripts/lib/r4-east-sea/.
// Site plans: OpenStreetMap through the map tiles in public/korea (ODbL).
import { exportLeveled } from './lib/leveled-kit.mjs';

const MODELS = {
  'ferry-ulleung-jeodong': 'jeodong-terminal',
  'obs-ulleung-dokdo': 'dokdo-observatory',
  'rural-ulleung-nari': 'nari-houses',
  'cave-uljin-seongnyugul': 'seongnyugul',
  'spa-uljin-deokgu': 'deokgu-footbath',
  'fport-uljin-jukbyeon': 'jukbyeon-hall',
};
const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(MODELS);
for (const id of ids) {
  if (!MODELS[id]) throw Error(`unknown id ${id}`);
  const L = (await import(`./lib/r4-east-sea/${MODELS[id]}.mjs`)).build();
  console.log(JSON.stringify(await exportLeveled(L, id)));
}
