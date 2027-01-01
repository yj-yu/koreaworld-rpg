// Walking order, props and passenger ownership must survive an empty frame.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { isWeekend } from '../public/npc/citizen-density.js';
import { create as places } from '../public/npc/npc-places.js';
import { pedestrianFlow } from '../public/npc/walking.js';
import { createBusRiders, createMetroFlow, createShelterWait } from '../public/npc/regional-crowd.js';

const midnight = Date.parse('2026-12-25T00:00:00+09:00');
assert.deepEqual([midnight - 1, midnight, new Date(midnight + 1), midnight - 1].map(isWeekend),
  [false, true, true, false], 'the KST holiday changes both ways');

const actor = (x, id) => ({ npc:{uuid:String(id)}, x, z:0, y:0, yaw:0, wt:0, pts:[x,0,x+1,0] });
const flow = pedestrianFlow(() => true), a = actor(0, 1), b = actor(.3, 2);
flow.frame([a,b], 1/30);
assert.ok(flow.steer(a,1,0,1,1/30).scale < 1);
flow.frame([], 0);
flow.frame([a], 1/30);
assert.equal(flow.steer(a,1,0,1,1/30).scale, 1, 'cleared a departed neighbour');

let now = Date.UTC(2026,6,15,11);
const scene = new THREE.Scene(), placeOpts = {
  now: () => new Date(now),
  getJ: async p => JSON.parse(await readFile(new URL('../public/' + p, import.meta.url), 'utf8')),
  toX:x=>x, toZ:x=>x, ok:()=>true, ar:{}, scene, THREE,
};
const pl = await places(placeOpts);
// The first nudge crosses x=0. The scan encounters the cell again, in the same order.
// A person waiting to cross is not pushed. A different floor and a wrapped cell do not interfere.
const line = [.04,.2,.36,5.1,5.3,5.4,128.2].map(actor);
line[3].xg = true; line[5].y = 3; line[0].activity = 'dog_walk';
pl.props(line, false, 0);
const expected = [-.222836,.10520444,.467165772,5.1,5.42,5.4,128.2];
line.forEach((p,i) => assert.ok(Math.abs(p.x - expected[i]) < 1e-8, 'pedestrian ' + i + ' at ' + p.x));
const dog = scene.children.find(m => m.count === 1 && m.visible);
assert.ok(Math.abs(dog.instanceMatrix.array[12] - (line[0].x + .55)) < 1e-6);
const checkUpload = m => {
  for (const a of [m.instanceMatrix, m.instanceColor]) {
    const ranges = m.count === a.count ? [] : [{ start: 0, count: m.count * a.itemSize }];
    assert.deepEqual(a.updateRanges, ranges);
  }
};
checkUpload(dog);
const v = dog.instanceMatrix.version;
pl.props([], false, 0);
assert.equal(dog.instanceMatrix.version, v, 'hidden props stay out of the upload queue');
assert.equal(dog.visible, false);
line[0].x = 8;
pl.props([line[0]], false, 0);
assert.equal(dog.count, 1);
assert.equal(dog.instanceMatrix.version, v + 1, 'the returning prop uploads its new transform');
assert.ok(dog.visible && Math.abs(dog.instanceMatrix.array[12] - 8.55) < 1e-6);
// 명동 노점은 기존 보행자 자리 중 화면 밖의 자유로운 자리만 쓴다.
{
  const before = globalThis.__game;
  globalThis.__game = { month:7, weekday:3 };
  const m = Object.assign(new THREE.Object3D(), {
    name:'myeongdong-central', count:4, instanceMatrix:{array:new Float32Array(64)},
  });
  const set = (i,z) => new THREE.Matrix4().makeRotationY(Math.PI/2).setPosition(596,0,z).toArray(m.instanceMatrix.array,16*i);
  [470,450,440,430].forEach((z,i) => set(i,z));
  scene.userData.myeongdongStalls = () => m;
  const jobs = (h,low=false,rain=false,x=600,z=450) => pl.ex(x,z,h,rain,__game.weekday === 6,low).filter(a => a.stall);
  // A shopper is a regular walker on a nearby path. The counter queue
  // and the route to the merchant stay clear on both sides of the street.
  const ways = targetZ => pl.marketWalks(m,600,450,600,targetZ);
  const ordered = ways(450);
  assert.equal(ordered.length,8);
  for (const [i,p] of ordered.entries()) {
    assert.ok(!i || p.d>=ordered[i-1].d);
    assert.ok(p.x>597.8 && p.x<601);
    assert.ok([470,450,440,430].every(z=>Math.abs(p.z-z)>2.3));
  }
  assert.ok(ways(430)[0].z<440 && ways(470)[0].z>460);
  assert.deepEqual(pl.marketWalks(m,605,610,605,610),[]);
  assert.ok(pl.marketAisle(m,599.3,450));
  for (const x of [593,597.28,598,600.6]) assert.ok(!pl.marketAisle(m,x,450));
  assert.ok(!pl.marketAisle(m,599.3,490));
  // 명동8길 15번 매대 앞 모퉁이에서 중앙으로 나와 길을 막던 자리.
  const marker = Object.assign(new THREE.Object3D(),{
    count:1, instanceMatrix:{array:new Float32Array(16)},
  });
  new THREE.Matrix4().makeRotationY(1.8361).setPosition(606.17,0,546.87).toArray(marker.instanceMatrix.array);
  assert.ok(pl.marketAisle(marker,612.607,554.423));
  marker.visible = false;
  assert.ok(!pl.marketAisle(marker,612.607,554.423));
  const shift = jobs(19);
  assert.equal(shift.length,5);
  assert.equal(shift.filter(a => a.ac === 'work_focus').length,3);
  const [seller,buyer] = jobs(19,true);
  assert.equal(jobs(19,true).length,2);
  assert.equal(seller.i,buyer.stall);
  // 주문하는 사람과의 거리는 실제 위치로, 명동의 매대 순서만 앞선 위치로 본다.
  const ahead = (x,z,targetZ) => pl.ex(x,z,19,false,false,true,596,targetZ).filter(a => a.stall);
  assert.equal(ahead(600,450,432)[0].z,430);
  assert.equal(ahead(600,450,468)[0].z,470);
  assert.equal(ahead(600,450,442)[0].z,440);
  assert.deepEqual(jobs(19,true),[seller,buyer]);
  assert.ok(Math.abs(ahead(buyer.x,buyer.z,450)[1].z-buyer.z)>1.5);
  // 보도는 매대 앞에만 있다. 뒤편이 막혔거나 손님이 설 보도가 없으면 영업하지 않는다.
  const staff = async ok => (await places({ ...placeOpts, ok })).ex(600,450,19,false,false,true).filter(a => a.stall);
  assert.deepEqual(await staff((x,z,work) => work ? x < 596 : x > 596), [seller,buyer]);
  assert.deepEqual(await staff(x => x > 596), []);
  assert.deepEqual(await staff(x => x < 596), []);
  assert.deepEqual(await staff((x,z,work) => work || x > 597.3), [seller]);
  assert.equal(buyer.ac,'errand_shop');
  const guests = shift.filter(a => a.ac === 'errand_shop');
  assert.equal(guests.length,2);
  assert.ok(guests[1].snackDelay - guests[0].snackDelay > 1);
  now = Date.UTC(2026,6,15,15)-1;
  assert.deepEqual(jobs(19,true),[seller,buyer]);
  now++; // KST midnight, same stall and seller, new guest only when that slot becomes free.
  const [nextSeller,nextGuest] = jobs(19,true);
  assert.deepEqual(nextSeller,seller);
  assert.equal(nextGuest.i,buyer.i);
  assert.notEqual(nextGuest.guestSeed,buyer.guestSeed);
  assert.ok(Math.abs(seller.x-594.88)<.001 && Math.abs(seller.z-450)<.001);
  assert.ok(Math.abs(buyer.x-597.28)<.001 && Math.abs(Math.abs(buyer.z-450)-.78)<.001);
  assert.ok(Math.sin(buyer.y)<0 && Math.sin(seller.y)>0);
  const under = {...actor(0,103),_cid:seller.i,stall:seller.i};
  const outside = {...actor(2,104),_cid:buyer.i,stall:seller.i};
  pl.props([under,outside],true,0);
  assert.ok(!under.soloCanopy && outside.soloCanopy,'only the seller is under the awning');
  const alternate = jobs(19,true,false,buyer.x,buyer.z)[1];
  assert.ok(Math.abs(alternate.z-buyer.z)>1.5,'room for the player on either side');
  set(0,450); set(1,470);
  assert.deepEqual(jobs(19,true).map(a => a.i),[seller.i,buyer.i],'stream order is not identity');
  assert.equal(jobs(14).length,0);
  assert.ok(jobs(22.5).length && !jobs(23).length);
  assert.ok(jobs(19,false,true).every(a => a.ac === 'work_focus'));
  __game.weekday = 6; assert.ok(jobs(14).length);
  __game.month = 12; assert.equal(jobs(22).length,0);
  m.visible = false; assert.equal(jobs(19).length,0);
  assert.deepEqual(ways(450),[]);
  delete scene.userData.myeongdongStalls; assert.equal(jobs(19).length,0);
  if (before) globalThis.__game = before; else delete globalThis.__game;
  const anchored = {...actor(0,101), stall:seller.i, wt:1e9}, passer = actor(.11,102);
  pl.props([anchored,passer], false, .1);
  assert.equal(anchored.x,0); assert.ok(passer.x>.11,'a passer yields to the stationary seller');
  for (const n of [7,40,58]) {
    const people = Array.from({length:n},(_,i) => ({_cid:'cr:'+i}));
    people[n-1]._rd = 1;
    people[n-2].talkT = 3;
    people[n-3]._np = {};
    assert.deepEqual(people.slice(-4).map(pl.freeWalker),[true,false,false,false]);
    assert.equal(pl.stallSlot(people,()=>false),-1,'every walker on camera');
    assert.equal(pl.stallSlot(people,()=>true),n-4,'protect passengers, exchanges and routes');
    people[n-4]._cid = seller.i;
    assert.equal(pl.stallSlot(people,a => a === people[n-4]),-1,'no duplicate assignment');
  }
}
// A change of weather cannot remap a folded shape onto a different owner.
{
  const rows=Array.from({length:100},(_,i)=>actor(i*2,i));
  pl.props(rows,true,12);
  const poles=scene.children.find(m=>m.count===96 && m.geometry.attributes.position.count===100);
  checkUpload(poles);
  const one=new THREE.Mesh(poles.geometry,poles.material);
  const radiusAt=i=>{
    poles.getMorphAt(i,one);
    return one.getVertexPosition(32,new THREE.Vector3()).z;
  };
  const v=poles.morphTexture.version;
  pl.props(rows,true,12.1);
  assert.equal(poles.morphTexture.version,v,'steady rain does not upload new weights');
  pl.props(rows,false,12.65);
  const radii=rows.slice(0,96).map((_,i)=>radiusAt(i));
  assert.ok(Math.min(...radii)<.22 && Math.max(...radii)>.45,'folds must be staggered');
  pl.props(rows,false,13.2);
  assert.ok(radiusAt(4)<.05,'fabric did not close around pole');
  pl.props(rows,true,13.23);
  assert.ok(radiusAt(4)<.10,'a second shower snapped a folded umbrella open');
  pl.props(rows,true,14.0);
  assert.ok(radiusAt(4)>.55,'reopening did not finish');
  pl.props(rows,false,15.9);
  assert.equal(poles.count,0);
  pl.props(rows.slice(96),true,16);
  assert.ok(radiusAt(0)>.55,'stale fold on a newly occupied slot');
  // An existing shower starts with open shelters, including cached
  // doubles. Only a shower beginning in view should trigger a reach.
  pl.props([],false,17);
  const near={...actor(4,0),_av:1}, far=actor(8,3);
  pl.props([near],true,18);
  assert.ok(radiusAt(0)>.55 && !near.liftGrip,'loading into rain');
  checkUpload(poles);
  pl.props([near,far],false,20);
  pl.props([near,far],true,21);
  assert.ok(near.liftGrip && !near.soloCanopy && far.soloCanopy && poles.count===1);
  pl.props([far,near],true,21.72);
  assert.ok(radiusAt(0)>.55 && radiusAt(1)<.05,'open and closed slots');
  pl.props([near,far],true,21.73);
  assert.ok(radiusAt(0)<.05 && radiusAt(1)>.55,'fold must follow owner after reorder');
  checkUpload(poles);
  const matrix = new THREE.Matrix4();
  for (const [i,a] of [near,far].entries()) {
    poles.getMatrixAt(i,matrix);
    const palm=new THREE.Vector3(0,-.77,0).applyMatrix4(matrix);
    const p=a.soloCanopy;
    assert.ok(palm.distanceTo(new THREE.Vector3(p.x,p.y-.77,p.z))<.001,'slot swap moved handle');
  }
  // A new actor reusing the same slot or record never takes over the old
  // actor's unfinished pose. Nor does a brief shower leave a raised fist.
  near.npc=actor(0,47).npc;
  pl.props([near],true,21.75);
  assert.ok(radiusAt(0)>.55 && !near.liftGrip);
  pl.props([near],false,24);
  pl.props([near],true,24.1);
  assert.ok(near.liftGrip);
  pl.props([near],false,24.19);
  assert.ok(!near.liftGrip && !near.soloCanopy && !poles.count);
  pl.props([],false,25);
}
pl.dispose();

const ctx = { px:0, pz:0, h:12, wkEnd:false, unseen:()=>true };
const c = actor(100, 3), people = [c], m = createMetroFlow({rate:()=>[60,0]});
const door = [{x:0,z:0,mx:0,mz:2,yaw:0,y:0}];
m.frame(1,0,door,people,ctx);
assert.equal(m.walking,1);
m.frame(1,41,[],people,ctx);
assert.equal(m.pool,1, 'walker still belongs to the vanished station');
m.frame(1,72,undefined,people,ctx);
assert.ok(!m.pool && !c._rd && !c.ab && c.x === 100);
m.frame(0,73,door,people,ctx);
assert.equal(m.stats.entrances,1);
m.frame(1,74,[],people,ctx);
assert.equal(m.stats.entrances,0);

const bus = createBusRiders(), stop = createShelterWait(bus);
bus.board({spawnN:1},c,0);
bus.frame(1,31,[],people,ctx);
assert.ok(!bus.pool && !c.ab && !c._rd, 'a departed bus returns its passenger');
const shelters = [{x:3,z:0,tx:1,tz:0}];
stop.frame(.1,0,12,[],[],[],ctx);
stop.frame(.6,.6,12,shelters,[],[],ctx);
assert.equal(stop.stats.shelters,0);
stop.frame(.5,1.1,12,shelters,[],[],ctx);
assert.equal(stop.stats.shelters,1, 'waiting area keeps its one-second cadence');
console.log('[PASS] Crowd spacing, prop transforms, empty platforms and Korean midnight');
