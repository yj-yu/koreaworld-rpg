// Real walls of the buildings round Konkuk Univ. Station: data/konkuk/<area>.json -> public/data/building-colors.json
//   node scripts/konkuk/build.mjs           writes the entries of all three areas, leaves every other entry as it is
//   node scripts/konkuk/build.mjs --check   fails when the registry is behind the area files
// Fields of an entry: scripts/snu-station/README.md. Borders: areas.mjs. How to work: README.md
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { merged } from '../snu-station/build.mjs';
import { AREAS } from './areas.mjs';
export const registry = () => merged('konkuk', AREAS, 'data/konkuk/');
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const file = new URL('../../public/data/building-colors.json', import.meta.url), { text, n } = registry(), same = text === fs.readFileSync(file, 'utf8');
  JSON.parse(text);
  if (!same && process.argv.includes('--check')) { console.error('building-colors.json is behind data/konkuk: run node scripts/konkuk/build.mjs'); process.exit(1); }
  if (!same) fs.writeFileSync(file, text);
  console.log('konkuk:', n, 'buildings', same ? '(unchanged)' : '(written)');
}
