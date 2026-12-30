import assert from 'node:assert/strict';
import {circuit,resolvePlan,planStore,readPlan} from '../public/journey/regional-pass/circuit.js';
import {routes as ferries} from '../public/journey/regional-pass/ferry.js';
import {routes as walks} from '../public/journey/regional-pass/trails.js';
import {routes as deliveries} from '../public/journey/regional-pass/delivery.js';
import {routes as buses} from '../public/journey/regional-pass/bus.js';
import {routes as sites} from '../public/journey/regional-pass/tourism.js';
import {extraRoutes as markets} from '../public/journey/regional-pass/market-extra.js';
import {readPack} from '../public/journey/regional-pass/heritage-pack.js';
import {decodeTransit} from '../public/journey/regional-pass/transit-extra.js';
import {decodePorts} from '../public/journey/regional-pass/port-extra.js';
import {readFileSync} from 'node:fs';
import {connect} from '../public/journey/regional-pass/index.js';

function stop(km) {
  return ['label','label',35+km/111.195,127];
}
function route(id,a,b) {
  return {id,stops:[stop(a),stop(b)]};
}
const start = route('start',0,2);
const deadEnd = route('end',2,50);
const next = route('next',3,4);
const last = route('last',5,6);
const routes = [deadEnd,last,start,next];
const choose = options=>circuit(routes,{startId:'start',maxGap:2,...options}).map(r=>r.id);
assert.deepEqual(choose({}),['start','next','last']);
assert.deepEqual(choose({count:1}),['start']);
assert.deepEqual(choose({count:2}),['start','end']);
// More equally ranked transfers than the frontier can hold. The
// preferred IDs must still win when they arrive last in file order.
{
  const ties = Array.from({length:64},(_,i)=>route('stop-'+(100+i),2,3));
  const shuffled = [start,...ties.toReversed()];
  const first = circuit(shuffled,{startId:start.id,count:2,maxGap:0});
  assert.equal(first[1],ties[0]);
  const favorite = ties[57];
  const selected = circuit(shuffled,{
    startId:start.id,count:2,maxGap:0,favorites:new Set([favorite.id])
  });
  assert.equal(selected[1],favorite);
  const gap = resolvePlan(['start','next'],routes).transfer;
  assert.deepEqual(circuit([start,next],{startId:start.id,maxGap:gap}),[start,next]);
  assert.deepEqual(circuit([start,next],{startId:start.id,maxGap:gap-1e-9}),[start]);
}
assert.deepEqual(choose({count:2,budget:10}),['start','next']);
assert.deepEqual(choose({count:2,favorites:new Set(['next'])}),['start','next']);
assert.deepEqual(choose({count:2,done:new Set(['end'])}),['start','next']);
assert.deepEqual(choose({count:5}),['start','next','last']);
assert.deepEqual(choose({startId:'end'}),['end']);
assert.deepEqual(choose({budget:1}),[]);
assert.deepEqual(choose({startId:'missing'}),[]);
assert.deepEqual(choose({maxGap:0}),['start','end']);
for (const opts of [{count:6},{count:0},{count:1.2},{budget:NaN},{maxGap:-1}]) {
  assert.throws(()=>choose(opts),RangeError);
}
const resolved = resolvePlan(choose({}),routes);
assert.ok(resolved.complete);
assert.ok(Math.abs(resolved.total-6)<.001);
assert.ok(Math.abs(resolved.transfer-2)<.001);
const partial = resolvePlan(['start','missing','last'],routes);
assert.equal(partial.complete,false);
assert.equal(partial.rows[1].missing,true);
assert.equal(partial.transfer,0);

for (const ids of [['a','a'],['x','y','z','1','2','3'],[false],[''],['../file'],null,'test']) {
  assert.deepEqual(readPlan({passPlan:{category:'bus',ids}},'bus'),[]);
}
const saved = {};
let writes = 0;
const save = ()=>writes++;
const store = planStore({saved,save});
const original = ['start','next','last'];
store.replace('bus',original);
original.pop();
assert.equal(store.ids.length,3);
assert.equal(writes,1);
assert.equal(store.move('bus','start',-1),false);
assert.equal(store.move('tourism','start',1),false);
assert.equal(store.move('bus','start',2),false);
assert.equal(writes,1);
assert.ok(store.move('bus','last',-1));
assert.deepEqual(store.ids,['start','last','next']);
store.finish('trails','start');
assert.equal(writes,2);
store.finish('bus','last');
assert.deepEqual(store.ids,['start','next']);
store.replace('tourism',[]);
assert.equal(saved.passPlan,undefined);
assert.throws(()=>store.replace('bus',['same','same']));

function pack(key) {
  const url = new URL('../public/data/regional-pass/heritage-'+key+'.json',import.meta.url);
  return readPack(JSON.parse(readFileSync(url)),key);
}

const categories = new Map([
  ['ferry',ferries.concat(decodePorts(JSON.parse(readFileSync(
    new URL('../public/data/regional-pass/port-yeosu.json',import.meta.url)
  ))))],
  ['bus',buses.concat(decodeTransit(JSON.parse(readFileSync(
    new URL('../public/data/regional-pass/transit-bus.json',import.meta.url)
  ))))],
  ['trails',walks.concat(pack('trails'))],
  ['tourism',sites.concat(pack('tourism'))],
  ['delivery',deliveries.concat(await markets('delivery'))]
]);
// Nearby Chuncheon transfers fill the shortlist before the route through
// Chungju can reach a bookmarked Pyeongchang line in the fifth slot.
{
  const list = categories.get('bus');
  const target = 'transit-extra-pyeongchang-135';
  const options = {
    startId:'bus-yangpyeong-flowers',count:5,budget:400,maxGap:60,
    favorites:new Set([target])
  };
  const plan = circuit(list,options);
  assert.equal(plan.length,5);
  assert.equal(plan.at(-1).id,target);
  assert.deepEqual(circuit(list.toReversed(),options),plan);
  const ids = plan.map(r=>r.id);
  assert.ok(resolvePlan(ids,list).total<=options.budget);
  // A new stamp still outranks a bookmarked route already travelled.
  const fresh = circuit(list,{...options,done:new Set([target])});
  assert.equal(fresh.length,5);
  assert.ok(!fresh.some(r=>r.id===target));
}

let count = 0;
for (const [category,list] of categories) {
  for (const first of list) {
    const chosen = circuit(list,{startId:first.id,count:4,budget:600,maxGap:60});
    assert.equal(chosen[0],first);
    const ids = chosen.map(r=>r.id);
    assert.equal(new Set(ids).size,ids.length);
    assert.ok(ids.length<=4);
    const details = resolvePlan(ids,list);
    assert.ok(details.complete);
    assert.ok(details.total<=600);
    assert.ok(details.rows.every(row=>row.approach<=60));
    store.replace(category,ids);
    assert.deepEqual(store.ids,ids);
    count++;
  }
}

// Completing a route after restoring the last stop also advances the saved list.
// Abandoning a route does not consume it or evict another active map destination.
const [a,b] = deliveries;
store.replace('delivery',[a.id,b.id]);
const map = {dest:{label:'manual'}};
const ctx = {saved,save,map:()=>map,english:()=>false,toXZ:(lat,lon)=>[lon*88000,lat*111000]};
function resume() {
  saved.passTrip = {category:'delivery',id:a.id,index:1};
  return connect(ctx);
}
const stopped = await resume();
stopped.stop();
assert.deepEqual(store.ids,[a.id,b.id]);
const snapshots = [];
ctx.save = ()=>snapshots.push(structuredClone(saved));
const again = await resume();
assert.equal(again.step(again.active.x,again.active.z),true);
assert.equal(snapshots.length,1);
assert.deepEqual(snapshots[0].passPlan,{category:'delivery',ids:[b.id]});
assert.ok(snapshots[0].passStamps.includes(a.id));
assert.ok(!('passTrip' in snapshots[0]));
assert.deepEqual(store.ids,[b.id]);
assert.equal(map.dest.label,'manual');
assert.equal(again.step(0,0),false);
// Completing the only planned route clears the list in the same write,
// including when the stamp has already been collected.
for (const [category,base] of [['tourism',sites],['trails',walks],['bus',buses],['ferry',ferries],['delivery',deliveries]]) {
  for (const {id,stops} of base) {
    const state = {
      passTrip:{category,id,index:stops.length-1},
      passPlan:{category,ids:[id]},
      passStamps:[id]
    };
    const commits = [];
    const trip = await connect({...ctx,saved:state,save:()=>commits.push(structuredClone(state))});
    assert.ok(trip.active,id);
    assert.ok(trip.step(trip.active.x,trip.active.z));
    assert.deepEqual(commits,[{passStamps:[id]}],id);
    trip.dispose();
  }
}
console.log('Regional plans for',count,'possible starting routes passed');

// All 48 preferred second legs strand the player. A less attractive
// transfer is the only one with an onward connection.
const stranded = Array.from({length:48}, (_,i)=>route('stranded-'+i,2,50));
const detour = [start,...stranded,next,last];
assert.deepEqual(circuit(detour,{startId:'start',maxGap:2}),[start,next,last]);
assert.deepEqual(circuit(detour.reverse(),{startId:'start',maxGap:2}),[start,next,last]);
assert.deepEqual(circuit(detour,{startId:'start',maxGap:0,count:2}),[start,stranded[0]]);

const {itinerarySearch} = await import('../public/journey/regional-pass/itinerary-search.js');
let attempts = 0;
const edges = Array.from({length:100},(_,i)=>i);
const best = itinerarySearch([1],5,2,(a,b)=>a-b,()=>edges,(state,edge)=>{
  attempts++;
  return state+edge+1;
});
assert.equal(best,5);
assert.ok(attempts<=1200+(1+2+2+2)*edges.length);
