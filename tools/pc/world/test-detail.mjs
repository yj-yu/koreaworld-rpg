import assert from 'node:assert/strict';
import { profile,installDetail,attachDetail } from './detail.mjs';

assert.equal(profile('auto',8,16*2**30).name,'mini');
assert.equal(profile('auto',10,32*2**30).name,'full');
assert.equal(profile('auto',32,64*2**30).name,'ultra');
assert.equal(profile('mini',32,64*2**30).name,'mini');
assert.throws(()=>profile('unlimited'));
assert.equal(globalThis.__koopDetail,undefined);
installDetail({budget:profile('shared')});
assert.equal(globalThis.__koopDetail,undefined);
await assert.rejects(()=>attachDetail({},'https://example.invalid/',profile('full')),/loopback/);
const limit=14, car={motion:[0,10,0,0,0,0,0,0,1],edge:{L:100},len:4,wid:2};
for (const name of ['mini','full','ultra']) {
  const budget=profile(name);
  installDetail({budget});
  try {
    const detail=globalThis.__koopDetail;
    for (const k of ['police','blueBus','greenBus','ambulance','taxi','delivery','garbage','coach','schoolvan'])
      assert.equal(detail.count(k,12),12);
    assert.equal(detail.count('ev',4),4*budget.cars);
    const check=(x,z,vx=0,vz=0,y=0,extras={},driver=car)=>{
      const a={x:x-.1*vx,y,z:z-.1*vz,...extras};
      const roster={active:[a],crowd:[a]};
      detail.frame(roster,.1);
      a.x=x; a.z=z;
      detail.frame(roster,.1);
      return detail.approach(driver,limit);
    };
    assert.equal(check(0,12,0,0,6),limit,'overpass');
    assert.equal(check(0,12,0,0,-4),limit,'tunnel');
    assert.equal(check(0,12,0,0,0,{ab:true}),limit,'already on a bus');
    assert.equal(check(0,12,0,0,0,{}, {...car,edge:{L:5}}),limit,'past a turn');
    assert.equal(check(0,-3),limit,'behind vehicle');
    assert.equal(check(3.5,12,1.6),limit,'walking away');
    assert.equal(check(3.5,12),limit,'waiting on pavement');
    assert.equal(check(0,4),0,'immediate stop');
    assert.ok(check(3.5,12,-2)<limit,'moving into lane');
    assert.ok(check(-3.5,12,2)<limit,'other side');
    assert.equal(check(3.5,12,-30),limit,'teleport');
    assert.equal(check(3.5,12,-2,0,0,{}, {...car,pursuit:true}),limit,'special mission');
    const transverse={...car,motion:[0,10,0,0,-10,0,-22,-1,0]};
    assert.ok(check(-22,-25,0,2,0,{},transverse)<limit,'westbound, negative tile');
    assert.equal(detail.stats.tracks,1);
    assert.equal(detail.approach(transverse,0),0,'never release a red light');
    const distant={...car,motion:[0,8,0,0,0,0,0,0,1]};
    const value=check(6,28,-1.7,0,0,{},distant);
    assert.equal(value<limit,name==='ultra','long horizon');
    assert.throws(()=>installDetail({budget}),/already/);
    console.log(name,detail.stats);
  } finally {
    delete globalThis.__koopDetail;
  }
}
console.log('[PASS] Original service counts, pedestrian prediction, decks, turns and red lights');
