import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

// Atlas tuples carry a paint style. A KHS site uses the heritage colour.
// The green village style is for a named village landmark, including a
// protected tree identified by village AND species. It is not a tourist
// activity classification. Search and both source audits use real kinds.
export const ledger = new URL('./county-labels.json', import.meta.url);
const published = fileURLToPath(new URL('../../public/data/atlas-poi', import.meta.url));
export function registry(folder) {
  return resolve(folder) === published ? JSON.parse(readFileSync(ledger, 'utf8')) : {};
}

const style = new Map([['tree','village'],['monument','heritage']]);
const source = new Map([...style].map(([kind, paint]) => [paint,kind]));
const digest = rows => createHash('sha256').update(JSON.stringify(rows)).digest('hex');

// County records are always appended after all ordinary portal rows.
// Keep only a count and checksum offline. Never infer source from a name,
// and never remove an original village or heritage row on a later refresh.
export function encode(key, rows, index) {
  const start = rows.findIndex(row => style.has(row[1]));
  if (start < 0) return rows;
  const extra = rows.slice(start);
  const tail = extra.map(([name,kind,x,z]) => {
    if (!style.has(kind)) throw Error('Interleaved atlas source: ' + key);
    if (kind === 'tree' && !/리 \S/.test(name)) throw Error('Missing village or species: ' + name);
    return [name,style.get(kind),x,z];
  });
  index[key] = [extra.length, digest(extra)];
  return rows.slice(0,start).concat(tail);
}

export function decode(key, rows, index) {
  if (!Object.hasOwn(index,key)) return rows;
  const [count, hash] = index[key];
  if (!Number.isInteger(count) || count < 1 || count > rows.length) throw Error('Invalid atlas count: ' + key);
  const tail = rows.slice(-count).map(([name,paint,x,z]) => [name,source.get(paint),x,z]);
  if (digest(tail) !== hash) throw Error('Unverified county labels: ' + key);
  return rows.slice(0,-count).concat(tail);
}
