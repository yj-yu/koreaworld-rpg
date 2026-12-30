import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { xz } from '../lib/korea-cells.mjs';

const readSource = name => JSON.parse(readFileSync(new URL('../../data/places/' + name + '.json', import.meta.url)));
const key = (name, x, z) => JSON.stringify([name, Math.round(x), Math.round(z)]);

export function classifyParks(group, data) {
  if (data.version !== 1 || data.url !== group.url ||
      data.types.join() !== '어린이공원,근린공원,소공원,문화공원,수변공원,체육공원,역사공원,도시농업공원' ||
      !/^[0-8]+$/.test(data.codes) || data.codes.length !== group.rows.length ||
      data.sha256 !== createHash('sha256').update(JSON.stringify(group.rows)).digest('hex')) {
    throw Error('Refresh the urban park classifications');
  }
  const types = new Map();
  group.rows.forEach(([name, lat, lon], i) => {
    const pin = key(name, ...xz(lon, lat));
    if (types.has(pin)) throw Error('Ambiguous urban park pin');
    types.set(pin, Number(data.codes[i]));
  });
  return types;
}

// A pair of base-nine digits fits in one printable character. The park
// types follow row order, including unnamed categories and repeated rows
// on boundary pages. No additional copy of any name or coordinate.
function pack(rows, types) {
  const digit = row => row ? types.get(key(...row)) ?? 0 : 0;
  let text = '';
  for (let i = 0; i < rows.length; i += 2) {
    text += String.fromCharCode(35 + digit(rows[i]) * 9 + digit(rows[i + 1]));
  }
  return text;
}

export function parkDirectory(walking, read) {
  const types = classifyParks(readSource('portal-leisure').groups.park, readSource('park-types'));
  const [boxes, overrides] = JSON.parse(walking).groups.park;
  const edges = [...new Set(Object.values(overrides).filter(v => typeof v === 'string'))];
  const hashes = [...boxes.map(box => box[4]), ...edges];
  const bytes = [];
  const codes = hashes.map(hash => {
    const content = read(hash);
    bytes.push(Buffer.byteLength(content));
    return pack(JSON.parse(content), types);
  });
  // A boundary override can replace any larger intersection with two
  // original pages. Bound the two largest pages even for impossible pairs.
  const [a, b] = bytes.sort((x, y) => y - x);
  const result = JSON.stringify({ version: 1, radius: 1000, sources: { park: 'dataPortal' },
    groups: { park: [boxes, overrides] }, edges, codes }) + '\n';
  if (Buffer.byteLength(result) > 11264 || a + b + 11264 > 65536) throw Error('Typed park search exceeds 64 KiB');
  return result;
}
