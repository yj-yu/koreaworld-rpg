import assert from 'node:assert/strict';
import {round,drive,receipt,value,optimize,routes,distance} from '../public/journey/fair/reuse/rounds.js';
import {blank,edition,records,restore,storageKey,trades,next,update} from '../public/journey/fair/reuse/ledger.js';

const gifts=[0,1,2];
function permutations(values) {
  if(!values.length)return [[]];
  return values.flatMap(n=>permutations(values.filter(x=>x!==n)).map(tail=>[n,...tail]));
}
// Independent exhaustive check: a three-stop permutation can return after
// either of its first two stops, or both, but can never fit in one trip.
function brute(plan) {
  let best=-Infinity;
  const orderings=permutations(gifts);
  for(const a of plan.customers)for(const b of plan.customers)for(const c of plan.customers){
    const stops=[a,b,c];
    if(new Set(stops).size<3)continue;
    const rewards=stops.map((s,i)=>value(plan,i,s.id));
    if(rewards.includes(0))continue;
    for(const seq of orderings)for(const mask of [1,2,3]){
      let time=0,points=0,at=plan.depot;
      for(const [i,k] of seq.entries()){
        const here=stops[k];
        time+=distance(plan,at,here)+1;
        points+=rewards[k]-(time>here.close?3:0);
        at=here;
        if((mask&(1<<i))||i===2){
          time+=distance(plan,at,plan.depot)+1;
          at=plan.depot;
        }
      }
      best=Math.max(best,points*5-time);
    }
  }
  return best;
}

for(const level of [1,2,3])for(const seed of [1,18,12345,0xffffffff]){
  const plan=round(seed,level,[1,2,3]);
  const best=optimize(plan);
  assert.equal(best.merit,brute(plan));
  assert.deepEqual(plan,round(seed,level,[1,2,3]));
  assert.equal(best.path.at(-1),3);
  assert.equal(receipt(plan,best.clients,best.path).score,9);
  assert.equal(optimize(plan,best.clients.slice(0,2)).merit,best.merit);
  assert.equal(drive(plan,best.clients,[3]),null);
  assert.equal(drive(plan,best.clients,[0,1,2]),null);
  assert.equal(drive(plan,best.clients,[0,3,0]),null);
  assert.equal(receipt(plan,best.clients,best.path.slice(0,-1)),null);
  assert.equal(drive(plan,[0,0,1],[]),null);
  assert.equal(routes(plan,best.clients).length,18);
  for(const c of plan.customers)for(const d of plan.customers){
    assert.equal(distance(plan,c,d),distance(plan,d,c));
  }
}
let raw=null;
const storage={
  getItem:key=>{assert.equal(key,storageKey);return raw;},
  setItem:(key,value)=>{assert.equal(key,storageKey);raw=value;},
};
const session=records(storage);
const stale=records(storage);
const key=edition({district:'A',month:5,level:1});
let row=blank();
for(let week=1;week<=3;week++){
  assert.equal(row.week,week);
  for(const name of trades){
    row=update(row,name,3);
    row=update(row,name,1);
  }
  assert.deepEqual(row.stars,[3,3,3]);
  const plan=round(week,1,row.stars),trip=optimize(plan);
  row={...row,receipts:[...row.receipts,receipt(plan,trip.clients,trip.path)]};
  session.write(key,row);
  assert.deepEqual(records(storage).read(key),row);
  assert.equal(update(row,'cloth',1),row);
  row=next(row);
}
assert.equal(row.receipts.length,3);
const snapshot=raw;
stale.write(key,blank());
assert.equal(stale.offline,true);
assert.equal(raw,snapshot);
assert.throws(()=>restore('[]x'));
assert.throws(()=>restore(JSON.stringify([[key,{...row,stars:[0,1,3]}]])));
assert.throws(()=>restore(JSON.stringify([[key,row],[key,row]])));
for(let i=0;i<120;i++)session.write(String(i),blank());
assert.equal(restore(raw).size,120);
assert.deepEqual(session.read(key),blank());
raw='corrupt';
const bad=records(storage);
bad.write(key,row);
assert.equal(raw,'corrupt');
assert.equal(bad.offline,true);
assert.equal(bad.read(key),row);
console.log('Reuse yard: optimal deliveries, three weeks, stale saves and eviction passed');
