// Reuse the fixed outdoor features selected by scripts/heritage-kr.
// Objects in storage and individual protected trees are outside this layer.
import { readFile } from 'node:fs/promises';
import { loadAreas } from './areas.mjs';
import { culture } from './culture.mjs';
import { addUnique } from './attractions.mjs';

const dir = new URL('../../public/data/heritage-kr/', import.meta.url);
const read = async file => JSON.parse(await readFile(new URL(file, dir), 'utf8'));

export function* unpackSites(key, records, index) {
  if (index.v !== 1 || index.tile !== 16000 || !/^-?\d+_-?\d+$/.test(key)) {
    throw Error('Unknown heritage grid');
  }
  const [gx, gz] = key.split('_').map(Number);
  if (!Number.isSafeInteger(gx) || !Number.isSafeInteger(gz)) throw Error('Invalid heritage tile');
  for (const [kind, dx, dz, label, rank] of records) {
    if (![dx, dz].every(n => Number.isFinite(n) && n >= 0 && n <= index.tile) ||
        !Number.isInteger(kind) || !index.kinds[kind] || !Number.isInteger(rank) ||
        !index.classes[rank] || typeof label !== 'string' || !/[가-힣]/.test(label)) {
      throw Error('Invalid heritage record at ' + key);
    }
    const name = label.normalize('NFC').replace(/<([^<>]+)>/g, '($1)')
      .replace(/[\u00b7\u2013\u2014]/g, ' ').replace(/\s+/g, ' ').trim();
    yield {
      name, x: gx * index.tile + dx, z: gz * index.tile + dz,
      kind: 'monument', source: 'khs'
    };
  }
}

export async function* monuments(areas = loadAreas()) {
  const index = await read('index.json');
  const accept = addUnique();
  for await (const place of culture()) accept(place);
  // Retain the registry order even on slow disks. Process only a small
  // group at a time and never request heritage geometry in the client.
  for (let i = 0; i < index.s.length; i += 12) {
    const keys = index.s.slice(i, i + 12);
    if (keys.some(key => !/^-?\d+_-?\d+$/.test(key))) throw Error('Invalid heritage key');
    const tiles = await Promise.all(keys.map(key => read('s_' + key + '.json')));
    for (const [j, key] of keys.entries()) {
      for (const point of unpackSites(key, tiles[j], index)) {
        if (areas.at(Math.round(point.x), Math.round(point.z)) && accept(point)) yield point;
      }
    }
  }
}
