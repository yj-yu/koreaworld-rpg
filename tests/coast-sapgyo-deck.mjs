// 삽교바다공원. 입구와 꺾인 데크, 복어 아치와 원형 전망대까지 같은 보행면이 이어져야 한다.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { survey, assemble } from '../public/coast/assemble.js';
import { install } from '../public/coast/attach.js';
import { underSapgyoDeck } from '../public/app-ext/korea-stream.js';

// The three OpenFreeMap ways at water level, rounded to a tenth of a metre.
for (const pts of [
  [-13659.1,74773,-13644.5,74720.2],
  [-13646.4,74710.7,-13638.3,74712.6,-13640.2,74721.2,-13648.3,74719.3,-13646.4,74710.7],
  [-13643.1,74711.6,-13600,74658.8,-13594.3,74661.2,-13591,74660.7,-13585.8,74657.4,
    -13584.4,74654.5,-13584.4,74647.9,-13585.8,74645,-13588.1,74642.6,-13591,74641.2,
    -13597.6,74641.7,-13600.5,74643.6,-13602.8,74646.4,-13603.8,74653.1,-13602.3,74656.4,-13600,74658.8],
]) {
  assert.ok(underSapgyoDeck(pts));
  assert.ok(!underSapgyoDeck([...pts,-13650,74796]));
  assert.ok(!underSapgyoDeck([...pts,-13616,74729]));
}


const kit = new URL('../src/props/scenery-kit.js', import.meta.url).href;
const origin = { lat:37.5665, lon:126.978, kx:88237.38064104556, kz:110950 };
const x = (126.82319996-origin.lon)*origin.kx, z = (origin.lat-36.89256539)*origin.kz;
const site = { id:'sapgyo-deck', x, z, origin };
const scene = new THREE.Scene(), collider = new ChunkCollider();
const { points } = await survey(site);
assert.equal(points.length,9);
assert.ok(points.every(([X,Z])=>Math.hypot(X-x,Z-z)<3.3));

// 청크 (-28,149). 내장과 공개 지도 모두 이 지점에서 빠른 표고와 상세 표고가 일치한다.
const local = Array(9).fill(2);
const online = [1.7967,1.7383,1.6666,1.759,1.6969,1.6252,1.7235,1.658,1.5863];
const first = (s,w=0)=>[x+.26751085*s+.96355485*w,z-.96355485*s+.26751085*w];
const second = (s,w=0)=>[x+16.24209+.63129024*s+.77554667*w,z-61.58489-.77554667*s+.63129024*w];
for (const heights of [local,online]) {
  const {value:data} = await assemble(kit,site,heights);
  const {pos,indices,normals,colors,walls,floors} = data;
  assert.ok(indices.length/3<=9800 && indices.every(i=>i*3<pos.length));
  assert.ok([pos,indices,normals,colors].reduce((n,a)=>n+a.byteLength,0)<500000);
  assert.ok(pos.every(Number.isFinite) && pos.length===colors.length && pos.length===normals.length);
  assert.ok(walls.length+floors.length<=80);
  const ground = heights===local?2:1.727;
  const st = {mode:'walk',onGround:true,pos:new THREE.Vector3(x,ground,z)};
  const leave = install(THREE,scene,{streamer:{collider},st,heightAt:()=>ground},site,data);
  assert.ok(st.pos.y>ground && st.pos.y<ground+.18);
  scene.updateMatrixWorld();
  assert.equal(scene.children.length,1);
  const [mesh] = scene.children;
  assert.ok(mesh.material.side===THREE.DoubleSide && mesh.material.vertexColors && !mesh.material.map);
  const top = q=>collider.solids.top(...q,3.52);
  const player = ([X,Z],y)=>new THREE.Vector3(X,y,Z);
  const hit = q=>collider.push(player(q,top(q)),.35,top(q)+.5);
  function check(q) {
    const y = top(q), p = player(q,y);
    assert.ok(y>1.8 && collider.solids.under(p) && !hit(q),'상판과 통로');
    assert.ok(!collider.solids.under(player(q,0)),'상판 아래 수영');
  }
  for (let s=0;s<=63.6;s+=.2) {
    check(first(s));
    assert.ok(Math.abs(top(first(s)) - top(first(s-.1)))<.003,'첫 경사로');
  }
  for (let s=0;s<=72;s+=.2) check(second(s));
  for (const w of [-1,1]) {
    for (let s=56.3;s<62.3;s+=.25) check(first(s,w*2.85));
    assert.ok(hit(first(59.3,w*.96)) && hit(first(18,w*2.1)) && hit(second(44,w*2.1)),'복어 옆벽과 난간');
    assert.ok(hit(second(77.72,w*10.08)) && hit(second(77.72,w*.65)),'둥근 외곽과 파도 조형물');
  }
  for (let i=0;i<48;i++) {
    const a = i*Math.PI/24;
    check(second(77.72556+6.3*Math.cos(a),6.3*Math.sin(a)));
  }
  const sight = q=>collider.solids.sight(player(q,top(q)+1.6),0,3,0);
  assert.ok(sight(first(59.28))<.2 && sight(second(25))===1,'아치와 하늘');
  const down = new THREE.Vector3(0,-1,0);
  for (const q of [first(1),first(44),first(54.88),first(59.28),second(0),second(67.677),second(72)]) {
    const ray = new THREE.Raycaster(player(q,top(q)+.24),down,0,.32);
    const [hit] = ray.intersectObject(mesh);
    assert.ok(hit && Math.abs(top(q)-hit.point.y)<.023,'판자 틈을 포함한 보행면 정합');
  }
  let released=0;
  for (const item of [mesh.geometry,mesh.material]) item.addEventListener('dispose',()=>released++);
  leave(); leave();
  assert.equal(released,2);
  assert.equal(scene.children.length+collider.extra.length+collider.solids.list.length,0);
}
console.log('삽교바다공원 전망데크의 경사, 중앙 아치, 우회 동선, 난간과 원형 전망대, 해제와 재진입 확인');
