// Gives placed landmarks the floors their models show but the game does not know: people sank to the smooth terrain below a paved yard.
// node scripts/regional-landmarks/floors/add-floors.mjs [--write] <id or path part> ...
// Without --write it only lists what is missing. Afterwards run register-bespoke.mjs. The terrain tiles must be cached (survey.mjs says how).
import fs from 'node:fs';
import path from 'node:path';
import { BESPOKE_DIR } from '../../lib/bespoke-sites.mjs';
import { missingFloors } from './site.mjs';

const ROOT = path.resolve(import.meta.dirname, '../../..'), write = process.argv.includes('--write'), want = process.argv.slice(2).filter(a => a !== '--write');
if (!want.length) { console.error('Name at least one landmark id or part of an id.'); process.exit(2); }

for (const file of fs.readdirSync(BESPOKE_DIR).filter(f => want.some(w => f.includes(w))).sort()) {
  const full = path.join(BESPOKE_DIR, file), entry = JSON.parse(fs.readFileSync(full, 'utf8')), found = await missingFloors(entry, ROOT);
  if (!found.length) continue;
  console.log(`${entry.meta.id}: ${found.length} floors, ${Math.round(found.reduce((s, f) => s + f.area, 0))} m2, heights ${[...new Set(found.map(f => f.h))].join(' ')}`);
  if (!write) continue;
  entry.meta.plat = [...(entry.meta.plat ?? []), ...found.map(({ pts, h }) => ({ pts, h }))];
  fs.writeFileSync(full, JSON.stringify(entry, null, 1) + '\n');
}
