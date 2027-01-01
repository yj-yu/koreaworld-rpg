#!/usr/bin/env node
// 입체 도로 구조물(public/data/road-structures.bin): 육교 상판,계단,터널 입구,지하차도 데이터 계약과 워커 빌드 회귀
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { decodeTerrainOverview, decodeTerrainTile, decodeChunk, ROOF_PALETTE, RFLAG_BRIDGE } from '../src/chunk-format.js';
import { setHanRiverData } from '../src/hanriver.js';
import { lowTiles } from '../src/streamer.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CH = path.join(ROOT, 'public/chunks');
const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };

// 1) 데이터 계약
const buf = ab(path.join(ROOT, 'public/data/road-structures.bin'));
assert.ok(buf.byteLength < 160 * 1024, `road-structures.bin ${buf.byteLength} B > 160 KB`);
const dv = new DataView(buf);
assert.equal(dv.getUint32(0, true), 0x52545352, 'RSTR magic');
const items = [], pending = {};
for (let k = 0, n = dv.getUint32(4, true), o = 8; k < n; k++) {
  const t = dv.getUint8(o), w = dv.getUint8(o + 1) / 10, m = dv.getUint16(o + 2, true), P = [], Y = [];
  o += 4;
  for (let i = 0; i < m; i++, o += 10) { P.push([dv.getInt32(o, true) / 10, dv.getInt32(o + 4, true) / 10]); Y.push(dv.getInt16(o + 8, true) / 10); }
  assert.ok(t <= 12 && m >= 2 && w > 1 && w < 19, `item ${k} header`);
  for (const y of Y) assert.ok(Number.isFinite(y) && (y > -20 || t == 6 && y == -999) && y < 900, `item ${k} y ${y}`);
  items.push({ t, w, P, Y });
  if (k == n - 1) {
    // 이름 부록: 실제 터널,지하차도 이름만
    let p = o + 2; const td = new TextDecoder();
    for (let j = 0, nn = dv.getUint16(o, true); j < nn; j++) {
      const i = dv.getUint16(p, true), len = dv.getUint8(p + 2), nm = td.decode(new Uint8Array(buf, p + 3, len));
      assert.ok(i < n && (items[i]?.t == 7 ? nm.length > 1 : /터널|지하차도|지하도로|굴다리|지하도|지하보도|나들목/.test(nm)), `name ${i} ${nm}`);
      items[i] ? items[i].nm = nm : (pending[i] = nm);
      p += 3 + len;
    }
    assert.equal(p, buf.byteLength, 'no trailing bytes after names');
  }
}
for (const [i, nm] of Object.entries(pending)) items[i].nm = nm;
// A lower-level wall of the station ramp cannot also rise 2.5 m above the square.
assert.ok(!items.some(({ t, P, w }) => t === 10 && w > 1.5 &&
  P.some(([x,z]) => x === -88.7 && z === -609) && P.some(([x,z]) => x === -87 && z === -533)),
'duplicate upper wall at Haechi Madang');
const cnt = t => items.filter(i => i.t == t).length;
assert.ok(cnt(0) >= 150, `footbridge decks ${cnt(0)}`);
assert.ok(cnt(1) >= cnt(0), `stairs ${cnt(1)}`);
assert.ok(cnt(2) >= 40, `tunnels ${cnt(2)}`);
// 진입로: 지하차도마다 둘, 그리고 평지 입구 터널의 열린 진입로(땅쪽 끝 = 터널 끝점, scripts/fix-tunnel-cover.mjs)
const tEnds = new Set(items.filter(i => i.t == 2).flatMap(i => [i.P[0], i.P.at(-1)].map(p => p.join())));
const openR = items.filter(i => i.t == 3 && tEnds.has(i.P.at(-1).join())).length;
// The Mangwon levee passage (public/structs/mangwon.js, portals through the embankment at grade) has no ramps.
const portalU = items.filter(i => i.t == 4 && i.P[0][0] === -7207 && i.P[0][1] === 1279.4).length;
assert.ok(cnt(4) >= 40 && cnt(3) - openR == (cnt(4) - portalU) * 2, `underpasses ${cnt(4)} (${portalU} levee portals), ramps ${cnt(3)}, open tunnel approaches ${openR}`);
assert.ok(openR >= 100, `open tunnel approaches ${openR}`);
assert.ok(items.filter(i => i.nm).length >= 25, 'named tunnels and underpasses');
// 터널 덮개가 땅 위로 솟지 않는다(입구 근처 제외): scripts/fix-tunnel-cover.mjs --check
execFileSync(process.execPath, [path.join(ROOT, 'scripts/fix-tunnel-cover.mjs'), '--check'], { stdio: 'inherit' });
// 진입로는 덮인 구간 입구 깊이에서 시작해 땅으로 오른다
for (const r of items.filter(i => i.t == 3 && !tEnds.has(i.P.at(-1).join()))) assert.ok(r.Y.at(-1) > r.Y[0] + 1.5, 'ramp rises to grade');

// 2) 워커: 구조물이 있는 청크를 빌드해 걸을 수 있는 상판,계단(ys)과 평면 띠 감춤 확인
let lastMsg = null;
globalThis.self = { postMessage: m => { lastMsg = m; } };
await import(pathToFileURL(path.join(ROOT, 'src/chunk-worker.js')).href);
const manifest = JSON.parse(fs.readFileSync(path.join(CH, 'manifest.json'), 'utf8'));
const OV = decodeTerrainOverview(ab(path.join(ROOT, 'public', manifest.terrain.overview)));
self.onmessage({ data: { type: 'init', grid: manifest.grid, overview: OV, hanBridges: [], roofPalette: ROOF_PALETTE, tables: WORKER_TABLES, structs: buf, sm: pathToFileURL(path.join(ROOT, 'public/structs/road-structs.js')).href } });
for (let i = 0; i < 50 && lastMsg?.type !== 'ready'; i++) await new Promise(r => setTimeout(r, 20));
assert.equal(lastMsg?.type, 'ready', 'worker ready after loading road-structs module');

// overpasses: decks a stair leads up to. The footbridges over the Cheonggyecheon lie at street level (tests/cheonggye-footbridges.mjs).
const decks = items.filter(i => i.t == 0 && items.some(s => s.t == 1 && [i.P[0], i.P.at(-1)].some(p => Math.hypot(p[0] - s.P[0][0], p[1] - s.P[0][1]) < 1)));
const pick = [0, .25, .5, .75, .99].map(f => decks[Math.floor(f * (decks.length - 1))]);
let walk = 0, flatLeft = 0;
for (const d of pick) {
  const tx = Math.floor(d.P[0][0] / 500), tz = Math.floor(d.P[0][1] / 500), f = path.join(CH, `c_${tx}_${tz}.bin`);
  if (!fs.existsSync(f)) continue;
  const tf = path.join(CH, `height_${Math.floor(tx / 2)}_${Math.floor(tz / 2)}.bin`);
  const demBuf = fs.existsSync(tf) ? ab(tf) : null;
  self.onmessage({ data: { type: 'build', id: 1, key: `${tx},${tz}`, lod: 'near', buffer: ab(f), demBuf } });
  assert.equal(lastMsg.type, 'built', `chunk ${tx},${tz}: ${lastMsg.message}`);
  const segs = lastMsg.roadSegs.filter(s => s.c == 7 && s.bridge && s.ys);
  const deck = segs.find(s => Math.hypot(s.pts[0][0] - d.P[0][0], s.pts[0][1] - d.P[0][1]) < .5);
  assert.ok(deck, `deck at chunk ${tx},${tz} is walkable`);
  walk++;
  // 육교 아래 땅 위 차도보다 4.5 m 이상 높다
  const T = demBuf ? decodeTerrainTile(demBuf, true) : null;
  if (T) {
    const ht = (x, z) => { const i = Math.round((x - T.x0) / T.cell), j = Math.round((z - T.z0) / T.cell); return i >= 0 && j >= 0 && i < T.n && j < T.n ? T.heights[j * T.n + i] : null; };
    const mid = deck.pts[deck.pts.length >> 1], g = ht(...mid);
    if (g != null) assert.ok(deck.ys[deck.ys.length >> 1] - g > 4.2, `deck clearance ${deck.ys[deck.ys.length >> 1] - g}`);
  }
  // 상판 자리에 납작한 보행 교량 띠가 남지 않는다
  const raw = decodeChunk(ab(f)).roads.filter(r => r.c >= 6 && r.flags & RFLAG_BRIDGE);
  for (const r of raw) {
    const near = (x, z) => d.P.some((p, i) => i && Math.hypot(x - (p[0] + d.P[i - 1][0]) / 2, z - (p[1] + d.P[i - 1][1]) / 2) < 2);
    if (near(r.pts[0], r.pts[1]) && lastMsg.roadSegs.some(s => s.c == 7 && !s.ys && s.pts.length > 1 && Math.hypot(s.pts[0][0] - r.pts[0], s.pts[0][1] - r.pts[1]) < .1)) flatLeft++;
  }
}
assert.ok(walk >= 3, `walkable decks checked ${walk}`);
assert.equal(flatLeft, 0, 'flat footbridge ribbons left under decks');

// 3) 계단은 땅에 닿는다
let stairOk = 0;
for (const s of items.filter(i => i.t == 1).slice(0, 60)) {
  const top = s.Y[0], bot = s.Y.at(-1);
  assert.ok(top > bot + .5, 'stairs descend from the deck');
  stairOk++;
}
assert.ok(stairOk > 10);
// 4) 터널 통과: 입구로 들어가면 터널 노면을 따라가고(땅 위로 튀지 않음), 반대쪽 끝을 지나면 풀린다
const { createTunnels } = await import(pathToFileURL(path.join(ROOT, 'public/structs/tunnels.js')).href);
globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => buf });
const v3 = (x = 0, y = 0, z = 0) => ({ x, y, z, set(a, b, c) { this.x = a; this.y = b; this.z = c; return this; }, copy(o) { return this.set(o.x, o.y, o.z); } });
const st = { mode: 'drive', car: { pos: v3(), yaw: 0, speed: 15 } }, P = v3();
let hook = null;
const holes = new Float32Array(128);
const { buildRoadGraph } = await import(pathToFileURL(path.join(ROOT, 'src/traffic/index.js')).href);
const MAN = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8'));
const TR = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/tunnel-roads.json'), 'utf8'));
const graph = buildRoadGraph(MAN.mapRoads.concat(TR), MAN.places, MAN.zones, MAN.mapOW, MAN.mapW);
const { ChunkCollider, initTerrainOverview, sampleTri, pickY, chunkTerrainOffsets } = await import('../src/streamer.js');
const collider = new ChunkCollider(), tiles = new Map();
function terrainHeightAt(x,z) {
  const t=tiles.get(Math.floor(x/1000));
  return t ? sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover) : 0;
}
const tun = createTunnels({ assetUrl: u => u, st, streamer: { collider, terrainHeightAt, preempt() {}, holes, setHeightHook: f => { hook = f; } }, surfaceAt: () => 50, traffic: { graph }, toast() {} });
await new Promise(r => setTimeout(r, 20));
assert.equal(tun.portals.filter(a => a.t != 8).length, (cnt(2) + cnt(4)) * 2, 'two portals per tunnel and underpass');
assert.equal(tun.portals.filter(a => a.t == 8).length, cnt(9) * 2, 'two portals per covered pedestrian underpass');
const T2 = items.filter(i => i.t == 2).sort((a, b) => b.P.length - a.P.length)[0], A = tun.portals.find(a => a.tu.P === tun.tunnels.find(t => t.P.length === T2.P.length && t.P[0][0] === T2.P[0][0]).P);
const polyNear = (Q, x, z) => Q.some(p => Math.hypot(p[0] - x, p[1] - z) < 3);
const walkTo = (x, z, y) => { st.car.pos.set(x, y, z); tun.update(.016, P); };
walkTo(A.x + A.ux * 2, A.z + A.uz * 2, A.y);
assert.ok(tun.inside, 'inside after entering the portal');
const mid = T2.P[T2.P.length >> 1], ym = T2.Y[T2.Y.length >> 1];
walkTo(mid[0], mid[1], ym);
assert.ok(tun.inside && Math.abs(hook(mid[0], mid[1], ym + 80) - ym) < .5, 'floor follows the tunnel, not the mountain above');
const end = T2.P.at(-1), pre = T2.P.at(-2), ux = end[0] - pre[0], uz = end[1] - pre[1], ul = Math.hypot(ux, uz);
walkTo(end[0] + ux / ul * 15, end[1] + uz / ul * 15, T2.Y.at(-1)); walkTo(end[0] + ux / ul * 16, end[1] + uz / ul * 16, T2.Y.at(-1));
assert.ok(!tun.inside, 'outside after leaving the far portal');
assert.equal(hook(mid[0], mid[1], ym + 80), ym + 80, 'mountain surface again once outside');
// AI 차량 터널 통과: mapRoads에 이은 터널 차로(scripts/add-tunnel-map-roads.mjs)가 교통 그래프 간선이 되고, 그 간선에 터널 노면 함수가 달린다
{
  assert.ok(TR.length >= 10 && TR.every(r => r[1] % 1 === .25 && r.length >= 6), `tunnel roads ${TR.length}`);
  const te = graph.edges.filter(e => e.tun);
  const untagged = graph.edges.filter(e => e.w % 1 === .25 && !e.tun && e.L > 60);
  assert.ok(untagged.length <= graph.edges.filter(e => e.w % 1 === .25).length * .5, `tunnel road edges without a floor ${untagged.length}`);
  assert.ok(te.length >= 16, `traffic edges with tunnel floor ${te.length}`);
  const inside = te.filter(e => { for (let i = 2; i < e.pts.length; i += 2) for (let j = 0; j <= 10; j++) { const y = e.tun(e.pts[i - 2] + (e.pts[i] - e.pts[i - 2]) * j / 10, e.pts[i - 1] + (e.pts[i + 1] - e.pts[i - 1]) * j / 10); if (y != null && Number.isFinite(y)) return true; } return false; });
  assert.equal(inside.length, te.length, 'every tagged edge has a tunnel floor somewhere along it');
}
// 이촌 지하차도와 이촌동 출구. 지상 출구에서 직각으로 옹벽을 가로질러
// 지하차도로 들어가지 않아야 한다. 실제 분기점부터 근경 워커와 터널을 함께 검사한다.
{
  const from = (x,z) => graph.edges.find(e => e.pts[0]===x && e.pts[1]===z && e.tun);
  const tunnel = from(-781,5268), exit = graph.edges.find(e=>e.ri===1342);
  assert.ok(tunnel?.ow && tunnel.u===exit.u && !from(-1180,5093),'이촌 서행 일방 분기');
  const out = e=>graph.nodes[e.v][3].map(i=>graph.edges[i]);
  assert.ok(out(tunnel).some(e=>e.ri===1345),'이촌 지하차도 서쪽 합류');
  const street = out(exit).find(e=>e.pts.at(-2)===-1077);
  assert.ok(street && out(street).some(e=>e.pts.at(-2)===-1138),'이촌동 출구에서 시내로 연결');
  initTerrainOverview(MAN.grid,ab(path.join(ROOT,'public',MAN.terrain.overview)));
  const ramps=[];
  for (const tx of [-3,-2]) {
    const key=tx+',10', gx=Math.floor(tx/2);
    const [demBuf,...extraDemBufs]=chunkTerrainOffsets(tx,10).map(([i,j])=>ab(path.join(CH,`height_${gx+i}_${5+j}.bin`)));
    tiles.set(gx,decodeTerrainTile(demBuf,true));
    self.onmessage({data:{type:'build',id:tx,key,lod:'near',buffer:ab(path.join(CH,`c_${tx}_10.bin`)),demBuf,extraDemBufs}});
    assert.equal(lastMsg.type,'built');
    collider.setRoad(key,lastMsg.road,lastMsg.roadSegs);
    collider.setChunk(key,lastMsg.coll);
    ramps.push(...lastMsg.roadSegs.filter(r=>r.c===0 && r.ys && (r.w===5 || r.w===8.6)));
  }
  assert.equal(graph.edges.find(e=>e.ri===1341).w,5);
  assert.ok(graph.restored.some(r=>r[2]===-957 && r.at(-2)===-1077));
  let headroom=Infinity;
  for (const w of [5,8.6]) {
    const parts=ramps.filter(r=>r.w===w).sort((a,b)=>(w===8.6?-1:1)*(a.pts[0][0]-b.pts[0][0]));
    assert.equal(parts.length,2,'이촌동 상하부 연결');
    assert.ok(Math.abs(parts[0].ys.at(-1)-parts[1].ys[0])<.03);
    for (const {pts,ys} of parts) for(let i=1;i<pts.length;i++) {
      const [a,b]=pts[i-1],dx=pts[i][0]-a,dz=pts[i][1]-b,L=Math.hypot(dx,dz);
      assert.ok(Math.abs(ys[i]-ys[i-1])<=.08*L,'이촌 경사');
      for(const off of w===8.6?[-1.8,0,1.8]:[0]) for(let k=0;k<L;k+=.5){
        const x=a+(k*dx-off*dz)/L, z=b+(k*dz+off*dx)/L;
        const y=ys[i-1]+(ys[i]-ys[i-1])*k/L;
        assert.ok(Math.abs(collider.roadAt(x,z,y+2.8,y)-y)<.25,'이촌 노면 '+[x,z,y]);
        assert.ok(!collider.push({x,z},1.606,y+.6),'이촌 램프 난간 '+[x,z,off]);
        if(w===8.6) headroom=Math.min(headroom,collider.roadCeilAt(x,z,y,y+10)-y);
      }
    }
  }
  assert.ok(headroom>=4.5 && headroom<7,'이촌 상하부 여유고 '+headroom);
  let peak=0;
  for (const path of [[tunnel],[exit,street]]) for (const off of [-1.8,0,1.8]) {
    let y,entered=false;
    for (const {pts} of path) for (let i=2;i<pts.length;i+=2) {
      const ax=pts[i-2], az=pts[i-1], dx=pts[i]-ax, dz=pts[i+1]-az;
      const L=Math.hypot(dx,dz), n=Math.ceil(4*L);
      for (let j=0;j<n;j++) {
        const x=ax+dx*j/n-dz*off/L, z=az+dz*j/n+dx*off/L;
        const h=hook(x,z,terrainHeightAt(x,z));
        y ??= h;
        const road=collider.roadAt(x,z,y+3.2,y);
        if (x>-860 && x<-790) assert.ok(Number.isFinite(road),'이촌 분기 포장 누락 '+[x,z]);
        assert.ok(!collider.push({x,z},1.606,y+.6) && collider.roadCeilAt(x,z,y,y+1.45)>=y+1.45,
          '이촌 분기 차로 막힘 '+[x,z,y]);
        const next=Math.max(h,pickY(h,road,y));
        assert.ok(Math.abs(next-y)<.25,'이촌 분기 단차 '+[x,z,y,next,h,road,off]);
        peak=Math.max(peak,Math.abs(next-y));
        y=next;
        walkTo(x,z,y);
        if (tun.inside) entered=true;
      }
    }
    assert.equal(entered,path[0]===tunnel,'이촌 진출로 지하 진입 오류');
    assert.ok(!tun.inside,'이촌 서쪽 출구 누락');
  }
  console.log('PASS 이촌 지하차도와 이촌동 진출로 최대 단차',peak.toFixed(3),'m');
}
// OSM 412420687 runs under the motorway. Walk both ways down the
// approaches and make sure all nine crossing lanes stay on their road.
{
  const bore=items.find(r=>r.t===8 && polyNear(r.P,-737,5270));
  assert.ok(bore && !bore.nm);
  const ramps=tun.portals.filter(p=>p.t===8 && polyNear(p.tu.P,-737.9,5273));
  assert.equal(ramps.length,2);
  const [a,b]=ramps;
  const dx=b.x-a.x, dz=b.z-a.z, L=Math.hypot(dx,dz);
  assert.ok(L>57 && L<60);
  st.mode='walk';
  for (const dir of [1,-1]) for (const off of [-.75,0,.75]) {
    const pts=bore.P.slice();
    if (dir<0) pts.reverse();
    let prev,inside=0;
    for (let j=1;j<pts.length;j++) {
      const [x,z]=pts[j-1], vx=pts[j][0]-x, vz=pts[j][1]-z;
      const n=Math.ceil(Math.hypot(vx,vz)*5);
      for (let k=0;k<=n;k++) {
        const X=x+vx*k/n-dz*off/L, Z=z+vz*k/n+dx*off/L, g=terrainHeightAt(X,Z);
        P.set(X,prev??g,Z);
        tun.update(.04,P);
        const h=hook(X,Z,g);
        assert.ok(prev==null || Math.abs(h-prev)<.16,'Ichon passage step '+[X,Z,h,prev]);
        prev=h;
        if (tun.inside) {
          assert.ok(tun.inside===a.tu && g-h>2.6 && !collider.push({x:X,z:Z},.34,h+.7));
          inside++;
        }
      }
    }
    assert.ok(inside>270 && !tun.inside,'walked through Ichon passage '+[dir,off,inside]);
  }
  st.mode='drive';
  // Intersections of OSM's bore with A2 578, 577, 590, 589, 050 and 395..398.
  for (const s of [8.03,11.85,19,22.68,32.76,39.38,43.01,46.58,50.14].map(s=>s+5.4)) {
    const x=-737.9-.319*s, z=5273+.948*s; // from the kerb of the motorway, the mouths move with the ground
    let floor=1e9;
    for (let j=1;j<bore.P.length;j++) { const [p,q]=[bore.P[j-1],bore.P[j]], k=(z-p[1])/(q[1]-p[1]); if(k>=0&&k<=1)floor=bore.Y[j-1]+(bore.Y[j]-bore.Y[j-1])*k; }
    const y=collider.roadAt(x,z);
    assert.ok(y-floor>3.3,'Ichon cover '+[s,x,z,y,floor]);
    walkTo(x,z,y);
    assert.ok(!tun.inside && hook(x,z,y)===y,'upper road entered foot tunnel');
  }
}
// 보행 지하보도: 계단 자리는 땅보다 낮고, 덮인 통로 입구로 들어가면 안, 통로 가운데 바닥 높이
{
  const A8 = tun.portals.find(a => a.t == 8), T8 = A8.tu, m8 = T8.P[T8.P.length >> 1], y8 = T8.Y[T8.Y.length >> 1];
  walkTo(A8.x + A8.ux * 1.5, A8.z + A8.uz * 1.5, A8.y);
  assert.ok(tun.inside === T8, 'inside the pedestrian underpass');
  assert.ok(Math.abs(hook(m8[0], m8[1], y8 + 5) - y8) < .5, 'pedestrian underpass floor under the road');
  const R8 = tun.ramps.find(r => Math.abs(r.P[0][0] - A8.x) + Math.abs(r.P[0][1] - A8.z) < 1e9 && polyNear(r.P, A8.x, A8.z));
  assert.ok(R8, 'stairs in the height hook');
  walkTo(A8.x + 900, A8.z + 900, 50); walkTo(A8.x + 901, A8.z + 901, 50);
  assert.ok(!tun.inside, 'left the pedestrian underpass');
}
// 5) 지하차도 진입로: 판 자리의 땅 높이는 노면 높이, 가까운 진입로 위 지형 구멍
const R = items.find(i => i.t == 3 && i.Y.at(-1) - i.Y[0] > 4), mi = R.P.length >> 1, m = R.P[mi];
assert.ok(Math.abs(hook(m[0], m[1], 1e3) - R.Y[mi]) < .3, 'ramp floor height');
assert.equal(hook(m[0] + 300, m[1] + 300, 42), 42, 'ground unchanged away from ramps');
st.mode = 'walk'; P.set(m[0], 1e3, m[1]); tun.update(1, P);
assert.ok(holes[4] > 0 && holes[5] > R.w * .5, 'terrain hole box near the ramp');
// 워커: 진입로 자리의 땅 위 차도를 끊는다
{
  const tx = Math.floor(m[0] / 500), tz = Math.floor(m[1] / 500), f = path.join(CH, `c_${tx}_${tz}.bin`);
  const tf = path.join(CH, `height_${Math.floor(tx / 2)}_${Math.floor(tz / 2)}.bin`);
  self.onmessage({ data: { type: 'build', id: 2, key: `${tx},${tz}`, lod: 'near', buffer: ab(f), demBuf: fs.existsSync(tf) ? ab(tf) : null } });
  assert.equal(lastMsg.type, 'built');
  const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L)) : 0; return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); };
  const onRoad = lastMsg.roadSegs.filter(s => s.c <= 4 && !s.ys && s.pts.length > 1).some(s => s.pts.some((p, i) => i && segD(m[0], m[1], s.pts[i - 1], p) < 1));
  assert.ok(!onRoad, 'ground road removed over the ramp');
}
// 나들목,분기점 표지 문형: 실제 이름, 고속도로 차도 위, 단위 방향
const GJ = JSON.parse(fs.readFileSync(new URL('../public/data/junction-gantries.json', import.meta.url), 'utf8'));
assert.ok(GJ.length >= 150, `gantries ${GJ.length} < 150`);
for (const [nm, x, z, ux, uz, w, y] of GJ) {
  assert.ok(typeof nm == 'string' && nm.length > 1 && nm.length < 30, `gantry name ${nm}`);
  assert.ok(Number.isFinite(x) && Number.isFinite(z) && Math.abs(Math.hypot(ux, uz) - 1) < .01 && w >= 3 && w <= 28, `gantry ${nm}`);
  assert.ok(y === null || (y > -20 && y < 900), `gantry y ${nm} ${y}`);
}
// The mouths of the underpasses at the river stand on the ground the game draws, not on the stored tiles (up to 7 m higher there).
execFileSync(process.execPath, [path.join(ROOT, 'scripts/refit-underpasses.mjs'), '--check'], { stdio: 'pipe' });
// The cycle paths by the river have level ground under them, and outside the Seoul chunks they are paths, not streets with pavements.
for (const f of ['grade-han-paths', 'mark-korea-river-paths']) execFileSync(process.execPath, [path.join(ROOT, `scripts/${f}.mjs`), '--check'], { stdio: 'pipe' });
{
  // The road worker gets those banks as `low`. The walls at the mouth of Magok underpass begin 1 m over the path there, not metres higher.
  setHanRiverData(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/han-river.json'), 'utf8')));
  const it = items.find(i => i.t == 8 && i.nm === '마곡나들목'), [x, z] = it.P[0], tx = Math.floor(x / 500), tz = Math.floor(z / 500);
  const demBuf = ab(path.join(CH, `height_${Math.floor(tx / 2)}_${Math.floor(tz / 2)}.bin`));
  const top = async low => {
    lastMsg = null; self.onmessage({ data: { type: 'build', id: 3, key: `${tx},${tz}`, lod: 'near', buffer: ab(path.join(CH, `c_${tx}_${tz}.bin`)), demBuf, low } });
    for (let i = 0; i < 400 && !lastMsg; i++) await new Promise(r => setTimeout(r, 25));
    assert.equal(lastMsg?.type, 'built', lastMsg?.message); const p = lastMsg.road.pos; let y = -1e9; for (let i = 0; i < p.length; i += 3) if (Math.hypot(p[i] - x, p[i + 2] - z) < 3) y = Math.max(y, p[i + 1]); return y - it.Y[0];
  };
  const high = await top(null), low = await top(lowTiles([demBuf]));
  assert.ok(high >= low - .1, // level with each other since the bank there has a 1 m survey
    `the stored ground is not under the bank as drawn ${high} ${low}`);
  // The 1 m survey has the foot of the levee 2.9 m over the path within these 3 m.
  assert.ok(low > .9 && low < 3.7, `walls at the mouth of Magok underpass ${low.toFixed(1)} m over the path`);
}
console.log(`[PASS] road-structures: ${cnt(4)} underpasses, ${items.filter(i => i.nm).length} names, ${cnt(0)} footbridge decks, ${cnt(1)} stairs, ${cnt(2)} tunnels, ${walk} worker decks walkable, ${GJ.length} junction gantries, ${graph.edges.filter(e => e.tun).length} traffic edges through tunnels, ${(buf.byteLength / 1024).toFixed(1)} KB`);
