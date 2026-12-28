// Six Daegu places as KO-OP's own procedural models (CC BY-SA 4.0).
// Plans: OpenStreetMap building outlines and lanes (ODbL) read from the national map tiles, true world axes (x east, z south).
// Hospital main building: 1928, two storeys, red brick on granite, central arched porch and square tower with a pyramid roof,
//   dormers, flat arches below and round arches above, granite bands, L plan (https://encykorea.aks.ac.kr/Article/E0067062).
//   Which map outline it is, heights, bay count and the tower size are estimated.
// Culture and Arts Center: exhibition block of joined hexagons, performance roof drawn from a dancer's hood
//   (https://www.jjan.kr/articleAmp/20240805580193). Heights, roof slopes, openings and colours estimated.
// Seobu terminal: historic narrow end and sign, long red roof, sheltered walk to the bays. See the Blender script for references.
// Market, university north gate and district court: map outlines; heights beyond the map, bays, gates and colours estimated.
// Usage: node scripts/gen-daegu-civic-details.mjs [id ...]
import { exportLeveled } from './lib/leveled-kit.mjs';

const MODELS = {
  'daegu-chilseong-market': 'market',
  'hospital-knu-daegu': 'hospital',
  'arts-daegu-culture': 'arts',
  'daegu-knu-main-gate': 'gate',
  'terminal-daegu-seobu': 'terminal',
  'civic-daegu-district-court': 'court',
};
const only = process.argv.slice(2);
for (const [id, file] of Object.entries(MODELS)) {
  if (only.length && !only.includes(id)) continue;
  const { build, writeSeobu } = await import(`./lib/daegu-civic/${file}.mjs`);
  const L = build();
  if (writeSeobu) await writeSeobu(L, id);
  else console.log(JSON.stringify(await exportLeveled(L, id)));
}
