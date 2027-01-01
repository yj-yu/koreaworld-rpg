// Check the actual pier mask, skin, floating line and removable obstacles.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import * as T from '../src/three-ns.js';
import { restoreFigure } from '../public/app-ext/north-world.js';
import { seaWalk, pierRim, pierSpots, shoreDeck, seafoodBay } from '../public/app-ext/north-land.js';
import { angler, fishing } from '../public/app-ext/north-anglers.js';
import { bakeAnglers } from '../scripts/north/shore-fishing.mjs';
import { seafood, serveCatch } from '../public/app-ext/north-seafood.js';
import { bakeSeafood } from '../scripts/north/wonsan-seafood.mjs';

const site={key:'walkway',x:40160.32613,y:3.2,z:-178561.17699};
const deck=shoreDeck([site,{key:'wonsan',x:site.x+95,z:site.z+416,y:3.2,angle:-52.43}]);
const on=(x,z)=>deck(site.x+x,site.z+z);
let steps=0;
for(let i=1;i<seaWalk.length;i++){
  const [x,z]=seaWalk[i-1],[a,b]=seaWalk[i],n=Math.ceil(Math.hypot(x-a,z-b)/.05);
  for(let j=0;j<=n;j++,steps++)assert.equal(on(x+(a-x)*j/n,z+(b-z)*j/n),site.y);
}
assert(steps>=13000);
assert.equal(pierRim.length,61);
// Widenings in the surveyed outline. Check just outside them, too.
for(const [x,z,dz] of [[-217,27.6,2],[-157,19,3],[44,-22.1,2],[72,-36,-4]]){
  assert.equal(on(x,z),site.y);
  assert.equal(on(x,z+dz),undefined);
}
assert.equal(on(0,50),undefined);
const raw=readFileSync(new URL('../public/north/shore-fishing.bin',import.meta.url));
const data=inflateRawSync(raw),bytes=restoreFigure(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength));
assert.equal(data.toString('ascii',0,4),'KPF2');
assert.equal(Buffer.from(bytes).toString('ascii',0,4),'KPF1');
assert.deepEqual(inflateRawSync(bakeAnglers()),data);
assert(raw.length<11000);
assert.throws(()=>angler(T,bytes.slice(0,-1),true),/layout/);
const saved=globalThis.__game;
try{
  const game=globalThis.__game={weather:{mode:'clear',feelsC:22},mobile:{}};
  for(const spot of pierSpots){
    const {seated,yaw}=spot,c=Math.cos(yaw),s=Math.sin(yaw);
    const x=site.x+spot.x,z=site.z+spot.z;
    const pos={x:x-5*c-s,z:z+5*s-c};
    const person=angler(T,bytes,seated),mesh=person.mesh,g=mesh.geometry;
    assert(g.index.count>9000 && g.index.count<15200);
    person.dress(22,1);
    const coat=g.attributes.color.array.slice();
    person.dress(-1,7);
    assert.notDeepEqual(g.attributes.color.array,coat);
    const anchors=[],corks=[],feet=[];
    for(const i of new Set(g.index.array)){
      const y=g.attributes.position.getY(i),id=g.attributes.skinIndex.getX(i);
      if(id===3)anchors.push(i);
      if(id===4)corks.push(i);
      if(!id && y<(seated?.395:.02))feet.push(i);
    }
    assert(anchors.length&&corks.length&&feet.length);
    const p=new T.Vector3(),q=new T.Vector3(),level=-site.y+(seated?.785:-.003);
    let maxTip=-Infinity,minTip=Infinity;
    for(let i=0;i<100;i++){
      person.pose(i*.17,level);
      let bottom=Infinity,top=-Infinity;
      for(const id of corks){
        mesh.getVertexPosition(id,p);
        bottom=Math.min(bottom,p.y-level);top=Math.max(top,p.y-level);
        assert(Math.abs(p.y-level)<.24,'Cork must remain at the sea surface');
        assert.equal(on(spot.x+p.x*c+p.z*s,spot.z-p.x*s+p.z*c),undefined);
      }
      assert(bottom<-.015&&top>.025,'Keep the lower end immersed and the red tip above the surface');
      mesh.getVertexPosition(anchors.at(-1),p);
      maxTip=Math.max(maxTip,p.y);minTip=Math.min(minTip,p.y);
    }
    assert(maxTip-minTip>.29);
    person.pose(0,level,true);mesh.getVertexPosition(anchors.at(-1),q);
    person.pose(6.3,level,true);mesh.getVertexPosition(anchors.at(-1),p);
    assert(p.distanceTo(q)<1e-6,'Reduced motion must be still');
    for(const id of feet){
      mesh.getVertexPosition(id,p);
      assert.equal(on(spot.x+p.x*c+p.z*s,spot.z-p.x*s+p.z*c),seated?undefined:site.y);
    }
    person.dispose();
    const scene=new T.Scene(),active=new Set();
    const collider={addExtra:b=>active.add(b),removeExtra:b=>assert(active.delete(b))};
    const group=fishing({T,scene,collider,site,bytes,x,z,spot});
    group.update(pos,6.49);group.update({x,z},9);
    assert(!scene.children.length&&!active.size,'Do not spawn on a visitor');
    group.update(pos,6.5);
    assert.equal(scene.children.length,1);assert.equal(active.size,1);
    const m=scene.children[0];
    assert(m.visible);
    assert.equal([...active][0].length,2);
    for(const mode of ['rain','snow','storm']){
      game.weather.mode=mode;group.update(pos,14);assert(!m.visible&&!active.size);
      game.weather.mode='clear';group.update(pos,14);assert(m.visible&&active.size===1);
    }
    group.update(pos,18.5);assert(!m.visible&&!active.size);
    game.mobile.lowSpecActive=true;
    group.update({x:x-42,z},14);assert(!m.visible&&!active.size);
    group.update(pos,14);assert(m.visible&&active.size===1);
    group.update({x:x+80,z},14);assert(!m.visible&&!active.size);
    game.mobile.lowSpecActive=false;
    let released=0;
    for(const target of [m.geometry,m.material])target.addEventListener('dispose',()=>released++);
    group.update(pos,14);group.dispose();group.dispose();
    assert(!active.size&&!scene.children.length);assert.equal(released,2);
  }
}finally{
  if(saved===undefined)delete globalThis.__game;
  else globalThis.__game=saved;
}
console.log('[PASS] Wonsan pier,',steps,'footing samples, two poses, flexible tips, float, reduced motion, weather and release');

const pack=readFileSync(new URL('../public/north/wonsan-seafood.bin',import.meta.url));
const encoded=inflateRawSync(pack);
assert.deepEqual(inflateRawSync(bakeSeafood()),encoded);
assert(pack.length<34000);
const spot=seafoodBay(),x=site.x+spot.x,z=site.z+spot.z;
const c=Math.cos(spot.angle),s=Math.sin(spot.angle);
const scene=new T.Scene(),active=new Set();
const collider={addExtra:b=>{assert(!active.has(b));active.add(b);},removeExtra:b=>assert(active.delete(b))};
const stall=seafood({T,scene,collider,bytes:Uint8Array.from(encoded).buffer,site,x,z,spot});
const pos={x,z:z-4};
try{
  const game=globalThis.__game={weather:{mode:'clear'},mobile:{}};
  stall.update(pos,7.99);
  stall.update({x,z},8);
  assert(!scene.children.length&&!active.size);
  stall.update(pos,8);
  const [mesh]=scene.children,g=mesh.geometry;
  assert.equal(active.size,1);
  assert(g.index.count<60000 && g.index.count>42000);
  assert.equal(g.drawRange.count,Infinity);
  const p=new T.Vector3();
  for(const [i,j] of [[0,0],[1,0],[0,1],[1,1]]){
    mesh.morphTargetInfluences.splice(0,2,i,j);
    let floor=Infinity,tip=0;
    for(let k=0;k<g.attributes.position.count;k++){
      mesh.getVertexPosition(k,p);
      assert(g.boundingSphere.containsPoint(p));
      floor=Math.min(floor,p.y);tip=Math.max(tip,p.y);
      p.multiplyScalar(.001);
      assert.equal(on(spot.x+c*p.x-s*p.z,spot.z+s*p.x+c*p.z),site.y,'Keep all equipment over concrete');
    }
    assert(floor>=-12 && floor<=0 && tip>=2600);
  }
  for(const hit of [...active][0]){
    for(let i=0;i<hit.pts.length;i+=2){
      const dx=hit.pts[i]-site.x,dz=hit.pts[i+1]-site.z;
      assert.equal(on(dx,dz),site.y);
      const [u,v]=seaWalk[3],[w,h]=seaWalk[4];
      const d=Math.abs((w-u)*(dz-v)-(h-v)*(dx-u))/Math.hypot(w-u,h-v);
      assert(d>3,'Keep the centre of the walk unobstructed');
    }
  }
  serveCatch(mesh,0,true);
  const still=[...mesh.morphTargetInfluences];
  serveCatch(mesh,4,true);
  assert.deepEqual(mesh.morphTargetInfluences,still);
  serveCatch(mesh,4,false);
  assert.notDeepEqual(mesh.morphTargetInfluences,still);
  stall.update({x:x+40,z},14);
  assert.equal(g.drawRange.count,mesh.userData.shell);
  assert(g.drawRange.count<g.index.count*.7);
  game.mobile.lowSpecActive=true;
  stall.update({x:x+51,z},14);
  assert(!active.size&&!mesh.visible);
  stall.update(pos,20.49);
  assert(mesh.visible&&active.size);
  stall.update(pos,20.5);
  assert(!mesh.visible&&!active.size);
  for(const mode of ['rain','storm','snow']){
    game.weather.mode=mode;stall.update(pos,12);
    assert(!mesh.visible&&!active.size);
    game.weather.mode='clear';stall.update(pos,12);
    assert(mesh.visible&&active.size);
  }
  let retired=0;
  for(const part of [g,mesh.material])part.addEventListener('dispose',()=>retired++);
  stall.dispose();stall.dispose();
  assert(!active.size&&!scene.children.length);
  assert.equal(retired,2);
  console.log('[PASS] Wonsan seafood, two independent gestures, pier clearance, closing, weather and release');
}finally{
  if(saved===undefined)delete globalThis.__game;
  else globalThis.__game=saved;
}
