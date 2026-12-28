#!/usr/bin/env node
// [SENTINEL-10] 한강 27개 교량 지형 접합, 수면 중복 도로/AI 경로 마스킹, 세빛섬 이격 회귀 검증
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const imp = p => import(pathToFileURL(path.join(ROOT, p)).href);
const F = await imp('src/chunk-format.js');
const HG = await imp('src/han-geo.js');
const SRC = await imp('src/han-bridges-src.js');
// 런타임 데이터 public/data/han-river.json, 노드 원천(han-bridges-src.js)과 스파인,교량 표 일치 검증 후 주입
const HAN_RIVER = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/han-river.json'), 'utf8'));
assert.deepEqual(HAN_RIVER.spine, SRC.HAN_RIVER_SPINE, 'han-river.json spine must match src/han-bridges-src.js');
assert.deepEqual(HAN_RIVER.bridges, SRC.HAN_BRIDGES, 'han-river.json bridges must match src/han-bridges-src.js');
assert.equal(HAN_RIVER.packed.length, SRC.HAN_BRIDGES.length, 'han-river.json packed profile per bridge');
HG.setHanBridgePacked(HAN_RIVER.packed);
const { HAN_BRIDGE_PROFILES, deckYAt, bridgeSurfaceAt, inHanBridgeWaterCorridor, splitPolylineOutsideHanWater, bboxTouchesHanBridges } = HG;
const { HAN_BRIDGES } = SRC;

// The height and lateral samples use the same station lookup. Exact
// joints belong to the preceding span, including at a repeated station.
assert.equal(HG.offsetAt(undefined, 20), 0);
assert.equal(HG.offsetAt([[9, 13]], 50), 13);
const profiles = HAN_BRIDGE_PROFILES.flatMap(b => [b.curve, ...b.decks.map(d => d.grade)]).filter(Boolean);
for (const curve of [...profiles, HG.jamsilSide, [[0, 6], [1, 9], [1, 4], [3, 5]]]) {
  for (let i = 1; i < curve.length; i++) {
    const [a, y] = curve[i - 1], [b, z] = curve[i];
    assert.ok(b >= a, 'bridge stations must be ordered');
    if (a === b) continue;
    for (const s of [a + (b - a) * .25, b]) {
      assert.equal(HG.offsetAt(curve, s), y + (z - y) * ((s - a) / (b - a)));
    }
  }
  assert.equal(HG.offsetAt(curve, curve[0][0] - 10), curve[0][1]);
  assert.equal(HG.offsetAt(curve, curve.at(-1)[0] + 10), curve.at(-1)[1]);
}

const mapo = HAN_BRIDGE_PROFILES[8].decks[0].grade;
let reads = 0;
const measured = new Proxy(mapo, {
  get(points, key) {
    if (typeof key === 'string' && /^\d+$/.test(key)) reads++;
    return points[key];
  },
});
const station = (mapo.at(-1)[0] + mapo.at(-2)[0]) / 2;
assert.equal(HG.offsetAt(measured, station), HG.offsetAt(mapo, station));
assert.ok(reads <= Math.ceil(Math.log2(mapo.length)) + 2, 'avoid a linear scan of the Mapo deck');

// [JS-DIET] 브라우저는 교량 이름을 public/data/world-static.json(hanBridgeNames)에서 받는다, 원본 표와 순서,이름 일치 검증
assert.deepEqual(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8')).hanBridgeNames, HAN_BRIDGES.map(b => b[0]), 'world-static hanBridgeNames must match HAN_BRIDGES order');
const AUDIT = JSON.parse(fs.readFileSync(path.join(ROOT, 'audit/han-bridges.json'), 'utf8'));
HAN_BRIDGE_PROFILES.forEach((b, i) => { b.name = HAN_BRIDGES[i][0]; b.decks.forEach((d, k) => Object.assign(d, { abutA: AUDIT.bridges[i].decks[k].abutA, abutB: AUDIT.bridges[i].decks[k].abutB })); });
const CH = path.join(ROOT, 'public/chunks');
const manifest = JSON.parse(fs.readFileSync(path.join(CH, 'manifest.json'), 'utf8'));

const tiles = new Map();
function H(x, z) {
  const [tx, tz] = F.terrainTileCoords(x, z), k = tx + ',' + tz;
  if (!tiles.has(k)) { const f = path.join(CH, `height_${tx}_${tz}.bin`); tiles.set(k, fs.existsSync(f) ? F.decodeTerrainTile(fs.readFileSync(f)) : null); }
  const t = tiles.get(k); if (!t) return NaN;
  const detail = F.fineHeight(t,x,z);
  if (detail != null) return detail;
  const fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, n = t.n, A = t.heights;
  const ha = A[j * n + i], hb = A[j * n + i + 1], hc = A[(j + 1) * n + i], hd = A[(j + 1) * n + i + 1];
  return u + v <= 1 ? ha + (hb - ha) * u + (hc - ha) * v : hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v);
}

const fails = [];
// ① 양단 접합: 상판 끝단(sA/sB)은 지형 이하(매입), 접지점(끝단에서 8m 안쪽)은 지형 위 0.6m 이내
let joined = 0;
for (const b of HAN_BRIDGE_PROFILES) {
  for (const d of b.decks) {
    for (const [sEnd, dir] of [[d.sA, 1], [d.sB, -1]]) {
      const P = s => [b.x1 + b.ux * s, b.z1 + b.uz * s];
      const [ex, ez] = P(sEnd), endGap = deckYAt(d, sEnd) - H(ex, ez);
      const [fx, fz] = P(sEnd + dir * 8), footGap = deckYAt(d, sEnd + dir * 8) - H(fx, fz);
      if (d.abutA && dir === 1 || d.abutB && dir === -1) { fails.push(`${b.name} 교대 처리(접지 실패)`); continue; }

      // Dongjak south carries both directions over Olympic-daero alongside
      // the existing line 4 railheads. The clearance here is the difference
      // to the tracks, not the terrain below this elevated junction.
      if (b.name==='동작대교' && dir===1) {
        assert.ok(AUDIT.bridges[12].decks[0].viaductA);
        assert.ok(endGap>6 && footGap>6);
        assert.ok(Math.abs(d.D-d.yA) < .06*(d.sa-d.sA));
        assert.equal(HAN_RIVER.rail[12].length,2);
        const at=([x,z])=>(x-b.x1)*b.ux+(z-b.z1)*b.uz;
        for (const [a,c] of HAN_RIVER.rail[12]) for (const s of [d.sA,d.sA+8,d.sa]) {
          const rail=a[2]+(c[2]-a[2])*(s-at(a))/(at(c)-at(a));
          const delta=rail-deckYAt(d,s);
          assert.ok(delta>.45 && delta<.8, `Dongjak south rail gap ${delta} at ${s}`);
        }
        joined++;
        continue;
      }
      // Banpo's upper south deck continues on two raised carriageways.
      // Check both physical joins on actual worker geometry below.
      if (b.name==='반포대교' && d===b.decks[0] && dir===1) {
        assert.equal(sEnd,129);
        assert.ok(endGap>10 && footGap>10);
        assert.ok(Math.abs(deckYAt(d,sEnd)-24.3)<.01);
        assert.ok(Math.abs(deckYAt(d,sEnd+8)-23.96)<.05);
        joined++;
        continue;
      }
      // The through lanes at Dongho are carried over both riverbank roads.
      // A2 at the south and north joints, plus the central truss track.
      if (b.name==='동호대교') {
        const z = dir===1 ? 28.91 : 29.19;
        assert.equal(sEnd,dir===1 ? 40 : 1044);
        assert.ok(endGap>8 && footGap>7);
        for (const s of [sEnd, sEnd+dir*8]) assert.ok(Math.abs(deckYAt(d,s)-z)<.2);
        for (const line of HAN_RIVER.rail[15]) {
          for (const [x,z,h] of line.slice(1,-1)) {
            const s=(x-b.x1)*b.ux+(z-b.z1)*b.uz;
            assert.ok(Math.abs(h-.15-deckYAt(d,Math.min(d.sB,Math.max(d.sA,s))))<.01);
          }
        }
        joined++;
        continue;
      }
      // Seongsu continues above the expressways on both banks. Mean A2 lane
      // heights at the two seams. tests/han-north-ramps.mjs checks the joins.
      // So does Hannam, from 22.8 m in the south to 27.6 m in the north.
      if (b.name==='성수대교' || b.name==='한남대교') {
        const [s,y]=b.name==='한남대교' ? dir===1 ? [196,22.8] : [928,27.6] : dir===1 ? [5,28] : [829,30.7];
        assert.equal(sEnd,s);
        assert.ok(endGap>7 && footGap>7,b.name+' 하부 도로 공간 부족 '+[s,endGap,footGap]);
        assert.ok(Math.abs(deckYAt(d,s)-y)<.01 && Math.abs(deckYAt(d,s+dir*8)-y)<.2);
        assert.equal(AUDIT.bridges[HAN_BRIDGE_PROFILES.indexOf(b)].decks[0]['viaduct'+(dir===1 ? 'A' : 'B')],true);
        joined++;
        continue;
      }
      const north=({월드컵대교:[1204,24.6],성산대교:[1206,20.4],양화대교:[981,27.6],영동대교:[828,27.5]})[b.name];
      if (north && dir===-1) {
        const [s,y]=north;
        assert.equal(sEnd,s);
        assert.ok(endGap>7 && footGap>7,b.name+' elevated north end');
        assert.ok(Math.abs(deckYAt(d,s)-y)<.01);
        assert.ok(Math.abs(deckYAt(d,s-8)-y)<.31);
        assert.equal(AUDIT.bridges[HAN_BRIDGE_PROFILES.indexOf(b)].decks[0].viaductB,true);
        joined++;
        continue;
      }
      // These ends run on over the riverside expressways as viaducts, so the approach roads keep the deck height.
      const raised=({올림픽대교:[27.5,29],잠실대교:[19.5,28.5],반포대교:[,27.8],양화대교:[23.4]})[b.name]?.[dir>0 ? 0 : 1];
      if (raised && d===b.decks[0]) {
        assert.ok(Math.abs(deckYAt(d,sEnd)-raised)<.01 && endGap>-.35,b.name+' raised end '+[deckYAt(d,sEnd),endGap]);
        assert.ok(Math.abs(d.D-raised)<=.055*Math.abs(dir>0 ? d.sa-d.sA : d.sB-d.sb),b.name+' climb');
        assert.equal(AUDIT.bridges[HAN_BRIDGE_PROFILES.indexOf(b)].decks[0][dir>0 ? 'viaductA' : 'viaductB'],true);
        joined++;
        continue;
      }
      if (b.name==='원효대교' && dir===-1) {
        assert.ok(endGap>6 && footGap>6);
        assert.equal(sEnd,1380);
        for (const s of [sEnd-8,sEnd]) assert.equal(deckYAt(d,s),28.6);
        joined++;
        continue;
      }
      // The north end of Cheongdam joins two elevated roads and two
      // elevated tracks. Check the matching deck grade there instead of
      // requiring both viaducts to terminate on the terrain underneath.
      if (b.name==='청담대교' && dir===-1) {
        assert.equal(sEnd,1006);
        assert.ok(endGap>6 && footGap>5);
        for (const s of [sEnd-8,sEnd]) {
          const y=deckYAt(d,s);
          if (d===b.decks[0]) assert.ok(Math.abs(y-28.6)<.26);
          else for (const line of HAN_RIVER.rail[18]) {
            const [x,z,h]=line.at(-1), [X,Z,H]=line.at(-2);
            const at=(u,v)=>(u-b.x1)*b.ux+(v-b.z1)*b.uz;
            assert.ok(Math.abs(y-.3-H-(h-H)*(s-at(X,Z))/(at(x,z)-at(X,Z)))<.15);
          }
        }
        joined++;
        continue;
      }
      if (endGap > 0.35 || footGap > 0.8) fails.push(`${b.name} ${dir > 0 ? '시점' : '종점'} 공중 절단: end ${endGap.toFixed(2)}m foot ${footGap.toFixed(2)}m`);
      else joined++;
    }
  }
}
const banpo = HAN_BRIDGE_PROFILES.find(b => b.name === '반포대교').decks[0];
const hangang = HAN_BRIDGE_PROFILES.find(b => b.name === '한강대교').decks[0];

// ③ 세빛섬 이격
const lm = AUDIT.landmarkClearance;
for (const c of lm) if (!c.ok) fails.push(`${c.bridge} ↔ ${c.lm} 평면 관통 (clearance ${c.clearance}m)`);

// ② 워커 마스킹 시뮬레이션: 청크 도로(c≠8)를 분할한 뒤 수면 회랑 내 잔류 점 0
let maskedChunks = 0, residual = 0, removedPts = 0;
for (const name of fs.readdirSync(CH)) {
  const m = /^c_(-?\d+)_(-?\d+)\.bin$/.exec(name); if (!m) continue;
  const tx = +m[1], tz = +m[2];
  if (!bboxTouchesHanBridges(tx * 500 - 20, tz * 500 - 20, tx * 500 + 520, tz * 500 + 520)) continue;
  maskedChunks++;
  const bb = fs.readFileSync(path.join(CH, name)); const dec = F.decodeChunk(bb.buffer.slice(bb.byteOffset, bb.byteOffset + bb.byteLength));
  for (const r of dec.roads) {
    if (r.c === 8 || r.pts.length < 4) continue;
    const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]);
    const runs = splitPolylineOutsideHanWater(pts);
    for (const run of runs) for (let i = 0; i + 1 < run.length; i++) {
      const [ax, az] = run[i], [bx, bz] = run[i + 1];
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      if (inHanBridgeWaterCorridor(mx, mz)) residual++;
    }
    for (const [x, z] of pts) if (inHanBridgeWaterCorridor(x, z)) removedPts++;
  }
}
if (residual) fails.push(`수면 회랑 잔류 도로 세그먼트 ${residual}`);

// ② AI 차량 그래프: 수면 회랑 위 샘플은 반드시 교량 간선 + 상판 고도 존재
const { buildRoadGraph } = await imp('src/traffic/index.js');
const g = buildRoadGraph(manifest.mapRoads, manifest.places, manifest.zones);
let waterViol = 0, bridgeEdges = 0;
for (const e of g.edges) {
  if (e.bridge) bridgeEdges++;
  for (let i = 0; i < e.pts.length; i += 2) {
    const x = e.pts[i], z = e.pts[i + 1];
    if (inHanBridgeWaterCorridor(x, z) && (!e.bridge || bridgeSurfaceAt(x, z, 4.7) === null)) waterViol++;
  }
}
if (waterViol) fails.push(`AI 차량 수면 주행 샘플 ${waterViol}`);

const report = {
  bridges: HAN_BRIDGE_PROFILES.length,
  decks: HAN_BRIDGE_PROFILES.reduce((a, b) => a + b.decks.length, 0),
  joinedEnds: joined,
  banpoSouth: { rampM: +(banpo.sa - banpo.sA).toFixed(0), footY: banpo.yA, grade: banpo.gA },
  hangang: { northRampM: +(hangang.sB - hangang.sb).toFixed(0), southRampM: +(hangang.sa - hangang.sA).toFixed(0) },
  sebitClearance: lm.map(c => c.clearance),
  maskedChunks, removedWaterRoadPts: removedPts, residualWaterSegments: residual,
  traffic: { edges: g.edges.length, bridgeEdges, maskedHanEdges: g.maskedHanEdges, waterViolations: waterViol },
};
console.log(JSON.stringify(report, null, 2));
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
await import('./helpers/banpo-approach.mjs');
console.log('PASS han-bridges');
