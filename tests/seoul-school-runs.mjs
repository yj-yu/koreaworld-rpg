// 서울 등하교 차(public/traffic-ext/school-runs.js를 서울에도): 학교는 어린이보호구역 사각형(public/data/school-zones.json)에서 18 m 뺀 면,
// 정문은 가장 가까운 서울 길(c 2~5). 평일 8시에 노란 승합차와 부모 차가 학교 앞 길가에 서고, 같은 날 11시, 일요일 8시에는 없다.
// Run: node tests/seoul-school-runs.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const ZN = JSON.parse(fs.readFileSync('public/data/school-zones.json', 'utf8'));
const B = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
globalThis.fetch = async url => {
  const s = String(url);
  if (s.includes('traffic-pack.fmb')) return { ok: true, arrayBuffer: async () => B('public/models/traffic-pack.fmb') };
  if (s.includes('seoul-signals.bin')) return { ok: true, arrayBuffer: async () => B('public/data/seoul-signals.bin') };
  if (s.includes('school-zones.json')) return { ok: true, json: async () => ZN };
  return { ok: false, status: 404 };
};
setTrafficMeta(JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8')));
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'morning' }, hour: 8, weekday: 3, weather: { mode: 'clear' } };
globalThis.dispatchEvent = () => true;
const st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const coll = { hasRoad: () => true, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null };
const T = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer: null });
await T.readySignals;
// 학교가 가장 많이 모인 1 km 안 자리 (서울 동네)
let best = null, bn = 0;
for (const q of ZN) { const n = ZN.filter(r => Math.hypot(r[0] - q[0], r[1] - q[1]) < 700).length; if (n > bn) { bn = n; best = q; } }
st.pos.set(best[0] + 60, 0, best[1] + 60); T.onTeleport(st.pos);
const run = n => { for (let i = 0; i < n; i++) T.update(1 / 30, st.pos, null, null); };
run(30); for (let k = 0; k < 50 && !T.stats().schoolRuns; k++) { await new Promise(r => setTimeout(r, 20)); run(2); }
const S = () => T.stats().schoolRuns;
assert.ok(S(), 'school runs loaded in Seoul');
run(30 * 240);
const s8 = { ...S() };
console.log('[info] Wed 08:00', JSON.stringify(s8), `(${bn} school zones within 700 m)`);
assert.ok(s8.yards > 0 && s8.gates > 0, 'Seoul schools have gates on Seoul roads');
assert.ok(s8.vans > 0 && s8.cars > 0 && s8.stops > 0, 'vans and parents\' cars stop at the gates');
assert.ok(T.agents.filter(a => a.sch && a.active).every(a => !a.edge?.kr), 'on Seoul roads');
for (const [h, wd] of [[11, 3], [8, 0]]) {
  globalThis.__game.hour = h; globalThis.__game.weekday = wd; const v0 = S().vans + S().cars; run(30 * 120);
  assert.equal(S().vans + S().cars, v0, `no new runs at ${h}:00 on day ${wd}`);
}
console.log(`[PASS] Seoul school runs: ${s8.gates} gates, ${s8.vans} vans and ${s8.cars} cars, ${s8.stops} stops in 4 min on a weekday morning; none at 11:00 or on Sunday`);
process.exit(0);
