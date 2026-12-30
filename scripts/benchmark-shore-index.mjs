// node --expose-gc scripts/benchmark-shore-index.mjs
// Compare the wall exclusion lookup on the same game paths. Includes the
// previous tile-local copy/filter and a candidate check, excludes terrain,
// network and drawing. Heap deltas are retained JS after GC, not device RSS.
import { readFileSync } from 'node:fs';
import { make } from '../public/props/promenades.js';
import { indexShore, blocksWall, SLIPS } from '../public/props/sea-walls.js';
import { BEACH_KEEP } from '../public/props/beach-keep.js';
import { MAINLAND_KEEP } from '../public/props/mainland-beach-keep.js';

const read = name => JSON.parse(readFileSync('public/' + name + '.json'));
const paths = make({}).linesOf(read('props/promenades'), read('traffic-ext/bike-paths'),
  read('props/seafronts'), read('props/hill-walks'), read('props/river-walks'));
const points = [...BEACH_KEEP, ...MAINLAND_KEEP];

function baseline() {
  const avoid = [...points];
  for (const { P } of paths) {
    for (let i = 1; i < P.length; i++) {
      const [x, z] = P[i - 1], [u, v] = P[i];
      const n = Math.max(1, Math.ceil(Math.hypot(u - x, v - z) / 4));
      for (let j = 0; j <= n; j++) avoid.push([x + (u - x) * j / n, z + (v - z) * j / n]);
    }
  }
  return (tx, tz, x, z) => {
    const x0 = tx * 500, z0 = tz * 500;
    const near = [...avoid, ...SLIPS].filter(([a, b]) =>
      a > x0 - 30 && a < x0 + 530 && b > z0 - 30 && b < z0 + 530);
    return near.some(([a, b, r = 8]) => Math.hypot(a - x, b - z) < r);
  };
}

function indexed() {
  const get = indexShore([...points, ...SLIPS], paths);
  return (tx, tz, x, z) => blocksWall(get(tx, tz), x, z);
}

const probes = paths.flatMap(({ P }) => {
  const [x, z] = P[0];
  const a = Math.floor(x / 500), b = Math.floor(z / 500);
  return [[a, b, x, z], [a + 1, b, x + 500, z]];
});
function heap() {
  global.gc();
  return process.memoryUsage().heapUsed;
}
function measure(build) {
  const size = heap();
  const start = performance.now();
  const query = build();
  const setupMs = performance.now() - start;
  const retained = heap() - size;
  let matches = 0;
  const samples = [];
  for (let run = 0; run < 12; run++) {
    const t = performance.now();
    let count = 0;
    for (const p of probes) if (query(...p)) count++;
    if (run >= 2) samples.push((performance.now() - t) / probes.length);
    matches = count;
  }
  samples.sort((a, b) => a - b);
  return { setupMs, retained, medianMsPerTile: samples[5], matches };
}

if (!global.gc) throw Error('Use node --expose-gc');
baseline();
indexed();
console.log({ node: process.version, tiles: probes.length, baseline: measure(baseline), indexed: measure(indexed) });
