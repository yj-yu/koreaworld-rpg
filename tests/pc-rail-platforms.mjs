// Verify ground-level platform conflicts without moving a player, route
// or station. Run both locally supplied map packs with --country.
import assert from 'node:assert/strict';
import { Box3,Ray,Triangle,Vector3 } from 'three';
import { gridIndex,pip } from '../src/street-props.js';
import { railFixture } from './pc-rail-fixture.mjs';
import { railGeometry } from '../tools/pc/world/rail-geometry.mjs';

const all=process.argv.includes('--country');
const keys=['1_33','2_33'];
if(all) keys.push('182_271','182_272','-1_1','145_187','40_136','40_137','-17_269','119_159');

// Filter by the exact source vertex range. The axis-sorted web index
// interleaves platforms, track, masts and houses with similar paint.
function split(scene) {
  const obj=scene.getObjectByName('railways'),g=obj.geometry;
  const rows=scene.userData.offline.platforms,owner=new Uint8Array(g.attributes.position.count);
  for(const s of rows) {
    assert.ok(s.start<=s.kit && s.kit<=s.end && s.end<=owner.length);
    if(!s.elev) owner.fill(1,s.start,s.end);
  }
  const a=[],b=[],index=g.index.array;
  for(let i=0;i<index.length;i+=3) {
    const x=owner[index[i]];
    assert.equal(x,owner[index[i+1]]);
    assert.equal(x,owner[index[i+2]]);
    (x?a:b).push(index[i],index[i+1],index[i+2]);
  }
  const mesh=array=>({name:obj.name,geometry:{attributes:g.attributes,index:{array}}});
  const platform={userData:scene.userData,children:[mesh(a)]};
  const fixed={userData:{},children:scene.children.map(o=>o===obj?mesh(b):o)};
  return {platform,fixed,rows};
}
function fixedGeometry(before,after) {
  let total=0;
  for(const {key,part:a} of before) {
    const b=after.find(r=>r.key===key).part;
    const same=(i,j)=>{
      for(let k=0;k<3;k++) {
        const p=a.idx[i+k],q=b.idx[j+k];
        for(const field of ['pos','norm','uv','col','siteTags']) {
          const d=field==='uv'||field==='siteTags'?2:3;
          for(let v=0;v<d;v++) if(a[field][d*p+v]!==b[field][d*q+v]) return false;
        }
      }
      return true;
    };
    let j=0;
    for(let i=0;i<a.idx.length;i+=3) {
      while(j<b.idx.length && !same(i,j)) j+=3;
      assert.ok(j<b.idx.length,'Non-platform face changed in '+key);
      j+=3;total++;
    }
  }
  return total;
}
function triangles(parts) {
  const out=[];
  for(const {part:{idx,pos}} of parts) {
    const at=i=>new Vector3().fromArray(pos,3*idx[i]);
    for(let i=0;i<idx.length;i+=3) out.push(new Triangle(at(i),at(i+1),at(i+2)));
  }
  return out;
}
function clearance(parts) {
  const faces=triangles(parts);
  const box=new Box3(),query=gridIndex(faces,t=>{
    box.setFromPoints([t.a,t.b,t.c]);
    return [box.min.x-.4,box.min.z-.4,box.max.x+.4,box.max.z+.4];
  });
  const point=new Vector3(),near=new Vector3();
  return (x,y,z,drive)=>{
    // Sweep an actor and a higher vehicle sample through the drawn
    // platforms alone. Test walls and columns as well as deck tops.
    for(const h of drive?[.32,.8,1.28,1.76,2.24,2.72,3.2,3.68,4.16]:[.32,.8,1.28,1.76]) {
      point.set(x,y+h,z);
      for(const t of query(x,z)) if(t.closestPointToPoint(point,near).distanceToSquared(point)<.27**2) return true;
    }
    return false;
  };
}
function seam(parts) {
  const sides=[[],[],[],[]];
  for(const {part:{idx,pos,uv}} of parts) {
    const at=i=>[pos[3*i+1],uv[2*i],uv[2*i+1]];
    for(let i=0;i<idx.length;i+=3) for(let j=0;j<3;j++) {
      const a=idx[i+j],b=idx[i+(j+1)%3];
      for(const axis of [0,2]) {
        const x=pos[3*a+axis];
        if((x===0 || x===1000) && x===pos[3*b+axis]) {
          const point=k=>[pos[3*k+2-axis],...at(k)];
          sides[axis+Number(x>0)].push(JSON.stringify([point(a),point(b)].sort()));
        }
      }
    }
  }
  return sides.map(s=>s.sort());
}
function check(key,site,ctx) {
  const {scene,rail,stats,banks,parts,surfaceAt,streamer,heightAt}=ctx;
  const {tx,tz,utc,coll}=site.options,ox=1000*tx,oz=1000*tz;
  const {platform,fixed,rows}=split(scene);
  const preserved=fixedGeometry(railGeometry(fixed,tx,tz,utc,{}),parts);
  const raw=railGeometry(platform,tx,tz,utc,{}),adjusted=railGeometry(platform,tx,tz,utc,{},banks);
  const blocked=clearance(raw),drawn=clearance(adjusted);
  let samples=0,before=0,after=0;
  for(const s of rows) {
    if(s.elev) continue;
    for(let x=Math.max(ox,Math.floor(s.x0))+.25;x<Math.min(ox+1000,s.x1);x++)
      for(let z=Math.max(oz,Math.floor(s.z0))+.25;z<Math.min(oz+1000,s.z1);z++) {
        if(!pip(x,z,s.f)) continue;
        const g=heightAt(x,z),road=streamer.collider.roadAt(x,z,g+2.8,g);
        if(!(road>g-.1)) continue;
        const y=Math.max(g,road),drive=coll.inTrafficLane(x,z,y);
        samples++;
        if(blocked(x-ox,y,z-oz,drive)) before++;
        if(drawn(x-ox,y,z-oz,drive)) after++;
      }
  }
  const result={key,samples,before,after,preserved,cuts:stats.passageCuts??0};
  if(key==='1_33') {
    // Unchanged world position of the survey's standing camera.
    const x=1939.3659298810096,z=33352.43796654927,y=surfaceAt(x,z);
    assert.equal(coll.kindAt(x,z),2);
    assert.ok(rail.slabAt(x,z)[0]>y+2.8);
    const origin=new Vector3(x-ox,y+1.46,z-oz),hit=new Vector3();
    const offset=new Vector3(2.605071379674,1.76867615081,5.571838814995);
    const rays=Array.from({length:16},(_,i)=>new Ray(origin,offset.clone().normalize().applyAxisAngle(new Vector3(0,1,0),i*Math.PI/8)));
    function sight(parts) {
      const faces=triangles(parts);
      return rays.map(r=>faces.some(t=>r.intersectTriangle(t.a,t.b,t.c,false,hit) && hit.distanceTo(origin)<6.4));
    }
    const first=sight(raw),last=sight(adjusted);
    result.obstructed=first.filter(Boolean).length;
    result.remaining=last.filter(Boolean).length;
    assert.ok(result.obstructed>=14 && result.remaining<=7 && !last[0]);
    assert.ok(before>100 && preserved>10000);
  }
  if(key==='-1_1' || key==='145_187') assert.equal(result.cuts,0);
  console.log(JSON.stringify(result));
  assert.equal(after,0,'Occupied platform volume in '+key);
  return seam(parts);
}
const fixture=await railFixture(),edges=new Map();
try {
  for(const key of keys) {
    const cell=await fixture.cell(...key.split('_').map(Number));
    await cell.draw(s=>edges.set(key,check(key,cell,s)));
  }
  const pairs=[['1_33','2_33',0]];
  if(all) pairs.push(['182_271','182_272',2],['40_136','40_137',2]);
  for(const [a,b,axis] of pairs) {
    assert.ok(edges.get(a)[axis+1].length>100);
    assert.deepEqual(edges.get(a)[axis+1],edges.get(b)[axis]);
  }
  console.log('Rail platform clearance and shared edges OK',keys.length);
} finally {fixture.close();}
