// 지방 화물 교통(scripts/patches/freight-agents.mjs agentSpec, public/traffic-ext/freight.js 구역, scripts/lib/fleet-bake/models.js 모양) 검사:
//   1) 모양: container 16~17 m, mixer 9~10 m, 교통 셰이더 버스 창,빨강 판정에 걸리는 정점 없음, agentSpec 행(구역, 길이).
//   2) 부산 근처 경부고속도로(양산 35.335, 129.045, 실제 public/korea 타일로 만든 근거리 청크): 90초 돌려 고속도로(c 0) 위 차 가운데 컨테이너 트럭 비율을 재고,
//      컨테이너는 모두 구역 안 지방 c 0~2 간선 위.
//   3) 대전 둔산(구역 밖): 컨테이너 0대.
//   4) 공사장 근처(site-veh 덤프 자리가 있는 지방 도시): 레미콘이 공사장 800 m 안 c2~c4 간선에만 나타남(덤프는 주차 전용 그대로), 02시에는 0대.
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
  const streamer = { get committedCount() { return cc; }, *roadWaysAround(x, z, r) { for (const [k, v] of full) { const [a, b] = k.split(',').map(Number); if (Math.abs((a + .5) * CHUNK_SIZE - x) < r + CHUNK_SIZE && Math.abs((b + .5) * CHUNK_SIZE - z) < r + CHUNK_SIZE) yield* v; } }, roadSegsAround: () => [] };
  const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
  globalThis.__game = { env: { tod: 'noon' }, hour, weekday: 3 }; // a Wednesday: building sites work (Sundays, holidays: tests/freight-days.mjs)
  const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true }, scene = new THREE.Scene();
  const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
  await T.readySignals; T.onTeleport(st.pos);
  const S = { frames: 0, c0: 0, c0Cont: 0, cont: 0, mix: 0, dump: 0, contBad: 0, siteBad: 0, kinds: {} };
  for (let f = 0; f < secs * 10; f++) {
    T.update(0.1, st.pos, null, null);
    if (f % 10 === 0) await new Promise(r => setTimeout(r, 5));
    if (f < 100 || f % 10) continue;
    S.frames++;
    for (const a of T.agents) {
      if (!a.active || !a.edge) continue;
      const e = a.edge;
      if (e.c === 0) { S.c0++; if (a.kind === 'container') S.c0Cont++; S.kinds[a.kind] = (S.kinds[a.kind] || 0) + 1; }
      if (a.kind === 'container') { S.cont++; if (!e.kr || e.c > 2) S.contBad++; if (e.c) S.contLocal = (S.contLocal || 0) + 1; }
      if (a.kind === 'mixer' || a.kind === 'dump') { S[a.kind === 'mixer' ? 'mix' : 'dump']++; }
    }
  }
  return { S, T, X, Z };
}

// 2) 양산(경부고속도로 부산 구간)
const B = await run(35.335, 129.045, 90);
const share = B.S.c0Cont / Math.max(1, B.S.c0);
console.log(`[info] Gyeongbu near Busan (Yangsan), 80 s sampled: ${B.S.c0} vehicle samples on the expressway (c 0), ${B.S.c0Cont} container (${(share * 100).toFixed(1)} %); by kind on c 0 ${JSON.stringify(B.S.kinds)}; containers ${B.S.cont} samples, ${B.S.contBad} off zone roads`);
assert.ok(B.S.c0 > 200, `expressway traffic near Busan (${B.S.c0} samples)`);
assert.ok(share >= 0.05, `container share on the expressway near Busan ${(share * 100).toFixed(1)} %`);
assert.equal(B.S.contBad, 0, 'containers only on regional c 0..2 roads');

// 3) 대전 둔산(구역 밖)
const D = await run(36.351, 127.385, 40);
assert.equal(D.S.cont, 0, `no container trucks in Daejeon (${D.S.cont})`);
console.log(`[info] Daejeon Dunsan (outside the port zone): containers ${D.S.cont}, mixers ${D.S.mix}, dumps ${D.S.dump} samples`);

// 4) 공사장 근처: site-veh 덤프 자리가 많은 지방 칸 하나
{
  const T6 = 6000, q = T6 / 4e4, cnt = new Map();
  for (const f of fs.readdirSync('public/data/site-veh').filter(f => /^p_-?\d+_-?\d+\.bin$/.test(f))) {
    const [, X6, Z6] = f.match(/^p_(-?\d+)_(-?\d+)/).map(Number), b = fs.readFileSync('public/data/site-veh/' + f);
    for (let i = 0, n = b.readUInt32LE(4); i < n; i++) { const o = 8 + i * 6; if (b[o + 5] !== 7) continue; const x = X6 * T6 + b.readUInt16LE(o) * q, z = Z6 * T6 + b.readUInt16LE(o + 2) * q; if (x > -20000 && x < 30000 && z > -25000 && z < 20000) continue; const k = Math.floor(x / 1000) + ',' + Math.floor(z / 1000); cnt.set(k, (cnt.get(k) || 0) + 1); }
  }
  const [k] = [...cnt].sort((a, b) => b[1] - a[1])[0], [cx, cz] = k.split(',').map(Number), sx = (cx + .5) * 1000, sz = (cz + .5) * 1000;
  const la = O.lat - sz / O.kz, lo = sx / O.kx + O.lon, R = await run(la, lo, 60);
  let bad = 0, n = 0;
  const FX = await import('../public/traffic-ext/freight.js'), F = FX.createFreight({ assetUrl: p => p, origin: O }); F.update(sx, sz); await new Promise(r => setTimeout(r, 300));
  for (const a of R.T.agents) if (a.active && a.edge && a.kind === 'mixer') { n++; if (!a.edge.kr || a.edge.c < 2 || a.edge.c > 4 || !F.nearSite(a.edge.mx, a.edge.mz, 800)) bad++; }
  console.log(`[info] construction area ${la.toFixed(4)},${lo.toFixed(4)} (${cnt.get(k)} site dumps in 1 km): mixer ${R.S.mix}, dump ${R.S.dump} samples; ${n} active now, ${bad} off site roads`);
  assert.ok(R.S.mix > 0, 'mixers near a construction site');
  assert.equal(R.S.dump + B.S.dump + D.S.dump, 0, 'site dumps stay parked (tests/site-vehicles.mjs count 0)');
  assert.equal(bad, 0, 'site trucks only on c2..c4 roads within 800 m of a site');
  // 항만 밖 컨테이너 트레일러는 고속도로 장거리 화물(freight.js haulOn)이라 고속도로(c 0)에만
  assert.equal(R.S.contLocal || 0, 0, 'away from the port zone container rigs only on the expressway');
  const N = await run(la, lo, 40, 2);
  console.log(`[info] same construction area at 02:00: mixer ${N.S.mix} samples (site work by day only, 7 to 19 h)`);
  assert.equal(N.S.mix, 0, 'no mixers at night');
}
console.log(`[PASS] freight traffic: container share on the Gyeongbu near Busan ${(share * 100).toFixed(1)} % of expressway vehicles, 0 off zone; none in Daejeon; site trucks only near construction sites`);
process.exit(0);
