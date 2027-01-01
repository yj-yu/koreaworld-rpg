// Regional search pages use exact Korean names and rounded game metres.
// Confirm the published category and municipality before linking a portal record.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { districtKey } from '../regional-relay/geography.mjs';

export const mapKey = (name,x,z) => JSON.stringify([name,Math.round(x),Math.round(z)]);

export function registeredPoints(root, catalog, category, areaOf = districtKey) {
  const result = new Map();
  for (const box of catalog.nearby[category]) {
    const hash = box.at(-1);
    if (!/^[a-f0-9]{20}$/.test(hash)) throw Error('Bad regional page key');
    const text = readFileSync(resolve(root,'public/korea/regional-pages',hash+'.json'),'utf8')
      .replaceAll('\r\n','\n');
    if (createHash('sha256').update(text).digest('hex').slice(0,20)!==hash) {
      throw Error('Regional page out of date');
    }
    for (const [name,x,z,kind,id] of JSON.parse(text)) {
      if (kind!==category) throw Error('Unexpected place in regional index');
      const city = areaOf(catalog.areas[id] || '');
      if (city) result.set(mapKey(name,x,z),city);
    }
  }
  return result;
}
