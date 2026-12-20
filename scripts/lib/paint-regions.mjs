// Offline SKRR roads outside the Seoul manifest. Use the same pedestrian
// exclusions, junction noding, decimetre quantization and Float32 coordinates
// as createKoreaStreamer.buildChunk without optional online vector tiles.
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { chunkOrigin, decodeChunk, encodeChunk } from '../../src/chunk-format.js';
import { folkLanes, nodeRoads, pedWay } from '../../src/korea-stream.js';
import { heroLandmarkExclusion, SEOUL_HERO_LANDMARKS } from '../../src/districts.js';
import './world-static.mjs';

const read = path => readFileSync(new URL('../../public/' + path, import.meta.url));
const { origin: O, chunks } = JSON.parse(read('chunks/manifest.json'));
const { rTiles } = JSON.parse(read('data/korea-atlas.json'));
const macros = new Map();
for (let i = 0; i < rTiles.length; i += 2) {
  const gx = rTiles[i], gz = rTiles[i + 1];
  macros.set(gx + '_' + gz, [gx, gz]);
}
const pedestrian = pedWay(O);
const folk = SEOUL_HERO_LANDMARKS.filter(l => l.kr).map(l =>
  heroLandmarkExclusion(l, lon => (lon - O.lon) * O.kx, lat => (O.lat - lat) * O.kz));

function load(key) {
  const b = inflateRawSync(read(`korea/r_${key}.bin`));
  if (b.length < 4104 || b.readUInt32LE(0) !== 0x52524b53 || b.readUInt32LE(4100) !== b.length)
    throw Error('Invalid SKRR macro ' + key);
  return b;
}

async function slot(b, tx, tz) {
  if (chunks[tx + ',' + tz]) return null;
  const s = (tz & 31) * 32 + (tx & 31);
  let o = b.readUInt32LE(4 + 4 * s);
  const end = b.readUInt32LE(8 + 4 * s);
  if (o === end) return null;
  const [ox, oz] = chunkOrigin(tx, tz), ways = [];
  const n = b.readUInt16LE(o);
  o += 2;
  for (let i = 0; i < n; i++) {
    const c = b[o], flags = b[o + 1], w = b.readUInt16LE(o + 2) * .1;
    const pts = new Array(b.readUInt16LE(o + 4) * 2);
    o += 6;
    for (let j = 0; j < pts.length; j += 2, o += 4) {
      pts[j] = ox + b.readInt16LE(o) * .1;
      pts[j + 1] = oz + b.readInt16LE(o + 2) * .1;
    }
    ways.push(...pedestrian({ c, flags, w, pts }));
  }
  if (o !== end) throw Error(`Invalid SKRR slot ${tx},${tz}`);
  folkLanes(ways, folk);
  const { roads } = decodeChunk(encodeChunk(tx, tz, [], await nodeRoads(ways)));
  return { tx, tz, roads };
}

// 16 km macros north to south, then west to east. Keep one inflated macro.
export async function* regionalChunks(part=1,parts=1) {
  if(!Number.isSafeInteger(part)||!Number.isSafeInteger(parts)||part<1||part>parts)
    throw Error('Invalid regional partition');
  const order = [...macros.entries()].sort(([, a], [, b]) => a[1] - b[1] || a[0] - b[0]);
  for (let k=part-1;k<order.length;k+=parts) {
    const [key,[gx,gz]]=order[k];
    const b = load(key);
    for (let s = 0; s < 1024; s++) {
      const chunk = await slot(b, gx * 32 + (s & 31), gz * 32 + (s >> 5));
      if (chunk) yield chunk;
    }
  }
}

// Direct lookup for seam checks. Empty slots and Seoul overrides return null.
export async function regionalChunk(tx, tz) {
  const key = (tx >> 5) + '_' + (tz >> 5);
  return macros.has(key) ? slot(load(key), tx, tz) : null;
}
