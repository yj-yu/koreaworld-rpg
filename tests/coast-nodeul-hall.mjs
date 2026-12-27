// 실제 건물의 원점, 계단과 보행교를 근경에서 그대로 사용한다.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { heightAt } from '../scripts/bake-props.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { loadLandmarks } from './helpers/landmark-block.mjs';
import { survey, assemble } from '../public/coast/assemble.js';
import { model } from '../public/coast/steel.js';
import { addYard } from '../public/coast/nodeul-yard.js';
import { install } from '../public/coast/attach.js';

const coll = new ChunkCollider(), scene = new THREE.Scene();
const { lm, models } = await loadLandmarks(coll, m => m.id === 'nodeul-island', heightAt);
const entry = lm.get('nodeul-island');
await lm.ensureNear(entry);
lm.update(entry);
const { x, z, nearGroup } = entry, { ry } = models.specs.NODEUL_SPEC;
nearGroup.updateMatrixWorld(true);
const c = Math.cos(ry), s = Math.sin(ry);
const point = (u, h, v) => new THREE.Vector3(u*c+v*s, h, v*c-u*s).add(nearGroup.position);
const ray = (u,h,v,dx,dy,dz,length = Infinity) => new THREE.Raycaster(point(u,h,v),
  new THREE.Vector3(dx*c+dz*s,dy,dz*c-dx*s),0,length);
const site = { id: 'nodeul-hall', x, z, origin: {} };
const kit = new URL('../src/props/scenery-kit.js', import.meta.url).href;
const { points } = await survey(site);
assert.deepEqual(points, [[x,z]]);
const before = coll.extra.length;
const near = (a,b) => assert.ok(Math.abs(a-b)<.003, a + ' / ' + b);
near(ray(-43,2,-7,1,0,0).intersectObject(nearGroup)[0].distance, 5);
// 합치기 전의 외장 예산과 새 마당 예산을 동시에 지킨다.
const batch = model(THREE,x,z);
addYard(batch,{x,z,u:c,v:-s},entry.y);
const { mesh:yard, solids } = batch.finish();
const g = yard.geometry;
const yardTriangles = g.index.count/3;
const yardBytes = [g.index,...Object.values(g.attributes)].reduce((n,a) => n+a.array.byteLength,0);
const yardFloors = solids.filter(a => a.walkableRoof).length;
assert.ok(yardTriangles <= 3500 && yardBytes <= 150000);
yard.geometry.dispose();
yard.material.dispose();
for (let visit=0; visit<2; visit++) {
  const { value:data } = await assemble(kit,site,[heightAt(x,z)]);
  const { indices, pos, colors, normals, walls, floors } = data;
  assert.ok(indices.length/3-yardTriangles <= 10000 && indices.length/3 < 13000 && indices.every(i => i*3 < pos.length));
  assert.ok(pos.every(Number.isFinite) && colors.length===pos.length && normals.length===pos.length);
  assert.ok([indices,pos,colors,normals].reduce((n,a) => n+a.byteLength,0)-yardBytes < 450000);
  near(data.y,entry.y);
  assert.equal(floors.length-yardFloors,0);
  assert.equal(walls.length-(solids.length-yardFloors),7);
  const leave = install(THREE,scene,{st:{},streamer:{collider:coll}},site,data);
  const [mesh] = scene.children;
  assert.equal(scene.children.length,1);
  mesh.updateMatrixWorld(true);
  const hits = (...p) => ray(...p).intersectObject(mesh);
  // 서가 승강기 상부와 라이브하우스 외벽이 원 건물에서 떨어지지 않는다.
  near(hits(-37,15,8,0,-1,0)[0].distance,2.05);
  near(hits(-43,2,-14.85,1,0,0)[0].distance,4.88);
  const d = hits(17,8,20,0,0,-1)[0].distance;
  assert.ok(d>8.6 && d<8.65);
  const core = point(-37,11,8);
  assert.ok(coll.push(core,.35,core.y+.5));
  for (let v=3.4; v<8.25; v+=.1) assert.equal(hits(-11,11.7,v,-1,0,0,4).length,0);
  assert.equal(hits(0,1.7,21,0,0,-1,40).length,0);
  for (const u of [-6.94,-6.25,-5.57]) for (let i=1;i<32;i++) {
    const v = 13-(i-.5)*.285-(i<16 ? 0 : i===16 ? .4825 : .965);
    const h = .36+i*5.7/32;
    const p = point(u,h,v);
    near(lm.platformAt(p.x,p.z,p.y,.2),p.y);
    assert.ok(!coll.push(p,.35,p.y+.5));
    assert.equal(hits(u,h+.05,v,0,1,0,2.1).length,0);
  }
  for (const [u,v] of [[-36,-28.8],[4,-33.3],[18,-28.8],[-45.2,-26],[-14,-31],[10,-31]]) {
    for (const h of [-1.3,.76]) {
      const p = point(u,h,v);
      assert.ok(coll.push(p,.35,p.y),'데크 난간과 기단 '+[u,v,h]);
    }
  }
  for (const v of [13,14.5,16]) {
    const p = point(-45.2,.74,v);
    assert.ok(!coll.push(p,.35,p.y),'서쪽 개구 '+v);
  }
  near(hits(-16,1.17,-31,1,0,0)[0].distance,1.95);
  near(hits(12,1.17,-31,-1,0,0)[0].distance,1.95);
  // 서편 마당, 양쪽 계단, 선큰과 두 층의 광장. 상부 판정은 아래층에서 잡히지 않는다.
  const floor = (u,v,h) => {
    const p = point(u,h,v);
    near(coll.solids.top(p.x,p.z,p.y+.18),p.y);
    const d = hits(u,h+.3,v,0,-1,0)[0].distance;
    assert.ok(Math.abs(d-.3)<.026);
    assert.ok(!coll.push(p,.35,p.y+.5),'막힌 발판 '+[u,v]);
    assert.equal(hits(u,h+.05,v,0,1,0,2).length,0);
  };
  floor(-86,32,.045);
  floor(-71,14.5,.24);
  floor(-55,14.5,.24);
  floor(-41,17,.24);
  floor(-41,17,6.06);
  floor(-30,26,.16);
  floor(-35,29,6.06);
  floor(-13,42,6.06);
  for (let i=0; i<36; i++) {
    const u=-67.5+(i+.5)*.35+Math.floor(i/12)*1.85;
    for (const v of [10,25.2,45,55]) floor(u,v,.24+(i+1)*5.82/36);
    const v=25.5+(i+.5)*.34+Math.floor(i/12)*1.63;
    floor(-12.8,v,.16+(i+1)*5.9/36);
  }
  const guard=point(-31.2,6.06,32);
  assert.ok(coll.push(guard,.35,guard.y+.5));
  assert.equal(hits(-30,1.7,27,0,1,0,16).length,0);
  assert.equal(coll.solids.list.length,1);
  let disposed = 0;
  for (const o of [mesh.geometry,mesh.material]) o.addEventListener('dispose',()=>disposed++);
  leave();
  leave();
  assert.equal(disposed,2);
  assert.equal(scene.children.length,0);
  assert.equal(coll.extra.length,before);
  assert.equal(coll.solids.list.length,0);
}
lm.dispose();
console.log('노들섬 외장, 승강기, 통로와 계단, 재방문 및 해제 확인');
