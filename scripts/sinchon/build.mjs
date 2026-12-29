// Real walls of the buildings on Yonsei-ro and round Sinchon rotary: data/sinchon/<area>.json -> public/data/building-colors.json
//   node scripts/sinchon/build.mjs           writes the entries of the three lists, leaves every other entry as it is
//   node scripts/sinchon/build.mjs --check   fails when the registry is behind the area files
// Fields of an entry: scripts/snu-station/README.md. What follows a source: README.md
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { merged } from '../snu-station/build.mjs';
export const AREAS = ['yonsei-ro', 'rotary', 'alleys'];
export const registry = () => merged('sinchon', AREAS, 'data/sinchon/');
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const file = new URL('../../public/data/building-colors.json', import.meta.url), { text, n } = registry(), same = text === fs.readFileSync(file, 'utf8');
  JSON.parse(text);
  if (!same && process.argv.includes('--check')) { console.error('building-colors.json is behind data/sinchon: run node scripts/sinchon/build.mjs'); process.exit(1); }
  if (!same) fs.writeFileSync(file, text);
  console.log('sinchon:', n, 'buildings', same ? '(unchanged)' : '(written)');
}
