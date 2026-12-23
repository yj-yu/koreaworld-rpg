// Landmarks of Ulleungdo, Dokdo and the Uljin coast (North Gyeongsang), two levels each.
// Usage: node scripts/gen-east-sea-details.mjs [id ...]
// Sources and estimates are listed at the top of each file in scripts/lib/east-sea/.
// Site plans: OpenStreetMap through the map tiles in public/korea (ODbL).
import { exportLeveled } from './lib/leveled-kit.mjs';

const MODELS = {
  'ulleung-dokdo-lighthouse': 'dokdo-light',
  'ulleung-dodong-lighthouse': 'dodong-light',
  'ferry-ulleung-dodong': 'dodong-terminal',
  'aqua-uljin-ocean-science': 'ocean-science',
  'pavilion-uljin-mangyangjeong': 'mangyangjeong',
  'pavilion-uljin-wolsongjeong': 'wolsongjeong',
};
const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(MODELS);
for (const id of ids) {
  if (!MODELS[id]) throw Error(`unknown id ${id}`);
  const L = (await import(`./lib/east-sea/${MODELS[id]}.mjs`)).build(id);
  console.log(JSON.stringify(await exportLeveled(L, id)), L.note || '');
}
