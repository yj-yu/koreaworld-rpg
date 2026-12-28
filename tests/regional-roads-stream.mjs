// Offline integration probe. Only existing local game tiles and route files
// are opened. A road match here measures graph coverage, not survey accuracy.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { buildRoadGraph } from '../src/traffic/index.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { regionalWays } from '../public/traffic-ext/regional.js';
import { matchRoadLeg, sampleRoadLeg } from '../public/app-ext/regional-transit/roads.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const read = name => JSON.parse(fs.readFileSync(path.join('public', name), 'utf8'));
const manifest = read('chunks/manifest.json');
const { origin } = manifest;
setTrafficMeta(read('data/traffic-meta.json'));
globalThis.postMessage = (...args) => globalThis.self?.postMessage(...args);
globalThis.fetch = async url => {
  const name = String(url).replace(/^\.?\//, '');
  const file = path.join('public', name);
  if (name.includes('://') || !fs.existsSync(file)) return { ok: false, status: 404 };
  const data = fs.readFileSync(file);
  return { ok: true, status: 200, json: async () => JSON.parse(data),
    arrayBuffer: async () => data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) };
};

const streamer = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await streamer.readyP;
const { regions } = read('data/regional-transit/index.json');

async function graphAround(x, z) {
  const ways = [];
  const tx = Math.floor(x / CHUNK_SIZE), tz = Math.floor(z / CHUNK_SIZE);
  for (let i = tx - 2; i <= tx + 2; i++) {
    for (let j = tz - 2; j <= tz + 2; j++) {
      const chunk = decodeChunk((await streamer.buildChunk(i, j)).raw);
      for (const { c, w, flags, pts } of chunk.roads) {
        if (c > 4 || pts.length < 4) continue;
        const points = [];
        for (let k = 0; k < pts.length; k += 2) points.push([pts[k], pts[k + 1]]);
        ways.push({ c, w, o: flags & 1, pts: points });
      }
    }
  }
  const [roads, directions] = regionalWays(ways);
  return buildRoadGraph(roads, null, null, directions, undefined, { arms: 1 });
}

async function measure(name, lon, lat) {
  const region = regions.find(r => r.name === name);
  assert.ok(region, 'Missing pack for ' + name);
  const pack = read('data/regional-transit/' + region.id + '.json');
  const x = (lon - origin.lon) * origin.kx, z = (origin.lat - lat) * origin.kz;
  const graph = await graphAround(x, z);
  const local = pack.stops.map(stop => {
    const sx = (stop.lon - origin.lon) * origin.kx;
    const sz = (origin.lat - stop.lat) * origin.kz;
    return Math.hypot(sx - x, sz - z) < 900 ? { x: sx, z: sz } : null;
  });
  const pairs = new Set(), times = [];
  let matched = 0, bends = 0;
  for (const { stops } of pack.routes) {
    for (let j = 1; j < stops.length; j++) {
      const a = stops[j - 1], b = stops[j], key = a + ':' + b;
      if (!local[a] || !local[b] || a === b || pairs.has(key)) continue;
      pairs.add(key);
      const start = performance.now();
      const leg = matchRoadLeg(graph, local[a], local[b]);
      times.push(performance.now() - start);
      if (!leg) continue;
      for (const [stop, t] of [[a, 0], [b, 1]]) {
        const point = sampleRoadLeg(leg, t);
        assert.ok(Math.hypot(point.x - local[stop].x, point.z - local[stop].z) <= 24.01);
      }
      assert.ok(leg.points.length <= 1024 && leg.metres <= 4000);
      matched++;
      if (leg.points.length > 2) bends++;
    }
  }
  times.sort((a, b) => a - b);
  console.log({ name, pairs: pairs.size, matched, bends,
    medianMs: times[Math.floor(times.length / 2)], p95Ms: times[Math.floor(times.length * .95)] });
  assert.ok(bends > 0, 'Expected a road polyline for at least one leg in ' + name);
}

await measure('경주', 129.211, 35.844);
await measure('서산', 126.456, 36.781);
