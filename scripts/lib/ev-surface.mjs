// Mirror the five ground samples that createFuelStations requires on
// arrival. Each corner may belong to a different kilometre tile.
import { readFileSync, existsSync } from 'node:fs';
import { createKoreaStreamer } from '../../src/korea-stream.js';
import { decodeSurfaceTile, sampleTri } from '../../src/streamer.js';
import { fineHeight } from '../../src/chunk-format.js';
import { NEW_SLOPE, EV_HALF } from '../../public/traffic-ext/fuel-stations.js';

const root = new URL('../../public/', import.meta.url);

export async function withEvSurface(run) {
  const manifest = JSON.parse(readFileSync(new URL('chunks/manifest.json', root)));
  const original = globalThis.fetch;
  const missing = new Set();
  globalThis.fetch = async input => {
    const file = new URL(input, root);
    if (!file.href.startsWith(root.href)) return new Response(null, { status: 404 });
    if (!existsSync(file)) {
      missing.add(file.pathname);
      return new Response(null, { status: 404 });
    }
    return new Response(readFileSync(file));
  };
  try {
    const kr = createKoreaStreamer({
      scene: null, manifest, assetUrl: path => path, seoulOv: null, seoulTilesByNum: new Map()
    });
    await kr.readyP;
    const result = await run(async (x, z, angle, kind) => {
      const yaw = Math.fround(angle * Math.PI / 128);
      const fx = Math.sin(yaw), fz = Math.cos(yaw);
      const [hl, hd] = EV_HALF[kind & 1 ? 3 : 2];
      const heights = [];
      let tile;
      for (const [a, b] of [[0, 0], [hd, hl], [hd, -hl], [-hd, hl], [-hd, -hl]]) {
        const u = Math.fround(x) + fz * a + fx * b;
        const v = Math.fround(z) - fx * a + fz * b;
        const tx = Math.floor(u / 1000), tz = Math.floor(v / 1000);
        if (tile?.tx !== tx || tile.tz !== tz) tile = decodeSurfaceTile(await kr.buildTerrain(tx, tz));
        const { cover, n, x0, z0, cell } = tile;
        const code = cover[Math.round((v - z0) / cell) * n + Math.round((u - x0) / cell)];
        if (code === 3 || code == null) return false;
        heights.push(fineHeight(tile, u, v) ?? sampleTri(tile.heights, n, n, x0, z0, cell, u, v, cover));
      }
      return Math.max(...heights) - Math.min(...heights) <= NEW_SLOPE;
    });
    if (missing.size) throw Error('Missing terrain: ' + [...missing].join(', '));
    return result;
  } finally {
    globalThis.fetch = original;
  }
}
