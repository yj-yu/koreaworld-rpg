// 지방 군 지역 낮 시간 오토바이(V27, moto 종류: scooter_125 "cub" 모양, public/traffic-ext/freight.js 'rural' 구역, scripts/patches/rural-moto.mjs).
// 실제 public/korea 근거리 청크로 교통 관리자를 돌린다(시군구는 korea 스트리머 detectRegion).
//   1) 양평읍(경기 양평군) 낮 10시부터 16시까지 여섯 시각: moto가 달리고, c4 도로에서 나타나 c4를 골라 달림(이어지는 c4가 없을 때만 다른 길, 표본 90 % 넘게 c4), c4 도로 위 차 가운데 몫(추정)을 잰다.
//   2) 같은 곳 밤 22시: moto 0(낮에만).
//   3) 부산 서면(광역시, 군 아님) 낮: moto 0. 4) 서울(지방 도로망 없음): moto 0.
//   5) 모양: 교통 팩 scooter_125:cub(짐받이 상자와 분리된 운전자, 한 대와 운전자 합계 삼각형 20,000 이하), 주차 모델과 운행 모델 확인.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack, parkedGeometry } from '../src/fleet/models.js';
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

// 1) 모양,행
for (const [k, f, lo, hi, z] of [['container', 'container', 16, 17, 'port'], ['mixer', 'mixer', 9, 10, 'site']]) {
  const row = TM.agentSpec.find(r => r[0] === k);
  assert.ok(row && row[1] === 'truck_1t' && row[2] === f && row[3] > 0 && !row[4] && row.length === 8 && TM.freightSpec?.[k]?.z === z && TM.freightSpec[k].len >= lo && TM.freightSpec[k].len <= hi, `${k} agentSpec row and freightSpec`);
  const g = parkedGeometry('truck_1t', f), P = g.attributes.position, C = g.attributes.color; let z0 = 1e9, z1 = -1e9, win = 0, red = 0;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), zz = P.getZ(i), r = C.getX(i), gg = C.getY(i), b = C.getZ(i); z0 = Math.min(z0, zz); z1 = Math.max(z1, zz); if ((Math.abs(x) > 1.2 || Math.abs(zz) > 4.8) && y > 1.4 && b > .1 && gg > r * 1.7) win++; if (y > 1.5 && Math.abs(r - .6) < .03 && gg < .03) red++; }
  assert.ok(z1 - z0 >= lo && z1 - z0 <= hi, `${k} length ${(z1 - z0).toFixed(2)} m`);
  assert.equal(win, 0, `${k} vertices caught by the bus window rule`); assert.equal(red, 0, `${k} vertices caught by the red lamp rule`);
}

const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const chunksAt = async (X, Z, R = 3) => {
  const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), m = new Map();
  for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) { const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw); m.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; })); }
  return m;
};
async function run(la, lo, secs, hour = 12) {
  const X = (lo - O.lon) * O.kx, Z = (O.lat - la) * O.kz, full = await chunksAt(X, Z);
  let cc = 1;
  const streamer = { korea: kr, get committedCount() { return cc; }, *roadWaysAround(x, z, r) { for (const [k, v] of full) { const [a, b] = k.split(',').map(Number); if (Math.abs((a + .5) * CHUNK_SIZE - x) < r + CHUNK_SIZE && Math.abs((b + .5) * CHUNK_SIZE - z) < r + CHUNK_SIZE) yield* v; } }, roadSegsAround: () => [] };
  const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
  globalThis.__game = { env: { tod: 'noon' }, hour };
  const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true }, scene = new THREE.Scene();
  const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
  await T.readySignals; T.onTeleport(st.pos);
  const S = { frames: 0, moto: 0, motoBad: 0, c4: 0, motoC4: 0, motoAct: 0, turns: 0, left: 0, blind: 0 }, was = new Map(), { edges, nodes, tb } = T.graph;
  for (let f = 0; f < secs * 10; f++) {
    T.update(0.1, st.pos, null, null);
    // 갈림길마다: 이어지는 c4가 있는데 떠났는가(left), 다른 길이 있는데 막다른 길로 들어갔는가(blind)
    for (const a of T.agents) {
      if (a.kind !== 'moto' || !a.active || !a.edge) continue;
      const e = was.get(a), n = a.edge; was.set(a, n);
      if (!e || e === n || n.u !== e.v || n.c >= 4) continue;
      S.turns++;
      const ways = nodes[e.v][3].map(id => edges[id]).filter(c => c.v !== e.u && !c.cf && !tb?.has(e.id * 1048576 + c.id));
      const open = c => nodes[c.v]?.[3].some(id => edges[id].v !== c.u && !edges[id].cf);
      if (e.c >= 4 && ways.some(c => c.c >= 4)) S.left++; // 이미 큰길에 있으면 선 차로에 맞는 길로만 돌 수 있어 빼고 센다
      if (!open(n) && ways.some(open)) S.blind++;
    }
    if (f % 10 === 0) await new Promise(r => setTimeout(r, 5));
    if (f < 100 || f % 10) continue;
    S.frames++;
    let ma = 0;
    for (const a of T.agents) {
      if (!a.active || !a.edge) continue;
      const e = a.edge;
      if (e.c >= 4) { S.c4++; if (a.kind === 'moto') S.motoC4++; }
      if (a.kind === 'moto') { S.moto++; ma++; if ((!e.kr || e.c < 4) && a.motion[1] > 1) S.motoBad++; } // 신호, 줄에 서 있는 표본은 길 고르기가 아니라 뺌
    }
    S.motoAct = Math.max(S.motoAct, ma);
  }
  T.dispose();
  return { S, T, X, Z };
}

// 5) 모양
{
  const { parkedGeometry } = await import('../src/fleet/models.js');
  const g = parkedGeometry('scooter_125', 'cub'), d = parkedGeometry('scooter_125', 'dlv');
  const rider = parkedGeometry('scooter_125', 'rider');
  for (const shape of [g,d,rider]) shape.computeBoundingBox();
  console.log(`[info] scooter_125:cub ${g.attributes.position.count} vertices, height ${g.boundingBox.max.y.toFixed(2)} m (rack), length ${(g.boundingBox.max.z - g.boundingBox.min.z).toFixed(2)} m; delivery ${d.attributes.position.count}`);
  assert.ok(g.boundingBox.max.y > 1.1, 'cub bike with carrier and rider');
  assert.ok(rider.boundingBox.max.y > 1.45 && rider.boundingBox.min.y >= .35, 'rider from footboards to helmet');
  for (const bike of [g,d]) {
    assert.ok(bike.boundingBox.max.y < 1.3, 'no baked-in rider on parked bikes');
  }
  // design-principle/dynamic-assets: 디테일 10,000개까지, 일반 5,000개 안팎, 멀리 1,500개까지. 세 버전은 크기가 같다.
  for (const kind of ['dlv', 'cub']) {
    const [detail, plain, far] = ['', '~std', '~far'].map(t => { const m = parkedGeometry('scooter_125', kind + t); m.computeBoundingBox(); return m; });
    for (const [m, max] of [[detail, 10000], [plain, 5700], [far, 1500]]) assert.ok(m.index.count <= max * 3, kind + ' budget ' + m.index.count / 3);
    for (const m of [plain, far]) for (const e of ['min', 'max']) assert.ok(m.boundingBox[e].distanceTo(detail.boundingBox[e]) < .07, kind + ' keeps its size');
  }
  assert.ok(TM.agentSpec.some(r => r[0] === 'moto' && r[1] === 'scooter_125' && r[2] === 'cub') && TM.freightSpec.moto?.z === 'rural');
}
// 1) 양평읍 낮
// 오토바이는 읍내에 두 대뿐이라 c4가 끝난 곳에서 어느 길로 갔는지에 따라 70초 표본의 몫이 0~13 %로 흔들린다(신호 시간만 바뀌어도 달라진다).
//   그래서 갈림길마다 고른 길을 하나씩 확인하고, 몫은 여섯 시각을 400초씩 잰 표본을 합쳐 본다.
const A = { S: {} };
for (const h of [10, 11, 12, 13, 15, 16]) for (const [k, v] of Object.entries((await run(37.4917, 127.4876, 410, h)).S)) A.S[k] = k === 'motoAct' ? Math.max(A.S[k] || 0, v) : (A.S[k] || 0) + v;
const share = A.S.motoC4 / Math.max(1, A.S.c4);
console.log(`[info] Yangpyeong-eup (county town) six hours from 10:00 to 16:00, 400 s each: moto ${A.S.moto} samples, up to ${A.S.motoAct} at once, ${A.S.motoBad} off c4 roads; ${A.S.turns} turns onto other roads, ${A.S.left} off a c4 road that goes on, ${A.S.blind} into a cul-de-sac; share of vehicles on c4 roads ${(share * 100).toFixed(1)} % (${A.S.motoC4}/${A.S.c4})`);
assert.ok(A.S.moto > 0 && A.S.motoAct >= 2, 'motorbikes run in a county town by day');
assert.ok(A.S.turns > 0, 'turns onto other roads were seen');
assert.equal(A.S.left, 0, 'never leaves the c4 roads while one goes on');
assert.equal(A.S.blind, 0, 'never into a cul-de-sac while another street goes on');
// 달리는 표본만 (신호 기다림 빼고)
assert.ok(A.S.motoBad <= A.S.moto * 0.1, `on regional c4 roads (${A.S.motoBad} of ${A.S.moto} samples elsewhere, only where no c4 road goes on)`);
assert.ok(share > 0.03 && share < 0.45, `estimated share on c4 roads ${(share * 100).toFixed(1)} %`);
// 2) 밤
const N = await run(37.4917, 127.4876, 40, 22);
console.log(`[info] Yangpyeong-eup 22:00: moto ${N.S.moto} samples`);
assert.equal(N.S.moto, 0, 'none at night');
// 3) 광역시
const B = await run(35.1578, 129.0597, 40, 10);
console.log(`[info] Busan Seomyeon 10:00 (metro city, not a county): moto ${B.S.moto} samples`);
assert.equal(B.S.moto, 0, 'none in a metro city');
// 4) 서울
const C = await run(37.5759, 126.9769, 30, 10);
assert.equal(C.S.moto, 0, 'none in Seoul');
console.log(`[PASS] rural motorbikes: older 125cc bikes with carriers in a county town by day (${(share * 100).toFixed(1)} % of c4 road vehicles, mostly on c4), none at night, in Busan or in Seoul; delivery scooter unchanged`);
process.exit(0);
