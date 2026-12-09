import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { Session } from 'node:inspector/promises';
import { registerHooks } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Scene } from '../src/three-ns.js';

// Compare the four runtime modules against a Git ref with the same fixture and assets.
const ref = process.argv.find(arg => arg.startsWith('--ref='))?.slice(6);
const baseline = new Map();
if (ref) for (const path of ['src/npc/core.js', 'src/npc/index.js', 'src/streamer.js', 'src/traffic/index.js']) {
  const source = execFileSync('git', ['show', `${ref}:${path}`], {
    cwd: new URL('../', import.meta.url), encoding: 'utf8',
  });
  baseline.set(new URL('../' + path, import.meta.url).href, source);
}
registerHooks({
  load(url, context, next) {
    if (url.endsWith('.css') || baseline.has(url)) {
      return { format: 'module', source: baseline.get(url) || '', shortCircuit: true };
    }
    return next(url, context);
  },
});
const { ChunkCollider, setStreamerShaders } = await import('../src/streamer.js');
const { createTrafficManager, loadTrafficPack } = await import('../src/traffic/index.js');
const { mulberry32, stepNeighborGreeting } = await import('../src/npc/core.js');
const element = () => ({
  style: {}, classList: { toggle() {} }, appendChild() {}, querySelector: element, remove() {},
});
globalThis.document = { body: element(), createElement: element, getElementById: () => null };
globalThis.addEventListener = globalThis.removeEventListener = () => {};
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => null, setItem() {} } });

const file = path => readFileSync(new URL('../public/' + path, import.meta.url));
const json = path => JSON.parse(file(path));
const shaders = json('data/streamer-shaders.json');
setStreamerShaders(shaders);
const pack = json('models/citizens/manifest.json');
pack.archetypes = pack.archetypes.slice(0, 1);
const trafficMeta = json('data/traffic-meta.json');
trafficMeta.agentSpec.forEach((spec, i) => { spec[1] = [55, 55, 55, 75, 60][i]; });
globalThis.fetch = async url => {
  const path = String(url).replace(/^\.\//, '');
  if (path === 'models/citizens/manifest.json') return Response.json(pack);
  if (path === 'data/npc/seoul-citizens.json') return Response.json({ citizens: [] });
  if (path === 'data/traffic-meta.json') return Response.json(trafficMeta);
  try { return new Response(file(path)); }
  catch (error) { if (error.code === 'ENOENT') return new Response(null, { status: 404 }); throw error; }
};

const { createNpcManager } = await import('../src/npc/index.js');
const seed = 0x53454f55, rng = mulberry32(seed);
const origin = { lat: 37.5665, lon: 126.978, kx: 88100, kz: 111000 };
const player = { x: 250, y: 0, z: 250 };
const heightAt = (x, z) => x * .0004 + z * .0007;
const collider = new ChunkCollider();
const pos = [], norm = [], detail = [], idx = [];
for (let z = 20; z <= 480; z += 20) for (let x = 0; x < 500; x += 3) {
  for (let row = -4; row < 4; row++) {
    const base = pos.length / 3;
    for (const [px, pz] of [[x, z + row], [x + 3, z + row], [x + 3, z + row + 1], [x, z + row + 1]]) {
      pos.push(px, heightAt(px, pz) + (row === -4 || row === 3 ? .23 : .1), pz);
      norm.push(0, 1, 0);
      detail.push(row === -4 || row === 3 ? 1 : 0);
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}
collider.setRoad('0,0', {
  pos: Float32Array.from(pos), norm: Float32Array.from(norm),
  detail: Float32Array.from(detail), idx: Uint32Array.from(idx),
});
// Inject a fixed roster through the manager's mutable crowd array. The 20 managers
// each respect the production per-archetype draw limit while running all 1,000 updates.
const npcCollider = Object.create(collider);
npcCollider.hasRoad = () => null;
const npcs = [];
const makeAgent = i => {
  const x = 25 + rng() * 450, z = 20 + Math.floor(rng() * 24) * 20 + 3.5;
  const pts = [10, z, 150, z, 350, z, 490, z];
  return {
    npc: { uuid: 'bench-' + i }, arch: pack.archetypes[0].id, ch: { n0: [], n1: [] },
    x, z, gu: 'Seoul', pts, d: 1, vi: x < 150 ? 1 : x < 350 ? 2 : 3, _tv: -1,
    isCrowd: true, spd: 1 + rng() * .65, hs: 1, hs0: i, hM: 1.7, yaw: 0, p: rng(), c: 0x879cac, sw: .23,
  };
};
for (let i = 0; i < 20; i++) {
  const npc = createNpcManager(new Scene(), null, null, { origin }, heightAt, () => 0,
    {}, npcCollider, { pos: player, mode: 'walk' }, { tod: 'noon' });
  await npc.readyPromise;
  for (let j = 0; j < 50; j++) npc.crowd.push(makeAgent(i * 50 + j));
  npcs.push(npc);
}
const greetingAgents = Array.from({ length: 1000 }, (_, i) => makeAgent(i));
const mapRoads = [];
for (let z = -400; z <= 900; z += 100) {
  mapRoads.push([2, 10], [3, 8]);
  for (let x = -400; x <= 900; x += 100) {
    mapRoads.at(-2).push(x, z);
    mapRoads.at(-1).push(z, x);
  }
}
await loadTrafficPack('models/traffic-pack.fmb');
const traffic = createTrafficManager({ scene: new Scene(), manifest: { origin, mapRoads }, heightAt, coll: collider,
  st: { pos: player, mode: 'walk' }, busLines: { blue: [{ no: '1' }], green: [{ no: '2' }] } });
assert.equal(traffic.agents.length, 300);
assert.equal(traffic.agents.filter(agent => agent.active).length, 300);

const dt = 1 / 60;
async function measure(name, step, snapshot) {
  for (let i = 0; i < 120; i++) step(i);
  const samples = [], hash = createHash('sha256'), frames = 120;
  const profiler = process.argv.includes('--profile') ? new Session() : null;
  if (profiler) {
    profiler.connect();
    await profiler.post('Profiler.enable');
    await profiler.post('Profiler.start');
  }
  for (let run = 0; run < 7; run++) {
    const cpu = process.cpuUsage();
    for (let i = 0; i < frames; i++) step(120 + run * frames + i);
    const elapsed = process.cpuUsage(cpu);
    samples.push((elapsed.user + elapsed.system) / frames / 1000);
    hash.update(JSON.stringify(snapshot()));
  }
  if (profiler) {
    const { profile } = await profiler.post('Profiler.stop');
    writeFileSync(join(tmpdir(), `bench-${name}.cpuprofile`), JSON.stringify(profile));
    profiler.disconnect();
  }
  return { ms: samples.sort((a, b) => a - b)[3], hash: hash.digest('hex') };
}
const citizens = list => list.map(a => [
  a.x, a.y, a.z, a.yaw, a.p, a.vi, a.d, a._tv, a._tx, a._tz, a.grT, a.grCd, a.grW?.npc.uuid,
]);
const result = {};
result.npc = await measure('npc', () => {
  for (const npc of npcs) npc.update(dt, player);
}, () => npcs.flatMap(npc => citizens(npc.crowd)));
result.traffic = await measure('traffic', i => {
  traffic.update(dt, player, { x: 225 + i * .08, z: 201 });
}, () => traffic.agents.map(a => [a.active, a.edge?.id, ...a.motion]));
result.greetings = await measure('greetings', i => {
  stepNeighborGreeting(greetingAgents, i * dt, dt);
}, () => citizens(greetingAgents));
assert.equal(npcs.reduce((count, npc) => count + npc.crowd.length, 0), 1000);
const reference = process.argv.find(arg => arg.startsWith('--compare='))?.slice(10);
if (reference) {
  const before = JSON.parse(readFileSync(reference, 'utf8'));
  for (const [key, value] of Object.entries(result)) {
    assert.equal(value.hash, before[key].hash, `${key} deterministic simulation hash`);
    value.speedup = before[key].ms / value.ms;
  }
}
console.log(JSON.stringify(result, null, 2));
for (const npc of npcs) npc.dispose();
traffic.dispose();
