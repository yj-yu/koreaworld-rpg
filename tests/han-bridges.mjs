#!/usr/bin/env node
// [SENTINEL-10] 한강 27개 교량 지형 접합, 수면 중복 도로/AI 경로 마스킹, 세빛섬 이격 회귀 검증
import { surveyed } from '../src/han-survey.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const imp = p => import(pathToFileURL(path.join(ROOT, p)).href);
const F = await imp('src/chunk-format.js');
const HG = await imp('src/han-geo.js'), { offsetAt } = HG;
const SRC = await imp('src/han-bridges-src.js');
// 런타임 데이터 public/data/han-river.json, 노드 원천(han-bridges-src.js)과 스파인,교량 표 일치 검증 후 주입
const HAN_RIVER = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/han-river.json'), 'utf8'));
assert.deepEqual(HAN_RIVER.spine, SRC.HAN_RIVER_SPINE, 'han-river.json spine must match src/han-bridges-src.js');
assert.deepEqual(HAN_RIVER.bridges, SRC.HAN_BRIDGES, 'han-river.json bridges must match src/han-bridges-src.js');
assert.equal(HAN_RIVER.packed.length, SRC.HAN_BRIDGES.length, 'han-river.json packed profile per bridge');
HG.setHanBridgePacked(HAN_RIVER.packed);
const { HAN_BRIDGE_PROFILES, deckYAt, bridgeSurfaceAt, inHanBridgeWaterCorridor, splitPolylineOutsideHanWater, bboxTouchesHanBridges } = HG;
const { HAN_BRIDGES } = SRC;

// Dongjak south. Two distinct widening profiles, with one walkway each.
// Compare the survey, collision, and the real c_0_13 roads the worker clips.
{
  const { bridgeHit, clipDeck, replacesBuilding, pathPaint } = await imp('src/survey-surface.js');
  const { decodeChunk } = await imp('src/chunk-base.js');
  const ch = decodeChunk(Uint8Array.from(fs.readFileSync(path.join(ROOT, 'public/chunks/c_0_13.bin'))).buffer);
  assert.deepEqual(ch.buildings.flatMap(({pts, h}, i) => replacesBuilding(ch,pts,pts.length/2,h) ? [i] : []), [3,10]);
  for (const i of [3,10]) {
    const {pts,h} = ch.buildings[i], n = pts.length/2;
    assert.ok(!replacesBuilding({...ch,tx:1},pts,n,h) && !replacesBuilding(ch,pts,n,h+1));
  }
  const b = HG.getWorkerBridges()[12], d = b.decks[0];
  const hit = bridgeHit({hanBridges:HG.getWorkerBridges()}, () => true);
  const sl = (x,z) => (x-b.x1)*b.ux+(z-b.z1)*b.uz;
  const pt = (s,l) => {
    l += offsetAt(b.curve,s);
    return [b.x1+b.ux*s+b.nx*l, b.z1+b.uz*s+b.nz*l];
  };
  const push = (s,l) => {
    const [x,z] = pt(s,l), p = {x,z};
    return HG.pushBridgeWalls(p,.35,deckYAt(d,s),{});
  };
  // Outside of A4 sidewalks 715001 and 715002. The safety hatch,
  // parking aisle and full stalls do not fit between the old railings.
  for (const [s,w,e] of [[-30,38.91,38.7],[0,38.83,38.72],[35,38.79,38.64],
    [45,37.67,38.18],[60,34.14,34.43],[77,29.32,29.68],[95,24.25,24.52]]) {
    for (const [i,edge] of [w,e].entries())
      assert.ok(Math.abs(offsetAt(d.bays[i].edge,s)-edge)<.25, 'sidewalk at Dongjak '+[s,i]);
  }
  // The two legs of the normal exit sign would stand in the outer lanes.
  // Follow the live road profile even when it loads after the sign atlas.
  const { bridgeExit } = await imp('public/props-ext/exit-signs.js');
  const exits = JSON.parse(fs.readFileSync(path.join(ROOT,'public/data/exit-signs.json'),'utf8')).s;
  const locate = geo => exits.map(([x,z,dx,dz]) => bridgeExit(geo,x,z,dx,dz)).filter(Boolean);
  assert.equal(locate({profiles:[]}).length,0);
  const [sign,...others] = locate(HG.hanDecks());
  assert.ok(sign && !others.length);
  const geo = HG.hanDecks();
  assert.deepEqual(bridgeExit(geo,204,6767,-.538,.843),sign);
  assert.equal(bridgeExit(geo,204,6767,.538,-.843),undefined,'opposite direction');
  assert.equal(bridgeExit(geo,178,6793,-b.ux,-b.uz),undefined,'parking approach');
  const { cx,cz,ux,uz,arm,bottom,y } = sign;
  const s = sl(cx,cz), {edge,out} = d.bays[0];
  const lateral = (cx-b.x1)*b.nx+(cz-b.z1)*b.nz-offsetAt(b.curve,s);
  assert.ok(ux*b.ux+uz*b.uz<-.999 && bottom>5 && Math.abs(y-deckYAt(d,s))<.01);
  assert.ok(lateral>offsetAt(out,s) && lateral<offsetAt(out,s)+3.4);
  const foot = pt(s,-offsetAt(edge,s)+.25);
  assert.ok(Math.hypot(foot[0]-cx+uz*arm,foot[1]-cz-ux*arm)<.01,'post on parapet');
  // Inner yellow B2 pairs (NGII HD Map, KOGL Type 1), in the original frame.
  for (const [s,a,c] of [[0,-8.1,5.6],[1070,-11.3,2.2]]) {
    for (const [i,w] of d.bays.entries())
      assert.ok(Math.abs(offsetAt(b.curve,s) + offsetAt(w.in,s) - [a,c][i]) < .25);
  }
  for (const [i,e] of [-1,1].entries()) {
    const {edge,cafe:[s,l],n} = d.bays[i], h = offsetAt(edge,s), y = deckYAt(d,s);
    assert.deepEqual(n[1],[i ? 112 : 76,3]);
    const link = pt(s,e*(h+3));
    assert.ok(Math.abs(HG.deckHeightAt(...link,y)-y)<.01);
    assert.equal(HG.deckHeightAt(...link,y-9),-Infinity);
    assert.equal(bridgeSurfaceAt(...link,0,Infinity,true),null);
    assert.ok(Math.abs(HG.bridgeCeilAt(...link,y-4,y)-(y-d.t))<.01);
    assert.equal(bridgeSurfaceAt(...pt(s+3,e*(h+3)),0),null);
    assert.ok(!push(s,e*h) && push(s-3,e*h) && push(s+1.8,e*(h+3)) && push(s-1.8,e*(l-7)));
    assert.ok(push(170,e*20) && push(170, offsetAt(d.walls[i],170)));
    for (const [k,r] of edge) {
      assert.ok(hit(...pt(k,e*(r-.8)), b.ux,b.uz,3));
      assert.ok(!hit(...pt(k,e*(r+2.5)), b.ux,b.uz,3));
    }
  }
  function clipped(index) {
    const r = ch.roads[index], P=[];
    for (let i=0; i<r.pts.length; i+=2) P.push([r.pts[i],r.pts[i+1]]);
    return clipDeck(r, P, hit, () => 11, (x,z,a,c) => {
      const m = Math.hypot(a-x,c-z);
      return [(a-x)/m,(c-z)/m,m];
    }, (a,c,t) => a.map((v,i) => v+(c[i]-v)*t), null, [P]);
  }
  for (const id of [11,23]) {
    const p = clipped(id);
    assert.equal(p.length,1,'one continuous approach '+id);
    const end = Math.max(...p[0].map(x => sl(...x)));
    assert.ok(Math.abs(end-(d.sA+4))<.2,'no second ramp through the parking deck '+end);
  }
  for (const id of [10,12,13,15,24]) {
    const [p,...rest] = clipped(id), v = ch.roads[id].pts;
    assert.deepEqual(rest,[]);
    assert.deepEqual(p[0],Array.from(v.slice(0,2)));
    const bay = id===12 ? 0 : id===13 ? 1 : -1;
    if (bay<0) assert.deepEqual(p.at(-1),Array.from(v.slice(-2)));
    else {
      const [k,l] = d.bays[bay].cafe, [x,z] = pt(k,(bay?1:-1)*(l-5.85));
      assert.ok(Math.hypot(x-p.at(-1)[0],z-p.at(-1)[1])<.35,'path reaches the lift');
    }
    const r = {w:ch.roads[id].w}, calls=[];
    assert.ok(pathPaint(ch,p,r,p,r.w,.03,(...a)=>calls.push(a),x=>x));
    assert.equal(calls.length,1);
    assert.equal(r.w,1); assert.equal(calls[0][1],1); assert.equal(calls[0][4],0);
    assert.ok(ch.roads[id].w>3,'keep the source chunk intact');
  }
  assert.ok(!clipped(31)[0].liftPath,'leave Hangang south cycleway intact');
}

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
      const P = s => { const l = b.name==='청담대교' ? offsetAt(b.curve, s) : 0; return [b.x1 + b.ux * s - b.uz * l, b.z1 + b.uz * s + b.ux * l]; };
      const [ex, ez] = P(sEnd), endGap = deckYAt(d, sEnd) - H(ex, ez);
      const [fx, fz] = P(sEnd + dir * 8), footGap = deckYAt(d, sEnd + dir * 8) - H(fx, fz);
      if (d.abutA && dir === 1 || d.abutB && dir === -1) { fails.push(`${b.name} 교대 처리(접지 실패)`); continue; }

      // Banpo's upper south deck continues on two raised carriageways.
      // Check both physical joins on actual worker geometry below.
      if (b.name==='반포대교' && d===b.decks[0] && dir===1) {
        assert.equal(sEnd,129);
        assert.ok(endGap>10 && footGap>10);
        assert.ok(Math.abs(deckYAt(d,sEnd)-24.3)<.01);
        assert.ok(Math.abs(deckYAt(d,sEnd+8)-24.17)<.05);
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
      // Surveyed decks (src/han-survey.js) run on as viaducts at the height of the lanes.
      const row = d===b.decks[0] && surveyed[HAN_BRIDGE_PROFILES.indexOf(b)];
      if (row) {
        const [s,y] = dir===1 ? row[0] : row.at(-1);
        assert.equal(sEnd,s);
        assert.ok(Math.abs(deckYAt(d,s)-y)<.01 && endGap>-.35,b.name+' surveyed end '+[s,endGap]);
        // North of Guri Amsa and Gangdong the map ends, so these two come down to the ground there.
        const lands = dir===-1 && ['구리암사대교','강동대교'].includes(b.name);
        assert.equal(AUDIT.bridges[HAN_BRIDGE_PROFILES.indexOf(b)].decks[0]['viaduct'+(dir===1 ? 'A' : 'B')],!lands);
        if (lands) assert.ok(endGap<.5,b.name+' landing '+endGap);
        // Line 4 runs between the two carriageways of Dongjak, about half a metre over them.
        if (b.name==='동작대교') for (const [,a,c] of HAN_RIVER.rail[12]) {
          const at=([x,z])=>(x-b.x1)*b.ux+(z-b.z1)*b.uz, q=s+dir*8, delta=a[2]+(c[2]-a[2])*(q-at(a))/(at(c)-at(a))-deckYAt(d,q);
          assert.ok(delta>.45 && delta<.8, `Dongjak rail gap ${delta} at ${q}`);
        }
        joined++;
        continue;
      }
      // These ends run on over the riverside expressways as viaducts, so the approach roads keep the deck height.
      const raised=({반포대교:[,27.8]})[b.name]?.[dir>0 ? 0 : 1];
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
          if (d===b.decks[0]) assert.ok(Math.abs(y-37.55)<.26);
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
// The map and road tiles store slightly different versions of each
// junction. Follow full-width buses along every lane through both seams.
{
  const { laneCount, laneOffset } = await imp('src/traffic/lanes.js');
  const { sampleEdgeAt } = await imp('src/traffic/road-graph.js');
  const b = HG.getWorkerBridges()[12], d = b.decks[0], Q = [];
  const { mapRoads, places, zones, mapOW, mapW } = manifest;
  const original = JSON.stringify(mapRoads);
  const G = buildRoadGraph(mapRoads,places,zones,mapOW,mapW,manifest);
  assert.equal(JSON.stringify(mapRoads),original,'shared map roads changed');
  const reaches = e => {
    const r = mapRoads[e.ri];
    if (r && r[0] <= 1 && mapOW[e.ri] === '1') for (let i=2; i<r.length; i+=2)
      if (b.fit[r[i+1]]?.[0] === r[i]) return true;
  };
  const safety=[[-41.8,27.7],[-23,25.59],[-18,25.36],[31,25.26],[34,24.96],[44.8,21.03]];
  const lanes = new Set();
  let samples = 0;
  for (const e of G.edges.filter(reaches)) {
    const n = laneCount(e);
    for (let i=0; i<=e.L; i++) {
      sampleEdgeAt(e,[i],Q);
      for (let k=0; k<n; k++) {
        const o = laneOffset(e,k,2.5,i);
        const a = Q[0]-Q[3]*o-b.x1, c = Q[1]+Q[2]*o-b.z1;
        const s = a*b.ux+c*b.uz;
        if (s<d.sA || s>d.sB) continue;
        const l = a*b.nx+c*b.nz-offsetAt(b.curve,s), side = +(l>0);
        assert.ok(e.bridge && e.deckLanes===n);
        assert.ok(Math.abs(l)>Math.abs(offsetAt(d.walls[side],s))+.14+1.25, 'bus over the railway at '+s);
        assert.ok(Math.abs(l)+1.25<offsetAt(d.bays[side].edge,s)-2.45, 'bus on the footway at '+s);
        if (s>=-7 && s<=20)
          assert.ok(Math.abs(l)+1.25<offsetAt(d.bays[side].edge,s)-(side ? 7.7 : 6.63),'bus across a parking space');
        if (l>0 && s>=-41.8 && s<44.8) {
          const edge=offsetAt(safety,s);
          assert.ok(l+1.25<offsetAt(d.bays[1].out,s) || l-1.25>edge,'bus across the B2 safety zone at '+s);
        }
        lanes.add(n); samples++;
      }
    }
  }
  assert.deepEqual([...lanes].sort(),[1,2,3]);
  assert.ok(samples>7000,'missing Dongjak through traffic');
}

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
