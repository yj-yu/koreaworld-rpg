// Compare all opted-in services against the independent national archive,
// the 8 km tile copies and the phone planner at the actual origin platform.
import assert from 'node:assert/strict';
import { readFileSync,readdirSync } from 'node:fs';
import { dailyLookup } from '../scripts/bus/apply-daily.mjs';
import { minutes } from '../scripts/bus/lib.mjs';
import { cities } from '../tools/regional-transit/cities.mjs';
import { EST } from '../public/traffic-ext/bus-net.js';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';
import { calendar,withCalendar } from '../public/phone/transit/calendar.js';

const json = path=>JSON.parse(readFileSync(path,'utf8'));
const lookup = dailyLookup();
const days = ['2026-05-04','2026-05-09','2026-05-10','2026-05-05'].map(d=>calendar(d,null));
assert.deepEqual(days.map(d=>d.today),[1,6,0,0]);
const expected = (source,day)=>(day===0?source.sun:day===6?source.sat:source.wd) ?? source.daily;
const packed = ([first,last,count])=>[minutes(first),minutes(last),count];

const regions = new Map();
const identifiers = new Set();
let places = 0, counties = 0, boards = 0;
for (const [region,city] of cities) {
  const input = json('data/bus/routes/'+region+'/'+city+'.json');
  const chosen = input.routes.filter(r=>r.dailyId);
  if (!chosen.length) continue;
  places++;
  if (input.city.endsWith('군')) counties++;
  const selected = lookup(input);
  assert.equal(selected.size,chosen.length);
  if (!regions.has(region)) regions.set(region,new Map());
  const tileRoutes = regions.get(region);
  for (const line of chosen) {
    const source = selected.get(line.id);
    assert.equal(line.dailyId,source.id);
    assert.ok(!identifiers.has(source.id),source.id);
    identifiers.add(source.id);
    assert.deepEqual(line.est,['stops']);
    tileRoutes.set(city+':'+line.id,source);
  }
  const raw = json('public/data/regional-transit/kr-'+region+'-'+city+'.json');
  assert.ok(raw.sources.some(s=>s.url.includes('15150451')));
  const indices = new Map(raw.routes.map((r,i)=>[r.id,i]));
  for (const date of days) {
    const pack = withCalendar(raw,date);
    const planner = createPlanner(pack);
    for (const line of chosen) {
      const i = indices.get(city+'-'+line.id);
      const route = pack.routes[i];
      assert.equal(route.orderEstimated,true);
      const [first,last,count] = packed(expected(selected.get(line.id),date.today));
      assert.equal(route.departures.length,count);
      assert.equal(route.departures[0],first);
      assert.equal(route.departures.at(-1),last);
      assert.equal(route.departuresEstimated,count>2);
      for (const minute of new Set([first,last])) {
        const entry = planner.board(route.stops[0],minute).find(b=>b.route===i && b.index===0);
        assert.equal(entry?.depart,minute,route.id);
        assert.equal(entry.estimated,false);
        boards++;
      }
    }
  }
}

for (const [region,routes] of regions) {
  const seen = new Set();
  const dir = 'public/bus/'+region;
  for (const file of readdirSync(dir).filter(f=>f.startsWith('t_'))) {
    for (const r of json(dir+'/'+file).r) {
      const source = routes.get(r[0]);
      if (!source) continue;
      seen.add(r[0]);
      assert.equal(r[6],EST.stops);
      assert.deepEqual(r[7],packed(expected(source,1)));
      assert.deepEqual(r[8] || r[7],packed(expected(source,6)));
      assert.deepEqual(r[9] || r[8] || r[7],packed(expected(source,0)));
    }
  }
  assert.equal(seen.size,routes.size,region);
}

assert.ok(places>=26 && counties>=21 && identifiers.size>=541);
console.log('Verified daily schedules',identifiers.size,'districts',places,'counties',counties,'board checks',boards);
