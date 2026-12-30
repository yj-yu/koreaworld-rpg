// Offline subset of the southern streamer. Use the same DEM triangle split,
// 10 m cover rounding, near worker, building prisms and road surfaces as play.
import { existsSync, readFileSync } from 'node:fs';
import { createKoreaStreamer } from '../../src/korea-stream.js';
import { ROOF_PALETTE } from '../../src/chunk-format.js';
import { ChunkCollider, sampleTri, decodeSurfaceTile } from '../../src/streamer.js';
import { WORKER_TABLES } from '../../src/worker-tables.js';

const base = new URL('../../public/', import.meta.url);
export const read = name => JSON.parse(readFileSync(new URL(name, base)));

export async function openWorld() {
  const manifest = read('chunks/manifest.json');
  const original = { fetch: globalThis.fetch, self: globalThis.self };
  globalThis.fetch = async input => {
    const file = new URL(input, base);
    if (!file.href.startsWith(base.href) || !existsSync(file)) return new Response(null, { status: 404 });
    return new Response(readFileSync(file));
  };
  let last;
  globalThis.self = {
    location: { href: 'https://offline.invalid/src/chunk-worker.js' },
    postMessage(message) { last = message; },
  };
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: path => path, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  await import('../../src/chunk-worker.js');
  await self.onmessage({ data: { type: 'init', grid: manifest.grid, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });

  // A bounded origin search plus a 12 m test walk, its A* margin and neighbouring
  // structures. Each area owns only its current terrain and collision chunks.
  async function around(x, z, radius, requiredCover) {
    const collider = new ChunkCollider(), tiles = new Map();
    const tile = (a, b) => tiles.get(Math.floor(a / 1000) + ',' + Math.floor(b / 1000));
    const coverAt = (a, b) => {
      const t = tile(a, b).dem;
      return t.cover[Math.round((b - t.z0) / t.cell) * t.n + Math.round((a - t.x0) / t.cell)];
    };
    async function terrain(tx,tz) {
      const key = tx + ',' + tz;
      if (tiles.has(key)) return;
      const raw = await kr.buildTerrain(tx, tz);
      tiles.set(key, { raw, dem: decodeSurfaceTile(raw) });
    }
    // For shoreline checks the coarse source may flag a dry location.
    // Sample the actual 10 m game surface before building any collision
    // geometry. Reuse the same terrain buffer if the walk needs checking.
    if (requiredCover !== undefined) {
      await terrain(Math.floor(x / 1000), Math.floor(z / 1000));
      if (coverAt(x,z) !== requiredCover) return null;
    }
    const apron = radius + 85;
    for (let u = Math.floor((x - apron) / 500); u <= Math.floor((x + apron) / 500); u++) {
      for (let v = Math.floor((z - apron) / 500); v <= Math.floor((z + apron) / 500); v++) {
        const tx = Math.floor(u / 2), tz = Math.floor(v / 2), key = tx + ',' + tz;
        await terrain(tx,tz);
        const chunk = await kr.buildChunk(u, v);
        if (!chunk) continue;
        const buffer = chunk.raw, demBuf = tiles.get(key).raw;
        last = null;
        await self.onmessage({ data: { type: 'build', lod: 'near', buffer, demBuf, shops: kr.shopFronts.get(buffer) } });
        if (last?.type !== 'built') throw Error('Cannot bake collision chunk ' + u + ',' + v);
        collider.setChunk(u + ',' + v, last.coll);
        collider.setRoad(u + ',' + v, last.road, last.roadSegs);
      }
    }
    function heightAt(a, b) {
      const t = tile(a, b).dem;
      return sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, a, b, t.cover);
    }
    const surface = (a, b, y = Infinity) => Math.max(heightAt(a, b), collider.roadAt(a, b, y + 1.6, y));
    return { streamer: { collider }, heightAt, coverAt, surface };
  }
  return { around, close() { Object.assign(globalThis, original); } };
}
