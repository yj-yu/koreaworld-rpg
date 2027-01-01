// 지방 시내버스 도시별 띠 도색과 코치 투톤(V24, scripts/patches/bus-livery.mjs, src/traffic/index.js packLiv). 실제 public/korea 근거리 청크와 정류장으로
// 교통 관리자를 돌린다(korea-regional-traffic.mjs와 같은 방식, 시도 판정은 korea 스트리머 detectRegion).
//   1) 셰이더(traffic-meta veh)에 풀기와 띠 칠하기가 있고(바퀴 정점은 건너뜀, 790c91dc8 휠 고침 유지), 표 busLivery에 광역,특별자치시 7곳이 서로 다른 [몸, 띠, 무늬]로 있다.
//   2) 부산 서면, 대구 동성로: 지방 버스 칸 색이 도색 칸(1보다 큼)이고, 셰이더처럼 풀면 그 도시 표 값(3분의 1은 몸,띠를 바꾼 변형)과 1/255 안에서 같다.
//      두 도시 도색이 다르다.
//   3) 코치: 모든 칸이 무늬 5(투톤)이고 위 색이 아래 색보다 밝다.
//   4) 서울로 돌아오면 서울 버스 색(0~1, 도색 아님)이 그대로 돌아온다. 교통 차 메시(traffic-*) 수는 그대로(그리기 추가 없음).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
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

// 1) 셰이더와 표
assert.ok(TM.veh[0].includes('flat varying vec4 vB;') && TM.veh[2].includes('flat varying vec4 vB;'), 'livery varying');
assert.ok(TM.veh[1].includes('if(instanceColor.r>1.5){') && TM.veh[1].includes('vC.rgb=floor(x)/255.;'), 'vertex shader unpacks the livery');
assert.ok(TM.veh[3].includes('if(vB.a>.5&&k<.5&&vLv>.5){') && TM.veh[3].includes('diffuseColor.rgb*=t;'), 'fragment shader paints the bands');
// 790c91dc8 휠 고침 유지: 바퀴 정점은 모델 원래 색, 띠 칠하기는 바퀴(vLv 0)를 건너뜀
assert.ok(TM.veh[1].includes('if(wM>.5)vColor.xyz=c;') && TM.veh[1].includes('vLv=1.-wM;') && TM.veh[0].includes('varying float vLv;') && TM.veh[2].includes('varying float vLv;'), 'wheels keep their own colour under a livery');
const LV = TM.busLivery, metro = ['부산', '대구', '인천', '광주', '대전', '울산', '세종'];
assert.ok(metro.every(s => Array.isArray(LV.metro[s]) && LV.metro[s].length === 3), 'a livery for each metro city');
assert.equal(new Set(metro.map(s => LV.metro[s].join())).size, 7, 'metro liveries all differ');
assert.ok(LV.generic.length >= 4 && LV.coach.length >= 2);

setTrafficMeta(TM);
await loadTrafficPack('models/traffic-pack.fmb');
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const loaded = new Map();
let cc = 1;
const streamer = {
  korea: kr, get committedCount() { return cc; },
  *roadWaysAround(x, z, r) { const x0 = Math.floor((x - r) / CHUNK_SIZE), x1 = Math.floor((x + r) / CHUNK_SIZE), z0 = Math.floor((z - r) / CHUNK_SIZE), z1 = Math.floor((z + r) / CHUNK_SIZE); for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) yield* loaded.get(tx + ',' + tz) || []; },
  roadSegsAround: () => [],
};
const load = async (X, Z) => {
  loaded.clear();
  const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE);
  for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
    const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw);
    loaded.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; }));
  }
  cc++;
};
const stopsNear = (X, Z) => {
  const xs = [];
  for (const f of fs.readdirSync(path.join(ROOT, 'public/korea')).filter(f => /^bs_-?\d+_-?\d+\.json$/.test(f))) {
    const [gx, gz] = f.slice(3, -5).split('_').map(Number);
    if (Math.abs(gx * 16000 + 8000 - X) > 10000 || Math.abs(gz * 16000 + 8000 - Z) > 10000) continue;
    for (const s of JSON.parse(fs.readFileSync(path.join(ROOT, 'public/korea', f), 'utf8'))) { const x = s[0] / 10, z = s[1] / 10; if (Math.hypot(x - X, z - Z) < 1500) xs.push({ name: s[4], x, z, tx: s[2] / 1000, tz: s[3] / 1000, ref: s[5], routes: s[6] }); }
  }
  return xs;
};
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
globalThis.__game = { env: { tod: 'noon' } };
const st = { pos: new THREE.Vector3(0, 0, 0), mode: 'walk', yaw: 0, vy: 0, onGround: true }, scene = new THREE.Scene();
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals;
T.update(1 / 30, st.pos, null, null);
const raw = a => { const c = a.im.instanceColor.array; return [c[a.slot * 3], c[a.slot * 3 + 1], c[a.slot * 3 + 2]]; };
const seoulBus = T.agents.filter(a => a.isBus).map(raw);
// 교통 차 메시(traffic-*): 지방 모듈(문, 자전거)이 따로 붙이는 것은 빼고 센다
const nMesh = () => scene.getObjectsByProperty('isInstancedMesh', true).filter(o => /^traffic-(?!metrocoach|doublecoach|villageBus)/.test(o.name)).length; // the buses of a route kind come later (bus-forms.js)
// 셰이더 풀기와 같은 셈(Float32 칸 값)
const unpack = c => { const x = c.map(v => Math.fround(v) - 2), P = Math.floor(x[2] / 256); x[2] -= P * 256; return { body: x.map(v => Math.floor(v) / 255), band: x.map(v => (v - Math.floor(v)) * 256 / 255), P }; };
const lin = h => { const c = new THREE.Color().setHex(h); return [c.r, c.g, c.b]; };
const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= 1 / 255 + 1e-6);

// 3) 코치(처음부터)
const coaches = T.agents.filter(a => a.kind === 'coach');
assert.ok(coaches.length > 0);
for (const a of coaches) { const u = unpack(raw(a)); assert.equal(u.P, 5, 'coach two-tone'); assert.ok(u.body.reduce((s, v) => s + v) > u.band.reduce((s, v) => s + v), 'upper colour lighter than the lower'); }
const mesh0 = nMesh();

// 2) 부산 서면, 대구 동성로
const seen = {};
for (const [name, sido, la, lo] of [['Seomyeon', '부산', 35.1578, 129.0597], ['Dongseongno', '대구', 35.8690, 128.5960]]) {
  const X = (lo - O.lon) * O.kx, Z = (O.lat - la) * O.kz;
  scene.userData.xs = stopsNear(X, Z); scene.userData.xsV = (scene.userData.xsV | 0) + 1;
  await load(X, Z); st.pos.set(X, 0, Z); T.onTeleport(st.pos);
  for (let k = 0; k < 60; k++) T.update(1 / 30, st.pos, null, null);
  assert.equal(kr.detectRegion(la, lo).sido, sido);
  const L = LV.metro[sido], buses = T.agents.filter(a => a.isBus);
  let ok = 0, rev = 0;
  for (const a of buses) {
    const c = raw(a); assert.ok(c[0] > 1.5, `${name}: bus slot ${a.slot} has a livery`);
    const u = unpack(c), want = a.slot % 3 ? L : [L[1], L[0], L[2]];
    assert.equal(u.P, L[2], "pattern"); assert.ok(near(u.body, lin(want[0])) && near(u.band, lin(want[1])), `${name}: livery colours of slot ${a.slot}`);
    ok++; rev += !(a.slot % 3);
  }
  seen[sido] = raw(buses[1]).join();
  console.log(`[info] ${name} (${sido}): ${buses.length} buses (${buses.filter(a => a.active).length} active, ${T.stats().regionalBus?.routes} est. routes), livery body #${L[0].toString(16)} band #${L[1].toString(16)} pattern ${L[2]}, ${rev} reversed variant`);
  assert.ok(ok > 0 && rev > 0);
}
assert.notEqual(seen['부산'], seen['대구'], 'Busan and Daegu liveries differ');

// 4) 서울
st.pos.set((126.9769 - O.lon) * O.kx, 0, (O.lat - 37.5759) * O.kz); loaded.clear(); cc++; T.onTeleport(st.pos);
for (let k = 0; k < 30; k++) T.update(1 / 30, st.pos, null, null);
const back = T.agents.filter(a => a.isBus).map(raw);
assert.ok(back.every((c, i) => near(c, seoulBus[i]) && c[0] <= 1), 'Seoul bus colours restored (plain colours)');
assert.equal(nMesh(), mesh0, 'no extra meshes');
T.dispose();
console.log(`[PASS] regional bus livery: 7 distinct metro liveries in the shader table, Busan and Daegu buses carry their own colour bands (packed instance colour, decoded as the shader does), coaches two-tone, Seoul colours restored, no extra meshes (${mesh0})`);
process.exit(0);
