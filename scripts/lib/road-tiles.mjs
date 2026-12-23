// Offline Seoul audits use the same structures, neighbouring chunks and
// terrain tile selection as the street renderer. The grader supplies its
// current in-memory heights on each pass, before any files are written.
import { existsSync, readFileSync } from 'node:fs';
import { chunkTerrainOffsets, lowTiles } from '../../src/streamer.js';
import { setHanRiverData } from '../../src/hanriver.js';
import { HAN_RIVER } from './han-river.mjs';
import { nearBuilder } from './near-builder.mjs';

setHanRiverData(HAN_RIVER);
const base = new URL('../../public/', import.meta.url);
function read(name) {
  const path = new URL(name, base);
  if (!existsSync(path)) return null;
  const b = readFileSync(path);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
}
const chunkFile = (x, z) => read('chunks/c_' + x + '_' + z + '.bin');
const terrainFile = (x, z) => read('chunks/height_' + x + '_' + z + '.bin');

export async function roadTiles(manifest, overview, hanBridges, {
  lod = 'near', chunk = chunkFile, terrain = terrainFile,
} = {}) {
  const structs = read('data/road-structures.bin');
  if (!structs) throw Error('Missing road structures');
  const build = await nearBuilder(manifest.grid, overview, {
    hanBridges, structs, sm: new URL('structs/road-structs.js', base).href,
  });
  // Boundary tiles can legitimately fall outside the packaged coverage.
  // A missing listed tile, however, must not turn defects into a clean scan.
  const tiles = new Set(manifest.terrain?.tiles);
  const readChunk = (x, z) => {
    const bytes = chunk(x, z), key = x + ',' + z;
    if (!bytes && manifest.chunks[key]) throw Error('Missing road chunk ' + key);
    return bytes;
  };
  const readTerrain = (x, z) => {
    const bytes = terrain(x, z), key = x + ',' + z;
    if (!bytes && tiles.has(key)) throw Error('Missing terrain tile ' + key);
    return bytes;
  };
  // lowered: lay the riverside paths on the bank as drawn, as the game does.
  return (tx, tz, lowered = true) => {
    const key = tx + ',' + tz, buffer = readChunk(tx, tz);
    if (!buffer) return null;
    const nbBufs = [];
    if (lod === 'near') for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      if (!a && !b) continue;
      const neighbour = readChunk(tx + a, tz + b);
      if (neighbour) nbBufs.push(neighbour);
    }
    const [dem, ...extra] = chunkTerrainOffsets(tx, tz, manifest.chunks[key]?.reach)
      .map(([a, b]) => readTerrain((tx >> 1) + a, (tz >> 1) + b));
    return build(key, buffer, dem, { lod, extraDemBufs: extra.filter(Boolean), nbBufs,
      low: lowered ? lowTiles([dem, ...extra]) : null });
  };
}
