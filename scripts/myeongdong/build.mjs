// Real walls of the buildings of Myeongdong: data/myeongdong/myeongdong.json -> public/data/building-colors.json
//   node scripts/myeongdong/build.mjs           writes the entries, leaves every other entry as it is
//   node scripts/myeongdong/build.mjs --check   fails when the registry is behind the file
// Fields of an entry: scripts/snu-station/README.md. How to work: README.md
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { merged } from '../snu-station/build.mjs';
export const registry = () => merged('myeongdong', ['myeongdong'], 'data/myeongdong/');
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const file = new URL('../../public/data/building-colors.json', import.meta.url), { text, n } = registry(), same = text === fs.readFileSync(file, 'utf8');
  JSON.parse(text);
  if (!same && process.argv.includes('--check')) { console.error('building-colors.json is behind data/myeongdong: run node scripts/myeongdong/build.mjs'); process.exit(1); }
  if (!same) fs.writeFileSync(file, text);
  console.log('myeongdong:', n, 'buildings', same ? '(unchanged)' : '(written)');
}
