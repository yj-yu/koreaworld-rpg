// Three stamp stops of the Nakdong bike path and three national park trail entrances (standard + close-up level).
//   node scripts/gen-r5-trails-details.mjs [id ...]
// Sources: OpenStreetMap roads and footprints (ODbL) and the terrain model for place, angle and plan.
// What is estimated is named in each scripts/lib/r5-trails/*.mjs header.
import { exportLeveled } from './lib/leveled-kit.mjs';

export const MODELS = {
  'bike-busan-eulsukdo': 'eulsukdo', 'bike-changnyeong-hamanbo': 'hamanbo', 'bike-sangju-sangpunggyo': 'sangpunggyo',
  'npark-hallyeohaesang-mireuksan': 'mireuksan', 'npark-sobaeksan-huibang': 'huibang', 'npark-jirisan-baekmudong': 'baekmudong',
};
const ids = process.argv.slice(2);
for (const [id, file] of Object.entries(MODELS)) {
  if (ids.length && !ids.includes(id)) continue;
  console.log(JSON.stringify(await exportLeveled((await import(`./lib/r5-trails/${file}.mjs`)).build(), id)));
}
