// Reuse the fixed outdoor features selected by scripts/heritage-kr.
import { modelledSites } from './modelled-sites.mjs';
import { unpackTrees } from './heritage-trees.mjs';
import { readFile } from 'node:fs/promises';
import { loadAreas } from './areas.mjs';
import { culture } from './culture.mjs';
import { addUnique } from './attractions.mjs';

const dir = new URL('../../public/data/heritage-kr/', import.meta.url);
const read = async file => JSON.parse(await readFile(new URL(file, dir), 'utf8'));

function* unpack(key, records, index, trees, areas) {
  if (index.v !== 1 || index.tile !== 16000 || !/^-?\d+_-?\d+$/.test(key)) {
    throw Error('Unknown heritage grid');
  }
  const [gx, gz] = key.split('_').map(Number);
  if (!Number.isSafeInteger(gx) || !Number.isSafeInteger(gz)) throw Error('Invalid heritage tile');
  for (const record of records) {
    const [kind, dx, dz, label, rank] = record;
    if (![dx, dz].every(n => Number.isFinite(n) && n >= 0 && n <= index.tile) ||
        !Number.isInteger(kind) || !(trees ? index.forms : index.kinds)[kind]) {
      throw Error('Invalid heritage geometry at ' + key);
    }
    const x = gx * index.tile + dx, z = gz * index.tile + dz;
    if (trees) {
      yield* unpackTrees(record, x, z, index, areas);
      continue;
    }
    if (!Number.isInteger(rank) ||
        !index.classes[rank] || typeof label !== 'string' || !/[가-힣]/.test(label)) {
      throw Error('Invalid heritage record at ' + key);
    }
    const name = label.normalize('NFC').replace(/<([^<>]+)>/g, '($1)')
      .replace(/[\u00b7\u2013\u2014]/g, ' ').replace(/\s+/g, ' ').trim();
    yield {
      name, x, z,
      kind: 'monument', source: 'khs'
    };
  }
}

export function unpackSites(key, records, index) {
  return unpack(key, records, index, false);
}

export async function* monuments(areas = loadAreas()) {
  const index = await read('index.json');
  const accept = addUnique();
  for await (const place of culture()) accept(place);
  // Retain the registry order even on slow disks. Process only a small
  // group at a time and never request heritage geometry in the client.
  // Keep a single representative per village and species. Within an age
  // tie the stable tile order prevails. Never average unrelated coordinates.
  const villages = new Map();
  for (const prefix of ['s', 't']) {
    for (let i = 0; i < index[prefix].length; i += 12) {
      const keys = index[prefix].slice(i, i + 12);
      if (keys.some(key => !/^-?\d+_-?\d+$/.test(key))) throw Error('Invalid heritage key');
      const tiles = await Promise.all(keys.map(key => read(prefix + '_' + key + '.json')));
      for (const [j, key] of keys.entries()) {
        for (const point of unpack(key, tiles[j], index, prefix === 't', areas)) {
          if (point.kind === 'tree') {
            const id = point.area + ':' + point.name;
            const previous = villages.get(id);
            if (!previous || previous.age < point.age) villages.set(id, point);
          } else if (areas.at(Math.round(point.x), Math.round(point.z)) && accept(point)) yield point;
        }
      }
    }
  }
  for (const point of villages.values()) if (accept(point)) yield point;
  // Keep the existing marker when a model and a tile describe the same place.
  for (const point of modelledSites()) {
    if (areas.at(Math.round(point.x), Math.round(point.z)) && accept(point)) yield point;
  }
}
