// Cranes of three shipyards and other new places around Ulsan, Geoje and Namhae.
//   node scripts/gen-ulsan10-details.mjs [id ...]
// Sources and estimates stand in each scripts/lib/ulsan10/ file. No reference picture is stored.
import { exportLeveled } from './lib/leveled-kit.mjs';

export const MODELS = {
  'ulsan-shipyard-cranes': 'yards',
  'geoje-okpo-cranes': 'yards',
  'geoje-jangpyeong-cranes-west': 'yards',
  'geoje-jangpyeong-cranes-east': 'yards',
  'ulsan-onggi-museum': 'onggi',
  'ulsan-ganjeolgot-postbox': 'postbox',
};
const ids = process.argv.slice(2);
for (const [id, file] of Object.entries(MODELS)) {
  if (ids.length && !ids.includes(id)) continue;
  const levels = (await import(new URL(`./lib/ulsan10/${file}.mjs`, import.meta.url))).build(id);
  const stats = await exportLeveled(levels, id, { finish: levels.finish });
  levels.register?.();
  console.log(JSON.stringify(stats));
}
