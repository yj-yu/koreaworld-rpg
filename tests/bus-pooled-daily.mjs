import { packedDays } from '../scripts/bus/packed-days.mjs';
import { departures,dayOf } from '../public/traffic-ext/bus-net.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nationalStops, officialRoutes, minutes } from '../scripts/bus/lib.mjs';
import { counties, completeRuns, pooledLookup } from '../scripts/bus/pooled-daily.mjs';
import { dailyLookup } from '../scripts/bus/apply-daily.mjs';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';
import { calendar, withCalendar } from '../public/phone/transit/calendar.js';

const json = path=>JSON.parse(readFileSync(path,'utf8'));
const sources = officialRoutes(), stops = nationalStops();
const lookup = pooledLookup(sources,stops), single = dailyLookup(sources,stops);
const byId = new Map(sources.map(r=>[r.id,r]));
const days = ['2026-05-04','2026-05-09','2026-05-10','2026-05-05'].map(day=>calendar(day,null));
assert.deepEqual(days.map(d=>d.today),[1,6,0,0]);
const ids = new Set();
let total = 0, trips = 0, boards = 0;
for (const slug of counties) {
  const input = json('data/bus/routes/jeolla/'+slug+'.json');
  const found = lookup(slug,input), singles = single(input);
  const chosen = input.routes.filter(r=>r.pooledIds);
  assert.equal(chosen.length,found.size);
  if (!chosen.length) continue;
  const phone = json('public/data/regional-transit/kr-jeolla-'+slug+'.json');
  for (const line of chosen) {
    assert.deepEqual(line,found.get(line.id));
    assert.equal(singles.has(line.id),false);
    const expected = [];
    for (const id of line.pooledIds) {
      assert(!ids.has(id));
      ids.add(id);
      const r = byId.get(id);
      assert.equal(r.no,line.no);
      assert.equal(r.fromId,input.stops[line.stops[0]][0]);
      assert.equal(r.toId,input.stops[line.stops.at(-1)][0]);
      assert(!r.sat && !r.sun && !r.wd);
      assert([1,2].includes(r.daily[2]));
      expected.push(...r.daily.slice(0,r.daily[2]));
    }
    assert.deepEqual(line.wd,expected.sort());
    assert.deepEqual(line.est,['stops']);
    const [wd,sat,sun] = packedDays(line,'jeolla');
    for (const day of days) assert.deepEqual(departures(dayOf({wd,sat,sun},day.today)),expected.map(minutes));
    total++;
    trips+=line.wd.length;
  }
  for (const day of days) {
    const pack = withCalendar(phone,day), planner = createPlanner(pack);
    for (const line of chosen) {
      const i = pack.routes.findIndex(r=>r.id===slug+'-'+line.id);
      const route = pack.routes[i];
      assert.deepEqual(route.departures,line.wd.map(minutes));
      assert.equal(route.orderEstimated,true);
      for (const m of route.departures) {
        const board = planner.board(route.stops[0],m).find(b=>b.route===i && b.index===0);
        assert.equal(board?.depart,m,line.id);
        assert.equal(board.estimated,false);
        boards++;
      }
      const last = route.departures.at(-1);
      for (const minute of [last+1,1439])
        assert(!planner.board(route.stops[0],minute).some(b=>b.route===i && b.index===0 && b.depart!=null && b.depart<1440));
    }
  }
}
assert.deepEqual([total,ids.size,trips,boards],[36,96,116,464]);
const buan = json('data/bus/routes/jeolla/buan.json');
const ferry = buan.routes.find(r=>r.id==='bu319000044');
assert.deepEqual(ferry.wd,['07:30','11:00']);
assert(!buan.routes.find(r=>r.id==='bu319000036').pooledIds);
const records = ferry.pooledIds.map(id=>byId.get(id));
for (const change of [{daily:null},{daily:['06:00','10:00',3]},{sun:['06:00','06:00',1]},
  {daily:['23:30','01:00',2]},{daily:['07:30','07:30',1]}])
  assert.equal(completeRuns([records[0],{...records[1],...change}]),undefined);
for (const change of [{turn:1},{no:'214-1'},{stops:[...ferry.stops].reverse()},{pooledIds:ferry.pooledIds.slice(1)}])
  assert.throws(()=>lookup('buan',{...buan,routes:[{...ferry,...change}]}),/Recheck pooled/);
console.log({total,sources:ids.size,trips,boards});
