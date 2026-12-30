// A loop coach starts one block before its terminal. The synthetic road isolates
// approach, departures and queueing. No bus tiles or city traffic.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { createTrafficManager } from '../src/traffic/index.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { terminalStops } from '../public/traffic-ext/terminals.js';

const read = path => JSON.parse(fs.readFileSync('public/' + path, 'utf8'));
const meta = read('data/traffic-meta.json'), { origin } = read('chunks/manifest.json');
meta.agentSpec = meta.agentSpec.filter(([kind]) => kind === 'coach');
setTrafficMeta(meta);
globalThis.fetch = async file => {
  if (file !== 'models/traffic-pack.fmb') return { ok: false, status: 404 };
  const b = fs.readFileSync('public/' + file);
  return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) };
};
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'noon' }, hour: 12, weekday: 3, weather: { mode: 'clear' } };
const { x, z } = terminalStops(origin).find(t => t.name.startsWith('대전'));
const cuts = [-1100, -600, -250, -132, -12, 83, 220, 620, 1040];
const roads = cuts.slice(1).map((n, i) => ({ c: 2, w: 7, o: true, pts: [[x + cuts[i], z - 4], [x + n, z - 4]] }));
const streamer = { committedCount: 1, *roadWaysAround() { yield* roads; }, roadSegsAround: () => [] };
const st = { pos: new THREE.Vector3(x, 0, z + 25), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
// The manager needs one off-site edge before the regional graph streams in.
const manifest = { origin, mapRoads: [[2, 9, 5000, 5000, 5100, 5000]], places: [], zones: [] };
const T = createTrafficManager({ scene: new THREE.Scene(), manifest, streamer, coll, st, heightAt: () => 0, coverAt: () => 0 });
const DT = 1 / 30, step = () => T.update(DT, st.pos, null, null);
await T.readySignals;
for (let i = 0; i < 100 && !T.terminals?.on(); i++) {
  step();
  await new Promise(resolve => setImmediate(resolve));
}
const bay = T.graph.edges.find(e => e.kr && e.ts > 0);
const block = T.graph.edges.find(e => e.hn === bay);
assert.ok(T.terminals?.on() && !T.coachLines && bay?.ts === 18 && block?.L === 120);
const fleet = T.coaches.filter(a => a.hw && !a.ic && !a.isBus);
const speeds = [], seen = new Set();
let first, spawn, brake = 0, calls = 0, arrived, left, gap = Infinity, nextCall = false;
for (let k = 0; k < 30 * 180; k++) {
  step();
  for (const a of fleet) {
    const m = a.motion;
    if (!a.active) continue;
    const key = a.order + ':' + a.spawnN;
    if (a.servedStop) assert.ok(seen.has(key) || a.edge === bay && m[2] > 0, 'unserved stop flagged as served');
    if (!first && a.edge === block) { first = a; spawn = a.spawnN; }
    if (a === first && !arrived) {
      assert.equal(a.spawnN, spawn, 'first coach recycled before terminal');
      if (speeds.length === 9) brake = Math.max(brake, (speeds.shift() - m[1]) / (9 * DT));
      speeds.push(m[1]);
      if (a.edge === bay && m[2] > 0) {
        arrived = true;
        assert.ok(Math.abs(m[0] - bay.ts) < 1.8 && m[1] === 0);
        assert.ok(Math.abs(m[3] - m[2] - 4) < 1e-6);
        assert.ok(brake <= 3.5, 'empty approach braked at ' + brake.toFixed(2) + ' m/s²');
      }
    } else if (a === first && arrived && !left && !(m[2] > 0)) {
      assert.ok(m[3] > 3.8 && m[3] <= 4.01, 'keep the departure cooldown');
      left = true;
    }
    if (a.edge !== bay) continue;
    const lead = T.terminals.bays.get(bay).coach?.ag;
    if (lead && a !== lead && m[0] < lead.motion[0])
      gap = Math.min(gap, lead.motion[0] - m[0] - (lead.len + a.len) / 2);
    if (m[2] > 0 && !seen.has(key)) {
      seen.add(key);
      calls++;
      if (a !== first && left) nextCall = true;
      console.log('loop coach', a.kI, 'spawn', a.spawnN, 'stop', m[0].toFixed(2), 'dwell', m[2].toFixed(2));
    }
  }
  if (nextCall) break;
}
assert.ok(arrived && left && nextCall && calls >= 2, 'first and following coaches must call in order');
assert.ok(Number.isFinite(gap) && gap >= 0, 'waiting coaches must fit without body overlap');
console.log('loop coach: ' + calls + ' calls, peak 0.30s brake ' + brake.toFixed(2) + ' m/s², gap ' + gap.toFixed(2) + ' m');
T.dispose();
