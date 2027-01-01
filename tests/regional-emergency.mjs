// 지방 응급 출동(scripts/bake-regional-emergency.mjs 거점, public/traffic-ext/emergency.js 일정, src/traffic/index.js launchEmg) 검사:
//   1) 거점 자료: 소방서,병원 수, 모두 남한 안,서울 청크 밖, 부산,대구,대전 시내에 소방서가 있음.
//   2) 부산 서면(실제 public/korea 타일로 만든 근거리 청크), 낮 12시와 밤 22시 각 10분: 출동이 3분 안팎마다 있고(거점은 플레이어 120~850 m), 출동 차는 거점 120 m 안 지방 차도에서
//      경광등(sr)을 켜고 출발해 20초 뒤 거점에서 40 m 넘게 떠남. 새 차종 없이 기존 ambulance, firetruck 차.
//   3) 서울(지방 도로망 없음): 출동 0.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import { decodeEmergency } from '../public/traffic-ext/emergency.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

const ROOT = process.cwd(), manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
const TM = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')), ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
setTrafficMeta(TM);
await loadTrafficPack('models/traffic-pack.fmb');
const kinds0 = TM.agentSpec.map(r => r[0]).join();
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];

// 1) 거점
const fb = fs.readFileSync(path.join(ROOT, 'public/data/emergency-kr.bin')), B = decodeEmergency(fb.buffer.slice(fb.byteOffset, fb.byteOffset + fb.byteLength));
const nF = B.filter(b => b[2] === 1).length, nH = B.filter(b => b[2] === 2).length;
assert.ok(nF > 400 && nH > 80, `bases: ${nF} fire stations, ${nH} hospitals`);
const seoul = B.filter(([x, z]) => fs.existsSync(path.join(ROOT, 'public/chunks', `c_${Math.floor(x / 500)}_${Math.floor(z / 500)}.bin`))).length;
assert.equal(seoul, 0, 'no base inside a Seoul chunk');
for (const [n, la, lo] of [['Busan', 35.16, 129.06], ['Daegu', 35.87, 128.6], ['Daejeon', 36.35, 127.39]]) {
  const [x, z] = toXZ(la, lo), k = B.filter(b => b[2] === 1 && Math.hypot(b[0] - x, b[1] - z) < 5000).length;
  assert.ok(k >= 3, `${n}: ${k} fire stations within 5 km`);
}

const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
async function run(la, lo, secs, hour, regional = true) {
  const [X, Z] = toXZ(la, lo), full = new Map();
  if (regional) {
    const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE);
    for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) { const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw); full.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; })); }
  }
  const streamer = { get committedCount() { return 1; }, *roadWaysAround(x, z, r) { for (const [k, v] of full) { const [a, b] = k.split(',').map(Number); if (Math.abs((a + .5) * CHUNK_SIZE - x) < r + CHUNK_SIZE && Math.abs((b + .5) * CHUNK_SIZE - z) < r + CHUNK_SIZE) yield* v; } }, roadSegsAround: () => [] };
  const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
  globalThis.__game = { env: { tod: hour >= 20 || hour < 6 ? 'night' : 'noon' }, hour };
  const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true }, scene = new THREE.Scene();
  const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
  await T.readySignals; T.onTeleport(st.pos);
  const launches = [];
  let seen = 0;
  for (let f = 0; f < secs * 10; f++) {
    T.update(0.1, st.pos, null, null);
    if (f % 10 === 0) await new Promise(r => setTimeout(r, 2));
    const E = T.stats().emergency;
    if (E && E.runs > seen) {
      seen = E.runs;
      const r = E.last, ag = T.agents.find(a => a.run === r);
      launches.push({ r, ag, t: f / 10, x0: ag?.motion[4], z0: ag?.motion[6], dBase: ag ? Math.hypot(ag.motion[4] - r.x, ag.motion[6] - r.z) : NaN, sr: !!ag?.sr, kr: !!ag?.edge?.kr, dPlayer: Math.hypot(r.x - X, r.z - Z) });
    }
    for (const L of launches) if (L.d20 == null && f / 10 >= L.t + 20) L.d20 = L.ag.run === L.r ? Math.hypot(L.ag.motion[4] - L.r.x, L.ag.motion[6] - L.r.z) : Infinity;
  }
  return { T, launches, E: T.stats().emergency };
}

for (const h of [12, 22]) {
  const R = await run(35.1578, 129.0597, 600, h);
  const L = R.launches, done = L.filter(l => l.d20 != null);
  console.log(`[info] Seomyeon ${h}:00, 10 min: ${R.E?.bases} bases loaded, ${R.E?.runs} runs (${R.E?.ambulance} ambulance, ${R.E?.firetruck} fire engine), ${R.E?.failed} retries (${R.E?.noRoad} no road, ${R.E?.busy} no free agent); ` +
    L.map(l => `${l.r.kind[0]}@${l.t.toFixed(0)}s base ${l.r.base === 1 ? 'fire' : 'hosp'} ${l.dPlayer.toFixed(0)} m away, start ${l.dBase.toFixed(0)} m from base, 20 s later ${l.d20?.toFixed(0)} m`).join('; '));
  assert.ok(R.E?.bases > 800, 'emergency bases loaded');
  assert.ok(L.length >= 2 && L.length <= 5, `runs in 10 min at ${h}:00 (${L.length})`);
  for (const l of L) {
    assert.ok(l.ag && l.ag.emg && (l.ag.kind === 'ambulance' || l.ag.kind === 'firetruck'), 'run on an existing emergency agent');
    assert.ok(l.sr && l.kr, 'run starts with lights on a regional road');
    assert.ok(l.dBase < 125, `run starts at the base kerb (${l.dBase.toFixed(0)} m)`);
    assert.ok(l.dPlayer > 120 && l.dPlayer < 850, 'base 120 to 850 m from the player');
  }
  assert.ok(done.length >= 1 && done.every(l => l.d20 > 40), `runs leave the base (${done.map(l => l.d20.toFixed(0)).join(', ')} m after 20 s)`);
}
assert.equal(TM.agentSpec.map(r => r[0]).join(), kinds0, 'no new traffic kinds');

// 3) 서울: 지방 도로망이 없으면 출동 없음
{
  const R = await run(37.5665, 126.978, 120, 12, false);
  assert.ok(!R.E || R.E.runs === 0, 'no regional runs in Seoul');
}
console.log(`[PASS] regional emergency: ${nF} fire stations + ${nH} hospitals outside Seoul; Seomyeon runs every few minutes from a base kerb with lights, by day and night, on the existing ambulance and fire engine agents; none in Seoul`);
process.exit(0);
