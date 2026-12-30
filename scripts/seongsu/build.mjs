// Real walls of the buildings round Seongsu Station: data/seongsu/<area>.json -> public/data/building-colors.json
//   node scripts/seongsu/build.mjs           writes the entries of all three areas, leaves every other entry as it is
//   node scripts/seongsu/build.mjs --check   fails when the registry is behind the area files
// Fields of an entry: scripts/snu-station/README.md. Borders: areas.mjs. How to work: README.md
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { merged } from '../snu-station/build.mjs';
import { AREAS } from './areas.mjs';
export const registry = () => merged('seongsu', AREAS, 'data/seongsu/');
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const file = new URL('../../public/data/building-colors.json', import.meta.url), { text, n } = registry(), same = text === fs.readFileSync(file, 'utf8');
  JSON.parse(text);
  if (!same && process.argv.includes('--check')) { console.error('building-colors.json is behind data/seongsu: run node scripts/seongsu/build.mjs'); process.exit(1); }
  if (!same) fs.writeFileSync(file, text);
  console.log('seongsu:', n, 'buildings', same ? '(unchanged)' : '(written)');
}
