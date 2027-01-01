// node tests/road-rail-openings.mjs
// 워커가 실제로 만든 도로 메시를 플레이어 충돌기에 넣는다.
// 도로가 만나는 쪽과 이웃 청크, 위로 지나는 교량의 지상 방호벽을 함께 검사한다.
import assert from 'node:assert/strict';
import { ChunkCollider } from '../src/streamer.js';
import { heightAt } from '../scripts/bake-props.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { setHanBridgePacked, HAN_BRIDGE_PROFILES } from '../src/han-geo.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CH = path.join(ROOT, 'public/chunks');
const LOD = 'near';
const ab = f => new Uint8Array(fs.readFileSync(f)).buffer;
const manifest = JSON.parse(fs.readFileSync(path.join(CH, 'manifest.json'), 'utf8'));
const OV = decodeTerrainOverview(ab(path.join(ROOT, 'public', manifest.terrain.overview)));
const hanData = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/han-river.json'), 'utf8'));
setHanBridgePacked(hanData.packed);
const hanBridges = HAN_BRIDGE_PROFILES.map(b => { const d = b.decks[0]; return { ...b, nx: -b.uz, nz: b.ux, sA: d.sA, sB: d.sB, sa: d.sa, sb: d.sb, D: d.D, yA: d.yA, yB: d.yB }; });

let lastMsg = null;
globalThis.self = { postMessage: m => { lastMsg = m; }, location: { href: pathToFileURL(path.join(ROOT, 'src/chunk-worker.js')).href } };
await import(pathToFileURL(path.join(ROOT, 'src/chunk-worker.js')).href);
const send = m => { lastMsg = null; self.onmessage({ data: m }); return lastMsg; };
// 런타임처럼 입체 구조물 모듈(public/structs)을 붙인다: 지하차도 진입로 안의 평면 띠는 모듈이 빼고 따로 그린다
const sbuf = ab(path.join(ROOT, 'public/data/road-structures.bin'));
send({ type: 'init', grid: manifest.grid, overview: OV, hanBridges, roofPalette: ROOF_PALETTE, tables: WORKER_TABLES, structs: sbuf, sm: pathToFileURL(path.join(ROOT, 'public/structs/road-structs.js')).href });
for (let i = 0; i < 100 && lastMsg?.type !== 'ready'; i++) await new Promise(r => setTimeout(r, 20));

assert.equal(lastMsg?.type, 'ready');

function build(tx, tz) {
  const f = path.join(CH, `c_${tx}_${tz}.bin`);
  if (!fs.existsSync(f)) return null;
  const ttx = Math.floor(tx / 2), ttz = Math.floor(tz / 2), ndx = tx & 1 ? 1 : -1, ndz = tz & 1 ? 1 : -1;
  const lt = (a, b) => { const p = path.join(CH, `height_${ttx + a}_${ttz + b}.bin`); return fs.existsSync(p) ? ab(p) : null; };
  const nbBufs = [];
  if (LOD == 'near') for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) { const p = path.join(CH, `c_${tx + a}_${tz + b}.bin`); if (fs.existsSync(p)) nbBufs.push(ab(p)); }
  const res = send({ type: 'build', id: 1, key: `${tx},${tz}`, lod: LOD, buffer: ab(f), demBuf: lt(0, 0), extraDemBufs: [[ndx, 0], [0, ndz], [ndx, ndz]].map(([a, b]) => lt(a, b)).filter(Boolean), nbBufs });
  return res?.type == 'built' ? res : null;
}


const collider = new ChunkCollider(), roads = [];
for (const [tx,tz] of [[-12,10],[-11,10],[-12,9],[-17,9],[-18,9],[-16,7],[-13,6],[-13,7],[-16,5],[-16,6]]) {
  const result = build(tx,tz);
  assert.ok(result?.road, `missing near chunk ${tx},${tz}`);
  collider.setRoad(`${tx},${tz}`,result.road);
  roads.push(...result.roadSegs);
}

const cases = [
  // 같은 청크의 교량 진입과 이웃 청크의 반대편 접근로
  ['서울교 동행',-5542,5153,1,11,true],
  ['서울교 서행',-5542,5124,1,11,true],
  ['여의2교',-5883,4507,1,18,true],
  ['자동차전용도로 경계 1',-6245,3508,0,17.4,false],
  // 여의하류 IC 서쪽 본선. A2 네 차로와 넓어지는 다음 구간을 모두 확인한다.
  ['자동차전용도로 경계 2',-6245,3508,0,14.6,false],
  ['자동차전용도로 경계 2 확폭부',-6274,3477,0,20.5,false],
  ['자동차전용도로 경계 2 기존 외측 궤적',-6245,3508,0,14.6,false,20.5],
  ['자동차전용도로 경계 3',-7786,2997,0,13.5,false],
  ['이웃 청크 평면도로',-8491,4758,2,18,false],
  ['입체교차',-7783,3991,1,11,true],
];
let total = 0, count = 0;
for (const [name,cx,cz,c,w,bridge,envelope=w] of cases) {
  let samples = 0, hits = 0, under = 0;
  for (const way of roads) {
    if (way.c !== c || Math.abs(way.w - w) > .01 || !!way.bridge !== bridge) continue;
    const {pts,ys} = way;
    for (let i = 1; i < pts.length; i++) {
      const [x,z] = pts[i-1], [X,Z] = pts[i], dx = X-x, dz = Z-z, length = Math.hypot(dx,dz);
      if (Math.hypot(x-cx,z-cz) > length + 28) continue;
      for (let s = 0; s < length; s += .25) for (const offset of [0,-.28,.28]) {
        const px = x + (dx*s - dz*envelope*offset)/length, pz = z + (dz*s + dx*envelope*offset)/length;
        if (Math.hypot(px-cx,pz-cz) > 15) continue;
        const ground = heightAt(px,pz);
        const y = ys ? ys[i-1] + (ys[i]-ys[i-1])*s/length : ground + .06;
        // 차폭 약 1.88 m, fleet.js의 충돌 반경과 검사 높이
        const hit = level => collider.push({x:px,z:pz},1.65,level + .6);
        if (hit(y)) hits++;
        if (y > ground + 3 && hit(ground)) under++;
        samples++;
      }
    }
  }
  console.log(name, {samples,hits,under});
  assert.ok(samples > 200, name + ' 차로 표본 부족');
  if (name === '입체교차') assert.ok(under > 0, '다른 층의 방호벽까지 삭제됨');
  total += hits;
  count += samples;
}
console.log('road-rail-openings', {count,total});
assert.equal(total,0,'진입 차로에서 차체가 도로 구조물에 밀림');
