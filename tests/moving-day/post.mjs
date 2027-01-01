import assert from 'node:assert/strict';
import test from 'node:test';
import { delivery, deliveryKey, restorePost, canonical, itinerary, district,
  residents, routes, bagLimit } from '../../public/journey/moving-day/post/ledger.js';
import { households } from '../../public/journey/moving-day/households.js';

function office(available=()=>true) {
  let raw = null;
  return {
    open:()=>delivery(key=>{
      assert.equal(key,deliveryKey);
      return raw;
    },(key,value)=>{
      assert.equal(key,deliveryKey);
      raw = value;
    },available),
    get raw(){return raw;},
    set raw(input){raw=input;}
  };
}

test('Every moving household has a complete circular route with named handoffs',()=>{
  assert.equal(routes.length,households.length);
  assert.deepEqual(new Set(routes.map(r=>r.sender)),new Set(residents.keys()));
  for (const route of routes) {
    assert.equal(route.stages.length,3);
    assert.equal(route.stages.at(-1).to,route.sender);
    assert.equal(new Set(route.stages.map(s=>s.to)).size,3);
    for (const stage of route.stages) {
      assert.ok(residents.has(stage.to));
      for (const pair of [stage.task,stage.reply,stage.item]) {
        assert.match(pair[0],/[가-힣]/);
        assert.doesNotMatch(pair[1],/[가-힣]/);
      }
    }
  }
});

test('Only moves actually completed can start mail',()=>{
  const db = office(i=>i===0);
  const post = db.open();
  const offers = post.list().filter(s=>s.available);
  assert.equal(offers.length,1);
  for (const item of post.list()) {
    assert.equal(post.act('take',item.id,item.from.district),item.available);
  }
  assert.deepEqual(post.bag,[households[0].id]);
  post.bag.pop();
  assert.equal(post.bag.length,1);
});

test('Complete all 24 handovers in game districts with reloads and no repeated rewards',()=>{
  const db = office();
  let count = 0;
  for (const route of routes) {
    const id = route.sender;
    for (const [i,stage] of route.stages.entries()) {
      const atOrigin = db.open();
      const p = atOrigin.describe(id);
      assert.equal(p.count,i);
      assert.equal(p.location,p.hand);
      assert.equal(p.target.id,stage.to);
      const {hand,target} = p;
      assert.equal(atOrigin.act('give',id,target.district),false);
      assert.equal(atOrigin.act('take',id,target.district),false);
      assert.equal(atOrigin.act('take',id,hand.district),true);
      assert.equal(atOrigin.act('take',id,hand.district),false);
      const travelling = db.open();
      assert.equal(travelling.describe(id).location,target);
      assert.equal(travelling.act('give',id,hand.district),false);
      assert.equal(travelling.act('leave',id,target.district),false);
      assert.equal(travelling.act('give',id,target.district),true);
      assert.equal(travelling.act('give',id,target.district),false);
      assert.equal(travelling.count,++count);
      const after = db.open();
      assert.deepEqual(after.bag,[]);
      assert.deepEqual(after.describe(id).item,stage.item);
      assert.equal(after.count,count);
    }
    const final = db.open();
    assert.ok(final.describe(id).done);
    assert.equal(final.act('take',id,residents.get(id).district),false);
  }
  assert.equal(count,24);
  assert.equal(db.open().list().every(item=>item.done),true);
  const state = restorePost(db.raw);
  assert.equal(state.log.length,48);
  assert.deepEqual(canonical(state),state.log);
});

test('Bag holds three parcels, pickup changes never grow saved history',()=>{
  const db = office();
  const post = db.open();
  const [a,b,c,d] = post.list();
  const take = p=>post.act('take',p.id,p.hand.district);
  for (let i=0;i<75;i++) {
    assert.ok(take(a));
    assert.equal(post.act('leave',a.id,a.hand.district),true);
    assert.equal(JSON.parse(db.raw).log.length,0);
  }
  assert.ok(take(a));
  assert.ok(take(b));
  assert.ok(take(c));
  assert.equal(post.bag.length,bagLimit);
  assert.equal(take(d),false);
  assert.ok(post.act('leave',b.id,b.hand.district));
  assert.ok(take(d));
  assert.deepEqual(db.open().bag,[a.id,c.id,d.id]);
});

test('Invalid handover histories do not replace stored data',()=>{
  const examples = [
    ['give','flour','11440'],
    ['take','missing','11440'],
    ['take','flour','00000'],
    ['erase','flour','11440']
  ];
  for (const [kind,id,code] of examples) {
    const db = office();
    const raw = JSON.stringify({version:1,log:[{kind,id,code}]});
    db.raw = raw;
    const post = db.open();
    assert.equal(post.problem,'format');
    assert.equal(post.count,0);
    assert.ok(post.act('take','flour','11440'));
    assert.equal(db.raw,raw);
  }
});

test('Concurrent post offices preserve the first writer',()=>{
  const db = office();
  const a = db.open();
  const b = db.open();
  a.act('take','flour','11440');
  b.act('take','silver','11170');
  assert.equal(b.problem,'changed');
  assert.deepEqual(db.open().bag,['flour']);
});

test('Unavailable storage works in memory',()=>{
  function denied(){throw Error('storage');}
  for (const read of [()=>null,denied]) {
    const post = delivery(read,denied,()=>true);
    post.act('take','flour','11440');
    assert.equal(post.problem,'unavailable');
    assert.deepEqual(post.bag,['flour']);
  }
});

function fixture(points) {
  return {
    position:{x:0,z:0},
    districts:points.map(([tx,tz],i)=>({code:households[i].district,tx,tz}))
  };
}

function cargo(i,id) {
  return {target:households[i],carried:true,id};
}

test('Plan groups parcels by district and minimises total straight-line length',()=>{
  const options = fixture([[9,0],[3,0],[4,0]]);
  const items = [cargo(0,'a'),cargo(1,'b'),cargo(2,'c')];
  const plan = itinerary(options,items);
  assert.equal(plan.distance,9);
  assert.deepEqual(plan.order.map(p=>p.leg),[3,1,5]);
  assert.deepEqual(plan.order.map(p=>p.ids[0]),['b','c','a']);
  const pair = itinerary(options,[cargo(1,'a'),cargo(1,'b'),cargo(2,'c')]);
  assert.equal(pair.distance,4);
  assert.equal(pair.order.length,2);
  assert.deepEqual(pair.order[0].ids,['a','b']);
});

test('A greedy nearest-first plan can lose the optimum',()=>{
  const options = fixture([[2,0],[-3,0],[8,0]]);
  const plan = itinerary(options,[cargo(0,'a'),cargo(1,'b'),cargo(2,'c')]);
  assert.equal(plan.distance,14);
  assert.equal(plan.order[0].ids[0],'b');
});

test('No stale pins when position or district data are unavailable',()=>{
  const options = fixture([[3,4],[0,NaN]]);
  assert.equal(district(options,households[0]).metres,5);
  assert.equal(district(options,households[1]),null);
  assert.equal(itinerary(options,[cargo(1,'a')]),null);
  assert.equal(itinerary(options,[]),null);
  assert.equal(itinerary({},[cargo(0,'a')]),null);
  assert.equal(itinerary({...options,position:{x:null,z:0}},[cargo(0,'a')]),null);
  assert.equal(itinerary(options,[{carried:false}]),null);
});

test('A stranded parcel can only be returned at the actual pickup, preserving earlier legs',()=>{
  let unlocked = true;
  const db = office(()=>unlocked);
  const post = db.open();
  const id = 'flour';
  const first = post.describe(id);
  assert.ok(post.act('take',id,first.hand.district));
  assert.ok(post.act('give',id,first.target.district));
  assert.ok(post.act('take',id,first.target.district));
  unlocked = false;
  const stale = db.open();
  const item = stale.describe(id);
  assert.equal(item.available,false);
  assert.equal(item.location,item.hand);
  assert.equal(stale.act('give',id,item.target.district),false);
  assert.equal(stale.act('leave',id,first.hand.district),false);
  assert.ok(stale.act('leave',id,item.hand.district));
  const restored = db.open();
  assert.deepEqual(restored.bag,[]);
  assert.equal(restored.count,1);
  assert.equal(restored.act('take',id,item.hand.district),false);
});
