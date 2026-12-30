// node tests/regional-bus-first-departure.mjs
// Independently enumerate the actual timetable at every snapped stop.
// No fleet is present. The board must keep its tie order and be skippable.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { setImmediate as settle } from 'node:timers/promises';
import { decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { buildRoadGraph } from '../src/traffic/road-graph.js';
import { regionalWays } from '../public/traffic-ext/regional.js';
import { createBusService, trips } from '../public/traffic-ext/bus-service.js';

const file = path => new URL('../public/' + path, import.meta.url);
const read = path => JSON.parse(fs.readFileSync(file(path)));
const manifest = read('chunks/manifest.json'), { origin } = manifest;
globalThis.fetch = async url => fs.existsSync(file(url))
  ? new Response(fs.readFileSync(file(url))) : new Response(null, { status: 404 });
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;

async function roads(x, z) {
  const ways = [];
  for (let j = Math.floor((z - 1200) / 500); j <= Math.floor((z + 1200) / 500); j++) {
    for (let i = Math.floor((x - 1200) / 500); i <= Math.floor((x + 1200) / 500); i++) {
      const chunk = await kr.buildChunk(i, j);
      if (!chunk?.raw) continue;
      for (const r of decodeChunk(chunk.raw).roads) {
        if (r.c > 4 || r.pts.length < 4) continue;
        const pts = [];
        for (let k = 0; k < r.pts.length; k += 2) pts.push([r.pts[k], r.pts[k + 1]]);
        ways.push({ c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts });
      }
    }
  }
  const [lines, ow] = regionalWays(ways);
  return buildRoadGraph(lines, null, null, ow, undefined, { arms: 1 });
}

const days = [1, 2, 3], hour = 18;
let checked = 0, restored = 0;
for (const [town, lat, lon] of [
  ['Jeongseon', 37.3807, 128.6609], ['Damyang', 35.321, 126.989],
  ['Andong', 36.568, 128.73], ['Gwangju', 35.1505, 126.8615],
  ['Pyeongchang', 37.37, 128.39],
]) {
  const x = (lon - origin.lon) * origin.kx, z = (origin.lat - lat) * origin.kz;
  const graph = await roads(x, z);
  const service = createBusService({ origin, get: async path => read(path) });
  service.load(x, z);
  await settle();
  service.tick({ hour, days, dt: 0, x, z, fleet: [], real: true });
  service.plan(graph, 0, graph.edges.length, x, z, 1500);
  const boards = new Map();
  for (const [k, p] of service.passes.entries()) {
    for (const c of p.calls) {
      if (c.via) continue;
      if (!boards.has(c.e)) boards.set(c.e, []);
      if (p.end && c === p.calls.at(-1)) continue;
      for (const start of trips(p.r, days)) {
        const min = start + c.d / p.v / 60 - hour * 60;
        if (min > 0 && min <= 1440) boards.get(c.e).push({ k, min, coach: p.coach });
      }
    }
  }
  let example;
  for (const [edge, rows] of boards) {
    rows.sort((a, b) => a.min - b.min);
    const normal = rows.filter(r => r.min <= 720);
    const want = normal.length ? normal : rows.filter(r => !r.coach).slice(0, 1);
    for (const limit of [0, 1, 4, 8]) {
      const got = service.due(edge, [], limit).map(d => [d.k, d.min]);
      assert.deepEqual(got, want.slice(0, limit).map(d => [d.k, d.min]), town + ' ' + edge.sn);
    }
    checked++;
    if (!normal.length && want.length) {
      restored++;
      example ??= { edge, ...want[0] };
    }
  }
  assert.ok(example, town + ' should have a long overnight gap');
  service.skip(example.min - 1.5);
  const [next] = service.due(example.edge);
  assert.equal(next.k, example.k);
  assert.ok(Math.abs(next.min - 1.5) < 1e-7, town + ' skip to 90 seconds before the first pickup');
  service.dispose();
}
console.log('Regional bus boards', { checked, restored });
