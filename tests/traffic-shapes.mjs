// One hidden class for all traffic agents, for all road edges and for their survey records. The per-car code reads these objects
// thousands of times a frame. When a field appears later on some of them only, in another order, or takes its first fraction after
// the agents were made, V8 keeps several classes (or dictionaries), every read misses its inline cache and one traffic update at
// Gangnam costs about 2.5 times as much. Add a new field to the lists in src/traffic/index.js (agents) and road-graph.js (mkEdge).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import v8 from 'node:v8';
import * as THREE from 'three';
import { createTrafficManager } from '../src/traffic/index.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const rd = f => fs.readFileSync(f), js = f => JSON.parse(rd(f));
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const meta = js('public/data/traffic-meta.json'), ws = js('public/data/world-static.json'), base = js('public/chunks/manifest.json');
const extra = ['tunnel-roads', 'road-links', 'side-roads', 'turn-links'].map(n => js(`public/data/${n}.json`));
const roads = [extra[0], ...extra.slice(1).map(x => x.roads)].flat(), ow = '0'.repeat(extra[0].length) + extra.slice(1).map(x => x.ow).join('');
const manifest = { ...base, mapRoads: base.mapRoads.concat(roads), mapOW: base.mapOW + ow };
const files = { 'traffic-pack.fmb': 'public/models/traffic-pack.fmb', 'seoul-signal.glb': 'public/models/seoul-signal.glb', 'seoul-signals.bin': 'public/data/seoul-signals.bin' };
globalThis.fetch = async url => {
  const s = String(url);
  if (s.startsWith('file:') && s.includes('/data/hd/')) { const f = new URL(s.split('?')[0]); if (!fs.existsSync(f)) return { ok: false, status: 404 }; const b = rd(f); return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => ab(b) }; }
  for (const k in files) if (s.includes(k)) { const b = rd(files[k]); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.includes('traffic-meta.json')) return { ok: true, json: async () => meta };
  return { ok: false, status: 404 };
};
globalThis.postMessage = () => {};
setTrafficMeta(meta);
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'noon' } };
globalThis.__koopTrafficX = 1; // every extra slot in service, as on a desktop with room

const coll = { hasRoad: () => true, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
const st = { pos: new THREE.Vector3(4377, 0, 7606), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const traffic = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, busLines: ws.busLines });
await traffic.readySignals;
v8.setFlagsFromString('--allow-natives-syntax');
const same = new Function('a', 'b', 'return %HaveSameMap(a, b)'), fast = new Function('a', 'return %HasFastProperties(a)');
const used = new Set();
for (let i = 0; i < 1500; i++) {
  traffic.update(i % 2 ? 1 / 30 : 1 / 60, st.pos, null, []);
  if (i % 50 === 0) for (const a of traffic.agents) if (a.active) for (const e of [a.edge, a.nx, a.n2]) if (e) used.add(e);
}
function oneClass(what, list) {
  const first = Object.keys(list[0]), odd = list.filter(o => !same(o, list[0]));
  const added = [...new Set(odd.flatMap(o => Object.keys(o).filter(k => !first.includes(k)).concat(first.filter(k => !Object.keys(o).includes(k)))))];
  assert.ok(list.every(o => fast(o)), `${what}: dictionary objects`);
  assert.equal(odd.length, 0, `${what}: ${odd.length} of ${list.length} differ from the first${added.length ? `, fields ${added}` : ' (same fields: order or number kind)'}`);
  console.log(`[traffic-shapes] ${what}: ${list.length} objects, one class, ${first.length} fields`);
}
assert.ok(used.size > 50);
// written only at a station or at a closed road, which this drive does not reach
for (const k of ['yard', 'held', 'home', 'veil']) assert.ok(k in traffic.agents[0], `agents: ${k} appears later on some cars only`);
oneClass('agents', traffic.agents);
oneClass('edges', [...used]);
oneClass('batches', [...new Set(traffic.agents.map(a => a.im))]);
process.exit(0);
