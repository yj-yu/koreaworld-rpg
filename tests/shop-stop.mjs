// A free navigation cell beside a sign can still straddle the traffic lane.
import assert from 'node:assert/strict';
import { setImmediate as next } from 'node:timers/promises';
import { walker } from '../public/nav/nav.js';
import { beginOrder, shopApproach, shopWalk } from '../public/npc/npc-life.js';

const pos = {x:100, y:2, z:106};
let lane = 102.05, blocked = false, loaded = true, open = true;
const collider = {
  byChunk:new Map(), extra:[], _p:new Map(), roadReady:()=>loaded,
  kindAt:()=>0, inTrafficLane:(_x,z)=>z>=lane, sidewalkAt:()=>2,
  push:({z})=>blocked && Math.abs(z-100.8)<.2
};
const g = {
  st:{mode:'walk', pos, camYaw:0}, keys:new Set(), heightAt:()=>2,
  coverAt:()=>0, streamer:{collider}, life:{state:{n:{}}}
};
const shop = {x:100,z:100,front:{x:0,z:1,y:5},k:'mart',key:'test',item:['a',1000,{}]};
const visit = {h:19,n:{uuid:'test'},b:[19,20,'errand_shop']};
const will = {open:()=>open, seen:()=>{}};
const wallet = {state:{won:3000}, count:0, addWon(n){this.count++;this.state.won+=n;return true;}};
const order = () => beginOrder(g,wallet,will,shop,visit,true,()=>{});
const door = shopApproach(g,shop);
assert.deepEqual(door,{x:100,z:101.5,r:1});
assert.equal(shopApproach(g,{...shop,front:undefined}),undefined);
const approach = shopWalk(g,shop);
assert.equal(approach.goalOK(100,102),false);
assert.equal(approach.goalOK(100,101),true);
const walk = async stop => {
  const w=walker(g,{budget:1e6});
  const result=w.go(door.x,door.z,stop);
  for(let i=0;i<100 && w.on;i++){
    if(w.job.busy){await next();continue;}
    w.step(.1);
    if(g.keys.has('KeyW')){
      pos.x+=Math.sin(g.st.camYaw+Math.PI)*.14;
      pos.z+=Math.cos(g.st.camYaw+Math.PI)*.14;
    }
  }
  assert.ok(!w.on && !g.keys.has('KeyW'));
  return result;
};
assert.equal(await walk({goalR:1,r:1}),'arrived');
assert.equal(approach.settle(),false);
assert.equal(order(),null);
assert.equal(wallet.count,0);
pos.z=106;
assert.equal(await walk(approach),'arrived');
assert.ok(pos.z+.4<lane);
assert.ok(approach.settle());
const stop={...pos};
for (const bad of [{z:99},{x:102.1},{y:5}]) {
  Object.assign(pos,bad);
  assert.equal(approach.settle(),false);
  assert.equal(order(),null);
  Object.assign(pos,stop);
}
loaded=false;
assert.equal(approach.settle(),false);
loaded=true;
blocked=true;
assert.equal(approach.settle(),false);
assert.equal(shopApproach(g,shop),null);
blocked=false;
const earlier=order();
assert.ok(earlier);
open=false;
assert.ok(!earlier.present({...visit,h:19.1}),'stop waiting on the first closed frame');
assert.ok(!earlier.finish({...visit,h:19.1}));
assert.equal(wallet.count,0);
open=true;
const now=order();
assert.ok(now.finish({...visit,h:19.2}));
assert.ok(!now.finish({...visit,h:19.3}));
assert.equal(wallet.count,1);
assert.equal(wallet.state.won,2000);
lane=101;
pos.z=106;
assert.equal(await walk(approach),'failed');
assert.equal(order(),null);
assert.equal(wallet.count,1);
console.log('[PASS] Signed shop, kerb, wall and floor checks, closing time and single payment.');
