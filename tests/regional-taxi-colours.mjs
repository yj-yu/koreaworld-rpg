// 지방 택시 도시별 몸 색(V26, scripts/patches/taxi-colours.mjs, src/traffic/index.js taxiColours). 셰이더 변경 없이 택시 칸 instanceColor(0~1 색)만 바꾼다.
// 실제 public/korea 근거리 청크와 정류장으로 교통 관리자를 돌린다(시도 판정은 korea 스트리머 detectRegion).
//   1) 표 taxiPal에 대구, 부산, 광주와 generic이 있고 모두 0~1 색(16진).
//   2) 부산 서면, 대구 동성로, 광주 충장로, 전주(generic): 택시 칸(달리는 것과 세워 둔 것 모두)이 그 도시 팔레트 색이고(1/255 안), 세 도시 색 묶음이 서로 다르다.
//      도색 칸처럼 1을 넘는 값 없음(셰이더 길을 타지 않음).
//   3) 서울로 돌아오면 서울 택시 색이 그대로 돌아온다. 교통 차 메시(traffic-*) 수는 그대로.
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

const LP = TM.taxiPal;
assert.ok(['대구', '부산', '광주', 'generic'].every(k => Array.isArray(LP?.[k]) && LP[k].length >= 4 && LP[k].every(h => Number.isInteger(h) && h >= 0 && h <= 0xffffff)), 'taxi palettes');
const raw = a => { const c = a.im.instanceColor.array; return [c[a.slot * 3], c[a.slot * 3 + 1], c[a.slot * 3 + 2]]; };
const taxiIM = () => scene.getObjectsByProperty('name', 'traffic-taxi')[0];
const all = () => { const im = taxiIM(), c = im.instanceColor.array, o = []; for (let i = 0; i < im.instanceColor.count; i++) o.push([c[i * 3], c[i * 3 + 1], c[i * 3 + 2]]); return o; };
const lin = h => { const c = new THREE.Color().setHex(h); return [c.r, c.g, c.b]; };
const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= 1 / 255 + 1e-6);
const nMesh = () => scene.getObjectsByProperty('isInstancedMesh', true).filter(o => /^traffic-(?!metrocoach|doublecoach|villageBus)/.test(o.name)).length; // the buses of a route kind come later (bus-forms.js)
const seoul = all(), mesh0 = nMesh();
assert.ok(T.agents.some(a => a.kind === 'taxi') && seoul.length > 12, 'taxi slots (moving and parked)');
const sets = {};
for (const [name, sido, la, lo] of [['Seomyeon', '부산', 35.1578, 129.0597], ['Dongseongno', '대구', 35.8690, 128.5960], ['Chungjangno', '광주', 35.1488, 126.9152], ['Jeonju', '전북', 35.8175, 127.1480]]) {
  const X = (lo - O.lon) * O.kx, Z = (O.lat - la) * O.kz;
  scene.userData.xs = stopsNear(X, Z); scene.userData.xsV = (scene.userData.xsV | 0) + 1;
  await load(X, Z); st.pos.set(X, 0, Z); T.onTeleport(st.pos);
  for (let k = 0; k < 60; k++) T.update(1 / 30, st.pos, null, null);
  assert.equal(kr.detectRegion(la, lo).sido, sido);
  const P = (LP[sido] || LP.generic).map(lin), cs = all();
  assert.ok(cs.every(c => c.every(v => v <= 1)), `${name}: plain colours (no shader livery path)`);
  assert.ok(cs.every(c => P.some(p => near(c, p))), `${name}: every taxi slot in the ${LP[sido] ? sido : 'generic'} palette`);
  const used = new Set(cs.map(c => P.findIndex(p => near(c, p))));
  sets[sido] = [...new Set(cs.map(c => c.map(v => v.toFixed(3)).join()))].sort().join('|');
  const act = T.agents.filter(a => a.kind === 'taxi' && a.active).length;
  console.log(`[info] ${name} (${sido}): ${cs.length} taxi slots (${act} moving active), ${used.size} palette entries used, ${LP[sido] ? 'city' : 'generic'} palette #${(LP[sido] || LP.generic).map(h => h.toString(16)).join(' #')}`);
  assert.ok(used.size >= 3, 'colour variety');
}
assert.ok(sets['부산'] !== sets['대구'] && sets['대구'] !== sets['광주'] && sets['부산'] !== sets['광주'], 'Busan, Daegu and Gwangju taxi colours differ');
st.pos.set((126.9769 - O.lon) * O.kx, 0, (O.lat - 37.5759) * O.kz); loaded.clear(); cc++; T.onTeleport(st.pos);
for (let k = 0; k < 30; k++) T.update(1 / 30, st.pos, null, null);
assert.ok(all().every((c, i) => near(c, seoul[i])), 'Seoul taxi colours restored');
assert.equal(nMesh(), mesh0, 'no extra meshes');
T.dispose();
console.log(`[PASS] regional taxi colours: Busan, Daegu and Gwangju taxis in their own generic palettes, Jeonju generic, plain instance colours (no shader change), Seoul colours restored, no extra meshes (${mesh0})`);
process.exit(0);
