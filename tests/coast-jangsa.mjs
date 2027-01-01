// 장사상륙작전 전승기념관. 해변에서 선수 유리문까지 보행교, 뒤쪽 상부 두 계단을 확인한다.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { survey, assemble } from '../public/coast/assemble.js';
import { install } from '../public/coast/attach.js';
import { jangsa } from '../public/app-ext/shore-edits.js';

// Keep the land edit and road edit local despite their different tile sizes.
for (const [size, tx, tz] of [[500,423,285],[1000,211,142]]) {
  for (let i=-2;i<=2;i++) for (let j=-2;j<=2;j++) {
    assert.equal(jangsa.contains(tx+i,tz+j,size),i===0 && j===0);
  }
}

// The replacement starts at the join with the sandy approach. Keep the
// landward part even when the source is recorded in the opposite order.
for (const reverse of [false, true]) {
  const centre = jangsa.hull;
  const path = points => ({
    c:7, flags:1, w:2,
    pts:(reverse ? points.toReversed() : points).flatMap(([x,z])=>[x+centre[0],z+centre[1]])
  });
  const approach = path([[-136,58],[-94,44],[-84,40],[-42,32],[-8,0]]);
  const deck = path([[-39,21],[2,1],[18,-17]]);
  const others = [
    {...approach,c:3}, {...deck,flags:0}, path([[30,72],[0,2]]),
    path([[-106,46],[-91,42]]), path([[-108,29],[-23,13],[-111,22]])
  ];
  const expected = structuredClone([...others,path([[-136,58],[-94,44],[-89,42]])]);
  const roads = [...others,approach,deck];
  for (let pass=0; pass<2; pass++) {
    await jangsa.fit(roads,1);
    assert.deepEqual(roads,expected);
  }
}

const kit = new URL('../src/props/scenery-kit.js', import.meta.url).href;
const origin = { lat:37.5665, lon:126.978, kx:88237.38064104556, kz:110950 };
const x = (129.37784777-origin.lon)*origin.kx, z = (origin.lat-36.27960972)*origin.kz;
const site = { id:'jangsa', x, z, origin };
const scene = new THREE.Scene(), collider = new ChunkCollider();
const { points } = await survey(site);
assert.equal(points.length,9);
assert.ok(points.every(([X,Z])=>Math.hypot(X-x,Z-z)<3.15));
const at = (s,w=0)=>[x+.80886853*(s+99.51)+.58798954*(w+10.74),z-.58798954*(s+99.51)+.80886853*(w+10.74)];
const player = ([X,Z],y)=>new THREE.Vector3(X,y,Z);
const packets = [];
const down = new THREE.Vector3(0,-1,0);

// 청크 (423,285), 표고 (211,142). 내장 지도의 빠른 지형과 상세 지형은 입구 높이가 같다.
for (const [ground,heights] of [
  [2.0048,[2,2.006,2.0228,2,2.0039,2.0207,2,2.0017,2.0128]],
  [3.4327,[3.4913,3.4624,3.4227,3.4349,3.4081,3.3684,3.3784,3.3537,3.314]],
  [1.9163,[1.9402,1.9312,1.9114,1.9109,1.904,1.8842,1.8817,1.8769,1.857]]
]) {
  const {value:data} = await assemble(kit,site,heights);
  packets.push(data);
  const {pos,indices,normals,colors,walls,floors} = data;
  assert.ok(indices.length/3<=9700 && indices.every(i=>i*3<pos.length));
  assert.ok([pos,indices,normals,colors].reduce((n,a)=>n+a.byteLength,0)<500000);
  assert.ok(pos.every(Number.isFinite) && pos.length===colors.length && pos.length===normals.length);
  assert.ok(walls.length+floors.length<=80);
  const st = {mode:'walk',onGround:true,pos:new THREE.Vector3(x,ground,z)};
  const leave = install(THREE,scene,{streamer:{collider},st,heightAt:()=>ground},site,data);
  assert.ok(st.pos.y>ground && st.pos.y<ground+.18);
  scene.updateMatrixWorld();
  assert.equal(scene.children.length,1);
  const [mesh] = scene.children;
  assert.ok(mesh.material.side===THREE.DoubleSide && mesh.material.vertexColors && !mesh.material.map);
  const top = (q,limit=6.3)=>collider.solids.top(...q,limit);
  const hit = (q,y=top(q))=>collider.push(player(q,y),.35,y+.5);
  const line = [[-99.91,-10.89],[-92,-7.69],[-84,-4.55],[-78,-2.97],[-72,-1.75],
    [-62,-.91],[-55,-.52],[-51,-.31],[-45,0],[-38.93,0]];
  for (const side of [-1.3,0,1.3]) {
    let y = st.pos.y;
    for (let i=1;i<line.length;i++) {
      const [s,w] = line[i-1], [t,v] = line[i];
      for (let j=0;j<=45;j++) {
        const q = at(s+(t-s)*j/45,w+(v-w)*j/45+side);
        const h = top(q);
        assert.ok(Math.abs(y-h)<.05 && !hit(q),'경사진 상판과 넓어지는 접속부');
        assert.ok(collider.solids.under(player(q,h)) && !collider.solids.under(player(q,0)),'수면과 보행면 분리');
        y = h;
      }
    }
    assert.equal(y,6.25);
    assert.ok(hit(at(-38.6,side)),'유리문');
  }
  for (const d of [-1,1]) {
    assert.ok(hit(at(-74,-2.157+d*2.01)) && hit(at(-47,-.103+d*3.35)),'난간');
    for (const [w,a,b] of [[10.65,18.08,14.4],[8.8,18.08,22.14]]) {
      for (let i=0;i<=30;i++) {
        const q = at(23.15+6.46*i/30,w*d), y = a+(b-a)*i/30;
        assert.ok(Math.abs(top(q,y+.05)-y)<.001 && !hit(q,y),'선미 계단과 계단참');
      }
    }
  }
  assert.ok(collider.solids.sight(player(at(-41),7.85),0,3,0)<.8,'입구 덮개 아래 시점');
  for (const q of [at(-99.5,-10.74),at(-84,-4.53),at(-72,-1.75),at(-55,-.52),at(-47),at(-39)]) {
    const [deck] = new THREE.Raycaster(player(q,top(q)+.24),down,0,.32).intersectObject(mesh);
    assert.ok(deck && Math.abs(top(q)-deck.point.y)<.023,'판재, 유도띠와 발 높이');
  }
  let released=0;
  for (const item of [mesh.geometry,mesh.material]) item.addEventListener('dispose',()=>released++);
  leave(); leave();
  assert.equal(released,2);
  assert.equal(scene.children.length+collider.extra.length+collider.solids.list.length,0);
}
// 바다 쪽 높이는 고정이다. 같은 방문에서 현재 발이 닿은 부분만 지형 교체를 따라간다.
const [,quick,fine] = packets;
for (const [before,after] of [[quick,fine],[fine,quick]]) {
  for (const q of [at(-99.51,-10.74),at(-84,-4.55),at(-62,-.91),at(-47)]) {
    const st = {mode:'walk',onGround:false,pos:player(q,0)};
    const game = {streamer:{collider},st,heightAt:()=>0};
    const previous = install(THREE,scene,game,site,before);
    st.pos.y = collider.solids.top(...q,6.3);
    st.onGround = true;
    const leave = install(THREE,scene,game,site,after);
    previous();
    assert.equal(st.pos.y,collider.solids.top(...q,6.3),'교체 직후의 실제 보행면');
    leave();
  }
}
// Crossing under the gangway, riding or airborne visitors keep their own position.
for (const [before,after] of [[quick,fine],[fine,quick]]) {
  const q = at(-84,-4.55);
  for (const other of [{onGround:false}, {mode:'fly'}, {metro:{}}, {seat:{}}, {swim:true}]) {
    const st = { mode:'walk', pos:player(q,0), onGround:false };
    const game = { streamer:{collider}, st, heightAt:()=>0 };
    const previous = install(THREE,scene,game,site,before);
    st.pos.y = other.swim ? 0 : collider.solids.top(...q,6.3);
    Object.assign(st, {onGround:!other.swim}, other);
    const y = st.pos.y;
    const leave = install(THREE,scene,game,site,after);
    previous();
    assert.equal(st.pos.y,y);
    leave();
  }
}
assert.equal(scene.children.length+collider.extra.length+collider.solids.list.length,0);
console.log('장사 전승기념관 보행교, 난간, 유리문, 선미 계단, 해제와 재진입 확인');
