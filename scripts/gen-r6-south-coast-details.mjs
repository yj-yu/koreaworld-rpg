// Landmarks of the south coast (Tongyeong, Namhae, Geoje, Goseong), each with a standard version and close-up detail.
// Sources and estimates are listed at the top of each file in scripts/lib/r6-south-coast/. Footprints and paths: OpenStreetMap (ODbL).
// Usage: node scripts/gen-r6-south-coast-details.mjs [id ...]
import { exportLeveled } from './lib/leveled-kit.mjs';

const BUILD = {
  'goseong-hakdong-stone-walls': ['hakdong', 'hakdong'],
  'namhae-german-village': ['german-village', 'germanVillage'],
  'namhae-yi-sunsin-film-museum': ['yisunsin-film', 'filmMuseum'],
  'namhae-boriam-bogwangjeon': ['boriam', 'boriam'],
  'tongyeong-jeon-hyucklim-museum': ['tile-museum', 'tileMuseum'],
  'tongyeong-dongporu': ['dongporu', 'dongporu'],
  'tongyeong-chungnyeolsa': ['chungnyeolsa', 'chungnyeolsa'],
  'geoje-windy-hill-windmill': ['windmill', 'windmill'],
};
// Both stand in one view of the old harbour town, so they draw in one call each.
const ONE_DRAW = new Set(['tongyeong-dongporu', 'tongyeong-chungnyeolsa']);
const ids = process.argv.slice(2);
for (const id of ids.length ? ids : Object.keys(BUILD)) {
  if (!BUILD[id]) throw Error(`unknown id ${id}`);
  const [file, name] = BUILD[id], make = (await import(`./lib/r6-south-coast/${file}.mjs`))[name];
  const levels = make();
  if (ONE_DRAW.has(id)) levels.b.flat = 'all';
  console.log(JSON.stringify(await exportLeveled(levels, id)));
}
