// The near world as the game builds it, for placement scripts: runs src/chunk-worker.js on one 500 m tile at a time and answers
// questions about the drawn result (building footprints and roof tops, pavement height, tree trunks).
import fs from 'node:fs';
import path from 'node:path';
import './world-static.mjs';
import { chunkTerrainOffsets, ChunkCollider } from '../../src/streamer.js';
import { decodeTerrainOverview } from '../../src/chunk-format.js';
import { WORKER_TABLES } from '../../src/worker-tables.js';

const ROOT = path.resolve(import.meta.dirname, '../..'), DIR = path.join(ROOT, 'public/chunks/');
const tile = n => { const f = DIR + n + '.bin'; if (!fs.existsSync(f)) return null; const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };

export async function nearWorld() {
  const manifest = JSON.parse(fs.readFileSync(DIR + 'manifest.json', 'utf8')), coll = new ChunkCollider(), cache = new Map();
  const url = new URL('../../src/chunk-worker.js', import.meta.url);
  let msg; const scope = { location: { href: url.href }, postMessage: m => { msg = m; } };
  globalThis.self = scope;
  await import(url.href);
  await scope.onmessage({ data: { type: 'init', grid: manifest.grid, tables: WORKER_TABLES, overview: decodeTerrainOverview(tile('terrain_overview')) } });
  const build = async (tx, tz) => {
    const key = tx + ',' + tz; if (cache.has(key)) return cache.get(key);
    const buffer = manifest.chunks[key] && tile(`c_${tx}_${tz}`);
    if (!buffer) { cache.set(key, null); return null; }
    const [demBuf, ...extra] = chunkTerrainOffsets(tx, tz).map(([dx, dz]) => tile(`height_${Math.floor(tx / 2) + dx}_${Math.floor(tz / 2) + dz}`));
    await scope.onmessage({ data: { type: 'build', key, buffer, lod: 'near', demBuf, extraDemBufs: extra.filter(Boolean) } });
    if (msg.type !== 'built') throw new Error(key + ': ' + msg.message);
    coll.setChunk(key, msg.coll); coll.setRoad(key, msg.road);
    const trunks = [];
    for (const [k, M] of [['pine', msg.trees0Mats], ['leaf', msg.trees1Mats]]) if (M) for (let i = 0; i < M.length; i += 16) trunks.push({ k, x: M[i + 12], y: M[i + 13], z: M[i + 14], h: M[i + 5] });
    const c = { coll: msg.coll, trunks, roads: msg.roadSegs }; cache.set(key, c); return c;
  };
  // every tile touching the square of r m around (x, z)
  const around = async (x, z, r = 40) => {
    const out = [];
    for (let i = Math.floor((x - r) / 500); i <= Math.floor((x + r) / 500); i++) for (let j = Math.floor((z - r) / 500); j <= Math.floor((z + r) / 500); j++) { const c = await build(i, j); if (c) out.push(c); }
    return out;
  };
  return { manifest, coll, around };
}
