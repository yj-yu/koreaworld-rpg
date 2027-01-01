// Parked cars on phones (low spec): every car the game shades, blocks and lets the player take must also be drawn, and no idle slot may
// stand at the map origin. A phone in Godeok-dong showed only the dark ground under parked cars (2026-12-23).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const read = f => JSON.parse(fs.readFileSync(f, 'utf8')), manifest = read('public/chunks/manifest.json');
globalThis.fetch = async url => {
  const f = 'public/' + String(url).replace(/^\.?\//, '');
  if (String(url).includes('://') || !fs.existsSync(f)) return { ok: false, status: 404 };
  const b = fs.readFileSync(f);
  return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
};
setTrafficMeta(read('public/data/traffic-meta.json'));
await loadTrafficPack('models/traffic-pack.fmb');
const { busLines } = read('public/data/world-static.json');
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
const streamer = { committedCount: 1, roadWaysAround: () => [], roadSegsAround: () => [] };
globalThis.__game = { env: { tod: 'noon' }, hour: 13, weekday: 3 };

for (const low of [true, false]) {
  const st = { pos: new THREE.Vector3(15560, 0, 1300), mode: 'walk', yaw: 0, vy: 0, onGround: true }, scene = new THREE.Scene();
  const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines, isLowSpec: () => low });
  await T.readySignals; T.onTeleport(st.pos);
  for (let k = 0; k < 80; k++) { T.update(.1, st.pos, null, null); await new Promise(r => setTimeout(r, 5)); }
  const drawn = [];
  let origin = 0;
  T.root.traverse(m => {
    if (!m.isInstancedMesh || !/^traffic-.*-(lo|std|far|hi)$/.test(m.name)) return;
    const a = m.instanceMatrix.array;
    for (let i = 0; i < m.count; i++) { drawn.push([a[i * 16 + 12], a[i * 16 + 14]]); if (Math.hypot(a[i * 16 + 12], a[i * 16 + 14]) < 1) origin++; }
  });
  const missing = T.parked.filter(p => !drawn.some(([x, z]) => Math.hypot(x - p.motion[4], z - p.motion[6]) < .05));
  assert.ok(T.parked.length >= 5, `parked cars near Godeok station: ${T.parked.length}`);
  assert.deepEqual(missing.map(p => p.model), [], `${low ? 'phone' : 'desktop'}: parked cars nobody draws`);
  assert.equal(origin, 0, 'idle slots drawn at the map origin');
  console.log(`[PASS] ${low ? 'phone' : 'desktop'}: ${T.parked.length} parked cars, all drawn`);
  T.dispose();
}
process.exit(0);
