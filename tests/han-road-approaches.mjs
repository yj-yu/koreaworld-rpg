// 원본 일방통행과 차도 폭을 적용해 양쪽 강변에서 실제로 이어지는 경로를 찾는다.
// 수면 위에 남은 간선만 검사하면 양방향이 모두 삭제된 교량도 통과할 수 있다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { HAN_RIVER } from '../scripts/lib/han-river.mjs';
import { getWorkerBridges, pushBridgeWalls, HAN_BRIDGE_PROFILES, bridgeSurfaceAt, offsetAt } from '../src/han-geo.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { laneCount, laneOffset } from '../src/traffic/lanes.js';
import { bridgeExitHeight, buildRoadGraph, mappedMergeSpeed } from '../src/traffic/index.js';

import { decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { triHitY, ChunkCollider, chunkTerrainOffsets, initTerrainOverview, pickY } from '../src/streamer.js';
import { heightAt } from '../scripts/bake-props.mjs';

const json = file => JSON.parse(fs.readFileSync(new URL('../public/' + file, import.meta.url)));
setTrafficMeta(json('data/traffic-meta.json'));
const manifest = json('chunks/manifest.json');
const { mapRoads, bridgeExits, places, zones, mapOW, mapW, terrain, grid } = manifest;
const { edges, nodes } = buildRoadGraph(mapRoads, places, zones, mapOW, mapW, manifest);
const incoming = nodes.map(() => []);
for (const e of edges) incoming[e.v].push(e.id);

for (const name of ['동호대교', '양화대교', '청담대교', '한강대교', '광진교', '마포대교', '원효대교']) {
  const b = HAN_BRIDGE_PROFILES[HAN_RIVER.bridges.findIndex(row => row[0] === name)];
  const deck = b.decks[0], middle = (b.sw0 + b.sw1) / 2;
  const along = (x, z) => (x - b.x1) * b.ux + (z - b.z1) * b.uz;
  const across = (x, z) => (z - b.z1) * b.ux - (x - b.x1) * b.uz;

  // 가운데를 지나는 간선에서 양쪽 접속부 바깥 80m까지 추적한다. 역주행과 유턴은 제외.
  function pathToBank(start, direction, forward) {
    const sign = forward ? direction : -direction;
    const bank = sign > 0 ? deck.sB : deck.sA;
    const queue = [start], previous = new Map([[start, null]]);
    for (const e of queue) {
      const id = forward ? e.v : e.u;
      const [x, z] = nodes[id];
      if (sign * (along(x, z) - bank) >= 80 && (name !== '광진교' || sign < 0 || e.ri === 2941)) {
        const path = [];
        for (let p = e; p; p = previous.get(p)) path.push(p);
        return path;
      }
      if (Math.abs(across(x, z)) > 500 || sign * (along(x, z) - middle) < 0) continue;
      for (const j of forward ? nodes[id][3] : incoming[id]) {
        const next = edges[j];
        if (previous.has(next)) continue;
        const a = forward ? e : next, c = forward ? next : e;
        if (a.dx1 * c.dx0 + a.dz1 * c.dz0 < -0.5) continue;
        previous.set(next, e);
        queue.push(next);
      }
    }
    return null;
  }

  for (const dir of [1, -1]) {
    const label = name + (dir > 0 ? ' 북행' : ' 남행');
    const crossing = edges.find(e => {
      if (!e.bridge) return false;
      const p = e.pts;
      for (let i = 0; i + 3 < p.length; i += 2) {
        const a = along(p[i], p[i + 1]), c = along(p[i + 2], p[i + 3]);
        if (dir * (middle - a) < 0 || dir * (c - middle) <= 0) continue;
        const f = (middle - a) / (c - a);
        const x = p[i] + f * (p[i + 2] - p[i]), z = p[i + 1] + f * (p[i + 3] - p[i + 1]);
        if (Math.abs(across(x, z)) < b.w && bridgeSurfaceAt(x, z, 0) !== null) return true;
      }
      return false;
    });
    assert.ok(crossing, label + ' 중앙 횡단 간선 누락');
    const entry = pathToBank(crossing, dir, false), exit = pathToBank(crossing, dir, true);
    assert.ok(entry, label + ' 진입로 단절');
    assert.ok(exit, label + ' 진출로 단절');
    if (name === '광진교') {
      // A route ending on the expressway ramp alone is not a through road.
      const path = new Set([...entry, ...exit]);
      for (const ri of [14106,2941]) assert.ok([...path].some(e => e.ri === ri), label+' 본선 누락 '+ri);
    }
    // mapW 기준 등간격 차로에서 폭 2m 승용차의 양끝과 중앙분리대, 난간 간격을 1m마다 검사.
    let clearance = Infinity;
    for (const e of new Set([...entry, ...exit])) {
      const p = e.pts, lanes = Math.max(1, Math.min(4, Math.round(e.w / 3.4)));
      const reach = e.w * (1 - 1 / lanes) / 2 + 1;
      for (let i = 0; i + 3 < p.length; i += 2) {
        const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1];
        const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz)));
        for (let k = 0; k <= steps; k++) {
          const x = p[i] + dx * k / steps, z = p[i + 1] + dz * k / steps;
          const s = along(x, z);
          if (s < b.sw0 || s > b.sw1) continue;
          const side = dir * (across(x, z) - offsetAt(b.curve, s));
          // 광진교 양방향 도로선의 원점은 차도 중앙이다. 양쪽 끝 차로를 함께 검사한다.
          if (name === '광진교') {
            clearance = Math.min(clearance, deck.w / 2 - Math.abs(side) - reach);
            continue;
          }
          clearance = Math.min(clearance, side - reach - (deck.med ? 0.28 : 0), deck.w / 2 - side - reach);
        }
      }
    }
    assert.ok(Number.isFinite(clearance) && clearance > 0, label + ' 차로 여유 ' + clearance);
    console.log('PASS', label, clearance.toFixed(2) + 'm');
  }
}

// Both surveyed links should pass through openings in the physical divider.
for (const [x,z] of [[-1670,5366],[-1708,5491]]) {
  assert.ok(edges.some(e=>e.pts[0]===x && e.pts[1]===z && e.w>=11), "keep main lanes");
  const turn = edges.find(e=>e.pts[0]===x && e.pts[1]===z && e.w<5);
  assert.ok(turn && turn.ow && turn.bridge);
  const p = turn.pts;
  for (let i=2;i<p.length;i+=2) for(let k=0;k<=20;k++) {
    const pos={x:p[i-2]+k*(p[i]-p[i-2])/20,z:p[i-1]+k*(p[i+1]-p[i-1])/20};
    const h=bridgeSurfaceAt(pos.x,pos.z,0);
    assert.ok(h && !pushBridgeWalls(pos,1.7,h+.6,{}),'Nodeul turn blocked');
  }
}

// 광진교 북단에서 실제 워커가 지은 강변북로와 본선의 노면, 난간을 검사한다.
// 지도 도로선에는 양방향 고가도로의 높이나 합류로의 측벽 정보가 없다.
const read = name => new Uint8Array(fs.readFileSync(new URL('../public/'+name, import.meta.url))).buffer;
const ov = read(terrain.overview);
initTerrainOverview(grid, ov);
let res;
globalThis.self = {postMessage: r => { res = r; }};
globalThis.postMessage = self.postMessage;
await import('../src/chunk-worker.js');
await self.onmessage({data:{
  type:'init', grid, overview:decodeTerrainOverview(ov), hanBridges:getWorkerBridges(),
  roofPalette:ROOF_PALETTE, tables:WORKER_TABLES, structs:read('data/road-structures.bin'),
  sm:new URL('../public/structs/road-structs.js', import.meta.url).href
}});
assert.equal(res.type,'ready');
const roads = [], coll = new ChunkCollider();
for (const tx of [22,23]) {
  const key = tx+',4';
  await self.onmessage({data:{type:'build', id:tx, key, lod:'near', buffer:read('chunks/c_'+tx+'_4.bin'),
    demBuf:read('chunks/height_11_2.bin')}});
  assert.equal(res.type,'built');
  roads.push(...res.roadSegs.filter(r => r.ys && r.c===0 && r.w===12.5));
  coll.setRoad(key,res.road);
  coll.setChunk(key,res.coll);
}
const b = HAN_BRIDGE_PROFILES[HAN_RIVER.bridges.findIndex(r => r[0]==='광진교')];
const lower = [0,0];
let minHeight = Infinity, maxStep = 0;
for (const r of roads) for (let i=1; i<r.pts.length; i++) {
  const [x,z] = r.pts[i-1], [X,Z] = r.pts[i];
  const dx=X-x, dz=Z-z, len=Math.hypot(dx,dz), n=Math.ceil(len);
  // 중앙 및 양쪽 끝 차로에서 상판 밑면까지의 높이를 측정한다.
  for (let j=0; j<n; j++) for (const offset of [-3.85,0,3.85]) {
    const u=x+dx*j/n-dz*offset/len, v=z+dz*j/n+dx*offset/len;
    const s=(u-b.x1)*b.ux+(v-b.z1)*b.uz;
    if (s<950 || s>1040 || Math.abs((v-b.z1)*b.ux-(u-b.x1)*b.uz)>16) continue;
    const y=r.ys[i-1]+(r.ys[i]-r.ys[i-1])*j/n;
    assert.ok(Math.abs(coll.roadAt(u,v,y+2.8,y)-y)<.15,'강변북로 상판 전환');
    assert.ok(!coll.push({x:u,z:v},1.7,y+.6),'강변북로 차로 막힘');
    const top=bridgeSurfaceAt(u,v,0);
    if (top===null) continue;
    lower[dz*b.ux-dx*b.uz > 0 ? 1 : 0]++;
    minHeight=Math.min(minHeight,top-b.decks[0].t-y,coll.roadCeilAt(u,v,y,y+10)-y);
  }
}
assert.ok(lower.every(n=>n>=70) && minHeight>=4.5, JSON.stringify({lower,minHeight}));

// 합류로 측벽과 차도 단차가 본선 진행을 막지 않도록 양방향 300m를 따라간다.
for (const side of [-1,1]) for (const lane of [2,5]) {
  let prior;
  for (let i=0; i<=300; i++) {
    const s=side>0 ? 850+i : 1150-i, off=offsetAt(b.curve,s)+side*lane;
    const x=b.x1+b.ux*s-b.uz*off, z=b.z1+b.uz*s+b.ux*off;
    const base=prior ?? bridgeSurfaceAt(x,z,0) ?? heightAt(x,z);
    const road=coll.roadAt(x,z,base+2.8,base);
    const next=pickY(heightAt(x,z),road,base);
    maxStep=Math.max(maxStep,Math.abs(next-base));
    assert.ok(!coll.push({x,z},1.7,next+.6),'광진교 본선 막힘 '+[s,side,lane]);
    prior=next;
  }
}
assert.ok(maxStep<=.30,'광진교 북단 1m당 최대 단차 '+maxStep);
console.log('PASS 광진교 북단, 하부도로',lower,'최소 높이',minHeight.toFixed(2),'m, 최대 단차',maxStep.toFixed(2),'m');

// 잠실철교 북행 측도. 강물 위의 원본 c_21_8 도로선은 워커가 제거하므로
// 남단 c_22_9 램프부터 북단 c_20_7 진출로까지 실제 차량 높이 질의를 잇는다.
{
  const j = HAN_BRIDGE_PROFILES[20], ramps = [];
  // No isolated north ramp in the AI graph before it has a continuous approach.
  for (const e of edges) if (e.pts[0]===10404 && e.pts[1]===3672 && e.pts.at(-2)===10509) {
    assert.ok(incoming[e.u].length, 'Jamsil side road spawned traffic on an isolated exit');
  }
  for (const [tx,tz] of [[21,9],[22,9],[21,8],[21,7],[20,7],[20,6]]) {
    const key = tx+','+tz;
    await self.onmessage({data:{type:'build', id:tx, key, lod:'near', buffer:read('chunks/c_'+tx+'_'+tz+'.bin'),
      demBuf:read('chunks/height_'+Math.floor(tx/2)+'_'+Math.floor(tz/2)+'.bin')}});
    assert.equal(res.type,'built');
    ramps.push(...res.roadSegs.filter(r=>r.ys));
    coll.setRoad(key,res.road);
    coll.setChunk(key,res.coll);
  }
  const axis = ([x,z]) => [(x-j.x1)*j.ux+(z-j.z1)*j.uz,(z-j.z1)*j.ux-(x-j.x1)*j.uz];
  const from = (x,z) => ramps.find(r=>Math.hypot(r.pts[0][0]-x,r.pts[0][1]-z)<1);
  const start = from(11072.2,4796.1), bend = from(10992.7,4797), end = from(10397.48,3657.9);
  const path = [...start.pts.map(axis),...bend.pts.slice(1).map(axis),
    [-72,7],[-68,5.76],[-36,5.76],[-4,8.55],[1198,8.55],...end.pts.slice(4).map(axis)];
  let peak = 0, samples = 0;
  for (const offset of [-1.6,0,1.6]) {
    let y = start.ys[0];
    for (let i=1;i<path.length;i++) {
      const [s,l]=path[i-1], [S,L]=path[i], n=Math.ceil(Math.hypot(S-s,L-l));
      for (let k=0;k<n;k++) {
        const a=s+(S-s)*k/n, t=l+(L-l)*k/n+offset;
        const x=j.x1+j.ux*a-j.uz*t, z=j.z1+j.uz*a+j.ux*t;
        const h=pickY(heightAt(x,z),coll.roadAt(x,z,y+2.8,y),y);
        assert.ok(!coll.push({x,z},1.7,h+.6),'Jamsil northbound obstruction '+[a,t]);
        if (a>0 && a<1190) assert.ok(h>27 && Math.abs(h-bridgeSurfaceAt(x,z,0))<.05);
        peak=Math.max(peak,Math.abs(h-y));
        y=h;
        samples++;
      }
    }
    assert.ok(Math.abs(y-end.ys.at(-1))<.4,'missed north exit');
  }
  assert.ok(peak < .25,'Jamsil side road height step '+peak);

  // The one-metre pass can skip a brief wall hit at the skewed south joint.
  // Sample both edges of the usable lane at 2.5 cm spacing along the ramp.
  let seam = 0, checked = 0;
  for (const offset of [-1.8,-1.6,0,1.6,1.8]) {
    let y;
    for (let i=1;i<path.length;i++) {
      const [s,l]=path[i-1], [S,L]=path[i];
      if (S< -81 || s> -69) continue;
      const n=Math.ceil(Math.hypot(S-s,L-l)*40);
      for (let k=0;k<n;k++) {
        const a=s+(S-s)*k/n, t=l+(L-l)*k/n+offset;
        const x=j.x1+j.ux*a-j.uz*t, z=j.z1+j.uz*a+j.ux*t;
        const h=coll.surfaceAt(x,z,y,2.8);
        assert.ok(h>27 && !coll.push({x,z},1.7,h+.6),'Jamsil south joint '+[a,t,h]);
        if (y!==undefined) seam=Math.max(seam,Math.abs(h-y));
        y=h;
        checked++;
      }
    }
  }
  assert.ok(checked>2400 && seam<.01,'Jamsil entry '+[checked,seam]);
  console.log('PASS Jamsil south joint, samples',checked,'peak step',seam.toFixed(4));
  const lower = [];
  for (const r of ramps) {
    if (r.w!==12.5 || !r.pts.some(p=>{ const [s,l]=axis(p); return Math.abs(l)<23 && s>-100 && s< -5; })) continue;
    let count=0, clearance=Infinity;
    for (let i=1;i<r.pts.length;i++) {
      const [u,v]=r.pts[i-1],[X,Z]=r.pts[i], len=Math.hypot(X-u,Z-v), n=Math.ceil(len);
      for (const off of [-4,0,4]) for (let k=0;k<n;k++) {
        const x=u+(X-u)*k/n-(Z-v)/len*off,z=v+(Z-v)*k/n+(X-u)/len*off;
        if (Math.abs(axis([x,z])[1])>45) continue;
        const y=r.ys[i-1]+(r.ys[i]-r.ys[i-1])*k/n;
        assert.ok(!coll.push({x,z},1.7,y+.6),'Jamsil lower road obstruction');
        const top=coll.roadCeilAt(x,z,y,y+20);
        if (!Number.isFinite(top)) continue;
        clearance=Math.min(clearance,top-y);
        count++;
      }
    }
    assert.ok(count>20 && clearance>=4.5,'Olympic-daero clearance '+[count,clearance]);
    lower.push([count,clearance.toFixed(2)]);
  }
  assert.equal(lower.length,2);
  console.log('PASS Jamsil side road, samples',samples,'peak step',peak.toFixed(3),'lower roads',lower);
}

// 노들로 상층의 양방향 상판이 겹치는 구간. 서쪽 청크의 경사로부터
// 남단 접속부를 지나도록, 각 방향의 워커 중심선과 양쪽 차로를 잇는다.
{
  const h=HAN_BRIDGE_PROFILES[11], roads=[];
  for (const tx of [-5,-4]) {
    const key=tx+',11';
    await self.onmessage({data:{type:'build', id:tx, key, lod:'near', buffer:read('chunks/c_'+tx+'_11.bin'),
      demBuf:read('chunks/height_'+Math.floor(tx/2)+'_5.bin')}});
    assert.equal(res.type,'built');
    if (tx===-4) {
      // Both decks must project the same lane boundaries through the overlap.
      // Midpoints of the B2 lines at three sections across the south junction.
      const {pos,idx,uv,col,detail}=res.road, transverse=pos.slice();
      for(let i=0;i<detail.length;i++)transverse[3*i+1]=uv[2*i]*5;
      for(const [s,mid] of [[-35,-.04],[0,.22],[35,.47]])for(const offset of [-7.18,-3.6,0,3.6,7.18]) {
        const x=-1929+.847*s-.532*(mid+offset), z=5868+.532*s+.847*(mid+offset);
        let hits=0;
        for(let i=0;i<idx.length;i+=3) {
          const j=idx[i],k=idx[i+1],l=idx[i+2];
          if(detail[j]<10 || !(triHitY(pos,3*j,3*k,3*l,x,z)>22))continue;
          const u=triHitY(transverse,3*j,3*k,3*l,x,z);
          assert.ok(Math.abs(u-offset)<.05,'Nodeul-ro transverse paint '+[s,offset,u]);
          for(const p of [j,k,l]) {
            assert.equal(detail[p],74*16+8+2/32,'two lanes per side');
            const style=Math.floor(-4*col[3*p]);
            assert.equal(style&5,5,'solid white dividers');
            assert.ok((Math.round(col[3*p+2])&32)!==0,'B2 double centre');
            const gap=((style>>9)-1)*.05,width=Math.floor(detail[p]/16)*.1;
            assert.ok(Math.abs(gap-.93)<.05,'surveyed yellow pair');
            assert.ok(Math.abs((width-.5+gap)*.5-3.9)<.05,'white divider');
            assert.ok(Math.abs(width-.52-6.9)<.05,'edge line');
          }
          hits++;
        }
        assert.ok(hits>=(offset===0?2:1),'Nodeul-ro deck coverage '+[s,offset]);
      }
    }
    roads.push(...res.roadSegs.filter(r=>r.c===1 && r.w===(tx===-5?7:11) && r.ys));
    coll.setRoad(key,res.road);
    coll.setChunk(key,res.coll);
  }
  let samples=0, peak=0, clearance=Infinity;
  for (const [X,Z] of [[-1982.4,5830.3],[-1987.8,5834.5]]) {
    const joint=([x,z])=>Math.hypot(x-X,z-Z)<.2;
    const before=roads.find(r=>joint(r.pts.at(-1))), after=roads.find(r=>joint(r.pts[0]));
    assert.ok(before && after && Math.abs(before.ys.at(-1)-after.ys[0])<.01,'Nodeul-ro joint '+X);
    for (const off of [-2,-.5,0,.5,2]) {
      let prior, count=0;
      for (const {pts,ys} of [before,after]) for (let i=1;i<pts.length;i++) {
        const [u,v]=pts[i-1], dx=pts[i][0]-u, dz=pts[i][1]-v;
        const len=Math.hypot(dx,dz), n=Math.ceil(len);
        for (let k=0;k<n;k++) {
          const x=u+dx*k/n-dz*off/len,z=v+dz*k/n+dx*off/len;
          const l=(z-h.z1)*h.ux-(x-h.x1)*h.uz;
          if (l< -200 || l>245) continue;
          const expected=ys[i-1]+(ys[i]-ys[i-1])*k/n;
          const base=prior??expected, ground=heightAt(x,z);
          const y=pickY(ground,coll.roadAt(x,z,base+2.8,base),base);
          assert.ok(Math.abs(y-expected)<.08 && !coll.push({x,z},1.7,y+.6),'Nodeul-ro blocked '+[x,z,y,off]);
          if (Math.abs(l+12)<15) {
            const low=pickY(ground,coll.roadAt(x,z,ground+2.8,ground),ground);
            const ceil=coll.roadCeilAt(x,z,low,low+10);
            assert.ok(Number.isFinite(ceil) && ceil<y && !coll.push({x,z},1.7,low+.6),'Nodeul-ro lower road');
            clearance=Math.min(clearance,ceil-low);
          }
          peak=Math.max(peak,Math.abs(y-base));
          prior=y;
          count++;
        }
      }
      assert.ok(count>=270);
      samples+=count;
    }
  }
  assert.ok(peak<.085 && clearance>=5, JSON.stringify({peak,clearance}));
  // Opposite sides of the two eastern cuts used different normals.
  // Probe both shoulders of the simpler mid-distance mesh.
  {
    const mid=new ChunkCollider();
    for(const z of [11,12]) {
      const key='-4,'+z;
      await self.onmessage({data:{type:'build',id:z,key,lod:'mid',buffer:read('chunks/c_-4_'+z+'.bin'),
        demBuf:read('chunks/height_-2_'+(z>>1)+'.bin')}});
      assert.equal(res.type,'built');
      mid.setRoad(key,res.road);
    }
    for(const [x,z] of [[-1701.9,6004.53],[-1710.34,6010.77],[-1710.99,6012.53]])
      assert.ok(Math.abs(mid.roadAt(x,z)-23.5)<.2,'Nodeul outer lane '+[x,z]);
  }
  // NGII A2 A223AD681002/336 (ground), 101/335/328 and 102/334/327
  // (westbound), 103 and 019 (eastbound). Independent cross sections
  // in the bridge frame. The right lane joins the ground link at 447 m.
  const profiles=[
    [60,-1.48,-6.66,-9.57,-14.43,-17.50],[72,-1.14,-6.17,-9.08,-13.92,-16.98],
    [85,-1.28,-6.19,-9.13,-13.93,-17.01],[100,-1.85,-6.96,-9.9,-14.65,-17.72],
    [121,-4.2,-9.32,-12.26,-17.2,-20.29],[180,-12.73,-17.94,-20.97,-25.84,-28.95],
    [244,-22.09,-27.45,-30.52,-35.3,-38.44],[301,-31.21,-35.97,-39.25,-43.84,-47.07],
    [355,-39.28,-43.98,-47.26],[380,-42.66,-46.96,-50.33],[410,-45.94,-49.25,-52.52],
    [430,-47.9,-50.14,-53.37],[447,-50.79,-50.82,-54],
  ];
  let steps=0, rise=0;
  for(let lane=1;lane<=5;lane++)for(const side of [-1,0,1]){
    let prev=lane===1?15:21;
    for(let i=1;i<profiles.length && lane<profiles[i].length;i++){
      const a=profiles[i-1], b=profiles[i], count=4*(b[0]-a[0]);
      for(let k=1;k<=count;k++) {
        const s=a[lane]+(b[lane]-a[lane])*k/count+side*(lane===1?1.2:1);
        const d=a[0]+k/4,l=offsetAt(h.curve,s)-d;
        const x=h.x1+h.ux*s-h.uz*l,z=h.z1+h.uz*s+h.ux*l;
        const road=coll.roadAt(x,z,prev+2.8,prev);
        const y=pickY(heightAt(x,z),road,prev);
        assert.ok(Number.isFinite(road) && !coll.push({x,z},1.7,y+.6),'Nodeul lane '+[lane,side,d,y]);
        if(k>1 || i>1)rise=Math.max(rise,Math.abs(y-prev));
        if(d===180 && !side) {
          // Two different ramp heights. The eastbound carriageway is
          // still above the westbound lanes where the latter descend.
          const expected=lane===1?13.7:lane<=3?15.1:18;
          assert.ok(Math.abs(y-expected)<.22,'Nodeul approach grade '+[lane,y]);
        }
        prev=y;
        steps++;
      }
    }
  }
  assert.ok(steps>19000 && rise<.055,'Nodeul landing '+[steps,rise]);
  // The ground spur and the elevated carriageway share a downstream
  // merge. Neither link can switch levels at the apparent crossing.
  for (const [ri,from,to,level,offsets] of [
    [10480,1263,10549,0,[0]],
    [10481,10805,10549,2,[-1.75,1.75]],
    [10485,10476,10807,2,[-1.75,1.75]],
  ]) {
    const links=edges.filter(e=>e.ri===ri);
    assert.equal(links.length,1,'split or reversed approach '+ri);
    const [e]=links;
    assert.ok(incoming[e.u].some(j=>edges[j].ri===from));
    assert.deepEqual(nodes[e.v][3].map(j=>edges[j].ri),[to]);
    if (to===10549) assert.deepEqual(e.laneRoutes?.map(([next,lane])=>[next.ri,lane]),
      ri===10480 ? [[to,2]] : [[to,0],[to,1]], 'Nodeul westbound merge '+ri);
    assert.equal(e.deckLanes,level);
    assert.equal(laneCount(e),offsets.length);
    offsets.forEach((d,j)=>assert.ok(Math.abs(laneOffset(e,j,1.9,e.L/2)-d)<.01));
    if (level) assert.equal(Object.values(manifest.routedDecks).filter(n=>n===ri).length,2);
  }
  // Nodeul westbound. 10480 feeds the outside lane. The HD taper can
  // remove it, so the car on the right and the viaduct's outer lane meet.
  {
    const make=(ri,lane,order)=>{
      const edge=edges.find(e=>e.ri===ri);
      return {edge,nf:edge,nx:edge.laneRoutes[lane][0],lane,order,len:4.71,motion:[edge.L-25,14]};
    };
    const spur=make(10480,0,7), outside=make(10481,1,4), inside=make(10481,0,5);
    const road=spur.nx, {dx0:tx,dz0:tz}=road;
    const cap=(a,b,d)=>mappedMergeSpeed(a,b,d*tx+3*tz,d*tz-3*tx);
    assert.equal(laneCount(road),3);
    assert.equal(cap(spur,outside,0),Infinity);
    const hd=road.hd;
    try {
      road.hd={ln:{n:2}};
      assert.equal(cap(spur,inside,0),Infinity);
      assert.equal(cap(spur,outside,0),13.75);
      assert.equal(cap(outside,spur,0),Infinity);
      assert.equal(cap(outside,spur,2),13.75);
      assert.equal(cap(spur,outside,-2),Infinity);
      assert.equal(cap(spur,outside,21),Infinity);
      assert.equal(cap(spur,{...outside,nf:null},0),Infinity);
      assert.equal(cap(spur,{...outside,nx:inside.edge},0),Infinity);
    } finally { road.hd=hd; }
  }
  // On the first bank the DEM is 5 m below the turning lane. At
  // the other end the street climbs past the last viaduct sample.
  {
    const key='-4,12';
    await self.onmessage({data:{type:'build', id:12, key, lod:'near', buffer:read('chunks/c_-4_12.bin'),
      demBuf:read('chunks/height_-2_6.bin')}});
    assert.equal(res.type,'built');
    coll.setRoad(key,res.road);
    for (const [id,cap,min,max] of [[10480,20,210,240],[10485,25,50,65]]) {
      const p=mapRoads[id], exit=bridgeExits[id];
      const [x,z,,,last]=exit;
      assert.equal(bridgeExitHeight(exit,x,z,{roadAt:()=>last+8}),exit[3],'ignore upper deck');
      let count=0, prev;
      for(let i=2;i+3<p.length;i+=2) {
        const dx=p[i+2]-p[i], dz=p[i+3]-p[i+1], n=Math.ceil(Math.hypot(dx,dz)*4);
        for(let k=0;k<n;k++) {
          const x=p[i]+dx*k/n,z=p[i+1]+dz*k/n;
          const y=bridgeExitHeight(exit,x,z,coll);
          if(y===null)continue;
          const expected=coll.roadAt(x,z,cap);
          assert.ok(Math.abs(y-expected)<.02 && Math.abs(y-(prev??y))<.05,'bridge exit '+[id,x,z,y,expected]);
          assert.ok(Math.abs(bridgeExitHeight(exit,x,z)-y)<.45,'cold exit '+[id,x,z]);
          prev=y;
          count++;
        }
      }
      assert.ok(count>min && count<max,'exit extent '+[id,count]);
    }
  }
  console.log('PASS Nodeul-ro, samples',samples,'peak step',peak.toFixed(3),'clearance',clearance.toFixed(2));
}

// 노량진 올림픽대로는 원본 한 청크에서 동쪽으로 두 청크 더 간다.
// 다른 청크의 겹친 노면이 이 길의 누락이나 지형 타일 끝 단차를 가리지 않게 따로 검사한다.
{
  const key = '-8,11', owner = new ChunkCollider();
  const tiles = chunkTerrainOffsets(-8, 11).map(([dx, dz]) => read(`chunks/height_${-4 + dx}_${5 + dz}.bin`));
  assert.equal(tiles.length, 4);
  const [demBuf, ...extraDemBufs] = tiles;
  await self.onmessage({data:{type:'build', id:1, key, lod:'near', buffer:read('chunks/c_-8_11.bin'), demBuf, extraDemBufs}});
  assert.equal(res.type, 'built');
  owner.setRoad(key, res.road);
  const road = res.roadSegs.find(r => r.c === 0 && Math.hypot(r.pts[0][0]+4050.4, r.pts[0][1]-5697.3) < .2);
  assert.ok(road);
  const [ax, az] = road.pts[0], [bx, bz] = road.pts.at(-1);
  const length = Math.hypot(bx-ax, bz-az), ux = (bx-ax)/length, uz = (bz-az)/length;
  assert.ok(length > 1100);
  for (let s=1; s<length; s++) {
    assert.ok(Number.isFinite(owner.roadAt(ax+ux*s, az+uz*s)), 'Olympic-daero missing at '+s);
  }
  // 마지막 30 m에서 0.5 m마다 차로를 따라간다. 개요 지형을 쓰면 한 걸음에 49 cm 꺼진다.
  let peak = 0;
  for (const off of [-3, 0, 3]) {
    let prev;
    for (let s=30; s>=1; s-=.5) {
      const y = owner.roadAt(bx-ux*s-uz*off, bz-uz*s+ux*off);
      assert.ok(Number.isFinite(y));
      if (prev !== undefined) peak = Math.max(peak, Math.abs(y-prev));
      prev = y;
    }
  }
  assert.ok(peak < .08, 'Noryangjin terrain seam '+peak);
  console.log('PASS Noryangjin Olympic-daero, length', length.toFixed(1), 'peak step', peak.toFixed(3));
}

// Cheongdam: both expressway directions and both Neungdong-ro ramps.
// The northbound ramp is 970 m long and extends well outside its owner's
// chunk. Follow the previous surface height as the car controller does.
{
  const cd=HAN_BRIDGE_PROFILES[18], ramps=[];
  for (const [tx,tz] of [[14,7],[15,7],[15,8],[15,6],[16,6]]) {
    const key=tx+','+tz;
    await self.onmessage({data:{type:'build', id:tx, key, lod:'near', buffer:read('chunks/c_'+tx+'_'+tz+'.bin'),
      demBuf:read('chunks/height_'+Math.floor(tx/2)+'_'+Math.floor(tz/2)+'.bin')}});
    assert.equal(res.type,'built');
    ramps.push(...res.roadSegs.filter(r=>r.c===0 && r.ys));
    coll.setRoad(key,res.road);
    coll.setChunk(key,res.coll);
  }
  const from=(x,z)=>ramps.find(r=>Math.hypot(r.pts[0][0]-x,r.pts[0][1]-z)<.2);
  const north=from(7787.04,3998.03), south=from(7863.5,3776.3);
  assert.ok(Math.hypot(south.pts.at(-1)[0]-7765.5,south.pts.at(-1)[1]-4001.7)<.2,
    'southbound flyover cut by the river mask');
  const paths=[[north],[from(8120.5,3083.9),from(8097.3,3149.2),south,from(7765.5,4001.7)],
    [from(7786.3,3993.8)],[from(7645,3832.5)]];
  let peak=0, samples=0, clearance=Infinity;
  for (const path of paths) for (const offset of [0,-1.4,1.4]) {
    let prior;
    for (const {pts,ys} of path) for (let i=1;i<pts.length;i++) {
      const [u,v]=pts[i-1], dx=pts[i][0]-u, dz=pts[i][1]-v, len=Math.hypot(dx,dz), n=Math.ceil(len);
      for (let k=0;k<n;k++) {
        const x=u+dx*k/n-dz*offset/len,z=v+dz*k/n+dx*offset/len;
        const expected=ys[i-1]+(ys[i]-ys[i-1])*k/n;
        const y=coll.surfaceAt(x,z,prior??expected,2.8);
        assert.ok(Math.abs(y-expected)<.15 && !coll.push({x,z},1.7,y+.6),'Cheongdam ramp '+[x,z,y,expected]);
        peak=Math.max(peak,Math.abs(y-(prior??y)));
        prior=y;
        samples++;
      }
    }
  }
  // Both west approaches join the same short ramp. The east exit
  // diverges from the opposite carriageway. Test across the chunk seams
  // and where each vehicle envelope passes through the bridge railing.
  const merge=from(7754.6,3996), branch=from(7781.56,4043.99);
  const links=[[from(7488,3804.9),merge],[from(7670.2,3912.8),merge],[branch,from(7811.3,3998.2)]];
  let branchPeak=0, checks=0;
  for (const path of links) for (const off of [-1.4,-.7,0,.7,1.4]) {
    let prior;
    for (const {pts,ys} of path) for (let i=1;i<pts.length;i++) {
      const [u,v]=pts[i-1], dx=pts[i][0]-u, dz=pts[i][1]-v;
      const len=Math.hypot(dx,dz), n=Math.ceil(len*10);
      assert.ok(Math.abs(ys[i]-ys[i-1])<.09*len,'Cheongdam side ramp grade');
      for (let k=0;k<n;k++) {
        const x=u+dx*k/n-dz*off/len,z=v+dz*k/n+dx*off/len;
        const expected=ys[i-1]+(ys[i]-ys[i-1])*k/n;
        const y=coll.surfaceAt(x,z,prior??expected,2.8);
        assert.ok(Math.abs(y-expected)<.05 && !coll.push({x,z},1.7,y+.6),'Cheongdam side '+[x,z,y,expected]);
        branchPeak=Math.max(branchPeak,Math.abs(y-(prior??y)));
        prior=y;
        checks++;
      }
    }
  }
  // The lower railway, upstream/downstream barriers and median stay intact.
  for (const s of [950,968,990]) for (const l of [-14.5,0,14.5,-12,12]) {
    if (s===968 && Math.abs(l)>14) continue;
    const a=l+offsetAt(cd.curve,s), x=cd.x1+s*cd.ux-a*cd.uz, z=cd.z1+s*cd.uz+a*cd.ux;
    const h=bridgeSurfaceAt(x,z,0,Math.abs(l)===12 ? 22 : Infinity);
    assert.ok(h && pushBridgeWalls({x,z},1.7,h+.6,{}),'missing Cheongdam barrier '+[s,l]);
  }
  assert.ok(checks>30000 && branchPeak<.08,JSON.stringify({checks,branchPeak}));
  console.log('PASS Cheongdam side ramps',checks,'peak step',branchPeak.toFixed(3));
  for (const line of HAN_RIVER.rail[18]) {
    const [x,z,h]=line.at(-2), [X,Z,H]=line.at(-1);
    for (let i=0;i<=400;i++) {
      const u=x+(X-x)*i/400, v=z+(Z-z)*i/400;
      const s=(u-cd.x1)*cd.ux+(v-cd.z1)*cd.uz;
      if (s<900) continue;
      const rail=h+(H-h)*i/400+.47;
      const ceil=coll.roadCeilAt(u,v,rail,rail+16);
      assert.ok(Number.isFinite(ceil),'missing upper road at '+s);
      clearance=Math.min(clearance,ceil-rail);
    }
  }
  assert.ok(samples>9000 && peak<.15 && clearance>5.5,JSON.stringify({samples,peak,clearance}));
  console.log('PASS Cheongdam ramps',samples,'peak step',peak.toFixed(3),'rail clearance',clearance.toFixed(2));
}

// The two northern flyovers must carry traffic above Gangbyeonbuk-ro.
// Use the worker mesh for each lower lane, not just the bridge profile.
for (const [bi,tiles,lanes] of [
  [8,[[-9,8],[-9,7],[-8,8],[-7,6],[-6,6]],[5.2,8.45,11.6,14.9,18.1]],
  [9,[[-8,9],[-7,9],[-5,7],[-5,8]],[2.3,5.6]]
]) {
  const b=HAN_BRIDGE_PROFILES[bi], d=b.decks[0], name=HAN_RIVER.bridges[bi][0];
  const lower=[], surface=new ChunkCollider();
  for (const [tx,tz] of tiles) {
    const key=tx+','+tz;
    const [demBuf,...extraDemBufs]=chunkTerrainOffsets(tx,tz).map(([a,c])=>
      read('chunks/height_'+(Math.floor(tx/2)+a)+'_'+(Math.floor(tz/2)+c)+'.bin'));
    await self.onmessage({data:{type:'build',id:tx,key,lod:'near',buffer:read('chunks/c_'+tx+'_'+tz+'.bin'),demBuf,extraDemBufs}});
    assert.equal(res.type,'built');
    surface.setRoad(key,res.road);
    surface.setChunk(key,res.coll);
    lower.push(...res.roadSegs.filter(r=>r.c===0 && r.w>=11));
  }
  let peak=0, clear=Infinity, count=0;
  for (const dir of [1,-1]) for (const l of lanes) {
    let y=dir>0?d.yA:d.yB;
    for (let k=0;k<=(d.sB-d.sA)*2;k++) {
      const s=dir>0?d.sA+k/2:d.sB-k/2, off=offsetAt(b.curve,s)+dir*l;
      const x=b.x1+b.ux*s-b.uz*off, z=b.z1+b.uz*s+b.ux*off;
      const next=surface.roadAt(x,z,y+2.8,y);
      assert.ok(Number.isFinite(next) && Math.abs(next-bridgeSurfaceAt(x,z,0))<.4,name+' road '+[s,dir,l,next]);
      assert.ok(!surface.push({x,z},1.606,next+.6),name+' obstruction '+[s,dir,l]);
      if (k) peak=Math.max(peak,Math.abs(next-y));
      y=next;
    }
  }
  const seen=[0,0];
  for (const r of lower) for (let i=1;i<r.pts.length;i++) {
    const [a,c]=r.pts[i-1], dx=r.pts[i][0]-a, dz=r.pts[i][1]-c, L=Math.hypot(dx,dz);
    const cross=dz*b.ux-dx*b.uz;
    if (Math.abs(cross)<L*.7) continue;
    for (let k=0;k<L;k++) for (const lane of [0,3.5,-3.5]) {
      const x=a+(k*dx-lane*dz)/L, z=c+(k*dz+lane*dx)/L;
      const s=(x-b.x1)*b.ux+(z-b.z1)*b.uz;
      if (s<1100 || s>d.sB) continue;
      const top=bridgeSurfaceAt(x,z,0);
      if (top==null) continue;
      const ref=r.ys?r.ys[i-1]+(r.ys[i]-r.ys[i-1])*k/L:heightAt(x,z);
      const y=surface.roadAt(x,z,ref+2.8,ref);
      assert.ok(Math.abs(y-ref)<.4,name+' lower road '+[x,z,ref,y]);
      assert.ok(!surface.push({x,z},1.606,y+.6),name+' lower barrier '+[x,z,lane]);
      clear=Math.min(clear,top-d.t-y,surface.roadCeilAt(x,z,y,y+12)-y);
      seen[+(cross>0)]++;
      count++;
    }
  }
  assert.ok(peak<.16 && clear>=4.5 && seen.every(n=>n>=45),name+' '+JSON.stringify({peak,clear,seen}));
  console.log('PASS',name,'lanes',lanes.length*2,'peak step',peak.toFixed(3),'lower samples',count,'clearance',clear.toFixed(2));
}

// Dongho Bridge is elevated at both ends. Sample both outside lanes while
// carrying the previous wheel height through the seams. The perpendicular
// roads must also remain drivable below the slab.
{
  const bridge=HAN_BRIDGE_PROFILES[15], {x1,z1,ux,uz}=bridge, deck=bridge.decks[0];
  const station=(x,z)=>(x-x1)*ux+(z-z1)*uz, lateral=(x,z)=>(z-z1)*ux-(x-x1)*uz;
  const world=new ChunkCollider(), segments=[];
  for (const [tx,tz] of [[7,5],[7,6],[7,7],[8,7]]) {
    const key=tx+','+tz, tile=(u,v)=>read('chunks/height_'+u+'_'+v+'.bin');
    const a=tx>>1,b=tz>>1,i=a+(tx&1?1:-1),j=b+(tz&1?1:-1);
    await self.onmessage({data:{type:'build',id:tx,key,lod:'near',buffer:read('chunks/c_'+tx+'_'+tz+'.bin'),
      demBuf:tile(a,b),extraDemBufs:[tile(i,b),tile(a,j),tile(i,j)]}});
    assert.equal(res.type,'built');
    world.setRoad(key,res.road,res.roadSegs);
    if (key==='7,6') {
      // This carriageway is owned two rows of collision cells beyond the
      // usual search radius. Removing its owner must discard the surface.
      const x=x1+ux*1080-uz*13, z=z1+uz*1080+ux*13;
      assert.ok(!world.roadReady(x,z));
      assert.ok(world.warmAt(x,z,Infinity) && world.roadReady(x,z));
      assert.ok(world.roadAt(x,z,30,28)>25);
      world.setRoad(key,null);
      assert.ok(world.roadAt(x,z,30,28)<25);
      world.setRoad(key,res.road,res.roadSegs);
    }
    world.setChunk(key,res.coll);
    segments.push(...res.roadSegs.filter(r=>r.ys));
  }
  let seams=0, under=0, peak=0, minRoom=Infinity;
  for (const [u,v,x,z] of [[4148.1,4003.9,4044.6,3807.8],[4167,3997.3,4066.4,3795.5],
    [3520.1,2824.8,3578.1,2927.4],[3512.3,2864.2,3549.1,2929.1],[3549.1,2929.1,3555.4,2940.2]]) {
    const has=([a,b],i,j)=>Math.hypot(a-i,b-j)<.2;
    const r=segments.find(s=>s.w===11 && (has(s.pts[0],u,v)&&has(s.pts.at(-1),x,z) || has(s.pts[0],x,z)&&has(s.pts.at(-1),u,v)));
    assert.ok(r,'missing Dongho approach '+[u,v]);
    for (let i=1;i<r.pts.length;i++) {
      const [a,b]=r.pts[i-1], dx=r.pts[i][0]-a, dz=r.pts[i][1]-b, l=Math.hypot(dx,dz);
      peak=Math.max(peak,Math.abs(r.ys[i]-r.ys[i-1])/l);
    }
  }
  for (const sign of [-1,1]) for (const offset of [9.5,15.5]) {
    let y;
    for (let i=-10;i<=1090;i++) {
      const x=x1+ux*i-uz*sign*offset,z=z1+uz*i+ux*sign*offset;
      const h=world.roadAt(x,z,(y ?? 30)+1.4,y ?? 30);
      assert.ok(Number.isFinite(h) && (y==null || Math.abs(y-h)<.12),'Dongho joint '+[i,sign,offset,y,h]);
      assert.ok(!world.push({x,z},1.7,h+.6),'Dongho through lane '+[i,sign,offset]);
      y=h;
      seams++;
    }
  }
  for (const r of segments.filter(s=>s.w===12.5 && s.c===0)) for (let i=1;i<r.pts.length;i++) {
    const [a,b]=r.pts[i-1],dx=r.pts[i][0]-a,dz=r.pts[i][1]-b,l=Math.hypot(dx,dz),n=Math.ceil(l);
    for (let j=0;j<n;j++) for (const off of [-3.85,0,3.85]) {
      const x=a+dx*j/n-dz/l*off,z=b+dz*j/n+dx/l*off,s=station(x,z);
      if (s<980 || s>1044 || Math.abs(lateral(x,z))>18) continue;
      const y=r.ys[i-1]+(r.ys[i]-r.ys[i-1])*j/n;
      minRoom=Math.min(minRoom,bridgeSurfaceAt(x,z,0)-deck.t-y);
      assert.ok(Math.abs(world.roadAt(x,z,y+1.6,y)-y)<.15 && !world.push({x,z},1.7,y+.6),'lower road '+[x,z,y]);
      under++;
    }
  }
  assert.ok(peak<.07 && under>200 && minRoom>5.5,JSON.stringify({peak,under,minRoom}));
  console.log('PASS Dongho approach seams',seams,'peak grade',peak.toFixed(3),'underpass',under,'clearance',minRoom.toFixed(2));
}
