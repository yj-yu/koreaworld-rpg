// node scripts/regional-services/audit-tow-garages.mjs
// One 3x3 streamed road window per district. Synthetic pickup probes on
// actual directed edges; this is not a forecast of incident frequency.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as flush } from 'node:timers/promises';
import { decodeChunk } from '../../src/chunk-format.js';
import { createKoreaStreamer } from '../../src/korea-stream.js';
import { buildRoadGraph } from '../../src/traffic/road-graph.js';
import { regionalWays } from '../../public/traffic-ext/regional.js';
import { loadCarFree } from '../../public/traffic-ext/car-free.js';
import { decodeGarages, garageRequest, reachableGarage } from '../../public/jobs/tow-garage.js';
import { sites } from './tow-garages.mjs';

const base = new URL('../../public/', import.meta.url);
const bytes = readFileSync(new URL('jobs/tow-garages.bin', base));
const data = decodeGarages(Uint8Array.from(bytes).buffer);
const manifest = JSON.parse(readFileSync(new URL('chunks/manifest.json', base)));
const carFree = await loadCarFree();
async function windowGraph(kr, x, z) {
  const tx = Math.floor(x / 500), tz = Math.floor(z / 500), ways = [];
  for (let a = tx - 1; a <= tx + 1; a++) for (let b = tz - 1; b <= tz + 1; b++) {
    const chunk = await kr.buildChunk(a, b);
    if (!chunk) continue;
    for (const r of decodeChunk(chunk.raw).roads) if (r.c <= 4) {
      const pts = [];
      for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]);
      ways.push({ c: r.c, w: r.w, f: r.flags, o: +(!!(r.flags & 2) && !(r.flags & 128)), bridge: !!(r.flags & 1), pts });
    }
  }
  const [roads, ow] = regionalWays(ways);
  const graph = buildRoadGraph(roads, null, null, ow, undefined, { arms: 1 });
  for (const e of graph.edges) {
    e.kr = 1;
    e.cf = carFree.edgeCarFree(e.pts, e.c);
    if (roads[e.ri]?.ys) e.ys = roads[e.ri].ys;
  }
  return graph;
}

// Centre of a straight segment with room for the disabled car and
// a truck attached at its nose. Match stalled() intersection margins.
function pickup(e) {
  if (e.ys || e.cf || e.dead || e.ring || e.L < 43) return;
  for (let i = 2; i < e.pts.length; i += 2) {
    const dx = e.pts[i] - e.pts[i - 2], dz = e.pts[i + 1] - e.pts[i - 1];
    const length = Math.hypot(dx, dz);
    const s = e.cumLen[i / 2] - length / 2;
    if (length < 16 || s < 18 || e.L - s < 25) continue;
    const t = .5 + 6 / length;
    return { x: e.pts[i - 2] + dx * t, z: e.pts[i - 1] + dz * t, yaw: Math.atan2(dx, dz) };
  }
}

const districts = new Map(), elapsed = [], hits = new Set();
for (const p of sites()) if (!districts.has(p.area)) districts.set(p.area, p);
const original = globalThis.fetch;
globalThis.fetch = async url => {
  const file = new URL(url, base);
  if (file.href.startsWith(base.href)) {
    try { return new Response(readFileSync(file)); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  }
  return new Response(null, { status: 404 });
};
let reached = 0, restricted = 0, maxChecks = 0;
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
  await kr.readyP;
  for (const { area, x, z } of districts.values()) {
    const graph = await windowGraph(kr, x, z);
    let checks;
    const banned = (a, b) => {
      checks++;
      return graph.tb?.has(a.id * 1048576 + (b.ly?.of || b).id);
    };
    for (const e of graph.edges) {
      const r = pickup(e);
      if (!r) continue;
      const d = Math.hypot(r.x - x, r.z - z);
      if (d < 300 || d > 750) continue;
      if (e.laneRoutes) restricted++;
      checks = 0;
      const before = performance.now();
      const p = reachableGarage(data, graph, e, r, banned);
      elapsed.push(performance.now() - before);
      maxChecks = Math.max(maxChecks, checks);
      if (!p) continue;
      assert.ok(p.d > 250 && p.d < 3500);
      reached++;
      if (hits.has(area)) continue;
      const request = garageRequest(e);
      await flush();
      assert.deepEqual(request.take({ traffic: { graph } }, r, banned), p);
      hits.add(area);
    }
  }
} finally { globalThis.fetch = original; }
elapsed.sort((a, b) => a - b);
const quantile = q => elapsed[Math.floor(q * (elapsed.length - 1))]?.toFixed(3);
console.log({ districts: districts.size, samples: elapsed.length, restricted, reached, successfulWindows: hits.size,
  maxChecks, medianMs: quantile(.5), p95Ms: quantile(.95), maxMs: quantile(1) });
assert.ok(hits.size > 80, 'check regional road decoding and pickup handoff');
