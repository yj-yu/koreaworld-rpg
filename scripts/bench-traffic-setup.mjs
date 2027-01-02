// node scripts/bench-traffic-setup.mjs [trusted local checkout / 신뢰하는 로컬 작업 폴더]
// CPU work between generator yields. Does not include rendering or frame scheduling.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';

const [other, ...extra] = process.argv.slice(2);
if (other === '--help' || extra.length) {
  console.log('npm run shaders\nnode scripts/bench-traffic-setup.mjs [baseline checkout / 비교할 로컬 작업 폴더]');
  process.exitCode = extra.length ? 1 : 0;
} else {
  const here = new URL('../', import.meta.url);
  const roots = other ? [pathToFileURL(resolve(other) + '/'), here] : [here];
  const text = readFileSync(new URL('public/chunks/manifest.json', here), 'utf8');
  const meta = root => readFileSync(new URL('public/data/traffic-meta.json', root));
  if (other) assert.ok(meta(here).equals(meta(roots[0])), 'Run npm run shaders in both checkouts with matching traffic data');
  const runs = [];
  for (const root of roots) {
    const { roadGraphSteps } = await import(new URL('src/traffic/road-graph.js', root));
    runs.push(() => {
      const m = JSON.parse(text);
      const work = roadGraphSteps(m.mapRoads, m.places, m.zones, m.mapOW, m.mapW, m);
      const start = performance.now();
      let peak = 0;
      for (;;) {
        const t = performance.now(), r = work.next(), now = performance.now();
        peak = Math.max(peak, now - t);
        if (r.done) return { graph: r.value, total: now - start, peak };
      }
    });
  }
  check(runs.map(run => run().graph), JSON.parse(text).mapRoads);
  const samples = runs.map(() => ({ total: [], peak: [] }));
  for (let round = 0; round < 10; round++) {
    for (let j = 0; j < runs.length; j++) {
      const i = (round + j) % runs.length;
      const { total, peak } = runs[i]();
      if (round < 2) continue;
      samples[i].total.push(total);
      samples[i].peak.push(peak);
    }
  }
  const median = list => { list.sort((a, b) => a - b); return ((list[3] + list[4]) / 2).toFixed(2); };
  console.log('CPU ms, median of 8, total and longest step / 8회 중앙값(ms), 전체와 최장 구간');
  samples.forEach(({ total, peak }, i) => console.log(other && !i ? 'baseline' : 'current', median(total), median(peak)));
}

function check(graphs, roads) {
  const [a, b] = graphs;
  if (b) {
    assert.equal(b.edges.length, a.edges.length);
    assert.deepEqual(b.lights, a.lights);
    assert.deepEqual(b.busStops, a.busStops);
  }
  let probes = 0, blocked = 0;
  // The centre and both sides just inside and outside the pole clearance.
  for (const p of roads) for (let i = 2; i + 3 < p.length; i += 2) {
    const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], len = Math.hypot(dx, dz);
    if (!len) continue;
    const side = p[1] / 2 + 1.25;
    for (const d of [0, side - .01, side + .01, -side + .01, -side - .01]) {
      const x = p[i] + dx / 2 - d * dz / len, z = p[i + 1] + dz / 2 + d * dx / len;
      const free = a.clearRoad(x, z);
      if (b) assert.equal(b.clearRoad(x, z), free, 'clearRoad at ' + x + ', ' + z);
      probes++;
      if (!free) blocked++;
    }
  }
  assert.ok(blocked > 0 && blocked < probes);
  console.log({ edges: a.edges.length, lights: a.lights.length, stops: a.busStops.length, probes, blocked });
}
