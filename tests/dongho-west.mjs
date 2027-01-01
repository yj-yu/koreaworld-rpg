// 동호대교 남단 서쪽 램프. 7,7의 마지막 노면을 8,7에서 밟을 때 바깥 차로가 빠지던 구간.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../scripts/lib/han-river.mjs';
import { deckHeightAt, deckYAt, getWorkerBridges, offsetAt, pushBridgeWalls } from '../src/han-geo.js';
import { decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider, initTerrainOverview } from '../src/streamer.js';

const read = file => new Uint8Array(fs.readFileSync(new URL('../public/' + file, import.meta.url))).buffer;
const { grid, terrain } = JSON.parse(new TextDecoder().decode(read('chunks/manifest.json')));
const ov = read(terrain.overview);
initTerrainOverview(grid, ov);
globalThis.fetch = async url => new Response(fs.readFileSync(url));
let res;
globalThis.self = { postMessage: msg => { res = msg; } };
globalThis.postMessage = self.postMessage;
await import('../src/chunk-worker.js');
await self.onmessage({ data: {
  type:'init', grid, overview:decodeTerrainOverview(ov), hanBridges:getWorkerBridges(),
  roofPalette:ROOF_PALETTE, tables:WORKER_TABLES, structs:read('data/road-structures.bin'),
  sm:new URL('../public/structs/road-structs.js', import.meta.url).href
} });
assert.equal(res.type, 'ready');

const coll = new ChunkCollider(), ways = [];
for (const tx of [7, 8]) {
  const key = tx + ',7';
  await self.onmessage({ data: {
    type:'build', id:tx, key, lod:'near', buffer:read('chunks/c_' + tx + '_7.bin'),
    demBuf:read('chunks/height_' + Math.floor(tx/2) + '_3.bin'),
    extraDemBufs:[read('chunks/height_' + (tx === 7 ? 4 : 3) + '_3.bin')]
  } });
  assert.equal(res.type, 'built');
  coll.setRoad(key, res.road);
  coll.setChunk(key, res.coll);
  const road = res.roadSegs.find(r => r.w === 7.5 && r.ys && r.pts.some(([x,z]) => Math.hypot(x-4027.9,z-3810.1)<.01));
  assert.ok(road, key);
  ways.push(road);
}
const [west,east] = ways;
assert.deepEqual(west.pts.at(-1), east.pts[0]);
assert.ok(Math.abs(west.ys.at(-1) - east.ys[0]) < .05);
// 정밀도로지도 A2239B206153과 A2239B207014의 연결점은 해발 28.76m.
assert.ok(Math.abs(west.ys.at(-1) - 28.76) < .5);
// 청크 8 안에서 출발해도 7의 격자를 먼저 준비해야 첫 조회에 동기 작업이 몰리지 않는다.
assert.ok(!coll.roadReady(4029,3810));
assert.ok(coll.warmAt(4029,3810,Infinity));
assert.ok(coll.roadReady(4029,3810));
let samples = 0, missing = 0, blocked = 0, grade = 0, overhang = 0;
for (const {pts,ys} of ways) {
  for (let i = 1; i < pts.length; i++) {
    const [a,b] = pts[i-1], dx = pts[i][0]-a, dz = pts[i][1]-b, L = Math.hypot(dx,dz), n = Math.ceil(4*L);
    grade = Math.max(grade, Math.abs(ys[i]-ys[i-1])/L);
    for (let j = 0; j < n; j++) for (const side of [-1,1]) {
      const t = (j+.5)/n, x = a+dx*t-dz/L*side*1.875, z = b+dz*t+dx/L*side*1.875;
      const y = ys[i-1] + t*(ys[i]-ys[i-1]);
      samples++;
      if (!(Math.abs(coll.roadAt(x,z,y+1.8,y)-y) < .25)) missing++;
      if (coll.push({x,z}, 1.7, y+.6)) blocked++;
      for (const shift of [-1,1]) {
        const wheel = coll.roadAt(x-dz/L*shift, z+dx/L*shift, y+1.8, y);
        if (!(Math.abs(wheel-y) < .25)) overhang++;
      }
    }
  }
}
assert.ok(samples >= 2200);
assert.equal(missing, 0, '동호대교 서쪽 램프 노면 누락');
assert.equal(blocked, 0, '동호대교 서쪽 램프 차로 간섭');
assert.equal(overhang, 0, '차체 끝 노면 누락');
assert.ok(grade < .06, '서쪽 램프 최대 경사 ' + grade);

const b = getWorkerBridges()[15], d = b.decks[0];
const point = (s,l) => {
  l += offsetAt(b.curve,s);
  return { x:b.x1+s*b.ux-l*b.uz, z:b.z1+s*b.uz+l*b.ux };
};
// 두 난간 전체를 25cm마다 확인한다. 각 방향 진출입부만 열려야 한다.
assert.deepEqual(d.exits[0], [156,191]);
for (const [s, side, gap] of [[150,-1,false],[170,-1,true],[70,1,true],[100,1,false]]) {
  const p = point(s,side * (d.w / 2 - .25)), deck = deckYAt(d,s), cap = deck + 1.25;
  assert(Math.abs(deckHeightAt(p.x,p.z,deck,1.2) - deck) < .01);
  assert(Math.abs(deckHeightAt(p.x,p.z,cap,1.2) - (gap ? deck : cap)) < .01);
  assert.equal(pushBridgeWalls(p,.35,cap + .5,{}),null);
}
for (let s=d.sA+2.125; s<d.sB-2; s+=.25) {
  const y = deckYAt(d,s)+.6;
  const wall = l => !!pushBridgeWalls(point(s,l),1.7,y,{});
  assert.equal(wall(-d.w/2), s<156 || s>191, '서측 난간 ' + s);
  assert.equal(wall(d.w/2), s<51 || s>82, '동측 난간 ' + s);
}

// 7,6의 본선과 8,7의 남행 직진로가 공유하는 분기점. 한강 마스크가 램프 첫 구간을 자르면
// 두 차로를 각각 검사하더라도 차로 시작점이 본선 밖으로 밀려난 것을 놓친다.
const [x,z] = west.pts[0];
assert.ok(Math.hypot(x - 3966.5, z - 3669.2) < .01, '서쪽 분기점 누락');
const s = (x-b.x1)*b.ux + (z-b.z1)*b.uz, l = (z-b.z1)*b.ux - (x-b.x1)*b.uz - offsetAt(b.curve,s);
assert.ok(Math.abs(l) + west.w/2 <= d.w/2 && Math.abs(west.ys[0] - deckYAt(d,s)) < .05);
console.log('동호대교 서쪽 램프', samples, '표본 통과, 최대 경사', (grade*100).toFixed(2) + '%');
