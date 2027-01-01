import assert from 'node:assert/strict';
import * as THREE from 'three';
import { packTreeShadows } from '../src/tree-shadows.js';
import { createRoadImpacts, resistance } from '../public/traffic-ext/road-impacts.js';
import { ChunkCollider } from '../src/streamer.js';
import { drivingBody, touch, strikePerson, stepFall } from '../public/traffic-ext/street-contact.js';
import { bikeGeometry } from '../public/traffic-ext/bicycle.js';
import { createBreakables } from '../public/traffic-ext/breakables.js';

// The same incident on a slow phone and a high refresh rate monitor.
// After one second the 60 Hz reference has moved 9 * (1 - .9^60) steps.
{
  const wall=new ChunkCollider();
  wall.extra.push({pts:[1,-8,1.04,-8,1.04,8,1,8],x0:1,x1:1.04,z0:-8,z1:8,top:4});
  const ground=()=>0;
  const idle={x:2,y:0,z:0,kdVx:0,kdVz:0};
  stepFall(idle,1/60,{push:()=>assert.fail('a resting person does not probe obstacles')},ground);
  const ledge={...idle,x:0,y:4.2,kdA:true,kdS:0,kdR:0,kdVx:7,kdVy:1};
  for (const dt of [.025,.042,.01,.087,.02,.04,.09,.015]) stepFall(ledge,dt,wall,()=>4);
  assert.equal(ledge.y,4);
  assert.equal(ledge.kdA,false);
  assert.ok(ledge.x>1.85,'land on the raised walkway above the wall');
  for (const hz of [15,20,30,60,120,144]) {
    const dt=1/hz,a={x:0,y:0,z:0,kdVx:4,kdVz:-2};
    const fast={...a,kdVx:19};
    const fly={...fast,kdA:true,y:.2,kdS:3,kdR:0,kdVy:3};
    const open={...fly};
    for (let i=0;i<hz;i++) {
      stepFall(a,dt,{},ground);
      stepFall(open,dt,{},ground);
      stepFall(fast,dt,wall,ground);
      stepFall(fly,dt,wall,ground);
      for (const p of [fly,fast]) assert.ok(p.x<=.701 && p.x>=0,'a thin rail stops both phases');
    }
    const x=.6*(1-.9**60);
    assert.ok(Math.abs(a.x-x)<1e-8 && Math.abs(a.z+x/2)<1e-8,hz+' Hz slide');
    assert.ok(Math.abs(a.kdVx-4*.9**60)<1e-8);
    assert.ok(fast.x>=.68 && Math.abs(fast.z-a.z)<1e-8,'keep sliding along the wall');
    const t=(3+Math.sqrt(9+38*.2))/19;
    const range=t+.15*(1-.9**((1-t)*60));
    assert.ok(!open.kdA && open.y===0 && Math.abs(open.x-19*range)<1e-8,hz+' Hz landing');
    assert.ok(!fly.kdA && fly.y===0 && Math.abs(fly.z-open.z)<1e-8);
  }
}

const sedan = { mass:1.31,length:4.7,width:1.85 };
const matrix = (x,y,z,h=1) => new THREE.Matrix4().makeScale(h,h,h).setPosition(x,y,z);
function setup(speed=24) {
  const scene = new THREE.Scene(), coll = {}, reports = [];
  function layer(name, transform, geometry = new THREE.BoxGeometry()) {
    const im = new THREE.InstancedMesh(geometry,new THREE.MeshBasicMaterial(),2);
    im.name = name;
    im.count = 1;
    im.setMatrixAt(0,transform);
    scene.add(im);
    return im;
  }
  const poleMesh = layer('traffic-light-poles',matrix(25,0,0));
  const lampMesh = layer('lenses',matrix(25,0,0));
  const signMesh = layer('signs',matrix(25,0,0));
  const car = { pos:new THREE.Vector3(),yaw:Math.PI,speed,hp:100,
    onHit(dv,x,z,pct) { this.hp -= pct || 0; } };
  const ctx = { THREE,scene,coll,st:{car},poleMesh,lampMesh,signMesh,
    extraSigns:[-1],onCyclist:s=>reports.push(s) };
  const road = createRoadImpacts(ctx,()=>0,()=>false);
  const tick = (n=1,active=true) => {
    for (let i=0;i<n;i++) road.update(active ? car : null,sedan,1/60);
  };
  return { ...ctx,car,layer,road,tick,reports };
}

for (const hz of [20,30,60,120]) {
  const car = {pos:new THREE.Vector3(),speed:18,yaw:Math.PI};
  const contact = touch(drivingBody(car,sedan),{x:0,y:0,z:2.59},.32,1/hz);
  assert.ok(contact && contact.speed === 18);
  const hit = spec => {
    const c = {...car};
    const kick = strikePerson(c,drivingBody(c,spec),contact);
    assert.ok(c.speed < 18);
    return kick.vz;
  };
  assert.ok(hit(sedan) > hit({...sedan,mass:.134}));
  assert.ok(hit({...sedan,mass:10.2}) > hit(sedan));
  assert.ok(!touch(drivingBody(car,sedan),{x:0,y:4,z:2},.32,1/hz));
  assert.ok(!touch(drivingBody(car,sedan),{x:0,y:0,z:-2},.32,1/hz));
  assert.ok(!touch(drivingBody(car,sedan),{x:0,y:0,z:2.59},.32,1/hz,0,18));
  const back = drivingBody({...car,speed:-12},sedan);
  assert.ok(touch(back,{x:0,y:0,z:-2.59},.32,1/hz).nz < 0);
}
{
  const {layer,tick,car,road} = setup(7);
  const lamp = layer('streetlights',matrix(0,0,2.4));
  tick();
  assert.ok(car.speed < 0 && car.hp < 100 && car.pos.z < 0);
  assert.equal(road.fallen.size,0);
  assert.equal(lamp.instanceMatrix.array[5],1);
}
{
  const {road,layer,car,tick} = setup();
  const lamp = layer('streetlights-tee',matrix(0,0,2.4));
  lamp.poolSlots = [0]; lamp.poolMesh = layer('pools',matrix(0,0,2.4));
  tick(80);
  assert.equal(road.fallen.size,1);
  assert.ok(car.speed > 0 && car.speed < 24 && car.hp < 100);
  assert.equal(lamp.poolMesh.instanceMatrix.array[5],0);
  assert.ok(lamp.instanceMatrix.array[5] < .03);
  const hp = car.hp;
  lamp.count = 2;
  lamp.setMatrixAt(0,matrix(29,0,10));
  lamp.setMatrixAt(1,matrix(0,0,2.4));
  lamp.instanceMatrix.needsUpdate = true;
  tick();
  assert.equal(lamp.instanceMatrix.array[5],1);
  assert.ok(lamp.instanceMatrix.array[21] < .03);
  assert.equal(car.hp,hp);
  road.dispose();
  assert.equal(lamp.instanceMatrix.array[21],1);
}
{
  const {poleMesh,lampMesh,signMesh,extraSigns,tick,scene} = setup();
  for (const m of [poleMesh,lampMesh,signMesh]) m.setMatrixAt(0,matrix(0,0,2.4));
  extraSigns[0] = 1; signMesh.count = 2;
  signMesh.setMatrixAt(1,matrix(0,5,2.4));
  tick(12);
  assert.ok(scene.getObjectByName('road-impact-spray').count > 0);
  tick(60);
  for (const m of [poleMesh,lampMesh,signMesh]) assert.ok(m.instanceMatrix.array[5] < .03);
  assert.ok(signMesh.instanceMatrix.array[30] > 7);
}
{
  assert.ok(resistance('tree',10) > resistance('tree',5)*5);
  for (const h of [5,11]) {
    const {layer,tick,road,car} = setup(16);
    const trunk = layer('trunk',matrix(0,0,2.4,h)), crown = layer('leaves',matrix(0,0,2.4,h));
    trunk.treeSlot = 'pineT'; crown.treeSlot = 'pineC';
    tick(80);
    assert.equal(road.fallen.size,h === 5 ? 1 : 0);
    assert.equal(car.speed > 0,h === 5);
    assert.deepEqual(trunk.instanceMatrix.array,crown.instanceMatrix.array);
    if (h === 5) {
      for (const o of [trunk,crown]) {
        const pose = [...o.treeFalls.values()][0];
        o.count = 2;
        o.setMatrixAt(0,pose.current);
        o.setMatrixAt(1,matrix(122,0,0,h));
        // Moving into the second tree's shadow range moves the fallen pair to slot 1.
        assert.equal(packTreeShadows(o.instanceMatrix.array, 32, 122, 0), 1);
        assert.equal(o.instanceMatrix.array[12], 122);
        o.instanceMatrix.needsUpdate = true;
      }
      tick();
      assert.ok(Math.abs(trunk.instanceMatrix.array[21]-5*Math.cos(1.55)) < 1e-5);
      road.dispose();
      assert.equal(trunk.treeFalls.size,0);
      assert.equal(crown.instanceMatrix.array[21],5);
    }
  }
}
// The crown can change slots independently from the trunk. A tree in
// the previous slot must never inherit a bend or a restore.
for (const change of ['short', 'swap', 'hidden', 'arrives', 'pause', 'rebuild', 'retired', 'reset']) {
  const {layer,tick,road,scene} = setup(16);
  const tree = matrix(0,0,2.4,5), other = matrix(30,0,13,4);
  const trunk = layer('trunk',tree), crown = layer('leaves',tree);
  trunk.treeSlot = 'pineT'; crown.treeSlot = 'pineC';
  function move(o) {
    const was = new THREE.Matrix4();
    o.getMatrixAt(0,was);
    o.count = 2; o.setMatrixAt(1,was); o.setMatrixAt(0,other);
    o.instanceMatrix.needsUpdate = true;
  }
  if (change === 'short') move(trunk);
  if (change === 'arrives') crown.count = 0;
  tick(5);
  assert.equal(road.fallen.size,1);
  if (change === 'swap') move(crown);
  if (change === 'hidden') crown.setMatrixAt(0,other);
  if (change === 'arrives') crown.count = 1;
  if (change === 'pause') { crown.count = 0; tick(3); crown.count = 1; }
  if (change === 'retired') { scene.remove(trunk,crown); trunk.instanceMatrix.needsUpdate = true; }
  crown.instanceMatrix.needsUpdate = true;
  tick(80);
  if (change === 'rebuild') { crown.setMatrixAt(0,tree); crown.instanceMatrix.needsUpdate = true; tick(); }
  if (change === 'reset') { move(crown); move(trunk); }
  function check(o, i, expected) {
    const m = new THREE.Matrix4();
    o.getMatrixAt(i,m);
    assert.deepEqual(m.elements,expected.elements.map(Math.fround),change);
  }
  if (change !== 'retired') {
    const down = new THREE.Matrix4();
    trunk.getMatrixAt(trunk.count-1,down);
    assert.ok(Math.abs(down.elements[5]-5*Math.cos(1.55)) < 1e-5);
    check(crown,crown.count-1,change === 'hidden' ? other : down);
  }
  road.dispose();
  for (const o of [trunk,crown]) {
    if (o.count === 2) check(o,0,other);
    check(o,o.count-1,o === crown && change === 'hidden' ? other : tree);
    assert.ok(!o.treeFalls?.size);
  }
}
{
  const {scene,coll,layer,tick,road,car} = setup();
  const h = layer('seoul-hydrant',matrix(0,0,2.4));
  tick(12);
  assert.equal(h.instanceMatrix.array[5],0);
  assert.ok(coll.hydrantsDown.has('0,10'));
  assert.ok(scene.getObjectByName('road-impact-debris').position.z > 2.4);
  const spray = scene.getObjectByName('road-impact-spray');
  assert.equal(spray.count,64);
  assert.ok(spray.visible);
  const tint = spray.instanceColor.version;
  assert.deepEqual(spray.instanceColor.updateRanges, [{ start: 0, count: 64 * 3 }]);
  tick(4);
  assert.equal(spray.instanceColor.version, tint, 'water moves without repainting the same rows');
  assert.deepEqual(spray.instanceMatrix.updateRanges, [{ start: 0, count: 64 * 16 }]);
  tick(376);
  assert.equal(spray.count,0);
  assert.ok(!spray.visible);
  car.pos.z = 420; tick();
  assert.equal(coll.hydrantsDown.size,0);
  assert.equal(h.instanceMatrix.array[5],1);
  let released = 0;
  spray.addEventListener('dispose', () => released++);
  road.dispose();
  assert.equal(released, 1);
  assert.ok(!scene.getObjectByName('road-impact-spray'));
}
{
  const {scene,layer,tick,car,reports} = setup();
  const c = layer('regional-cyclists-city',matrix(0,0,2.8),bikeGeometry(THREE,'city',.3));
  const person = { o:new THREE.Group() };
  scene.add(person.o);
  c.cyclists = [{ i:0, on:true, v:4, person }];
  tick(15);
  assert.ok(!c.cyclists[0].on && c.cyclists[0].down > 0);
  const rider = scene.getObjectByName('ejected-rider'), bike = scene.getObjectByName('road-impact-debris');
  assert.ok(rider === person.o && person.thrown);
  assert.ok(rider.position.distanceTo(bike.position) > .5 && car.speed < 24);
  assert.equal(reports.length,1);
  tick(310);
  assert.ok(!bike.parent && rider.parent === scene && !rider.visible && !person.thrown,'the citizen returns to the pool');
}
{
  const {scene,layer,car} = setup();
  const geo = new THREE.BoxGeometry();
  geo.morphAttributes.position = [geo.attributes.position.clone()];
  const mesh = layer('pot',matrix(0,0,2),geo);
  mesh.setMorphAt(0,{morphTargetInfluences:[.65]});
  const props = createBreakables({THREE,scene,st:{mode:'drive',car}});
  props.setLayers([{mesh,items:[{x:0,y:0,z:2}]}]);
  props.update(.016,0,0);
  const copy = scene.children.find(o=>o!==mesh && o.geometry===geo);
  assert.ok(copy.morphTexture && props.broken === 1);
  const debris = scene.getObjectByName('prop-debris'), A = debris.instanceMatrix, B = debris.instanceColor;
  assert.equal(debris.count,10);
  assert.deepEqual(A.updateRanges,[{start:0,count:160}]);
  assert.deepEqual(B.updateRanges,[{start:0,count:30}]);
  const colorVersion = B.version, matrixVersion = A.version;
  props.update(.016,0,0);
  assert.equal(B.version,colorVersion);
  assert.equal(A.version,matrixVersion+1);
  // Fill and wrap the ring. A further impact changes slot 2 even at constant count.
  const hit = () => {
    props.setLayers([{mesh:layer('pot',matrix(0,0,2)),items:[{x:0,y:0,z:2}]}]);
    props.update(.016,0,0);
  };
  for (let i=0;i<4;i++) hit();
  assert.equal(debris.count,48);
  const fullVersion = B.version;
  hit();
  assert.equal(debris.count,48);
  assert.ok(B.version>fullVersion);
  assert.deepEqual(B.updateRanges,[]);
  const read = new THREE.Color();
  const color = i => { debris.getColorAt(i,read); return read; };
  assert.equal(color(2).getHex(),0x8a5a3c);
  assert.equal(color(12).getHex(),0xd9d4c7);
  props.update(2.18,0,0);
  props.update(.016,0,0);
  assert.equal(debris.count,10);
  assert.equal(color(0).getHex(),0x8a5a3c);
  assert.deepEqual(B.updateRanges,[{start:0,count:30}]);
  props.dispose();
}
console.log('[PASS] swept impacts, pedestrians, riders, breakaway energy, lights, tree pairs, hydrants, repacking and cleanup');
