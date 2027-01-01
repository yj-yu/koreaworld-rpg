// What the tests of the rides share: every baked row, and the two site modules with a place for solids of any outline
import { readFileSync } from 'node:fs';
import { TILE, decodeTile, tileName } from '../../public/grounds/format.js';
import { TALL, unpack } from '../../public/grounds/rides/format.js';
import * as skyline from '../../public/grounds/rides/skyline.js';
import * as theme from '../../public/grounds/rides/theme.js';

export const DATA = new URL('../../public/data/grounds/', import.meta.url);

/** [{ site, row, tile }] */
export function readRides() {
  const tiles = JSON.parse(readFileSync(new URL('index.json', DATA))).groups.rides;
  const out = [];
  for (let i = 0; i < tiles.length; i += 2) {
    const name = tileName('rides', tiles[i], tiles[i + 1]);
    for (const row of decodeTile(new Uint8Array(readFileSync(new URL(name, DATA))))) out.push({ row, tile: name, site: unpack(row, tiles[i] * TILE + row[0] / 10, tiles[i + 1] * TILE + row[1] / 10) });
  }
  return out;
}

const withPlace = m => ({ ...m, build: (s, env, out) => m.build(s, env, Object.assign(out, { coll: [] })) });
const [far, near] = [withPlace(skyline), withPlace(theme)];
/** The site module that a kind belongs to */
export const moduleOf = kind => (TALL.has(kind) ? far : near);

/** The same thing at another place of the world */
export function moved(s, x, z) {
  const [dx, dz] = [x - s.x, z - s.z];
  return { ...s, x, z, ...(s.points && { points: s.points.map(p => ({ ...p, x: p.x + dx, z: p.z + dz })) }) };
}

/** Metres from Seoul City Hall */
export const outsideOf = s => Math.hypot(s.x, s.z);
