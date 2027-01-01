// 서울 응급 출동(public/traffic-ext/emergency.js를 서울에도, seoulBases: public/data/seoul-bases.json의 소방서, 119안전센터, 응급실 병원):
//  0. 거점 이름 거르기(가게, '앞', 상황실 등 뺌), 150 m 안 중복 하나
//  1. 서울 도로에서 구급차, 소방차가 경광등을 켜고 소방서 앞 서울 차도에서 나간다 (지방과 같은 3~5분 간격, 추정)
// Run: node tests/seoul-emergency-runs.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { seoulBases } from '../public/traffic-ext/emergency.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const J = JSON.parse(fs.readFileSync('public/data/seoul-bases.json', 'utf8'));
// 0
{
  const B = seoulBases({ fire: [['종로소방서', 37.5, 127], ['종로 소방서', 37.5003, 127.0003], ['강남소방서옆 구두수선광택', 37.51, 127.01], ['마포소방서 앞', 37.52, 127.02], ['서울중부소방서 상황실', 37.53, 127.03], ['신당119안전센터', 37.54, 127.04], ['약국', 37.55, 127.05]] }, O);
  assert.equal(B.length, 2, 'two real bases: ' + JSON.stringify(B));
  const all = seoulBases(J, O);
  assert.ok(all.length === J.fire.length + J.hospital.length, `Seoul fire stations, 119 centres and emergency rooms (${all.length})`);
  console.log(`[PASS] 0. ${all.length} Seoul bases from ${J.fire.length} rows`);
}
// 1
const B = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
globalThis.fetch = async url => {
  const s = String(url);
  if (s.includes('traffic-pack.fmb')) return { ok: true, arrayBuffer: async () => B('public/models/traffic-pack.fmb') };
  if (s.includes('seoul-signals.bin')) return { ok: true, arrayBuffer: async () => B('public/data/seoul-signals.bin') };
  if (s.includes('seoul-bases.json')) return { ok: true, json: async () => J };
  return { ok: false, status: 404 };
};
setTrafficMeta(JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8')));
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'noon' }, hour: 12, weekday: 3, weather: { mode: 'clear' } };
globalThis.dispatchEvent = () => true;
const st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const coll = { hasRoad: () => true, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null };
const T = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer: null });
await T.readySignals;
const [X, Z] = toXZ(37.5700, 126.9900); // 종로 (종로소방서, 연건, 을지로 119안전센터 가까이)
st.pos.set(X, 0, Z); T.onTeleport(st.pos);
const run = n => { for (let i = 0; i < n; i++) T.update(1 / 30, st.pos, null, null); };
run(30); for (let k = 0; k < 50 && !T.stats().emergency?.bases; k++) { await new Promise(r => setTimeout(r, 20)); run(2); }
assert.ok(T.stats().emergency?.bases > 0, 'Seoul bases loaded');
let lit = [];
for (let k = 0; k < 12 && !T.stats().emergency.runs; k++) run(30 * 30);
lit = T.agents.filter(a => a.sr && a.active && a.run);
const E = T.stats().emergency;
console.log('[info]', JSON.stringify({ runs: E.runs, ambulance: E.ambulance, firetruck: E.firetruck, failed: E.failed, noRoad: E.noRoad, busy: E.busy }));
assert.ok(E.runs >= 1, 'a run went out in Seoul');
assert.ok(lit.length >= 1 && lit.every(a => !a.edge?.kr && (a.kind === 'ambulance' || a.kind === 'firetruck')), 'with lights on a Seoul road');
const b = lit[0].run, d = Math.hypot(lit[0].motion[4] - b.x, lit[0].motion[6] - b.z);
console.log(`[PASS] 1. Seoul run: ${lit[0].kind} out with lights, ${d.toFixed(0)} m from its base`);
process.exit(0);
