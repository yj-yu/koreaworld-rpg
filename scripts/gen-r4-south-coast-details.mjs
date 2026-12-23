// Six places on the south coast (Geoje, Namhae, Tongyeong), each with a standard version and close-up detail.
// Sources and estimates are listed at the top of each file in scripts/lib/r4-south-coast/. Footprints and roads: OpenStreetMap (ODbL).
// Usage: node scripts/gen-r4-south-coast-details.mjs [id ...]
import { exportLeveled } from './lib/leveled-kit.mjs';

const BUILD = {
  'beach-geoje-hakdong': ['hakdong', 'hakdong'],
  'ferry-geoje-jangseungpo': ['jangseungpo', 'jangseungpo'],
  'beach-namhae-sangju': ['sangju', 'sangju'],
  'fport-namhae-mijo': ['mijo', 'mijo'],
  'pavilion-namhae-gwaneumpo': ['gwaneumpo', 'gwaneumpo'],
  'memorial-tongyeong-hansan': ['hansan', 'hansan'],
};
const ids = process.argv.slice(2);
for (const id of ids.length ? ids : Object.keys(BUILD)) {
  if (!BUILD[id]) throw Error(`unknown id ${id}`);
  const [file, name] = BUILD[id], make = (await import(`./lib/r4-south-coast/${file}.mjs`))[name];
  console.log(JSON.stringify(await exportLeveled(make(), id)));
}
