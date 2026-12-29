// Real walls of the buildings of Euljiro 3-ga to 5-ga: data/euljiro/<area>.json -> public/data/building-colors.json
//   node scripts/euljiro/build.mjs           writes the entries of all three areas, leaves every other entry as it is
//   node scripts/euljiro/build.mjs --check   fails when the registry is behind the area files
// Fields of an entry: scripts/snu-station/README.md. How to work: README.md
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { merged } from '../snu-station/build.mjs';
export const AREAS = ['west', 'middle', 'east'];
export const areaOf = x => x < 1250 ? 'west' : x < 1700 ? 'middle' : 'east';
export const registry = () => merged('euljiro', AREAS, 'data/euljiro/');
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const file = new URL('../../public/data/building-colors.json', import.meta.url), { text, n } = registry(), same = text === fs.readFileSync(file, 'utf8');
  JSON.parse(text);
  if (!same && process.argv.includes('--check')) { console.error('building-colors.json is behind data/euljiro: run node scripts/euljiro/build.mjs'); process.exit(1); }
  if (!same) fs.writeFileSync(file, text);
  console.log('euljiro:', n, 'buildings', same ? '(unchanged)' : '(written)');
}
