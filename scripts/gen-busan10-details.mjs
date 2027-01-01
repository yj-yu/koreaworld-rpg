// Round 10 places of Busan. Ids on the command line build only those.
// Outlines: OpenStreetMap (ODbL) and aerial views. Fronts: photos of the national tourism site, looked at and not stored.
// Sources and estimates of each model stand at the head of its file in scripts/lib/r10-busan10/.
import fs from 'node:fs';
import { exportLeveled } from './lib/leveled-kit.mjs';

const IDS = {
  'busan-yeongdo-bridge': 'yeongdo-bridge',
  'busan-concert-hall': 'concert-hall',
  'busan-modern-history-museum': 'history-museum',
  'busan-modern-history-annex': 'history-annex',
};
// Rebuild the model and its matching walking data together.
const wanted = process.argv.slice(2);
for (const [id, file] of Object.entries(IDS)) {
  if (wanted.length ? !wanted.includes(id) : !fs.existsSync(new URL(`./lib/r10-busan10/${file}.mjs`, import.meta.url))) continue;
  const source = await import(`./lib/r10-busan10/${file}.mjs`);
  const model = source.build();
  console.log(JSON.stringify(await exportLeveled(model, id, { finish: source.finish })));
  source.writeWalk?.(id, model);
}
