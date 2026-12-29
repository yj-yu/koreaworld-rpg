import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync,readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { generate } from '../scripts/journey/rural-bake.mjs';
import { ruralLinks } from '../scripts/journey/rural-links.mjs';
import { ruralLabel } from '../scripts/journey/registered-ri.mjs';
import { boundaryTowns } from '../scripts/lib/country/town-boundaries.mjs';
import { dayOf,departures } from '../public/traffic-ext/bus-net.js';
import { regions,urls } from '../public/app-ext/regional/district/rural-index.js';
import { validate,journeys,localities } from '../public/app-ext/regional/district/rural-service.js';

test('Registered ri stops require an exact locality and the complete stop label',()=>{
  const town = '전남|고흥군|과역면';
  assert.equal(ruralLabel('노일리',town),'노일리');
  assert.equal(ruralLabel('노일리','전남|고흥군|고흥읍'),undefined);
  assert.equal(ruralLabel('노일리','전북|고흥군|과역면'),undefined);
  assert.equal(ruralLabel('노일리',null),undefined);
  for (const label of ['노일리입구','노일리(가상)','노일리정류장','노 일리','노일리 ']) {
    assert.equal(ruralLabel(label,town),undefined);
  }
  assert.equal(ruralLabel('장수마을',town),'장수마을');
});

test('Replay every market and interchange ride against the playable bus network',()=>{
  const rides = ruralLinks();
  const town = boundaryTowns();
  for (const {route,days,start,end,next,back,site,terminal,count} of rides) {
    assert.equal(route.est&1,0);
    const i = start.stop.i, j = end.stop.i;
    assert.equal(route.stops[i],start.stop);
    assert.equal(route.stops[j],end.stop);
    assert.equal(route.stops[i+1],next);
    assert.ok(i<j && !(i<route.turn && route.turn<j));
    assert.equal(j-i,count);
    const rural = back?start.stop:end.stop;
    const city = back?end.stop:start.stop;
    assert.equal(ruralLabel(rural.name,site.local),site.name);
    assert.equal(town(rural.x,rural.z),site.local);
    assert.ok(Math.round(Math.hypot(city.x-terminal.x,city.z-terminal.z))<=220);
    const active = [1,6,0].reduce((mask,d,k)=>mask|(departures(dayOf(route,d)).length?1<<k:0),0);
    assert.equal(days,active);
  }
  const {files,source} = generate(rides);
  const data = new URL('../public/data/rural-rides/',import.meta.url);
  const index = new URL('../public/app-ext/regional/district/rural-index.js',import.meta.url);
  assert.equal(readFileSync(index,'utf8'),source);
  assert.deepEqual(readdirSync(data).sort(),[...files.keys()].sort());
  for (const [key,text] of files) {
    const bytes = readFileSync(new URL(key,data));
    assert.equal(bytes.toString(),text);
    assert.ok(bytes.length<=32000 && gzipSync(bytes).length<=11000);
  }
});

test('Each two-way choice has its own return for that stop label, day and target',()=>{
  const used = new Set(), districts = new Set();
  let total=0, outside=0, county=0, both=0, documented=0;
  for (const [area,towns] of regions) {
    assert.ok(!area.startsWith('서울'));
    const seen = new Set();
    for (const [town,id] of towns) {
      assert.match(town,/[읍면]$/);
      assert.ok(!seen.has(town));
      seen.add(town);
      used.add(id);
      const pack = validate(JSON.parse(readFileSync(urls[id])),area,town);
      const [,first,n] = pack.towns.find(t=>t[0]===town);
      total+=n;
      if (!area.startsWith('경기')) outside+=n;
      if (area.endsWith('군')) { county+=n; districts.add(area); }
      for (const day of [1,2,4]) for (const strict of [false,true]) {
        const state = {pack,town,day,strict,pairs:true,kind:null};
        const listed = localities(state).map(item=>item.id);
        for (let index=first;index<first+n;index++) {
          const [,start,count] = pack.names[index];
          const active = pack.legs.slice(start,start+count).filter(([, ,l])=>
            (pack.lines[l][1]&day) && !(strict && pack.lines[l][2]));
          const expected = active.filter(([h,out])=>active.some(([other,b])=>other===h && b!==out));
          const choices = journeys({...state,index});
          assert.deepEqual(new Set(choices.map(v=>v.leg)),new Set(expected));
          assert.equal(listed.includes(index),expected.length>0);
          if (day===1 && !strict && choices.length) both++;
          if (day===1 && strict && pack.legs.slice(start,start+count).some(v=>!pack.lines[v[2]][2])) documented++;
        }
      }
    }
  }
  assert.equal(used.size,urls.length);
  assert.ok(total>=2400 && outside>=1190 && districts.size>=12 && county>=570);
  assert.ok(both>=1600 && documented>=800);
  console.log({total,outside,county,both,documented});
});
