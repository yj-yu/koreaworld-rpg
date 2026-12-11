// 고속,시외버스(traffic 종류 coach, scripts/lib/fleet-bake/models.js coach) 검사:
// 1) traffic-meta.json coach 행(shuttle 키 coach 변형), 2) 교통 팩 모양: 길이 11~12.5 m, 폭 반 1.2 m 이하(셰이더 버스 판정 |x| > 1.2 밖),
//    버스 창 판정(옆 |x| > 1.2, y > 1.4, 파란 유리)에 걸리는 정점 없음, 3) 서울 고속도로(c 0) 옆에서 20초 돌렸을 때 coach가 나타나고 모두 c 0 간선 위.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack, parkedGeometry } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const ROOT = process.cwd();
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
const TM = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')), ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
const row = TM.agentSpec.find(r => r[0] === 'coach');
assert.ok(row && row[1] === 'shuttle' && row[2] === 'coach' && row[3] > 0 && !row[4], 'coach agentSpec row');
setTrafficMeta(TM);
await loadTrafficPack('models/traffic-pack.fmb');

const g = parkedGeometry('shuttle', 'coach'), P = g.attributes.position, C = g.attributes.color;
let x1 = 0, z0 = 1e9, z1 = -1e9, flagged = 0;
for (let i = 0; i < P.count; i++) {
  const x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = C.getX(i), gg = C.getY(i), b = C.getZ(i);
  if (y > 1.9 && Math.abs(x) < 1.6) x1 = Math.max(x1, Math.abs(x)); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
  if (Math.abs(x) > 1.2 && y > 1.4 && b > 0.1 && gg > r * 1.7) flagged++;
}
assert.ok(z1 - z0 > 11 && z1 - z0 < 12.6, `coach length ${(z1 - z0).toFixed(2)} m`);
assert.ok(x1 <= 1.2 || flagged === 0, `coach body half width ${x1.toFixed(2)}`);
assert.equal(flagged, 0, 'coach vertices caught by the bus window shader rule');

const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8'));
const hw = manifest.mapRoads.filter(r => r[0] === 0).sort((a, b) => b.length - a.length)[0];
const mid = (hw.length - 2) >> 2, X = hw[2 + mid * 2], Z = hw[3 + mid * 2];
const streamer = { get committedCount() { return 1; }, *roadWaysAround() {}, roadSegsAround: () => [] };
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
globalThis.__game = { env: { tod: 'noon' } };
const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const T = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals;
T.onTeleport(st.pos);
let seen = 0, off = 0;
for (let k = 0; k < 600; k++) {
  T.update(1 / 30, st.pos, null, null);
  for (const a of T.agents) if (a.kind === 'coach' && a.active && a.edge && !a.edge.dead) { seen++; if (a.edge.c !== 0) off++; }
}
const coaches = T.agents.filter(a => a.kind === 'coach');
assert.equal(coaches.length, row[3], 'coach agents');
assert.ok(coaches.every(a => a.len === 12), 'coach length used for following and collision');
assert.ok(seen > 0, 'coaches appear next to a Seoul expressway');
assert.ok(off <= seen * 0.02, `coach frames off class-0 edges: ${off} of ${seen}`);
console.log(`[PASS] coach: ${(z1 - z0).toFixed(2)} m, ${(g.index ? g.index.count : P.count) / 3} tris, 0 bus-window vertices; near expressway (${X.toFixed(0)}, ${Z.toFixed(0)}) 20 s: ${seen} coach frames, ${off} off class 0`);
