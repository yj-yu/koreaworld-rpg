import assert from 'node:assert/strict';
import {
  bookmarks, distance, fromPlayer, legs
} from '../public/journey/regional-pass/planner.js';
import { createPlanner, isMarketDay } from '../public/journey/regional-pass/browse.js';
import { routes as markets,marketDate } from '../public/journey/regional-pass/delivery.js';
import { routes as trails } from '../public/journey/regional-pass/trails.js';
import { requests,restore,supportsMore,extend } from '../public/journey/regional-pass/catalog.js';
import { createPass } from '../public/journey/regional-pass/progress.js';

const [tea,garlic] = markets;
const [first,last] = tea.stops;
const toXZ = (lat,lon) => [lon*88000,-lat*111000];
const [x,z] = toXZ(first[2],first[3]);

assert.equal(fromPlayer(first,undefined,toXZ),null);
assert.equal(fromPlayer(first,{x,z:NaN},toXZ),null);
assert.equal(fromPlayer(first,{x,z},toXZ),0);
assert.equal(fromPlayer(first,{x:x+300,z:z-400},toXZ),.5);
assert.equal(fromPlayer(first,{x,z},()=>[0,Infinity]),null);
assert.equal(distance(first,first),0);
assert.equal(distance(first,last),distance(last,first));
assert.ok(distance(first,last)>25 && distance(first,last)<28);
assert.deepEqual(legs(tea),[0,distance(first,last)]);
for (const r of trails) {
  const segment = legs(r);
  assert.equal(segment.length,r.stops.length);
  assert.equal(segment[0],0);
  assert.ok(segment.slice(1).every(km=>Number.isFinite(km) && km>0));
}

// Korean midnight, month end, leap year, and the two consecutive 1/6 days.
for (let year=2026;year<=2028;year++) {
  for (let t=Date.UTC(year,0,1); t<Date.UTC(year+1,0,1); t+=86400000) {
    for (const dt of [-32400001,-32400000]) {
      const now = t+dt;
      const local = new Date(now+32400000).toISOString().slice(0,10);
      const days = [1,2,3,4,5].filter(day=>isMarketDay(day,now));
      assert.equal(days.length,1);
      assert.equal(marketDate(days[0],now),local);
    }
  }
}
assert.equal(isMarketDay(undefined,Date.now()),false);

const saved = {passFavorites:[null,tea.id,tea.id,{},'../bad','',23]};
let writes = 0;
const save = ()=>writes++;
const book = bookmarks({saved,save});
assert.deepEqual([...book.favorites],[tea.id]);
assert.equal(writes,0);
assert.ok(book.toggle(garlic.id));
assert.deepEqual(saved.passFavorites,[tea.id,garlic.id]);
assert.ok(book.toggle(tea.id));
assert.deepEqual(saved.passFavorites,[garlic.id]);
assert.equal(writes,2);

const done = new Set([tea.id]);
const now = Date.parse('2026-12-01T15:00Z');
const routes = [...markets,...trails];
const context = {position:{x,z},toXZ,now,done,favorites:book.favorites};
// A first search inside an empty collection must not index every route.
{
  let reads = 0;
  const route = {...tea,get name(){ reads++; return '지역여행'; }};
  const favorites = new Set(), done = new Set();
  const planner = createPlanner([route],{...context,favorites,done});
  const query = '지역ㅇㅎ';
  for (const filter of ['saved','stamped']) {
    assert.equal(planner.select({query,filter}).count,0);
  }
  assert.equal(reads,0);
  favorites.add(route.id);
  assert.equal(planner.select({query,filter:'saved'}).count,1);
  assert.equal(planner.select({query}).count,1);
  favorites.clear();
  done.add(route.id);
  assert.equal(planner.select({query,filter:'saved'}).count,0);
  assert.equal(planner.select({query,filter:'stamped',order:'nearest'}).count,1);
  assert.equal(reads,1);
}
// Return from a detail view on the next market day without reopening the sheet.
{
  const clock = Date.now;
  let instant = Date.parse('2026-12-01T14:59:59.999Z');
  const live = createPlanner(markets,{...context,now:undefined});
  const ordered = {order:'nearest'};
  try {
    Date.now = () => instant;
    const before = live.select(ordered);
    assert.equal(before.items[0].route.id,tea.id);
    assert.equal(before.items[0].today,false);
    instant++;
    assert.equal(live.select(ordered).items[0].today,true);
    assert.equal(before.items[0].today,false);
    assert.equal(live.select({...ordered,filter:'today'}).items[0].route.id,tea.id);
    assert.equal(live.select({...ordered,filter:'todo'}).items.some(r=>r.route===tea),false);
    done.delete(tea.id);
    assert.equal(live.select({...ordered,filter:'todo'}).items[0].route.id,tea.id);
  } finally {
    done.add(tea.id);
    Date.now = clock;
  }
}

const planner = createPlanner(routes,context);
assert.equal(planner.near,true);
assert.equal(createPlanner(routes,{...context,position:null}).near,false);
assert.equal(planner.select({order:'nearest'}).items[0].route,tea);
const ids = state => planner.select(state).items.map(row=>row.route.id);
assert.deepEqual(ids({filter:'stamped'}),[tea.id]);
assert.deepEqual(ids({filter:'saved'}),[garlic.id]);
assert.equal(planner.select({filter:'todo'}).count,routes.length-1);
assert.deepEqual(ids({query:'Boseong  벌교'}),[tea.id]);
assert.deepEqual(ids({query:'BO-seong'}),[tea.id]);
assert.deepEqual(ids({query:'보성'.normalize('NFD')+' ㄴㅊㄱ'}),[tea.id]);
assert.deepEqual(ids({query:'ㄴㅎ  garlic'}),[garlic.id]);
// A mobile IME can leave any syllable as its initial while typing.
for (const query of ['보성ㄴㅊ', 'ㅂ성녹ㅊ', '녹ㅊ골ㅂ성', '벌교ㅈㅌㅅ장', 'ㅂ성 Boseong']) {
  assert.deepEqual(ids({query}), [tea.id], query);
}
assert.deepEqual(ids({query:'ㄴ해마ㄴ',filter:'saved'}), [garlic.id]);
assert.deepEqual(ids({query:'보성ㄴㅊ',filter:'todo'}), []);
for (const query of ['ㅂ[', '보성ㄴ+','ㅂ(성)', 'ㅂ.*성', 'ㅂ|남해', 'ㅂ\\']) {
  assert.deepEqual(ids({query}), [], query);
}
assert.deepEqual(ids({query:'missing area'}),[]);
assert.deepEqual(ids({query:'보성',filter:'todo'}),[]);
assert.ok(ids({filter:'today'}).includes(tea.id));
assert.ok(!ids({filter:'today'}).includes(garlic.id));
assert.ok(book.toggle(garlic.id));
assert.equal(planner.select({filter:'saved'}).count,0);
assert.deepEqual(ids({filter:'__proto__',order:'constructor'}),ids({}));

for (const order of ['nearest','shortest','default']) {
  const all = [];
  for (let i=0;i<planner.select({order}).pages;i++) {
    const page = planner.select({order,page:i});
    assert.equal(page.index,i);
    assert.ok(page.items.length>0 && page.items.length<=6);
    all.push(...page.items);
  }
  assert.equal(all.length,routes.length);
  assert.deepEqual(new Set(all.map(row=>row.route)),new Set(routes));
  if (order==='default') assert.deepEqual(all.map(row=>row.route),routes);
  else {
    const metric = order==='nearest'?'start':'km';
    for (let i=1;i<all.length;i++) assert.ok(all[i-1][metric]<=all[i][metric]);
  }
}
assert.equal(planner.select({page:200,query:'Boseong'}).index,0);
assert.equal(planner.select({page:-10}).index,0);
assert.equal(planner.select({page:200}).index,planner.select({}).pages-1);
assert.equal(planner.select({query:'nowhere'}).pages,0);

for (let i=0;i<100;i++) assert.ok(book.toggle('visit-'+i));
assert.equal(book.toggle('another'),false);
assert.ok(book.toggle('visit-20'));
assert.ok(book.toggle('another'));
assert.equal(bookmarks({saved,save}).favorites.size,100);

assert.equal(supportsMore('bus'),true);
assert.equal(supportsMore('tourism'),true);
assert.deepEqual(await extend('unknown'),[]);
assert.deepEqual(await extend('delivery',undefined,'heritage-trails-1'),[]);
const loads = requests();
const firstRequest = loads.begin();
assert.equal(firstRequest.aborted,false);
const second = loads.begin();
assert.equal(firstRequest.aborted,true);
await assert.rejects(extend('trails',firstRequest),{name:'AbortError'});
loads.cancel();
assert.equal(second.aborted,true);
loads.cancel();

const sections = new Map([['delivery',['','',()=>({routes:markets})]]]);
const pass = createPass({saved,save,map:()=>null,toXZ,english:()=>true});
const route = {...tea,id:'cargo-extra-test'};
const trip = {category:'delivery',id:route.id,index:1};
saved.passTrip = trip;
const before = writes;
const offline = async()=>{throw Error('offline');};
assert.equal(await restore(pass,trip,sections,offline),false);
assert.equal(writes,before);
assert.equal(saved.passTrip,trip);
assert.equal(pass.active,null);
const retry = async(category,signal,id)=>{
  assert.equal(id,trip.id);
  assert.equal(category,'delivery');
  return [route];
};
assert.equal(await restore(pass,trip,sections,retry),true);
assert.equal(pass.active.index,1);
assert.equal(pass.active.stop,last);
assert.equal(writes,before);
assert.equal(await restore(pass,trip,sections,async()=>[]),true);
assert.equal(pass.active,null);
assert.equal(saved.passTrip,undefined);
assert.equal(writes,before+1);
console.log('Regional search, market days, bookmarks, paging, cancellation and offline recovery passed');
