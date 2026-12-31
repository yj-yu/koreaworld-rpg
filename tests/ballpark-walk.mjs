// Run against every ballpark registered by this checkout. Geometry and
// surfaces are the live builder, with blank maps in a headless Node process.
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { Group, Matrix4, Raycaster, Texture, Vector3 } from 'three';
import { runAll } from '../src/frame-work.js';
import { buildPark } from '../src/landmarks/ballpark.js';
import { frame, planPark, span, home } from '../src/landmarks/ballpark-plan.js';

import { createPlace } from '../public/grounds/place.js';
import { phoneDestination } from '../public/nav/landmark-entrance.js';
import { withParks, loadPark, clearPark } from '../src/landmarks/ballpark-entry.js';

const root = new URL('../src/landmarks/parks/',import.meta.url);
const ids=new Set(), down=new Vector3(0,-1,0);
const inside=(x,z,pts)=>pts.reduce((odd,[u,v],i)=>{
  const [a,b]=pts[(i+1)%pts.length];
  return ((v>z)!==(b>z)&&x<(a-u)*(z-v)/(b-v)+u)?!odd:odd;
},false);
const maps={turf:()=>new Texture(),signs:()=>new Texture()};
for(const file of readdirSync(root).filter(x=>x.endsWith('.js'))){
  const {default:site}=await import(new URL(file,root));
  assert.ok(!ids.has(site.id));
  ids.add(site.id);
  const axes=frame(site), plan=planPark(site);
  const pin={id:site.id,name:'Map pin'};
  const records=[pin];
  if(site.district) records.push({id:site.district,lat:site.lat,lon:site.lon,
    coll:[{pts:[[0,0],[5,0],[2,5]]},{pts:[[80,0],[85,0],[82,5]]}]});
  const registered=withParks(records,[site],new Map([[site.id,pin]]),x=>x,z=>z);
  assert.equal(registered.filter(e=>e.id===site.id).length,1);
  const entry={...registered.at(-1),x:350,z:117};
  assert.equal(entry.park,site);
  assert.equal(entry.pinName,pin.name);
  if(site.district) {
    assert.equal(registered[0].coll.length,1);
    const district=new Group(), shell=new Group(), keep=new Group();
    shell.name=site.id;
    district.add(keep,shell);
    registered[0].stripPark(district);
    assert.deepEqual(district.children,[keep]);
  }
  const nav=phoneDestination({name:site.name,x:350,z:117,route:true},null,{entries:[entry]});
  const [u,v]=axes.local(nav.walkTo.x-350,nav.walkTo.z-117);
  assert.ok(Math.abs(u)<.01 && Math.abs(v-plan.door-plan.approach-.55)<.01);
  const walls=new Set();
  const coll={addExtra:w=>walls.add(w),removeExtra:w=>walls.delete(w)};
  const parent=entry.nearGroup=new Group();
  const work={run:()=>runAll(buildPark(site,maps))};
  await loadPark(entry,()=>true,work,()=>31,e=>e.coll,coll,e=>e);
  const field=entry.parkVisit,group=field.group;
  assert.ok(walls.has(field.walls));
  const court=createPlace({...entry,y:31},field.match);
  const [mx,mz]=axes.map(0,home-18.44);
  const [dx,dz]=court.flat(18.44,0);
  assert.ok(Math.hypot(court.x+dx-350-mx,court.z+dz-117-mz)<.001);
  assert.equal(court.y,31);
  assert.equal(field.match.seats.length,780);
  assert.equal(group.parent,parent);
  assert.equal(parent.position.y,entry.y);
  parent.position.set(0,0,0); // Cast all remaining probes in local metres.
  const y=field.elevation(0,0,(x,z)=>34+.032*x+.012*z);
  const at=(x,z)=>axes.map(x,z);
  const eye=(u,v,h)=>{
    const [x,z]=at(u,v);
    field.update(parent,new Vector3(x,h,z),0,true);
    group.updateMatrixWorld(true);
  };
  const seats=()=>group.children.filter(o=>o.isInstancedMesh);
  const mat=new Matrix4();
  const inventory=()=>{
    const keys=new Set();
    assert.equal(seats().length,3);
    for(const mesh of seats()){
      assert(mesh.count<=mesh.instanceMatrix.count);
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,mat);
        const m=mat.elements;
        const x=m[12],z=m[14],h=m[13];
        assert.ok(m.every(Number.isFinite));
        assert.ok(x*m[8]+z*m[10]<0,'seat faces field');
        assert.ok(h>0);
        assert.ok(Math.abs(x)>4.3 || z<0 || h>4.3,'gate clear');
        keys.add([x,h,z].map(n=>Math.round(n*100)).join(','));
      }
    }
    assert.equal(keys.size,site.capacity);
    return keys;
  };
  eye(0,home,2);
  const expected=inventory();
  eye(14,home+site.stop+7,3.5);
  assert.deepEqual(inventory(),expected);
  assert.ok(group.children.some(m=>m.geometry.drawRange.count>0&&m.geometry.drawRange.count!==Infinity));
  for(let j=0;j<2;j++){
    const arc=plan.fences[j];
    for(const k of [0,6,12]){
      assert.ok(Math.abs(span([0,home],arc[k])-site.fence[j?4-k/6:k/6])<.01,site.name+' fence '+k);
    }
  }
  const meshes=group.children.filter(o=>['Approach','Grass and infield','Stadium shell','Terraces','Backstop'].includes(o.name));
  for(const u of [-1.3,.16,1.3]) {
    let last;
    for(let v=plan.door+plan.approach-.01;v>=-55;v-=.19){
      const [x,z]=at(u,v), h=field.floor(x,z);
      assert.ok(Number.isFinite(h) && (!Number.isFinite(last)||Math.abs(last-h)<.37),'continuous surface at '+v);
      assert.ok(!field.walls.some(w=>(w.low??-100)<h+1.9&&inside(x,z,w.pts)),site.name+' gate blocked at '+v);
      last=h;
    }
    const [x,z]=at(u,plan.door+2);
    const ray=new Raycaster(new Vector3(x,1.66,z),new Vector3(axes.s,0,-axes.c),0,plan.door+20);
    assert.equal(ray.intersectObjects(meshes).length,0,site.name+' entrance headroom');
  }
  for(const [u,v] of [[0,3],[.2,home-18.44],[.72,plan.door-1],[1,plan.door+plan.approach*.48],[3,home]]){
    const [x,z]=at(u,v),h=field.floor(x,z);
    const hit=new Raycaster(new Vector3(x,h+.37,z),down,0,.8).intersectObjects(meshes)[0];
    assert.ok(hit&&Math.abs(hit.point.y-h)<.025,'walking surface meets artwork at '+v);
  }
  for(const {e,f,n,dy,i} of plan.stairs){
    for(const t of [.032,.453,.961]){
      const [x,z]=at(e[0]+(f[0]-e[0])*t,e[1]+(f[1]-e[1])*t);
      assert.ok(Math.abs(field.floor(x,z)-dy*(1+Math.floor(n*t)))<.01);
      assert.ok(!field.walls.some(w=>inside(x,z,w.pts)),site.name+' aisle '+i);
    }
  }
  eye(0,520,4);
  assert.equal(seats().length,0);
  eye(-5,0,150);
  assert.deepEqual(inventory(),expected);
  clearPark(entry,coll);
  assert.equal(walls.size,0);
  assert.equal(parent.children.length,0);
  assert.ok(Number.isFinite(y));
  console.log('[PASS]',site.id,expected.size,'seats, street to outfield and back');
}
assert.ok(ids.size);
