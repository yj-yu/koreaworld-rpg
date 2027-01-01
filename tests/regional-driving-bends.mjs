// node tests/regional-driving-bends.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { buildRoadGraph } from '../src/traffic/road-graph.js';
import { noderizeWays, regionalWays } from '../public/traffic-ext/regional.js';

const main = [3, 7, 80, 102, 100, 102, 120, 102];
const tip = [4, 4, 100, 72, 100, 101];
const side = (road = main, branch = tip, dir = [0, 0], locked) =>
  noderizeWays([road, branch], dir, locked)[0][1];
assert.deepEqual(side(), [4, 4, 100, 72, 100, 102]);
assert.deepEqual(tip, [4, 4, 100, 72, 100, 101], 'callers retain their original road');
assert.deepEqual(side(main, [4, 4, 100, 101, 100, 72]), [4, 4, 100, 102, 100, 72]);
for (const dir of [[0, '1'], ['1', 0]]) assert.deepEqual(side(main, tip, dir), tip);
assert.deepEqual(side(main, tip, [0, 0], (x, z) => z === 102), tip, 'locked ramp');
assert.deepEqual(side([2, ...main.slice(1)]), tip, 'arterial');
assert.deepEqual(side([3, 7, 80, 102, 100, 102, 108, 127]), tip, 'sharp bend');
const parallel = [4, 4, 80, 101, 100, 101];
assert.deepEqual(side(main, parallel), parallel);
const seam = [4, 4, 500, 72, 500, 101];
assert.deepEqual(side([3, 7, 480, 102, 500, 102, 520, 102], seam), seam);
const rival = [4, 4, 60, 103, 100, 103, 140, 103];
assert.deepEqual(noderizeWays([main, tip, rival], [0, 0, 0])[0][1], tip, 'ambiguous target');

// Actual two-way roads. The first point in each row was a dangling endpoint
// in a different rounded graph cell from the next point on the through street.
const fixtures = [
  [181949.7, 49662.5, 181950.1, 49662.5], // bridge tip in r_11_3, across the 181950 m cell edge
  [-6346.4, 268467.5, -6345.9, 268467.3], // Gwangju
  [-14881.7, 445087.1, -14882.1, 445086.3], // Jeju
  [-74677.9, 312620.5, -74678.7, 312621.3], // Jeonnam
  [12438.2, 199890.6, 12437.2, 199890.8], // Jeonbuk
  [162712.1, 256345.2, 162714, 256345.3], // Gyeongnam
  [55017.9, 92456.5, 55019.5, 92456.5], // Chungbuk
  [137261.8, -69549.8, 137262.3, -69548.7], // Gangwon
  [105422.7, 161278.2, 105421.1, 161278.1], // Gyeongbuk
];
const base = new URL('../public/', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('chunks/manifest.json', base)));
const fetch = globalThis.fetch;
globalThis.fetch = async url => {
  const file = new URL(url, base);
  if (file.href.startsWith(base.href)) {
    try { return new Response(readFileSync(file)); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  }
  return new Response(null, { status: 404 });
};
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
  await kr.readyP;
  for (const [x, z, u, v] of fixtures) {
    const tx = Math.floor(x / 500), tz = Math.floor(z / 500), ways = [];
    for (let a = tx - 1; a <= tx + 1; a++) for (let b = tz - 1; b <= tz + 1; b++) {
      const chunk = await kr.buildChunk(a, b);
      if (!chunk) continue;
      for (const r of decodeChunk(chunk.raw).roads) if (r.c <= 4) {
        const pts = [];
        for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]);
        ways.push({ c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts });
      }
    }
    const [roads, ow] = regionalWays(ways);
    const { nodes, edges } = buildRoadGraph(roads, null, null, ow, undefined, { arms: 1 });
    const junction = nodes.find(n => Math.hypot(n[0] - u, n[1] - v) < .1);
    assert.equal(junction?.[3].length, 3, 'three exits near ' + x + ',' + z);
    assert.equal(edges.filter(e => e.v === junction[5]).length, 3, 'three entrances');
    assert.ok(!nodes.some(n => Math.hypot(n[0] - x, n[1] - z) < .1), 'no leftover dangling tip');
  }
} finally { globalThis.fetch = fetch; }
console.log('Local driving connections verified on', fixtures.length, 'regional junctions');
