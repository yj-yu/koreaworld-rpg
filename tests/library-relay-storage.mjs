import assert from 'node:assert/strict';
import { cityJournal } from '../public/journey/library-relay/storage.js';
import { dispatch } from '../public/journey/library-relay/dispatch.js';
import { startRun, handoff } from '../public/journey/library-relay/run.js';

const rows = [0,120,280].map(x => ({name:String(x), x, z:200}));
const route = dispatch(rows, rows[0], 'collection');
const region = '대전';
const key = 'koreaCityStamps';
const live = { stamps: ['park'], marketPassport: { visits: 2 } };
const disk = {
  raw: null,
  getItem(k) {
    assert.equal(k,key);
    return this.raw;
  },
  setItem(k, v) {
    assert.equal(k,key);
    if (this.full) throw Error('Quota');
    this.raw = v;
  }
};
const open = () => cityJournal(live, disk);
const journal = open();
assert.equal(journal.arrange(region, route.key, '0123'),false);
assert.ok(journal.save(region, route, startRun()));
assert.deepEqual(JSON.parse(disk.raw),live);
const another = open();
const latest = JSON.parse(disk.raw);
latest.stamps.push('market');
disk.raw = JSON.stringify(latest);
function finish(j, moves) {
  let state = startRun();
  for (const [at, take] of moves) {
    state = handoff(route, state, route.stops[at], at, take);
    assert.ok(j.save(region, route, state));
  }
}
finish(journal, [[0,1],[1,4],[0,2],[2,8],[0,0]]);
assert.deepEqual(JSON.parse(disk.raw).stamps,['park','market']);
assert.equal(another.discard(),false);
assert.deepEqual(live.libraryRelay,JSON.parse(disk.raw).libraryRelay);
for (const bad of ['1111', '012', '4321', 'undefined', 123, null, ['0','1','2','3']])
  assert.equal(journal.arrange(region,route.key,bad),false);
assert.equal(journal.arrange('부산',route.key,'1032'),false);
assert.ok(journal.arrange(region,route.key,'1032'));
assert.equal(open().shelf(region,route.key),'1032');
const unchanged = JSON.stringify(live);
disk.full = true;
assert.equal(journal.arrange(region,route.key,'1023'),false);
assert.equal(JSON.stringify(live),unchanged);
assert.equal(journal.shelf(region,route.key),'1032');
disk.full = false;
assert.ok(journal.save(region,route,startRun()));
finish(journal, [[0,3],[1,4],[2,8],[0,0]]);
assert.equal(open().shelf(region,route.key),'1032');
assert.equal(open().records()[0].metres,560);
const record = JSON.parse(disk.raw);
record.libraryRelay.records[0].shelf = '3000';
disk.raw = JSON.stringify(record);
assert.equal(open().shelf(region,route.key),null);
assert.equal(open().records().length,1);
for (const raw of [null, 'null', '{', '42', '[]', '{"libraryRelay":{"v":2}}']) {
  disk.raw = raw;
  assert.equal(open().save(region,route,startRun()),false);
  assert.equal(disk.raw,raw);
}

// A different tab can open before the first delivery and later write a
// whole city snapshot. Exercise the actual three city write paths with
// a completed book and a half-inked postcard on disk.
{
  const memory = new Map();
  globalThis.localStorage = {
    getItem:k=>memory.get(k) ?? null,
    setItem:(k,v)=>memory.set(k,v)
  };
  globalThis.document = {
    createElement:()=>({ style:{}, classList:{add(){},contains(){return false;}}, dataset:{}, setAttribute(){} }),
    head:{ appendChild(){} }, body:{ appendChild(){} }
  };
  const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
  const { encode } = await import('../public/journey/save-code.js');
  const { pressOrder } = await import('../public/journey/library-relay/press.js');
  const city = ()=>createCityDiscovery({toXZ:(lat,lon)=>[lon*8e4,lat*1e5], G:{}});
  const older = [city(),city(),city()];
  const courier = cityJournal(city().core.saved,localStorage);
  assert.ok(courier.save(region,route,startRun()));
  finish(courier,[[0,3],[1,4],[2,8],[0,0]]);
  const job = pressOrder(region,route.mode);
  let hint;
  while ((hint=job.hint(courier.binding(region,route.mode).log)))
    assert.ok(courier.bind(region,route.mode,hint.depth));
  assert.ok(courier.stamp(region,0,'1'+'?'.repeat(35)));
  const read = ()=>JSON.parse(localStorage.getItem(key));
  const saved = read().libraryRelay;
  const baseline = localStorage.getItem(key);
  older[0].recordRailRide(12);
  assert.equal(read().railKm.km,12);
  assert.deepEqual(read().libraryRelay,saved);
  localStorage.setItem(key,baseline);
  assert.ok(older[1].stampMarketCalendar('market/test',1));
  assert.equal(read().marketPassport['market/test'],1);
  assert.deepEqual(read().libraryRelay,saved);
  localStorage.setItem(key,baseline);
  const code = await encode({cities:{'대전':123}},{compress:false});
  assert.ok((await older[2].importCode(code,'merge')).ok);
  assert.deepEqual(read().libraryRelay,saved);
  assert.equal(read().cities[region],123);
}
console.log('City save, exhibit recovery and cross-tab checks passed');
