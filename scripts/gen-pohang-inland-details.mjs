// Landmarks in Pohang and Yeongcheon (North Gyeongsang), two levels each.
// Usage: node scripts/gen-pohang-inland-details.mjs [id ...]
// Sources and estimates are listed at the top of each file in scripts/lib/pohang-inland/.
// Site plans: OpenStreetMap through the map tiles in public/korea (ODbL).
import { exportLeveled } from './lib/leveled-kit.mjs';

const MODELS = {
  'airport-pohang-gyeongju': 'airport',
  'ferry-pohang-coastal': 'ferry',
  'pohang-postech-plaza': 'postech',
  'astro-yeongcheon-bohyunsan': 'observatory',
  'ruin-yeongcheon-geojoam': 'geojoam',
  'memorial-yeongcheon-hogukwon': 'hogukwon',
};
const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(MODELS);
for (const id of ids) {
  if (!MODELS[id]) throw Error(`unknown id ${id}`);
  const m = await import(`./lib/pohang-inland/${MODELS[id]}.mjs`);
  console.log(JSON.stringify(await exportLeveled(m.build(), id)));
}
