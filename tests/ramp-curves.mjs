// node tests/ramp-curves.mjs --all 로 한남대교 외의 모든 대상 램프에서도 실제 워커의 두 차로를 검사한다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../scripts/lib/han-river.mjs';
import { getWorkerBridges } from '../src/han-geo.js';
import { decodeChunk } from '../src/chunk-decode.js';
import { decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider, initTerrainOverview } from '../src/streamer.js';
import { curveRamp } from '../public/structs/ramp-curves.js';

const read = name => new Uint8Array(fs.readFileSync(new URL('../public/' + name, import.meta.url))).buffer;
const { grid, terrain } = JSON.parse(new TextDecoder().decode(read('chunks/manifest.json')));
const ov = read(terrain.overview);
initTerrainOverview(grid, ov);
globalThis.fetch = async url => new Response(fs.readFileSync(url));
let built;
globalThis.self = { postMessage: m => { built = m; } };
globalThis.postMessage = self.postMessage;
await import('../src/chunk-worker.js');
await self.onmessage({ data: {
  type: 'init', grid, overview: decodeTerrainOverview(ov), hanBridges: getWorkerBridges(),
  roofPalette: ROOF_PALETTE, tables: WORKER_TABLES, structs: read('data/road-structures.bin'),
  sm: new URL('../public/structs/road-structs.js', import.meta.url).href,
} });
assert.equal(built.type, 'ready');

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const length = pts => pts.slice(1).reduce((s, b, i) => s + dist(pts[i], b), 0);
const yaw = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
function turn(pts) {
  let peak = 0;
  for (let i = 1; i + 1 < pts.length; i++) {
    const d = yaw(pts[i], pts[i+1]) - yaw(pts[i-1], pts[i]);
    peak = Math.max(peak, Math.acos(Math.cos(d)) * 180 / Math.PI);
  }
  return peak;
}
function error([x, z], pts) {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = pts[i-1], dx = pts[i][0] - a, dz = pts[i][1] - b;
    const t = Math.max(0, Math.min(1, ((x-a)*dx + (z-b)*dz) / (dx*dx + dz*dz)));
    best = Math.min(best, Math.hypot(x-a-t*dx, z-b-t*dz));
  }
  return best;
}

// A223AD000934 한남대교 남단 최대 굴절점 반경 16m 내 A2 좌표를 한 점씩 건너 추출.
const survey = [
  [3104.48,5007.63], [3103.45,5009.98], [3102.96,5011.35], [3102.44,5013.25],
  [3102.12,5015.39], [3101.96,5017.69], [3102.05,5019.91], [3102.27,5021.89],
  [3102.76,5024.16], [3103.47,5026.29], [3104.41,5028.41], [3105.51,5030.4],
  [3106.85,5032.3], [3108.31,5034.01],
];
const surveyError = pts => survey.reduce((s, p) => s + error(p, pts), 0) / survey.length;

let changed = 0, samples = 0, before = 0, after = 0;
const chunks = '8,7 0,11 0,13 9,5 9,7 15,7 22,7 -20,-2 -13,4 -7,6 -22,0 -22,-1 -18,2 -13,7 -12,7 6,9 6,10 13,9 32,-2 33,-2';
for (const key of chunks.split(' ')) {
  const [tx, tz] = key.split(',').map(Number), buffer = read('chunks/c_' + tx + '_' + tz + '.bin');
  const roads = decodeChunk(buffer).roads, ramps = [];
  for (const r of roads) {
    const src = [];
    for (let i = 0; i < r.pts.length; i += 2) src.push(Object.freeze([r.pts[i], r.pts[i+1]]));
    const near = src.slice(), mid = src.slice();
    curveRamp(r, near, true);
    curveRamp(r, mid, false);
    if (near.length === src.length) {
      assert.deepEqual(mid, src);
      continue;
    }
    ramps.push(src);
    changed++;
    before = Math.max(before, turn(src));
    after = Math.max(after, turn(near));
    for (const p of [near, mid]) {
      assert.ok(turn(p) <= turn(src) - 3, key);
      assert.ok(length(p) < length(src) * 1.003, key);
      assert.ok(src.every(q => p.includes(q)), key + ' 원본 노드 보존');
      assert.ok(p.every(q => error(q, src) < .5), key + ' 차로 변위');
      for (const i of [0, -2]) assert.ok(Math.abs(yaw(src.at(i), src.at(i+1)) - yaw(p.at(i), p.at(i+1))) < 1e-9);
    }
    assert.ok(near.every(q => error(q, mid) <= .060001), key + ' 중거리 불일치');
    const edited = src.slice();
    edited[1] = [src[1][0] + .1, src[1][1]];
    curveRamp(r, edited, true);
    assert.equal(edited.length, src.length, '원본 갱신 시 기존 보간 제외');
  }
  if (key !== '6,10' && key !== '8,7' && !process.argv.includes('--all')) continue;
  const x = Math.floor(tx / 2), z = Math.floor(tz / 2), coll = new ChunkCollider();
  const tile = (i, j) => read('chunks/height_' + i + '_' + j + '.bin');
  const dx = tx & 1 ? 1 : -1, dz = tz & 1 ? 1 : -1;
  await self.onmessage({ data: {
    type: 'build', id: 1, key, lod: 'near', buffer, demBuf: tile(x,z),
    extraDemBufs: [tile(x+dx,z), tile(x,z+dz), tile(x+dx,z+dz)],
  } });
  assert.equal(built.type, 'built');
  coll.setChunk(key, built.coll);
  coll.setRoad(key, built.road);
  for (const src of ramps) {
    const end = key === '8,7' ? src.at(-2) : src.at(-1);
    const way = built.roadSegs.find(s => s.ys && s.w === 7.5 && dist(s.pts[0], src[0]) < .001 && dist(s.pts.at(-1), end) < .001);
    assert.ok(way, key + ' 램프 단절');
    const { pts, ys } = way;
    assert.ok(turn(pts) < (key === '8,7' ? 15 : 14), key + ' 워커 표면의 꺾임');
    if (key === '6,10') assert.ok(surveyError(pts) < surveyError(src), '한남대교 A2 실측과의 차이');
    for (let i = 1; i < pts.length; i++) {
      const [a,b] = pts[i-1], u = pts[i][0]-a, v = pts[i][1]-b, L = Math.hypot(u,v), n = Math.ceil(L);
      for (let j = 0; j < n; j++) for (const side of [-1, 1]) {
        const t = (j+.5)/n, y = ys[i-1] + t*(ys[i]-ys[i-1]);
        const x = a + t*u - side*v/L*1.875, z = b + t*v + side*u/L*1.875;
        assert.ok(!coll.push({x,z}, 1.7, y+.6), key + ' 차로 간섭 ' + [x,z]);
        for (const off of [0, side]) {
          const h = coll.roadAt(x-v/L*off, z+u/L*off, y+1.8, y);
          assert.ok(Math.abs(h-y) < .25, key + ' 차체 끝 노면 ' + [x,z]);
        }
        samples++;
      }
    }
  }
}
assert.equal(changed, 22);
assert.ok(before > 35 && after < 15 && samples > 240);
console.log('한강 램프', changed, '구간, 최대 방향 변화', before.toFixed(2), '->', after.toFixed(2), '도, 차로 표본', samples);
