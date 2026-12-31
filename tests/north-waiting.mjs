import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import * as T from '../src/three-ns.js';
import { readFar } from '../public/app-ext/north-tiers.js';
import { restoreFigure } from '../public/app-ext/north-world.js';
import { ChunkCollider } from '../src/streamer.js';
import { bakePassengers } from '../scripts/north/stop-passengers.mjs';
import {shelters,shelterType} from '../public/app-ext/north-stops.js';
import * as crowd from '../public/app-ext/north-waiting.js';

const unpack=key=>inflateRawSync(readFileSync(new URL('../public/north/'+key+'.bin',import.meta.url)));
const farIndices=unpack('people-far');
readFar(farIndices.buffer.slice(farIndices.byteOffset,farIndices.byteOffset+farIndices.byteLength));
const file=readFileSync(new URL('../public/north/stop-passengers.bin',import.meta.url));
assert(file.length<62000);
const data=inflateRawSync(file),bytes=restoreFigure(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength));
assert.equal(data.toString('ascii',0,4),'KPS2');
assert.equal(Buffer.from(bytes).toString('ascii',0,4),'KPS1');
assert.deepEqual(inflateRawSync(bakePassengers()),data);
assert.throws(()=>crowd.parsePassengers(bytes.slice(0,-8)));
const parts=crowd.parsePassengers(bytes);
assert.equal(parts.length,5);
assert.equal(crowd.season(25,1),2);
assert.equal(crowd.season(4,7),0);
assert.equal(crowd.season(undefined,5),1);
assert.equal(crowd.season(null,12),0);
for(const [type,part] of parts.entries()){
  const g=crowd.passengerGeometry(T,part,type,true,2),p=g.attributes.position;
  const winter=crowd.passengerGeometry(T,part,type,true,0),other=crowd.passengerGeometry(T,part,type,false,2);
  assert.notDeepEqual(winter.attributes.color.array,g.attributes.color.array);
  assert.notDeepEqual(other.attributes.color.array,g.attributes.color.array);
  assert(g.index.array.every(i=>i<p.count));
  assert(g.index.count/3<3400);
  const mesh=new T.Mesh(g);
  // Check the millimetre-quantised poses, including the small badge.
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  for(const [nod,turn] of [[0,0],[1,0],[0,1]]){
    mesh.morphTargetInfluences[0]=nod;
    mesh.morphTargetInfluences[1]=turn;
    for(let i=0;i<g.index.count;i+=3){
      mesh.getVertexPosition(g.index.getX(i),a);
      mesh.getVertexPosition(g.index.getX(i+1),b);
      mesh.getVertexPosition(g.index.getX(i+2),c);
      assert(b.sub(a).cross(c.sub(a)).lengthSq()>0,'Collapsed passenger triangle');
    }
  }
  let feet=0,moving=0;
  for(let i=0;i<p.count;i++){
    const q=new T.Vector3().fromBufferAttribute(p,i);
    if(q.y<=5)feet++;
    for(const a of g.morphAttributes.position){
      const motion=new T.Vector3().fromBufferAttribute(a,i);
      if(q.y<950)assert.equal(motion.lengthSq(),0);
      if(motion.lengthSq()>10)moving++;
      assert(g.boundingSphere.containsPoint(motion.add(q)));
    }
  }
  assert(feet>4&&moving>150);
  crowd.glance(mesh,type,7,false);
  assert.equal(mesh.morphTargetInfluences[1],1);
  crowd.glance(mesh,type,7,true);
  const still=mesh.morphTargetInfluences.slice();
  crowd.glance(mesh,type,11,true);
  assert.deepEqual(mesh.morphTargetInfluences,still);
  if(type===4)assert(still[0]>.9);
  g.dispose();winter.dispose();other.dispose();mesh.material.dispose();
}

const rows=JSON.parse(unpack('stops')),scene=new T.Scene(),collider=new ChunkCollider();
const game={weather:{feelsC:24}};
// A second metal face behind a mural used to hide wedges of the image
// when position precision ran out near large world coordinates.
const checked=new Set();
function mural(mesh,flags,coastal){
  const key=coastal?'Chongjin':flags;
  if(checked.has(key))return;
  checked.add(key);
  const g=mesh.geometry,{position:p,uv}=g.attributes;
  for(const x of coastal?[-.82,.82]:flags&3?[0]:[-1.225,1.225]){
    let surfaces=0;
    for(let i=0;i<p.count;i+=4){
      const indices=[i,i+1,i+2,i+3],xs=indices.map(k=>p.getX(k)),ys=indices.map(k=>p.getY(k));
      if(Math.min(...xs)>=x||Math.max(...xs)<=x||Math.min(...ys)>=1.51||Math.max(...ys)<=1.51)continue;
      const us=indices.map(k=>uv.getX(k));
      assert(Math.max(...us)-Math.min(...us)>.25,'Metal backing interferes with landscape painting');
      surfaces++;
    }
    assert.equal(surfaces,2);
  }
}
// Compare every waiting traveller with the real raised deck in north-map.
// Here use the same local frame to sample the footings and the two paths.
{
  const site={x:235,z:-618,y:11,angle:238.18},a=(site.angle-90-.344)*Math.PI/180;
  const c=Math.cos(a),s=Math.sin(a),top=12.028;
  const project=(u,v)=>({x:site.x+c*u-s*v,z:site.z+s*u+c*v});
  const local=(x,z)=>[c*(x-site.x)+s*(z-site.z),c*(z-site.z)-s*(x-site.x)];
  const old=globalThis.__game,player=project(0,-52);
  const g=globalThis.__game={weather:{feelsC:26},mobile:{}};
  let ready=false;
  const group=crowd.platformGroup({T,scene,collider,bytes,site,spot:()=>ready?top:null});
  try{
    group.update(player,12);
    assert.equal(scene.children.length,0);
    ready=true;
    group.update(player,8);
    assert.equal(scene.children.length,10);
    let island=0;
    const colours=[];
    for(const p of scene.children){
      assert.equal(p.name,'KP platform passenger');
      const {x,y,z}=p.position,[u,v]=local(x,z);
      assert.equal(y,top);
      colours.push(p.geometry.attributes.color);
      assert(collider.push({x,z},.3,top+.35));
      if(v<-70)island++;
      const m=new T.Vector3();
      p.updateMatrixWorld();
      for(const time of [0,7]){
        crowd.glance(p,0,time,false);
        for(let i=0;i<p.geometry.attributes.position.count;i++){
          p.getVertexPosition(i,m).applyMatrix4(p.matrixWorld);
          const [l,d]=local(m.x,m.z);
          assert(m.y>=top-.005);
          assert(d<-54.4&&d>-57.67||d<-73.49&&d>-75.52);
          assert(Math.abs(l)>2.6);
          const dx=l+181.93-13.5*Math.round((l+181.93)/13.5);
          assert(Math.abs(dx)>.46||Math.abs(d+(v<-70?74.315:56.431))>.46);
        }
      }
    }
    assert.equal(island,2);
    for(const z of [-50,-52,-54,-58.3,-76.33]){
      for(let i=-350;i<=350;i++)assert(!collider.push(project(i*.15,z),.35,top+.35));
    }
    group.update(player,12);
    assert.equal(scene.children.length,8);
    g.weather.feelsC=1;group.update(player,12);
    assert(scene.children.every(p=>!colours.includes(p.geometry.attributes.color)));
    g.mobile.lowSpecActive=true;group.update(player,12);
    assert.equal(scene.children.length,3);
    g.weather.mode='storm';group.update(player,12);
    assert.equal(scene.children.length,0);
    assert.equal(collider.extra.length,0);
    g.weather.mode='rain';group.update(player,12);
    assert.equal(scene.children.length,3);
    group.update(player,21);
    assert.equal(scene.children.length,0);
    g.mobile.lowSpecActive=false;
    const spawn=project(18.22,-56.27);
    group.update(spawn,12);
    assert(!collider.push(spawn,.35,top+.35));
  }finally{
    group.dispose();globalThis.__game=old;
  }
  assert.equal(collider.extra.length,0);
  assert.equal(scene.children.length,0);
  console.log('[PASS] Pyongyang station passengers, column clearance, open aisles, day and storm');
}

// Test the projected vertices and collider on the joined and two-panel
// frames, including each of the five recorded benches.
let people=0,reading=0;
for(const row of rows){
  const [X,Z,H,angle,flags]=row,x=X/100,z=Z/100;
  const r=angle*Math.PI/18000,c=Math.cos(r),s=Math.sin(r);
  const passenger=crowd.waiting({T,scene,collider,bytes,capitalAt:()=>true});
  const renderer=shelters({T,scene,collider,rows:[row]});
  const pos={x:x+6,z:z+2};
  renderer.rebuild(x,z);passenger.update(pos,[row],8,game,1);
  const slab=shelterType(row)===3,coastal=shelterType(row)===4;
  if(!slab)mural(scene.getObjectByName('KP street shelter'),flags,coastal);
  // Include every projection below 2 m, even the paint band on the
  // centre column. Leave room for quantisation at distant coordinates.
  let edge=Infinity;
  if(coastal){
    const p=scene.getObjectByName('KP street shelter').geometry.attributes.position;
    for(let i=0;i<p.count;i++)if(p.getY(i)<2)edge=Math.min(edge,p.getZ(i));
    assert.ok(edge>.455&&edge<.48);
  }
  const candidates=crowd.positions(row,true);
  assert.equal(scene.children.length,1+candidates.length);
  for(const a of candidates){
    people++;
    if(a.type===4){
      reading++;assert(flags&2);
      assert.equal(scene.getObjectByName('KP seated reader').position.y,H/100);
    }else assert(collider.push({x:a.x,z:a.z},.3,H/100+.47));
    const u=c*(a.x-x)+s*(a.z-z),v=c*(a.z-z)-s*(a.x-x);
    const C=Math.cos(a.yaw+r)*a.k*.001,S=Math.sin(a.yaw+r)*a.k*.001;
    const {n,mm}=parts[a.type];
    for(let i=0;i<n*3;i+=3){
      const du=Math.abs(u+C*mm[i]+S*mm[i+2]),dv=v+C*mm[i+2]-S*mm[i];
      assert(du<2.1 && dv>-.75 && dv<.45,'Outside surveyed pad or through mural');
      if(!(flags&3))assert(du>.6,'Narrowed centre opening');
      if(coastal){
        const far=j=>Math.max(0,C*mm[i+j+2]-S*mm[i+j]);
        assert(dv+far(n*3)+far(n*6)+.05<edge,'Passenger too close to seat or column');
      }
      if(slab)assert(du<1.701&&dv<.397,'Clipped concrete support or seat');
      if((flags&2) && a.type!==4 && mm[i+1]<475)assert(du>1.49||dv<-.01,'Standing on a seat');
    }
  }
  for(let j=-24;j<=24;j++){
    const hit=(u,v)=>!!collider.push({x:x+u*c-v*s,z:z+u*s+v*c},.35,H/100+.44);
    assert(!hit(j*.1,-1.02)&&!hit(j*.1,1.2));
    if(slab)assert.equal(hit(0,j*.054),j*.054>-.207&&j*.054<1.095);
    else if(!(flags&3))assert(!hit(0,j*.054));
  }
  passenger.dispose();renderer.dispose();
  assert(!scene.children.length&&!collider.extra.length);
}
assert.equal(checked.size,5);
assert.equal(reading,5);
assert(people>rows.length*2);
console.log('[PASS] KP stops',rows.length,'shelters,',people,'poses,',reading,'readers, clear aisles');

// The extra file is independent of the stop murals. Exercise an aborted
// stream, retry, nightfall, player avoidance, reduced crowd, and disposal.
const row=rows.find(r=>r[4]===5),x=row[0]/100,z=row[1]/100;
const here={x:x+7,z},away={x:x+132,z};
const requests=[];
let finish;
const owner=shelters({T,scene,collider,rows:[row],capitalAt:()=>true,
  loadWaiting:signal=>new Promise(resolve=>{
    requests.push(signal);finish=()=>resolve([crowd,bytes]);
  })});
owner.rebuild(x,z);
const empty=collider.extra.length;
assert(empty>0);
owner.watch(away,10);
owner.watch(here,5);
owner.watch(here,20.5);
assert.equal(requests.length,0);
const job=owner.watch(here,12);
owner.watch(away,12);
assert(requests[0].aborted);
finish();await job;
assert.equal(scene.children.length,1);
const next=owner.watch(here,12);
finish();await next;
assert.equal(requests.length,2);
const onTop=crowd.positions(row,true)[0];
owner.watch(onTop,8);
assert.equal(scene.children.length,3,'No new arrival inside player');
owner.watch(here,8);
assert.equal(scene.children.length,4);
assert(collider.extra.length>empty);
owner.watch(here,22);
assert.equal(collider.extra.length,empty);
assert.equal(scene.children.length,1);
const last=owner.watch(here,8);
owner.dispose();finish();await last;
assert(requests[2].aborted);
assert(!scene.children.length&&!collider.extra.length);

const runtime=crowd.waiting({T,scene,collider,bytes,capitalAt:()=>false});
runtime.update(here,[row],8,{mobile:{lowSpecActive:true}},1);
assert.equal(scene.children.length,2);
runtime.update(here,[row],8,game,2);
assert.equal(scene.children.length,3);
runtime.update(here,[row],12,game,3);
assert.equal(scene.children.length,2);
const first=scene.children[0];
let freed=false;
first.geometry.addEventListener('dispose',()=>{freed=true;});
runtime.update(here,[row],12,{weather:{feelsC:1}},4);
assert(freed&&scene.children.length===2&&!scene.children.includes(first));
runtime.update(away,[row],12,game,5);
assert(!scene.children.length&&!collider.extra.length);
runtime.dispose();
console.log('[PASS] KP passengers, cold clothing, low detail, lazy load, cancellation and disposal');
