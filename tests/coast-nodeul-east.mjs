// 청크 지붕과 육교의 원래 좌표를 그대로 쓰는 동편 근경.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { ChunkCollider, decodeSurfaceTile, sampleTri } from '../src/streamer.js';
import { survey, assemble } from '../public/coast/assemble.js';
import { install } from '../public/coast/attach.js';

const read = path => readFileSync(new URL('../public/'+path,import.meta.url));
const river = JSON.parse(read('data/han-river.json'));
const [,,x0,z0,s,n] = river.packed[river.bridges.findIndex(b => b[0]==='한강대교')];
const xy = (u,v) => [x0+s*(498-v)-n*u,z0+n*(498-v)+s*u];
const t = decodeSurfaceTile(new Uint8Array(read('chunks/height_-2_5.bin')).buffer);
const heightAt = (x,z) => sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover);
const site = { id:'nodeul-east', x:-1534.62952, z:5521.91016, origin:{} };
const kit = new URL('../src/props/scenery-kit.js',import.meta.url).href;
const { points } = await survey(site);
assert.ok(points.length<=32);
const heights = points.map(p=>heightAt(...p));
const scene = new THREE.Scene(), coll = new ChunkCollider();
const game = { heightAt, streamer:{collider:coll}, st:{} };
const at = (u,v,h) => {
  const [x,z] = xy(u,v);
  return new THREE.Vector3(x,h??heightAt(x,z),z);
};
const blocked = p => !!coll.push(p.clone(),.35,p.y+.5);
const roof = 18.3785;
for (let visit=0; visit<2; visit++) {
  const { value:data } = await assemble(kit,site,heights);
  const { pos, indices, normals, colors } = data;
  assert.ok(indices.length/3<=8000 && indices.every(i=>3*i<pos.length));
  assert.ok([indices,pos,normals,colors].reduce((n,a)=>n+a.byteLength,0)<360000);
  assert.ok(pos.every(Number.isFinite) && normals.length===pos.length && colors.length===pos.length);
  const leave = install(THREE,scene,game,site,data);
  assert.equal(scene.children.length,1);
  const [mesh] = scene.children;
  mesh.updateMatrixWorld(true);
  const hit = (p,dy,range) => new THREE.Raycaster(p,new THREE.Vector3(0,dy,0),0,range).intersectObject(mesh)[0];
  // 기존 두 갈래. 땅과 옥상에 각각 여유 6m를 둔다.
  for (let i=0;i<=60;i++) for (const offset of [-.9,0,.9]) {
    assert.ok(!blocked(at(33+offset,28+i*.1)));
    assert.ok(!blocked(at(39.2+offset,14.52+i*.1,roof)));
  }
  for (const u of [36.35,42.4]) for (let v=-7.9;v<19.4;v+=.2) {
    assert.ok(!blocked(at(u,v,roof)),'계단 옆 루프탑 통로');
  }
  assert.ok(blocked(at(39.2,21.65,roof)) && blocked(at(41.95,23.29,roof)));
  assert.ok(blocked(at(37.07,11,roof)) && blocked(at(41.58,11,roof)),'옆에서 계단으로 튀지 않는다');
  assert.ok(blocked(at(38,9,roof)) && !blocked(at(38,9,20.9)),'낮은 계단 밑 지지벽');
  assert.ok(Math.abs(hit(at(39.2,18.2,roof+.2),-1,1).distance-.2)<.02);

  // 주차장 쪽 두 줄 계단, 꺾이는 참과 2층 문 앞. 각 디딤판 위 보행면과 메시가 일치한다.
  for (const offset of [-.22,0,.22]) {
    let h = at(37.45,-12.5+offset).y;
    function step(u,v) {
      const p = at(u,v+offset);
      p.y = coll.solids.top(p.x,p.z,h+.19);
      assert.ok(p.y>=h-.001 && p.y<=h+.18 && !blocked(p));
      h = p.y;
      p.y+=.05;
      assert.ok(Math.abs(hit(p,-1,.1).distance-.05)<.003);
      assert.ok(!hit(p,1,1.96));
    }
    for (let i=0;i<10;i++) step(37.66+i*.32,-12.5);
    step(41.48,-12.5);
    step(41.48,-11.08);
    for (let i=9;i>=0;i--) step(37.66+i*.32,-11.08);
    step(36.78,-11.08);
    assert.ok(Math.abs(h-14.69)<.002);
  }
  // 경사진 계단과 석축의 낮은 끝에도 손잡이 위의 공간을 연다.
  for (const [u,v] of [[37.82,-13.23],[40.38,-11.78],[199,-53.71]]) {
    const p = at(u,v,19);
    const y = hit(p,-1,13).point.y;
    assert.ok(coll.push(p.clone(),.04,y-.04) && !coll.push(p.clone(),.04,y+.04));
  }
  // 5.2m 순환로의 양끝 차선까지 개방하고 석축과 수목만 막는다.
  const bend = [[197.1,-57.6],[229.4,-55.4],[253.7,-53.5],[274.5,-51.6],[290.7,-48.2],[307.1,-42.6]];
  for (let i=1;i<bend.length;i++) for (const k of [-2.6,0,2.6]) {
    const [u,v] = bend[i-1], du = bend[i][0]-u, dv = bend[i][1]-v, d = Math.hypot(du,dv);
    for (let j=0;j<=d;j+=.25) assert.ok(!blocked(at(u+(du*j-dv*k)/d,v+(dv*j+du*k)/d)));
  }
  assert.ok(blocked(at(234,-50.8)) && blocked(at(73,15)));
  let disposed = 0;
  for (const o of [mesh.geometry,mesh.material]) o.addEventListener('dispose',()=>disposed++);
  leave();
  leave();
  assert.equal(disposed,2);
  assert.equal(scene.children.length,0);
  assert.equal(coll.extra.length,0);
  assert.equal(coll.solids.list.length,0);
}
console.log('노들섬 동쪽 계단과 3층 착지, 강변 굽이, 해제와 재방문 확인');
