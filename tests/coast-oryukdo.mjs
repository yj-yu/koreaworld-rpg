// The surveyed light and the landing steps share one small, local draw.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { createWalking } from '../src/walking.js';
import { survey, assemble, retire } from '../public/coast/assemble.js';
import { install } from '../public/coast/attach.js';
import { X, Z, C, S } from '../public/coast/deungdaeseom.js';

const origin = { lat:37.5665, lon:126.978, kx:88237.38064104556, kz:110950 };
const site = { id:'oryukdo', x:(129.126833-origin.lon)*origin.kx, z:(origin.lat-35.091417)*origin.kz, origin };
const kit = new URL('../src/props/scenery-kit.js',import.meta.url).href;
const url = new URL('../public/models/heroes/busan-oryukdo-lighthouse.glb',import.meta.url);
const water = () => 0;
const point = (u,v) => [X+C*u-S*v, Z+S*u+C*v];
const route = [
  [4.63,44.95,2.27], [4.65,40.4,2.27], [13.42,36.6,6.56],
  [6.1,33.45,9.99], [14.9,29.45,13.94], [5.6,25.6,17.72],
  [13.25,21.6,21.31], [4.96,17.4,24.83], [9.47,10.2,26.77],
  [4.625,10.2,28.71], [0,10.2,28.71], [0,4.8,28.71],
];

globalThis.self = globalThis;
let fetches = 0;
globalThis.fetch = async request => {
  assert.equal(String(request),url.href);
  fetches++;
  return new Response(readFileSync(url));
};
const { points, bindRock, shore } = await survey(site);
assert.deepEqual(points,[]);
assert.equal(fetches,0);
const { value, move } = await assemble(kit,site,[]);
assert.equal(fetches,1);
// Keep the cost of the original station separate from the adjacent rock.
const { mesh:stone, rock } = shore(THREE,site.x,site.z);
assert.equal(fetches,1,'the island survey makes no extra network request');
const a=stone.geometry.attributes.position.array;
assert.equal(stone.position.y,value.y);
assert.deepEqual(a,value.pos.subarray(0,a.length));
assert.deepEqual(rock.bins,value.rock.bins);
const corners=stone.geometry.index.count;
assert.deepEqual(stone.geometry.index.array,value.indices.subarray(0,corners));
const extra=stone.geometry.attributes.position.count*19+stone.geometry.index.array.byteLength;
stone.geometry.dispose();
stone.material.dispose();
assert.equal(move.length,6);
assert.equal(move.at(-1),value.rock.bins.buffer);
const geometry=move.slice(0,5).reduce((s,b)=>s+b.byteLength,0);
assert.ok(geometry-extra<530000 && geometry<600000);
assert.ok(value.rock.bins.byteLength<48000);
const { pos, normals, colors, indices, finish, walls, floors } = value;
assert.equal(pos.length,normals.length);
assert.equal(pos.length,colors.length);
assert.equal(pos.length,3*finish.length);
assert.ok(new Set(finish).size>=4);
assert.ok(pos.every(Number.isFinite) && indices.every(i=>i<pos.length/3));
assert.ok((indices.length-corners)/3<11000 && indices.length/3<11800 && walls.length<110 && floors.length<260);

const scene = new THREE.Scene(), col = new ChunkCollider();
const [x,z] = point(...route[0]);
const p = new THREE.Vector3(x,0,z);
const st = { pos:p, mode:'walk', vy:-2, onGround:false, walkPhase:0, tpFrom:[0,0,0,0,x,z] };
const kr = {};
const game = { st, streamer:{collider:col,korea:kr}, heightAt:water };
const attach = () => install(THREE,scene,game,site,value,null,bindRock);
let leave = attach();
assert.equal(p.y,2.27);
assert.ok(st.onGround && st.vy===0);
assert.equal(scene.children.length,1);
const mesh = scene.children[0];
mesh.updateMatrixWorld(true);
const cast = new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,-1,0));
// Compare against independent intersections, after the GLB rebase.
assert.ok(Math.abs(kr.rockAt(X+34,Z-99)-68)<.001);
assert.equal(kr.rockAt(X,Z),undefined);
assert.equal(kr.rockAt(X,Z-21),undefined,'open water in the channel');
mesh.geometry.setDrawRange(0,corners);
let hits=0;
for (let dx=-59; dx<79; dx+=3) for (let dz=-139; dz<-24; dz+=3) {
  const u=X+dx+.416, v=Z+dz+.513;
  cast.ray.origin.set(u,77,v);
  const y=cast.intersectObject(mesh)[0]?.point.y;
  const h=kr.rockAt(u,v);
  if (y>=0) {
    hits++;
    assert.ok(Math.abs(h-y)<.001,'feet on the visible rock');
  } else assert.equal(h,undefined,'water stays open');
}
assert.ok(hits>950);
mesh.geometry.setDrawRange(0,Infinity);
const person = new THREE.Group();
for (const limb of ['ll','rl','la','ra']) person.userData[limb] = new THREE.Group();
const surface = (x,z,h,r) => Math.max(0,col.solids.top(x,z,h+r));
const { updateWalk } = createWalking([col,st,{},{},new Set(),new THREE.Vector3()],
  [water,surface,()=>{},()=>person],{t:[],lsK:[]});
let steps = 0;
for (const offset of [0,-.37,.37]) {
  p.set(x,2.27,z);
  for (const [u,v,h] of [...route.slice(1),...route.slice(0,-1).reverse()]) {
    const [a,b] = point(u,v+offset);
    const d = Math.hypot(a-p.x,b-p.z), count = Math.ceil(d/.082);
    st.yaw = Math.atan2(a-p.x,b-p.z);
    st.camYaw = st.yaw-Math.PI;
    for (let i=1; i<=count; i++) {
      const y = p.y;
      updateWalk(d/1.4/count,true);
      steps++;
      assert.ok(st.onGround && Math.abs(p.y-y)<.184,'no falls on the turns');
      if (i!==count && i!==Math.ceil(count/2)) continue;
      cast.ray.origin.set(p.x,p.y+1.76,p.z);
      assert.ok(Math.abs(cast.intersectObject(mesh)[0]?.distance-1.76)<.003,'feet on visible tread');
    }
    assert.ok(Math.hypot(a-p.x,b-p.z)<.5 && Math.abs(p.y-h)<.2,'reach each landing');
  }
}
for (let i=1; i<=8; i++) {
  const [u,v,y] = route[i], [a,b,h] = route[i+1];
  const d = Math.hypot(a-u,b-v);
  for (const side of [-.8,.8]) {
    const [x,z] = point((a+u)/2-side*(b-v)/d,(b+v)/2+side*(a-u)/d);
    assert.ok(col.push({x,z},.3,(h+y)/2+.45),'guard along each flight');
  }
}
leave();
assert.equal(kr.rockAt,undefined);
assert.equal(scene.children.length+col.extra.length+col.solids.list.length,0);
p.set(x,0,z);
Object.assign(st,{vy:-1,onGround:false});
leave = attach();
assert.equal(p.y,0,'a later swim stays under the landing');
leave();
assert.equal(kr.rockAt,undefined);
retire(value);
if (ArrayBuffer.prototype.transfer) assert.ok(move.every(a=>!a.byteLength));
console.log('[PASS] Oryukdo, three return walks, '+steps+' frames and sixteen guards');
