import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene, Vector3 } from 'three';
import { loadTrafficPack } from '../src/fleet/models.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { createTrafficManager } from '../src/traffic/index.js';
import { seoulStopSurvey } from '../src/traffic/seoul-stops.js';
import { parseTransitPoints, TRANSIT_KIND } from '../src/transit-points.js';
import { stopAnchors } from '../src/props/bus-stop-placement.js';

const read = file => readFileSync('public/' + file);
const meta = JSON.parse(read('data/traffic-meta.json'));
setTrafficMeta(meta);
const file = 'data/seoul-transit-points.bin', bytes = read(file);
const points = parseTransitPoints(bytes);
const { towns } = JSON.parse(read('data/country/towns.json'));
let bus = 0;
for (let i = 0; i < points.count; i++) {
  if (points.kinds[i] !== TRANSIT_KIND.BUS) continue;
  bus++;
  assert.ok(Math.abs(points.xs[i]) < 20000 && Math.abs(points.zs[i]) < 20000, 'leave at least 10 km for loading');
}
assert.ok(bus > 8000);

const gate = Promise.withResolvers();
let requests = 0;
globalThis.fetch = async url => {
  const path = String(url);
  if (path.endsWith(file)) {
    requests++;
    await gate.promise;
    return new Response(bytes);
  }
  for (const f of ['models/traffic-pack.fmb', 'data/seoul-signals.bin']) {
    if (path.endsWith(f)) return new Response(read(f));
  }
  return new Response(null, { status: 404 });
};

const far = towns.filter(([, x, z]) => Math.max(Math.abs(x), Math.abs(z)) > 30000);
assert.ok(far.length > 1500);
const identity = p => p;
let closed = false, fusions = 0;
const api = Promise.resolve({ fuseBusStops() { fusions++; return 12; } });
const unopened = seoulStopSurvey({}, identity, api, () => false);
for (const [, x, z] of far) unopened.approach({ x, z });
assert.equal(requests, 0);

await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'noon' }, hour: 12, weekday: 3, weather: { mode: 'clear' } };
globalThis.dispatchEvent = () => true;
const manifest = JSON.parse(read('chunks/manifest.json'));
const coll = { hasRoad: () => true, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null };
const st = { pos: new Vector3(-40445, 0, 277671), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const manager = createTrafficManager({
  scene: new Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer: null,
});
await manager.readySignals;
manager.update(.016, st.pos);
manager.onTeleport(st.pos.set(189639, 0, 274528), 1);
manager.update(.016, st.pos);
assert.equal(manager.stats().realBusStops, 0);
assert.equal(requests, 0, 'opening in Hampyeong, then visiting Busan, does not read Seoul');

// Entering Seoul by teleport requests the survey before the deferred spawn.
// A second teleport, a frame and an explicit read all join that one request.
manager.onTeleport(st.pos.set(0, 0, 0), 1);
assert.equal(requests, 1);
manager.update(.016, st.pos);
const ready = manager.readyBusStops;
assert.equal(ready, manager.readyBusStops);
manager.onTeleport(st.pos.set(189639, 0, 274528), 1);
const { graph } = manager;
const edgeId = graph.edges.length;
const local = { name: 'regional', edgeId, x: 189639, z: 274528 };
graph.edges.push({ kr: true, stopS: -1 });
graph.busStops.push(local);

const cancelled = seoulStopSurvey({}, identity, api, () => closed);
cancelled.approach({ x: 30000, z: -30000 });
closed = true;
gate.resolve();
assert.equal(await cancelled.load(), 0);
assert.equal(fusions, 0);
const total = await ready;
assert.ok(total > 3000);
assert.ok(graph.busStops.includes(local), 'the Seoul match cannot replace a regional stop added in flight');
assert.equal(manager.stats().realBusStops, total);
assert.equal(stopAnchors(graph).length, total);
const revision = graph.busStopsVersion;
manager.onTeleport(st.pos.set(0, 0, 0), 1);
assert.equal(await manager.readyBusStops, total);
assert.equal(graph.busStopsVersion, revision);
assert.equal(requests, 1);

for (const pos of [{ x: -30000, z: 0 }, { x: 0, z: 0 }, undefined]) {
  const survey = seoulStopSurvey({}, identity, api, () => false);
  survey.approach(pos);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(survey.count, 12, 'enter by road, spawn in Seoul or lack an initial location');
}
assert.equal(await unopened.load(), 12, 'an explicit request works outside Seoul');
assert.equal(fusions, 4);
assert.equal(requests, 1, 'distinct graphs reuse the decoded survey');
manager.dispose();
console.log('Seoul survey deferred at', far.length, 'town anchors, restored', total, 'survey stops');
