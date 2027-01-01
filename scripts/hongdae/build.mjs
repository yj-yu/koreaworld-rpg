// Real walls of Hongdae's buildings: data/hongdae/walls/<area>.json -> public/data/building-colors.json
//   node scripts/hongdae/build.mjs           writes the entries of every area, leaves every other entry as it is
//   node scripts/hongdae/build.mjs --check   fails when the registry is behind the area files
// Fields of an entry: scripts/snu-station/README.md. How the walls were read and what stays an estimate: README.md
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { merged } from '../snu-station/build.mjs';
export const AREAS = ['plaza', 'fashion', 'club', 'campus', 'wausan', 'side', 'yanghwa', 'alleys'];
export const registry = () => merged('hongdae', AREAS, 'data/hongdae/walls/');
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const file = new URL('../../public/data/building-colors.json', import.meta.url), { text, n } = registry(), same = text === fs.readFileSync(file, 'utf8');
  JSON.parse(text);
  if (!same && process.argv.includes('--check')) { console.error('building-colors.json is behind data/hongdae/walls: run node scripts/hongdae/build.mjs'); process.exit(1); }
  if (!same) fs.writeFileSync(file, text);
  console.log('hongdae:', n, 'buildings', same ? '(unchanged)' : '(written)');
}
