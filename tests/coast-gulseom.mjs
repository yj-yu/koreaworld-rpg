// Standalone verification of the Gulseom cliff and its 10 m terrain inset.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { seaMap, N } from '../public/nature/sea.js';
import { bindRock, grid } from '../public/coast/rock.js';
import { model } from '../public/coast/steel.js';
import { X, Z, paint } from '../public/coast/deungdaeseom.js';
import { gulGround, gulRock } from '../public/coast/gulseom.js';

// Both fast and full coast tiles can carry reclaimed land and forest
// between the islands. Erase only this pair's footprint, exactly once.
{
  const n=105, x0=188980, z0=273980;
  const h=new Float32Array(n*n).fill(30.5), c=new Uint8Array(n*n).fill(1);
  const apply=()=>paint(x0,z0,n,10,h,c);
  apply();
  const land=h.slice(), cover=c.slice();
  let sea=0, stone=0;
  for (let i=0; i<h.length; i++) {
    const x=x0+i%n*10-X, z=z0+Math.floor(i/n)*10-Z;
    if (Math.abs(x)>135 || z< -149 || z>135) {
      assert.ok(h[i]===30.5 && c[i]===1,'leave neighbours alone');
    } else if (c[i]===3) {
      assert.equal(h[i],0); sea++;
    } else {
      assert.ok(c[i]===6 && h[i]>=0);
      stone++;
    }
  }
  assert.equal(sea,672);
  assert.equal(stone,111);
  h.fill(2.6); c.fill(8); apply();
  for (let i=0; i<h.length; i++) if (cover[i]!==1) {
    assert.equal(h[i],land[i]);
    assert.equal(c[i],cover[i]);
  }
  const again=h.slice();
  apply();
  assert.deepEqual(h,again);
  // This narrow channel touches both islands. Keep open water in it
  // without the pale shoal the sea shader uses at a sandy beach.
  function coverAt(x,z) {
    const i=(x-x0)/10, j=(z-z0)/10;
    return i<0 || j<0 || i>=n || j>=n || cover[j*n+i]===1 ? 3 : cover[j*n+i];
  }
  const coast=seaMap(X,Z,coverAt,()=>1);
  let part;
  do part=coast.next(); while (!part.done);
  const { data, box }=part.value;
  for (const [x,z] of [[189600,274610],[189620,274600],[189640,274590]]) {
    const o=4*((z-box[1])/10*N+(x-box[0])/10);
    assert.equal(coverAt(x,z),3);
    assert.equal(data[o+3],255);
    assert.equal(data[o+2],0);
  }
}

const kit=model(THREE,X,Z);
gulRock(kit,X,Z);
const { mesh, solids }=kit.finish();
const g=mesh.geometry, { position, normal, color }=g.attributes;
const indices=g.index.array;
assert.equal(solids.length,0);
assert.ok(indices.length<=850*3 && indices.every(i=>i<position.count));
assert.ok(position.array.every(Number.isFinite) && normal.normalized && color.normalized);
assert.ok(position.count*19+indices.byteLength<66000,'including one finish byte per vertex');
g.computeBoundingBox();
assert.equal(g.boundingBox.max.y,68);
assert.ok(g.boundingBox.min.y<0);

const p=i=>new THREE.Vector3().fromBufferAttribute(position,indices[i]);
const seams=new Map();
let area=0;
for(let i=0;i<indices.length;i+=3) {
  const a=p(i), b=p(i+1), c=p(i+2);
  const n=b.clone().sub(a).cross(c.clone().sub(a));
  assert.ok(n.length()>1 && n.y>=0,'continuous single-valued cliff');
  area+=n.y*.5;
  assert.ok(n.normalize().dot(new THREE.Vector3().fromBufferAttribute(normal,indices[i]))>.99);
  for(const [u,v] of [[a,b],[b,c],[c,a]]) {
    const x=u.toArray().join(), z=v.toArray().join();
    assert.ok(!seams.has(x+'|'+z),'no duplicate edges');
    if (!seams.delete(z+'|'+x)) seams.set(x+'|'+z,Math.max(u.y,v.y));
  }
}
assert.ok(Math.abs(area-9045)<2,'area inside the mapped coast');
assert.ok(seams.size===52 && [...seams.values()].every(y=>y<0),'open only below sea level');

for(const p of [[0,0],[6,-23],[-43,-84],[64,-88]]) assert.equal(gulGround(...p),null);
const cast=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,-1,0));
// The first visit starts on the unloaded terrain (149.4 m). The second
// one can arrive at sea level. The model, not a constant, sets the feet.
{
  const site={x:X,z:Z}, kr={};
  const data={pos:position.array,indices,y:0,rock:grid(g)};
  function visitor() {
    const pos={x:X+34,z:Z-99,y:149.4};
    return {pos,mode:'walk',onGround:true,vy:0,tpFrom:[0,0,1,'search',pos.x,pos.z]};
  }
  function load(st) {
    const off=bindRock(kr,site,data,st);
    off();
    assert.equal(kr.rockAt,undefined);
  }
  for (const from of [149.4,0]) {
    const st=visitor();
    st.pos.y=from; load(st);
    assert.ok(Math.abs(st.pos.y-68)<.001);
    st.pos.y=0; load(st);
    assert.equal(st.pos.y,0,'never lift the same visitor twice');
  }
  for (const change of [{mode:'fly'},{onGround:false,vy:-3},{vy:4},{seat:{}},{metro:{}}]) {
    const st=Object.assign(visitor(),change);
    load(st);
    assert.equal(st.pos.y,149.4);
  }
  const moved=visitor();
  moved.pos.x+=.1;
  load(moved);
  assert.equal(moved.pos.y,149.4);
  const sea=visitor();
  sea.pos.x=sea.tpFrom[4]=X; sea.pos.z=sea.tpFrom[5]=Z-21; sea.pos.y=0;
  load(sea);
  assert.equal(sea.pos.y,0);
}

mesh.updateMatrixWorld(true);
function below(u,v) {
  cast.ray.origin.set(X+u,100,Z+v);
  const hit=cast.intersectObject(mesh)[0];
  const y=gulGround(u,v);
  assert.ok(hit && y>0 && hit.point.y>y+1,'terrain below the visible rock');
}
below(-23.2,-87.6); // Narrow western cleft between lattice points.
let peak=0, count=0;
for(let x=189550;x<=189690;x+=10) for(let z=274490;z<=274600;z+=10) {
  const u=x-X,v=z-Z,y=gulGround(u,v);
  if (y===null) continue;
  assert.ok(y>=0);
  if (!y) continue;
  for(const i of [-10,10]) for(const j of [-10,10])
    assert.notEqual(gulGround(u+i,v+j),null,'no lifted corner in the channel');
  below(u,v);
  peak=Math.max(y,peak);
  count++;
}
assert.ok(count>=40 && peak>61 && peak<65);
mesh.geometry.dispose();
mesh.material.dispose();
console.log('[PASS] Gulseom',indices.length/3,'triangles,',count,'raised terrain samples');
