// Manual art validation. This regenerates every vehicle from the two FMB
// packs. It never reads game saves or changes the artist's working files.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { NodeIO } from '@gltf-transform/core';
import { encodeMesh } from '../unreal.mjs';
import { checkArt } from './art.mjs';
import { cars, driverReferences } from './models.mjs';
import { wheelRig } from '../../../public/app-ext/fleet-wheels.js';
import { loadFleetPack } from '../../../src/fleet/models.js';
import { worldFrame } from './frame.mjs';
import { bindVehicle } from './garage.mjs';

const base = new Map(), detailed = new Map(), sha = d => createHash('sha256').update(d).digest('hex');
const originalFetch = globalThis.fetch;
await cars((id,hash,license,node,prim) => {
  const bytes = encodeMesh(node,prim);
  base.set(id,{ bytes, hash, license:{ ...license,baseSha256:sha(bytes) } });
},detailed);
const references = await driverReferences();
assert.equal(globalThis.fetch,originalFetch);
const source = await loadFleetPack('models/fleet-pack.fmb');
let parts = 0, triangles = 0, driverCount = 0, trafficCount = 0, motions = 0;
for (const [id,{bytes,license}] of base) {
  const car = detailed.get(id);
  assert.ok(car,'Missing vehicle geometry for '+id);
  const { glb,joints,retained,removed } = car;
  assert.equal(retained+removed,bytes.readUInt32LE(8)/3);
  await checkArt(license,bytes,glb);
  const doc = await new NodeIO().readBinary(glb);
  const nodes = doc.getRoot().listNodes(), names = new Set(nodes.map(o => o.getName()));
  assert.equal(names.size,nodes.length);
  const partsToBind = nodes.map(node => ({sourceNode:node.getName()}));
  bindVehicle(id,partsToBind,car);
  assert.throws(() => bindVehicle('crowd/child',partsToBind,car));
  if (Object.keys(joints).length) assert.throws(() => bindVehicle(id,[],car));
  for (const [index,part] of partsToBind.entries()) {
    const {sourceNode,wheel,vehicleLamp} = part;
    assert.equal(wheel,joints[sourceNode]);
    if (id.startsWith('fleet/') && ['Head','Tail'].includes(sourceNode))
      assert.equal(vehicleLamp,sourceNode.toLowerCase());
    else assert.equal(vehicleLamp,undefined);
    if (!wheel) continue;
    const [north,east,up] = wheel.pivot;
    assert.deepEqual(nodes[index].getExtras().koopWheel,{
      pivotMeters:[east/100,up/100,-north/100].map(x=>x||0),steer:wheel.steer,spin:wheel.spin
    });
  }
  if (id==='traffic/excav') {
    assert.ok(names.has('TrackFrame') && names.has('TrackPads'));
    assert.equal(Object.keys(joints).length,0);
    assert.equal(removed,0);
    // Both belts must be found whole, on the ground and mirrored, with the
    // sprockets and rollers inside them. No rubber may remain on the body.
    const bounds = name => {
      const xyz = nodes.find(n => n.getName()===name).getMesh().listPrimitives()[0].getAttribute('POSITION').getArray();
      return [-1,1].map(side => [0,1,2].flatMap(k => {
        const values = xyz.filter((_,i) => i%3===k && Math.sign(xyz[i-k])===side);
        return [Math.min(...values),Math.max(...values)];
      }));
    };
    const pads = bounds('TrackPads'), frame = bounds('TrackFrame');
    for (const [x0,x1,y0,y1,z0,z1] of pads) {
      assert.ok(Math.min(Math.abs(x0),Math.abs(x1))>.5 && x1-x0>.3 && x1-x0<.4,'belt width');
      assert.ok(Math.abs(y0)<.03 && y1>.5 && y1<.62,'belt on the ground');
      assert.ok(z1-z0>2.1 && z1-z0<2.4 && Math.abs(z0+z1)<.02,'belt length');
    }
    assert.ok(Math.abs(pads[0][0]+pads[1][1])<.002 && Math.abs(pads[0][1]+pads[1][0])<.002,'mirrored belts');
    for (const [i,f] of frame.entries()) for (const k of [0,2,4])
      assert.ok(f[k]>=pads[i][k] && f[k+1]<=pads[i][k+1],'running gear inside the belt');
  } else assert.ok(Object.keys(joints).length>=2);
  let modelFaces = 0;
  for (const node of nodes) {
    const p = node.getMesh().listPrimitives()[0];
    modelFaces += p.getIndices().getCount()/3;
    const values = p.getAttribute('NORMAL').getArray();
    if (joints[node.getName()] && removed) {
      for (let i=0;i<values.length;i+=3)
        assert.ok(Math.abs(Math.hypot(values[i],values[i+1],values[i+2])-1)<.0001,'invalid normal '+id);
    }
    assert.ok(p.getMaterial().getRoughnessFactor()>0);
  }
  triangles += modelFaces;
  parts += nodes.length;
  const front = Math.min(...Object.values(joints).map(w => w.pivot[0]));
  for (const [name,joint] of Object.entries(joints)) {
    assert.ok(names.has(name));
    assert.ok(joint.pivot.length===3 && joint.pivot.every(Number.isFinite));
    assert.equal(joint.steer,joint.pivot[0]===front,id+' '+name);
    assert.equal(joint.spin,!name.startsWith('Brake_'));
  }
  if (id.startsWith('traffic/')) {
    trafficCount++;
    assert.equal(modelFaces,retained);
    continue;
  }
  driverCount++;
  const name = id.slice(6), model = source.models[name];
  const bike = name==='scooter_125';
  assert.equal(Object.keys(joints).length,bike ? 2 : name==='firetruck' ? 18 : 12);
  if (!bike) assert.ok(modelFaces>retained+removed);
  const g = source.getGeo(model.c.find(p=>p.n==='body').g);
  const mesh = { geometry:g,userData:{} };
  const rig = wheelRig({ userData:model.u,getObjectByName:()=>mesh });
  const [count,vertex,y,z] = references[name];
  assert.equal(count,g.attributes.position.count);
  const before = sha(g.attributes.position.array);
  const root = { children:[{material:{uniforms:{brake:{value:1}}}}],getObjectByName:() => mesh };
  let distance = 0;
  const st = { mode:'drive', car:{ id:name,pos:{ x:0,y:0,z:0 },yaw:0 } };
  const game = { worldFrames:1,manifest:{origin:{lat:37,lon:127,kx:88000,kz:111000}},
    fleet:{root,get wheelSpin(){ return Math.atan2(Math.sin(distance/rig.radius),Math.cos(distance/rig.radius)); }},st,camera:{position:{x:0,y:1,z:0},quaternion:{x:0,y:0,z:0,w:1},fov:58,aspect:1.6} };
  try {
    for (const [travel,steer] of [[0,0],[.25,.3],[.4,-.23],[-1.6,.01],[0,0]]) {
      rig(travel,steer);
      st.car.steer = steer;
      distance += travel;
      const sample = worldFrame(game).player.rig;
      assert.equal(sample.brake,1);
      assert.equal(sample.steer,steer);
      const p = mesh.geometry.attributes.position;
      assert.ok(Math.abs(Math.hypot(p.getY(vertex)-y,p.getZ(vertex)-z)-(bike ? y : .96*y))<.002);
      // The reported angle and an actual tread point in the mesh must agree.
      assert.ok(Math.cos(sample.spin-Math.atan2(y-p.getY(vertex),p.getZ(vertex)-z))>.99999,'reported rotation '+id);
      motions++;
    }
    assert.equal(sha(g.attributes.position.array),before,'mutated cached vehicle');
  } finally {
    mesh.geometry.dispose();
  }
}
assert.equal(driverCount,Object.keys(source.models).length);
assert.equal(trafficCount,base.size-driverCount);
console.log('[PASS] Vehicle art and driver poses',{driverCount,trafficCount,parts,triangles,motions});
// One vehicle, two bodies. The optional duty pack must never leak into
// normal fleet selection, even after recalling a work truck from a slot.
{
  const {sanitationTruck}=await import('./models.mjs');
  const {encodeFrame}=await import('./protocol.mjs');
  const {measureWheels,spinReference}=await import('./garage.mjs');
  const details=new Map(),id='fleet/truck_1t_sanitation';
  let plain;
  const shift=await sanitationTruck((key,hash,license,node,prim)=>{
    assert.equal(key,id);
    assert.notEqual(hash,base.get('fleet/truck_1t').hash);
    const bytes=encodeMesh(node,prim);
    plain={bytes,license:{...license,baseSha256:sha(bytes)}};
  },details);
  assert.equal(globalThis.fetch,originalFetch);
  assert.equal(references.truck_1t_sanitation,undefined);
  const detail=details.get(id);
  await checkArt(plain.license,plain.bytes,detail.glb);
  assert.ok(detail.lenses.head[0]<0 && detail.lenses.tail[0]>0);
  assert.equal(Object.keys(detail.joints).length,12);
  const {near}=shift.models;
  const geometry=shift.getGeo(near.c.find(p=>p.n==='body').g);
  const mesh={geometry,userData:{}};
  const [i,y,z]=spinReference(measureWheels(near,geometry));
  const turn=wheelRig({userData:near.u,getObjectByName:()=>mesh});
  const st={mode:'drive',car:{id:near.n,pos:{x:12,y:4,z:8},yaw:0}};
  const fleet={root:{children:[]},wheelSpin:0};
  const game={worldFrames:1,st,fleet,manifest:{origin:{lat:37,lon:127,kx:88000,kz:111000}},
    camera:{position:{x:0,y:1,z:0},quaternion:{x:0,y:0,z:0,w:1},fov:58,aspect:1.6}};
  try {
    for (const [on,travel] of [[false,0],[true,2.4],[true,-1.8],[false,0],[true,0]]) {
      turn(travel,.1);
      fleet.isSanitationTruck=on;
      const angle=fleet.wheelSpin+travel/turn.radius;
      fleet.wheelSpin=Math.atan2(Math.sin(angle),Math.cos(angle));
      const frame=worldFrame(game),bytes=encodeFrame(frame,1,1);
      assert.equal(frame.player.vehicle,'truck_1t');
      assert.equal(bytes.toString('ascii',128,bytes.indexOf(0,128)),on?id.slice(6):near.n);
      const p=mesh.geometry.attributes.position;
      assert.ok(Math.cos(bytes.readFloatLE(196)-Math.atan2(y-p.getY(i),p.getZ(i)-z))>.99999);
    }
  } finally {mesh.geometry.dispose();}
  console.log('[PASS] Sanitation truck body, headlights, reversing and return to the normal fleet');
}
