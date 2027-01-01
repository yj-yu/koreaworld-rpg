import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { canApproach, createFolk, customerShare, folkOf } from '../public/fivedays/folk.js';
import { unpackPitches } from '../public/fivedays/format.js';
import { dayOf, isGreat } from '../public/fivedays/calendar.js';
import { stateOf, tradersOf } from '../public/fivedays/plan.js';
import { createPeople } from '../public/visit/west/kit/people.js';

const open = {phase: 'open', goods: 2};
const pitch = { x: 10, z: 10, yaw: Math.PI / 2 };
const base = { no: 42, pitches: [pitch], now: {number: 20000, hour: 11}, great: false };
const trader = { no: 0, kind: 'greens', seed: 41 };
assert(folkOf(base, trader, open)[0].seat);
for (const phase of ['unload','frame','pack']) {
  const [seller, customer] = folkOf(base, trader, {phase, goods: 0});
  assert.equal(seller.task, 'prep');
  assert.equal(customer, undefined);
}
assert.equal(folkOf(base, {...trader, kind:'clothes'}, open)[0].task, undefined);
assert.equal(folkOf(base, {...trader, kind:'soup'}, open)[0].task, 'prep');
assert(customerShare('soup', 12, false) > customerShare('clothes', 12, false));
assert(customerShare('clothes', 10, true) > customerShare('clothes', 10, false));
assert(customerShare('clothes', 10, false) > customerShare('clothes', 15, false));

let shopperSeed;
for (let seed = 0; seed < 1000; seed++) {
  const t = {...trader, seed};
  const buyer = folkOf(base, t, open)[1];
  const later = folkOf({...base, now: {number: 20000, hour: 12}}, t, open)[1];
  const tomorrow = folkOf({...base, now: {number: 20001, hour: 11}}, t, open)[1];
  if (buyer && later && tomorrow) {
    assert.deepEqual(buyer, folkOf(base, t, open)[1], 'same turn reproduces the shopper');
    assert.notEqual(buyer.id, tomorrow.id);
    assert.notEqual(buyer.id, later.id);
    assert(Math.abs(buyer.x - pitch.x - 1.15) < 1e-9);
    assert(Math.abs(buyer.entry.x - pitch.x - 1.65) < 1e-9);
    shopperSeed = seed;
    break;
  }
}
assert.notEqual(shopperSeed, undefined);

const blockedBuyer=folkOf(base,{...trader,seed:shopperSeed},open)[1];
const beside={x:blockedBuyer.entry.x,z:blockedBuyer.entry.z,yaw:0};
const fixture={...base,traders:[{...trader,seed:shopperSeed}],states:[open],lorries:[]};
assert(canApproach(fixture,blockedBuyer));
assert(!canApproach({...fixture,lorries:[beside]},blockedBuyer));
assert(!canApproach({...fixture,pitches:[pitch,beside],
  traders:[...fixture.traders,{...trader,no:1}],states:[open,open]},blockedBuyer));

function peopleFixture(){
  const list=[], acts=[], walks=[];
  let adds=0, removes=0;
  return { list, acts, walks, get adds(){return adds}, get removes(){return removes},
    add(w){adds++; const q={...w}; list.push(q); assert(list.length<=14); return q},
    remove(q){removes++;const i=list.indexOf(q);assert(i>=0);list.splice(i,1)},
    act(q, name){assert(list.includes(q));acts.push([q.id,name])},
    walk(q, path, then){assert(list.includes(q));walks.push({q,path});q.way=path;q.then=then}
  };
}
const people = peopleFixture();
const folk = createFolk(people);
const m = {...base, version: 0, traders:[{...trader,seed:shopperSeed}],states:[open]};
folk.gather(m, 20,20);
assert.equal(people.list.length,2);
assert.equal(people.walks.length,0,'initial shoppers are already browsing');
const first = folk.trader(m,0);
const firstBuyer = people.list[1];
const adds = people.adds;
folk.gather(m,20,20);
assert.equal(people.adds,adds);
m.now = {number: 20000, hour: 12};
m.version++;
folk.gather(m,20,20);
assert.equal(folk.trader(m,0),first);
assert(!people.list.includes(firstBuyer));
assert.equal(people.walks.length,1,'replacement shopper approaches an already visible seller');
const arrival=people.walks[0];
assert.equal(arrival.path.length,1);
assert(arrival.q.x - arrival.path[0][0] > .49);
arrival.q.way=null;
arrival.q.then(arrival.q);
assert.equal(arrival.q.yaw,pitch.yaw+Math.PI);
m.states=[{phase:'pack',goods:0}];m.version++;
folk.gather(m,20,20);
assert.equal(people.list.length,1);
assert.equal(people.list[0].task,'prep');
assert.notEqual(folk.trader(m,0),first,'seller returns to working stance');
folk.gather(null,20,20);
assert.equal(people.list.length,0);

// The real catalogue and packed game layout, with the existing market
// date, regional goods and trader schedule rules. These are in-game
// estimates, not a footfall survey of the individual towns.
const {markets}=JSON.parse(readFileSync(new URL('../public/data/country/fivedays.json', import.meta.url)));
const {pitches}=JSON.parse(readFileSync(new URL('../public/data/country/fivedays-pitches.json', import.meta.url)));
let samples=0, marketCount=0, candidateWalks=0, clearWalks=0;
for(const [no,row] of markets.entries()){
  const [name,place,days,x,z]=row;
  const [sido,county,town]=place.split('|');
  const m={name,no,sido,county,town,x,z,days,version:0,
    pitches:unpackPitches(x,z,pitches[no][0]),
    lorries:unpackPitches(x,z,pitches[no][1])};
  const guests=peopleFixture(), crowd=createFolk(guests);
  let visits=0;
  for(const month of [2,5,9]){
    const date=days[0]||10;
    m.now=dayOf(Date.UTC(2027,month-1,date,1));
    m.traders=tradersOf(m,m.pitches.length,m.now,'clear');
    m.great=isGreat(m.now);
    if(!m.traders.length)continue;
    for(const hour of [8,10,11,12,13,15,16]){
      m.now=dayOf(Date.UTC(2027,month-1,date,hour-9));m.version++;
      m.states=m.traders.map(t=>stateOf(t,hour));
      const active=m.traders.find((t,i)=>m.states[i]);
      if(!active)continue;
      const p=m.pitches[active.no];
      crowd.gather(m,p.x,p.z);
      assert(guests.list.length<=14);
      assert(guests.list.some(q=>!q.seller));
      assert(new Set(guests.list.map(q=>q.id)).size===guests.list.length);
      for(const [i,t] of m.traders.entries()){
        if(m.states[i]?.phase!=='open')continue;
        const w=folkOf(m,t,m.states[i])[1];
        if(w){candidateWalks++; if(canApproach(m,w))clearWalks++}
      }
      samples++;visits++;
    }
  }
  if(visits)marketCount++;
  crowd.gather(null,x,z);
  assert.equal(guests.list.length,0);
}
assert.equal(marketCount,290);
assert(samples>=5000);
assert(clearWalks>0&&clearWalks<candidateWalks,'some aisles allow a short approach and some do not');
console.log(`Five-day market crowd: ${marketCount} markets, ${samples} real-layout scenes, safe approaches ${clearWalks}/${candidateWalks}`);

// Use the actual shared crowd adapter, with only its ground and collider
// supplied by a small game fixture. Exercise arrival, animation and cleanup.
const collider = {};
const game = {st:{pos:{x:20,z:20}},streamer:{collider}};
const actual = createPeople({ L: s=>s, G:()=>game, ground:()=>0 });
const actualFolk = createFolk(actual);
const model = {...base, version:0,traders:[{...trader,seed:shopperSeed}], states:[open]};
actualFolk.gather(model,20,20);
actual.step(.5);
assert.equal(collider.outdoorVisitors, actual.list);
model.now={number:20000,hour:12};model.version++;
actualFolk.gather(model,20,20);
let guest=actual.list.find(q=>q.seller);
assert.equal(guest.mode,'walk');
for(let i=0;i<20;i++) actual.step(.05);
assert.equal(guest.mode,'stand');
assert.equal(guest.way,null);
assert.equal(guest.yaw,pitch.yaw+Math.PI);
assert(['look','nod'].includes(guest.gest));
actualFolk.gather(null,20,20);
actual.step(.6);
assert.equal(collider.outdoorVisitors,undefined);
actual.dispose();
console.log('Five-day market crowd adapter: arrival and disposal passed');
