import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setGameDay } from '../public/lib/game-day.js';
import { isOpenAt } from '../public/lib/shop-hours.js';
import { createLifeGoals, shopId } from '../public/npc/life-goal.js';
import { createWill } from '../public/npc/will.js';
import { beginOrder } from '../public/npc/npc-life.js';

const load = name => JSON.parse(readFileSync(new URL('../public/'+name,import.meta.url)));
const ci = load('data/city-interact.json'), raw = load('chunks/s_2_-1.json');
ci.re = ci.shop.map(([k,re,icon]) => [k,re && new RegExp(re,'i'),icon]);
// First-floor doors from planChunkSigns, chunk 2,-1. The weekly keys use
// the wall positions, which need not coincide with the raw shop pins.
const signInfo = [
  [1114.5406,-386.86465,34.44675,'빽다방',0,.11354488,.99353287,1],
  [1076.45001,-392.29999,36.6625,'브루다커피종로',0,.17428352,.98469551,1]
];
for (const r of signInfo) assert.ok(raw.some(q=>q[4]===r[3]));
const [a,b] = signInfo, mesh = { userData:{signInfo} };
const pos = { x:a[0], z:a[1]+1, y:a[2]-3 };
const g = { st:{ mode:'walk', pos }, life:{state:{n:{}}}, streamer:{
  root:{children:[{children:[mesh]}]}, signState:()=>2, shopsAt:()=>[],
  collider:{ kindAt:()=>2,push:()=>false }
} };
const wallet = { state:{won:70000}, charges:0, addWon(v) {
  this.charges++; this.state.won+=v; return true;
} };
const n = { uuid:'same-visitor', age:31 }, goal = createLifeGoals(g,ci), memory = {};
const track = () => goal.track(memory,'cafe_break',a[0],a[1],12,pos.x,pos.z);
const visit = s => ({ n, b:[11,15,'cafe_break'], h:12, tx:s.x, tz:s.z, an:{
  label:s.name, shop:s.k, sx:s.sx, sz:s.sz, front:{x:s.nx,z:s.nz,y:s.sy}
} });
const arrive = s => Object.assign(pos,{x:s.x,z:s.z,y:s.sy-3});
const now = Date.now, prev = globalThis.__game;
try {
  Date.now = ()=>Date.UTC(2026,5,12,3);
  globalThis.__game = g;
  setGameDay('2026-06-13',true);
  const will = await createWill({g,n,ci,secondsPerHour:90});
  const choose = s => will.choose(visit(s),{p:pos,won:wallet.state.won,need:{}})?.do.shop;
  const order = (s,shop) => beginOrder(g,wallet,will,shop,visit(s),true,()=>{});
  const first = track(), one = choose(first);
  assert.equal(first.name,a[3]); assert.equal(one.name,first.name);
  arrive(first);
  const pending = order(first,one);
  assert.ok(pending && !wallet.charges);
  assert.ok(pending.present(visit(first)));

  // Only the game date changes. Neither real time nor the hour or actor changes.
  setGameDay('2026-06-14',true);
  assert.ok(!isOpenAt(first.k,12,ci,undefined,shopId(first)));
  assert.ok(!pending.present(visit(first)),'same hour and appointment on another day');
  assert.ok(!pending.finish(visit(first)) && !wallet.charges,'no payment after closure');
  const next = track();
  assert.equal(next.name,b[3],'replace a held goal when its weekly day off begins');
  const two = choose(next);
  assert.equal(two.name,next.name);
  assert.ok(!order(next,two),'the previous door is too far from the new shop');
  arrive(next);
  const receipt = order(next,two);
  assert.ok(receipt && !wallet.charges);
  assert.ok(receipt.finish({...visit(next),h:12.5}));
  assert.ok(!receipt.finish({...visit(next),h:12.6}));
  assert.equal(wallet.state.won,70000-two.item[1]);
  assert.equal(wallet.charges,1);
  assert.ok(!choose(next),'no immediate repeat at the same door');

  setGameDay('2026-06-15',true);
  assert.equal(track().name,next.name,'the current goal stays put if still open');
  assert.equal(choose(next)?.name,next.name,'yesterday is outside the repeat window');
  assert.equal(wallet.charges,1,'choosing a route cannot charge the wallet');
  arrive(first);
  assert.ok(isOpenAt(first.k,12,ci,undefined,shopId(first)));
  assert.ok(!pending.present(visit(first)),'an open door on a later day has no old wait');
  assert.ok(!pending.finish({...visit(first),h:12.5}),'the old order cannot revive when the shop reopens');
  assert.equal(wallet.charges,1);
} finally {
  Date.now = now;
  setGameDay(null,true);
  globalThis.__game = prev;
}
console.log('[PASS] One visitor through a change of day, two signed cafes, one payment');
