// Offline tests for the optional visual service. Check the exported runtime
// geometry as well as the drive curve, including the seam and both loops.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { trolleyRoute, suspension } from '../../public/app-ext/north-trolley.js';

// Surface roads with class 0 receive motorway barriers. At a trolley
// platform the three doors must have an open route to the kerb, even
// when a detailed road segment belongs to the neighbouring chunk.
async function openKerbs(data,r,roads){
  const cache=new Map();
  for(const stop of data.stops){
    const p=r.pose(stop*.1),cx=Math.floor(p.x/500),cz=Math.floor(p.z/500);
    const local=[];
    for(let i=cx-1;i<=cx+1;i++)for(let j=cz-1;j<=cz+1;j++){
      const key=i+','+j;
      if(!cache.has(key))cache.set(key,await roads(i,j));
      local.push(...cache.get(key));
    }
    for(const u of [-4.32,-.03,4.26]){
      const x=p.x+u*Math.cos(p.yaw),z=p.z-u*Math.sin(p.yaw);
      let lane=false;
      for(const {c,pts,w,flags} of local)if(c<6){
        for(let i=2;i<pts.length;i+=2){
          const a=pts[i-2],b=pts[i-1],dx=pts[i]-a,dz=pts[i+1]-b;
          const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
          if(!(Math.hypot(x-a-dx*t,z-b-dz*t)<=w/2+.05))continue;
          assert.ok(c>0 || (flags&1),'Motorway barrier at stop '+stop);
          lane=true;
        }
      }
      assert.ok(lane,'Missing road at stop '+stop+' door '+u);
    }
  }
}

export async function verifyTrolley(local,scene,collider,data,requests,roads){
  const hamhung=data.city==='함흥시',file=hamhung?'hamhung-trolley':'trolley';
  assert.equal(data.city,hamhung?'함흥시':'평양시');
  assert.equal(data.line,hamhung?'덕성-회양':8);
  assert.deepEqual(data.relations,hamhung?[11359870,12247230]:[11304313,11375858]);
  assert.equal(data.stops.length,hamhung?14:16);
  assert.equal(new Set(data.stops).size,data.stops.length);
  const r=trolleyRoute(data),spans=suspension(data,r);
  assert.ok(hamhung ? r.length>16450 && r.length<16460 : r.length>5900 && r.length<6000);
  assert.ok(data.stops.every((s,i)=>s>=0 && s<r.length*10 && (!i || s>data.stops[i-1])));
  if(hamhung)await openKerbs(data,r,roads);
  assert.equal(spans.length*8,data.spans.length);
  assert.ok(spans.length>=(hamhung?240:90));
  for(const [a,b,h,hooks] of spans){
    assert.ok(hooks.length===2 || hooks.length===4);
    for(const p of hooks){
      assert.ok(h>=p[1]+.519 && h<p[1]+2);
      assert.ok(Math.abs((p[0]-a[0])*(b[2]-a[2])-(p[2]-a[2])*(b[0]-a[0]))<.0001);
    }
  }
  const epsilon=.0001;
  for(const stop of data.stops){
    const d=stop/10,t=r.timeAt(d);
    for(const wait of [0,1,5,9,13,14])
      assert.ok(Math.abs(r.distance(t-wait)-d)<epsilon,'Missed platform at '+d);
    assert.equal(r.opening(t-6),1);
    assert.equal(r.opening(t),0);
    assert.equal(r.opening(t-14),0);
  }
  const body=new THREE.Object3D(),pt=new THREE.Vector3();
  let rodError=0,lean=0,clearance=Infinity;
  const supports=spans.flatMap(([a,b])=>[a,b]);
  for(let d=0;d<r.length;d+=.5){
    const e=Math.abs(r.distance(r.timeAt(d))-d);
    assert.ok(Math.min(e,r.length-e)<epsilon);
    const p=r.pose(d);
    body.position.set(p.x,p.y,p.z);
    body.rotation.set(p.roll,p.yaw,p.pitch,'YZX');
    body.updateMatrix();
    for(const side of [-1,1]){
      pt.set(-.84,3.45,.36*side).applyMatrix4(body.matrix);
      const [x,y,z]=r.pickup(d,side,pt);
      rodError=Math.max(rodError,Math.abs(Math.hypot(pt.x-x,pt.y-y,pt.z-z)-6.12));
      for(const axle of [-1,1]){
        pt.set(axle*2.7,0,.94*side).applyMatrix4(body.matrix);
        lean=Math.max(lean,Math.abs(pt.y-p.tyres[axle+1+(side===1?1:0)]));
      }
    }
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
    for(const [x,,z] of supports){
      const a=x-p.x,b=z-p.z;
      if(a*a+b*b>90)continue;
      const u=Math.max(0,Math.abs(c*a-s*b)-5.65);
      const v=Math.max(0,Math.abs(s*a+c*b)-1.32);
      clearance=Math.min(clearance,Math.hypot(u,v)-.13);
    }
  }
  assert.ok(rodError<.001 && lean<.025,'Vehicle motion '+[rodError,lean]);
  assert.ok(clearance>.12,'Trolley pole in vehicle path '+clearance);
  const speed=t=>(r.distance(t+.05)-r.distance(t)+r.length)%r.length*20;
  for(let t=0;t<r.duration;t+=.05){
    const v=speed(t),a=(speed(t+.05)-v)*20;
    assert.ok(v<8.151 && a>=-1.231 && a<.861);
    if(r.opening(t)>0)assert.ok(v<epsilon);
  }
  const [x,z]=r.xy(data.stops[1]/10),stop={x,z};
  const at=(x,z)=>local.prime(x,z,collider);
  const fleet=()=>scene.getObjectByName('KP trolleybus');
  await at(0,0);
  const before=requests.length;
  const pending=at(x,z);
  await at(0,0);
  await pending;
  assert.equal(fleet(),undefined);
  await at(x,z);
  local.vehicles.frame(0,stop);
  const group=fleet();
  assert.ok(group?.visible);
  const urls=requests.slice(before);
  for(const key of ['', '-cars']){
    assert.ok(urls.includes('north/'+file+key+'.bin'));
    assert.ok(!urls.includes('north/'+(hamhung?'trolley':'hamhung-trolley')+key+'.bin'));
  }
  assert.equal(group.children.filter(m=>m.name.startsWith(data.city)).length,hamhung?8:5);
  const wires=group.getObjectByName('KP trolley contact wires');
  const doors=group.getObjectByName('KP trolley doors');
  const wheels=group.getObjectByName('KP trolley wheels');
  const bus=group.children.find(m=>m.visible && m.name.startsWith(data.city));
  assert.ok(wires.count>20 && wheels.count>=4 && doors.count>=6);
  for(const m of [doors,wheels,wires])assert.ok(m.instanceMatrix.array.every(Number.isFinite));
  const start=bus.position.clone(),open=doors.instanceMatrix.array.slice(0,16);
  for(let i=1;i<=99;i++)local.vehicles.frame(i*100,stop);
  assert.ok(start.distanceTo(bus.position)<.01);
  assert.notDeepEqual(doors.instanceMatrix.array.slice(0,16),open);
  for(let i=100;i<=161;i++)local.vehicles.frame(i*100,stop);
  assert.ok(start.distanceTo(bus.position)>10);
  const [u,v]=r.xy(data.stops[2]/10);
  await at(u,v);
  assert.equal(group.getObjectByName('KP trolley contact wires'),wires);
  let releases=0;
  for(const o of [bus.material,bus.material.map,bus.material.emissiveMap,wires.geometry,wheels.geometry,doors.geometry])
    o.addEventListener('dispose',()=>releases++);
  await at(0,0);
  assert.equal(fleet(),undefined);
  assert.equal(releases,6);
  console.log('Route',data.line,'stops',data.stops.length,'spans',spans.length,
    'max rod error mm',Math.ceil(rodError*1000),'min support offset m',clearance.toFixed(2));
}

// A slow download must not replace the new city's fleet. Even if a
// response arrives after abort(), only the latest request may draw.
export async function verifyTrolleySwitch(local,scene,collider,from,to){
  const at=data=>trolleyRoute(data).xy(data.stops[1]/10);
  const fleets=()=>scene.children.filter(g=>g.name==='KP trolleybus');
  const fetch=globalThis.fetch;
  let release,signal;
  globalThis.fetch=(path,opts)=>{
    if(path==='north/trolley-cars.bin' && !release){
      signal=opts.signal;
      return new Promise(resolve=>{release=()=>resolve(fetch(path,opts));});
    }
    return fetch(path,opts);
  };
  try{
    const pending=local.prime(...at(from),collider);
    const [x,z]=at(to);
    await local.prime(x,z,collider);
    assert.ok(signal?.aborted);
    const [current]=fleets();
    assert.ok(current?.visible);
    release();
    await pending;
    assert.equal(fleets().length,1);
    assert.equal(fleets()[0],current);
    local.vehicles.frame(0,{x,z});
    assert.ok(current.children.some(m=>m.visible && m.name.startsWith(to.city)));
    await local.prime(...at(from),collider);
    assert.equal(fleets().length,1);
    assert.equal(current.parent,null);
    assert.ok(fleets()[0].children.some(m=>m.name.startsWith(from.city)));
    await local.prime(0,0,collider);
    assert.equal(fleets().length,0);
  }finally{globalThis.fetch=fetch;}
}
