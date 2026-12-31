import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import * as T from 'three';
import { roadster, rim } from '../public/app-ext/north-utility-bike.js';
import { FIT } from '../public/traffic-ext/bicycle.js';
import { cyclePath, cyclists } from '../public/app-ext/north-cycles.js';
import { plazaTrips, plazaCyclists } from '../public/app-ext/north-plaza.js';

const file=name=>readFileSync(new URL('../public/north/'+name+'.bin',import.meta.url));
const data=file('cycles'),rows=JSON.parse(inflateRawSync(data));
assert(data.length<8192);
const atlas=JSON.parse(inflateRawSync(file('atlas')));
const cells=new Set();
let total=0;
for(const [i,row] of rows.entries()){
  assert([0,1].includes(row[0])&&row.length>=5&&row.length%2);
  let x=0,z=0;
  for(let k=1;k<row.length;k+=2){
    x+=row[k];z+=row[k+1];cells.add(Math.floor(x/5000)*65536+Math.floor(z/5000));
    if(k>1)assert(Math.hypot(row[k],row[k+1])<=452);
  }
  const p=cyclePath(row,i),s=p.length/2;
  assert(p.length>=94.7);
  total+=p.length;
  const a=p.sample(s,1),b=p.sample(s,-1);
  assert(Math.abs(Math.hypot(a.dx,a.dz)-1)<1e-6);
  assert(Math.abs(Math.hypot(a.x-b.x,a.z-b.z)-(row[0]?0:1.02))<1e-6);
}
assert(total>40000 && total<80000);
assert.deepEqual([...cells].sort((a,b)=>a-b),atlas.cycleCells);
// Four bicycles without a rider, each in three versions within the triangle budgets and with the same outline.
for(let style=0;style<4;style++){
  const [detail,plain,far]=['detail','plain','far'].map(level=>roadster(T,style,level));
  for(const [g,most] of [[detail,10000],[plain,5700],[far,1500]]){
    const p=g.getAttribute('position');
    assert(p.array.every(Number.isFinite));
    assert(g.index.count/3<=most,`style ${style} ${g.index.count/3} triangles`);
    assert(g.boundingBox.max.y<1.15,'nobody is part of the model');
    for(const k of ['min','max'])assert(g.boundingBox[k].distanceTo(plain.boundingBox[k])<.05);
    // Tyres stand on the ground under both axles, and wheels and crank are tagged to turn.
    const tag=g.getAttribute('aPart').array;
    // The yellow sack rests on the carrier even on the distant bike. Both heads
    // stay above the rim and travel with the frame and stay clear of both wheels.
    if(style===3){
      const colors=g.getAttribute('color'),gold=new T.Color(0xceb35a),core=new T.Color(0xf1e888);
      const left=new T.Box3(),right=new T.Box3(),parcel=new T.Box3(),point=new T.Vector3();
      for(let i=0;i<p.count;i++){
        const matches=c=>Math.max(Math.abs(colors.getX(i)-c.r),Math.abs(colors.getY(i)-c.g),Math.abs(colors.getZ(i)-c.b))<1e-5;
        const box=matches(gold)?parcel:matches(core)?(p.getX(i)<0?left:right):null;
        if(!box)continue;
        assert.equal(tag[i],0);
        box.expandByPoint(point.fromBufferAttribute(p,i));
      }
      for(const box of [left,right]){
        assert.ok(!box.isEmpty()&&box.min.y>1&&box.min.z>.45&&box.max.z<.72);
      }
      assert.ok(left.max.x<-.05&&right.min.x>.05&&left.max.y>right.max.y);
      assert.ok(parcel.min.z<-.73&&parcel.max.z<-.35&&parcel.max.y>1);
      assert.ok(parcel.min.y>.76&&parcel.min.y<.79);
    }
    assert(Math.abs(g.boundingBox.min.y)<.004);
    for(const part of [0,1,2,3,4])assert(tag.includes(part));
    for(const [part,z] of [[1,FIT.north.rear],[2,FIT.north.front]])for(let i=0;i<p.count;i++)
      if(tag[i]===part)assert(Math.hypot(p.getY(i)-rim,p.getZ(i)-z)<rim+.002);
  }
  for(const g of [detail,plain,far])g.dispose();
}
const original=globalThis.__game;
try {
  let hour=12,terrain=true;
  const scene=new T.Scene(),weather={mode:'clear',feelsC:15};
  const g=globalThis.__game={weather,heightAt:(_,z)=>z*.08,clockH:()=>hour,
    streamer:{hasTerrainAt:()=>terrain}};
  const collider={roadAt:(_,z,cap)=>{
    assert(Math.abs(cap-z*.08-.48)<1e-6);
    return z*.08+.075;
  },sidewalkAt:()=>-Infinity};
  const bikes=cyclists({T,scene,collider,rows:[[0,0,0,0,3200],[1,110,0,0,3200]]});
  const group=scene.getObjectByName('KP cycleways'),live=()=>group.children.filter(m=>m.visible);
  let now=0;
  const frame=()=>bikes.frame(now+=50,{x:0,z:150});
  bikes.rebuild(0,150);
  for(let i=0;i<9;i++)frame();
  const all=live();
  assert(all.length>=3&&all.length<=5);
  const fwd=all.find(m=>Math.abs(m.position.x+.51)<.001);
  const back=all.find(m=>Math.abs(m.position.x-.51)<.001);
  const one=all.find(m=>m.position.x===11);
  assert(fwd&&back&&one);
  const start=all.map(m=>m.position.z);
  bikes.rebuild(4,172);frame();
  all.forEach((m,i)=>{
    const {x,y,z}=m.position;
    const dz=z-start[i],dir=m===back?-1:1;
    assert(dz*dir>.15&&dz*dir<.23);
    assert(Math.abs(y-z*.08-.082)<1e-4);
    assert(Math.abs(m.rotation.x+dir*Math.atan(.08))<1e-6);
    assert.equal(m.name,'KP cyclist');
  });
  hour=2;frame();assert.equal(live().length,0);
  hour=13;weather.mode='snow';frame();assert.equal(live().length,0);
  weather.mode='clear';g.mobile={lowSpecActive:true};frame();assert.equal(live().length,2);
  terrain=false;
  for(let i=0;i<24;i++)frame();
  assert.equal(live().length,0);
  terrain=true;frame();assert(live().length>0);
  bikes.rebuild(0,5000);frame();assert.equal(live().length,0);
  const count=group.children.length;
  // Bicycles of one kind share their models.
  const owned=new Set();
  group.traverse(m=>{if(m.isMesh){owned.add(m.geometry);owned.add(m.material);}});
  assert(owned.size>count&&owned.size<=5+4*3);
  let released=0;
  for(const r of owned)r.addEventListener('dispose',()=>released++);
  bikes.dispose();
  assert.equal(scene.children.length,0);
  assert.equal(released,owned.size);

  // Which version shows: detailed close by when the sun casts shadows, plain further off or on low quality, the outline beyond 45 m.
  {
    const sun=new T.DirectionalLight(),place=new T.Scene();place.add(sun);
    const path=[{path:{deck:0,length:1000,sample:s=>({x:0,z:s,dx:0,dz:1})},dir:1,phase:500,speed:3,seed:0}];
    g.mobile.lowSpecActive=false;
    for(const shadows of [true,false]){
      sun.castShadow=shadows;
      const ride=cyclists({T,scene:place,trips:path,name:'KP test'}),at=place.getObjectByName('KP test');
      for(const [away,level] of [[8,shadows?'detail':'plain'],[30,'plain'],[60,'far']]){
        ride.frame(now+=20,{x:away,z:500});
        assert.deepEqual(at.children[0].children.filter(m=>m.isMesh&&m.visible).map(m=>m.name),[level],`${away} m`);
      }
      ride.dispose();
    }
  }

  // Opposite directions have different radii. Neither rider should pop
  // out of view as they pass in front of the pictures.
  const site={x:248676.145,z:-468267.138,y:2.2,angle:-23.22};
  const trips=plazaTrips(site),lead=trips[0],pass=lead.path.sample(55);
  for(const {path,dir} of trips)for(let i=1;i<path.length-1;i+=.25){
    const a=path.sample(i),b=path.sample(i+.01*dir);
    assert(Math.abs(a.dx-(b.x-a.x)*100)<.001);
    assert(Math.abs(a.dz-(b.z-a.z)*100)<.001);
    assert(Math.abs(Math.hypot(a.dx,a.dz)-1)<1e-6);
  }
  const plaza=plazaCyclists({T,scene,site});
  const riders=scene.getObjectByName('KP plaza cyclists');
  g.mobile.lowSpecActive=false;
  g.heightAt=()=>assert.fail('Use the plaza mesh height');
  const step=()=>plaza.frame(now+=40,pass);
  step();
  const leader=riders.children[0];
  let distance=Infinity,disposals=0;
  for(let i=0;i<159;i++){
    const {x,z}=leader.position;
    step();
    const d=Math.hypot(x-leader.position.x,z-leader.position.z);
    assert(d>.11&&d<.15);
    assert(leader.visible);
    assert(Math.abs(leader.position.y-2.107)<1e-6);
    distance=Math.min(distance,Math.hypot(x-pass.x,z-pass.z));
    if(i>5)assert.equal(riders.children.filter(m=>m.visible).length,5);
  }
  assert(distance>.72&&distance<1,'Ride around a stationary player');
  const contacts=scene.getObjectByName('KP bicycle contacts');
  assert(contacts.visible);
  assert(contacts.geometry.drawRange.count<=30);
  assert(contacts.geometry.attributes.position.array.every(n=>Math.abs(n)<61));
  for(const v of [contacts.geometry,contacts.material,contacts.material.map])
    v.addEventListener('dispose',()=>disposals++);
  g.mobile.lowSpecActive=true;step();
  assert.equal(riders.children.filter(m=>m.visible).length,2);
  weather.mode='storm';step();
  assert(!contacts.visible&&!riders.children.some(m=>m.visible));
  plaza.dispose();
  assert.equal(scene.children.length,0);
  assert.equal(disposals,3);
} finally {
  if(original)globalThis.__game=original;else delete globalThis.__game;
}
console.log('[PASS] KP cycleways',rows.length,'segments',Math.round(total),'m, four rider fits, camber, travel, plaza, clearance, hours, cleanup');
