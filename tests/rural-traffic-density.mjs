// 지방 차 무리가 자리의 길 양을 따른다 (public/traffic-ext/regional.js placeK, src/traffic/index.js plK): 반경 500 m 길이 적은 시골에서는
// 차가 적고 도시는 그대로. 예전: 보성 시골 3.3 km 길에 차 56대(17대/km, 경찰차 4대 포함), 서면 41.9 km에 61대(1.46대/km).
// 시골 버스도 같은 몫으로 줄고 배차가 늘어난다(regional.js busesOut, busHeadway k). 큰 아파트 단지는 시군구 인구 밀도가 바닥(popK).
// Run: node tests/rural-traffic-density.mjs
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
const ROOT = process.cwd();
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin;
globalThis.fetch = async url => { const u = String(url), s = u.startsWith('file:') ? '' : u.replace(/^\.?\//, ''), fp = u.startsWith('file:') ? new URL(u).pathname : path.join(ROOT, 'public', s); if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } return { ok: false, status: 404 }; };
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p }); await kr.readyP;
const loaded = new Map(); let cc = 1;
const streamer = { get committedCount() { return cc; }, *roadWaysAround(x, z, r) { const x0 = Math.floor((x - r) / CHUNK_SIZE), x1 = Math.floor((x + r) / CHUNK_SIZE), z0 = Math.floor((z - r) / CHUNK_SIZE), z1 = Math.floor((z + r) / CHUNK_SIZE); for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) yield* (loaded.get(tx + ',' + tz) || []); }, roadSegsAround: () => [] };
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
setTrafficMeta(JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8'))); await loadTrafficPack('models/traffic-pack.fmb');
const ws = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8'));
globalThis.__game = { env: { tod: 'noon' }, hour: 12, weekday: 3 };
const st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const T = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals; T.update(1/30, st.pos, null, null);

const { placeK, busesOut, busHeadway, popK } = await import('../public/traffic-ext/regional.js');
// 아파트 단지: 길이 적어도 시군구 인구 밀도가 바닥(korea-gov.json). 고양 3,969명/km² -> 0.5, 보성 55 -> 0.007
assert.equal(popK(8000), 1); assert.equal(popK(4000), 0.5); assert.ok(popK(55) < 0.01);
{ const xy = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz]; placeK([], ...xy(37.6682, 126.7654), O); await new Promise(r => setTimeout(r, 300));
  const il = placeK([], ...xy(37.6682, 126.7654), O), bs = placeK([], ...xy(34.80, 127.13), O);
  console.log(`[info] floor by population density: Ilsan ${il.toFixed(2)}, Boseong ${bs.toFixed(2)}`);
  assert.ok(il > 0.45 && il < 0.55 && bs < 0.05, 'Goyang apartments keep half the traffic, Boseong stays rural'); }
// 시골 버스: 같은 자리 몫으로 줄고 보이는 배차는 늘어난다 (180분까지)
assert.equal(busesOut(12, 10, 3), 12); assert.equal(busesOut(12, 10, 3, 0.4), 5); assert.equal(busesOut(12, 10, 3, 0.03), 1);
assert.equal(busHeadway(15, 10, 3), 15); assert.equal(busHeadway(15, 10, 3, 0.4), 38); assert.equal(busHeadway(15, 10, 3, 0.03), 180);
assert.equal(placeK([], 0, 0), 0.03, 'no roads: the floor');
assert.equal(placeK([{ kr: 1, c: 0, L: 5000, mx: 0, mz: 0 }], 0, 0), 1, '5 km of expressway counts as a city');
assert.equal(placeK([{ kr: 1, c: 3, L: 5000, mx: 0, mz: 0 }, { kr: 1, c: 3, L: 5000, mx: 900, mz: 0 }], 0, 0), (5 / 25) ** 1.5, 'only within 500 m');
const R = {};
for (const [name, la, lo] of [['seomyeon', 35.1578, 129.0597], ['boseong', 34.80, 127.13]]) {
  const X = (lo - O.lon) * O.kx, Z = (O.lat - la) * O.kz, ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE);
  loaded.clear();
  for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) { const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw); loaded.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; })); }
  cc++; st.pos.set(X, 0, Z); T.onTeleport(st.pos);
  for (let k = 0; k < 30 * 60; k++) { T.update(1 / 30, st.pos, null, null); if (k % 60 === 0) await new Promise(r => setTimeout(r, 5)); }
  let km = 0; for (const e of T.graph.edges) if (e && e.kr && !e.dead && Math.hypot(e.mx - X, e.mz - Z) < 500) km += e.L / 1000;
  const near = T.agents.filter(a => a.active && !a.off && !a.isBus && Math.hypot(a.motion[4] - X, a.motion[6] - Z) < 500);
  R[name] = { km, cars: near.length, police: near.filter(a => a.police).length };
  console.log(`[info] ${name}: ${km.toFixed(1)} km of road within 500 m, ${near.length} cars (${(near.length / km).toFixed(2)} per km), police ${R[name].police}`);
}
assert.ok(R.seomyeon.cars >= 45, 'the city keeps its traffic');
assert.ok(R.boseong.km < 6 && R.boseong.cars <= 5 && R.boseong.police <= 1, 'a few cars on the country roads');
assert.ok(R.boseong.cars / R.boseong.km < R.seomyeon.cars / R.seomyeon.km, 'fewer cars per km in the country than in the city');
console.log(`[PASS] traffic by place: Seomyeon ${R.seomyeon.cars} cars, Boseong countryside ${R.boseong.cars}`);
process.exit(0);
