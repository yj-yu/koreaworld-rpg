import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fillGaps } from './gaps.mjs';

// Offline only. The regional service compiler already selects named KHS
// sites and one KFS tree per village and species, using the end-2025 age
// register. Reuse its verified public labels, never ages or tree geometry.
// See data/heritage/README.md and scripts/regional-services/heritage-trees.mjs.
const root = new URL('../../public/', import.meta.url);
function page(hash) {
  if (!/^[0-9a-f]{20}$/.test(hash)) throw Error('Invalid regional page id');
  const text = readFileSync(new URL('korea/regional-pages/' + hash + '.json', root), 'utf8').replaceAll('\r\n', '\n');
  if (createHash('sha256').update(text).digest('hex').slice(0, 20) !== hash) throw Error('Stale regional page ' + hash);
  return JSON.parse(text);
}

export function countySites(index, areas, kind, load) {
  const source = { tree: 'kfs', monument: 'khs' }[kind];
  if (!source || index.sources[kind] !== source) throw Error('Unexpected heritage source');
  const rows = [];
  for (const [,,,,hash] of index.nearby[kind]) {
    for (const [name, x, z, type, id] of load(hash)) {
      if (type !== kind || typeof name !== 'string' || !Number.isSafeInteger(x) || !Number.isSafeInteger(z))
        throw Error('Invalid heritage row');
      if (!index.areas[id]?.endsWith('군')) continue;
      const district = areas.at(x, z);
      if (!district || areas.names[district] !== index.areas[id]) throw Error('District mismatch: ' + name);
      if (!name.trim() || name.length > 26 || /[<>&\p{Cc}]/u.test(name)) continue;
      rows.push([name, kind, x, z]);
    }
  }
  return rows;
}

export function fillHeritageGaps(sheets, names, areas) {
  const index = JSON.parse(readFileSync(new URL('app-ext/regional-index.json', root), 'utf8'));
  const groups = ['monument', 'tree'].map(kind => [countySites(index, areas, kind, page), 750, true]);
  return fillGaps(sheets, names, groups);
}
