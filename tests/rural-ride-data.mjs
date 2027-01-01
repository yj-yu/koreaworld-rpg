import { stationReview } from '../scripts/journey/rural-branch-review.mjs';
import { stationTargets,stationChoices } from '../scripts/journey/rural-stations.mjs';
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
  const {places} = JSON.parse(readFileSync(new URL('../public/korea/rail-links/direct.json',import.meta.url)));
  const review = stationReview(places);
  const rides = ruralLinks(review.collect), branches = review.finish();
  assert.equal(branches.length,40);
  for (const a of branches) {
    assert.equal(a.route.est,0);
    assert.equal(a.days,7);
    const matches = branches.filter(b=>a.route===b.route && a.terminal===b.terminal &&
      a.site.local===b.site.local && a.site.name===b.site.name && a.back!==b.back);
    assert.equal(matches.length,1);
    if (!a.back) {
      const b = matches[0];
      assert.ok(a.end.stop.i<b.start.stop.i);
      assert.ok(a.start.stop.d<a.end.stop.d && b.start.stop.d<b.end.stop.d);
      assert.equal(a.start.stop.name,a.terminal.name);
      assert.equal(b.end.stop.name,a.terminal.name);
      assert.notDeepEqual([a.start.stop.x,a.start.stop.z],[b.end.stop.x,b.end.stop.z]);
    }
  }
  const town = boundaryTowns();
  for (const {route,days,start,end,next,back,site,terminal,count} of rides.concat(branches)) {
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
  const {files,source} = generate(rides,branches);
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


test('Rural station choices require a reviewed bay and an actual service in that direction',()=>{
  const rail = JSON.parse(readFileSync(new URL('../public/korea/rail-links/direct.json',import.meta.url)));
  const stations = stationTargets(rail.places);
  const place = rail.places.find(row=>row[0]==='강촌역');
  assert.throws(()=>stationTargets([...rail.places,place]),/Review rural station/);
  assert.throws(()=>stationTargets(rail.places.map(p=>p===place?[p[0],p[1]+1,p[2]]:p)),/Review rural station/);
  const sample = {
    targets:[['강촌시외버스정류장',58000,-26600,0,'강원 춘천시']],
    stops:[['마을',59000,-25100],['강촌역',57910,-26605]],
    names:[['마을',0,1]],lines:[['A',1,0]],legs:[[0,1,0,0,1,1,90,1]]
  };
  const chosen = stationChoices(structuredClone(sample),stations);
  assert.deepEqual(chosen.legs[0],sample.legs[0]);
  assert.deepEqual(chosen.legs[1],[1,1,0,0,1,1,68,1]);
  assert.deepEqual(chosen.targets[1].slice(0,3),place);
  assert.deepEqual(stationChoices(structuredClone(chosen),stations),chosen);
  for (const change of [
    p=>p.stops[1][0]='강촌역입구', p=>p.stops[1][1]++,
    p=>p.targets[0][4]='강원 홍천군', p=>p.lines[0][2]=2,
    p=>p.legs[0][1]=0, p=>p.stops[0]=['마을',57893,-26600],p=>p.targets[0][3]=1,
  ]) {
    const data = structuredClone(sample);
    change(data);
    assert.deepEqual(stationChoices(structuredClone(data),stations),data);
  }
});
test('Each additional station pin preserves the same documented village bus calls',()=>{
  const {places} = JSON.parse(readFileSync(new URL('../public/korea/rail-links/direct.json',import.meta.url)));
  const stations = stationTargets(places);
  const used = new Set();
  for (const url of urls) {
    const {targets,stops,names,legs,lines} = JSON.parse(readFileSync(url));
    for (const [,start,count] of names) {
      const rows = legs.slice(start,start+count);
      for (const [h,out,line,a,b,next,gap,n] of rows) {
        const [label,x,z,kind,area] = targets[h];
        if (kind!==1 || !stations.has(label)) continue;
        const {target,bays} = stations.get(label);
        const [name,u,v] = stops[out?b:a];
        assert.deepEqual(targets[h],target);
        assert.equal(name,label);
        assert.ok(bays.some(([bx,bz])=>u===bx && v===bz));
        assert.equal(Math.round(Math.hypot(x-u,z-v)),gap);
        assert.equal(lines[line][2],0);
        assert.ok(rows.some(([id,dir,l,i,j,k,,size])=>
          targets[id][3]!==1 && targets[id][4]===area && dir===out &&
          l===line && i===a && j===b && k===next && size===n));
        used.add(label);
      }
    }
  }
  assert.deepEqual(used,new Set(stations.keys()));
});

test('Chuncheon station service requires the reviewed station and both directions',()=>{
  const {places} = JSON.parse(readFileSync(new URL('../public/korea/rail-links/direct.json',import.meta.url)));
  for (const name of ['춘천역','남춘천역']) {
    const place = places.find(p=>p[0]===name);
    assert.throws(()=>stationReview([...places,place]),/Review Chuncheon/);
    assert.throws(()=>stationReview(places.map(p=>p===place?[name,place[1]+1,place[2]]:p)),/Review Chuncheon/);
  }
  const review = stationReview(places);
  assert.throws(()=>review.finish(),/Review Chuncheon/);
  assert.throws(()=>review.collect({id:'chuncheon:250090400',no:'904',est:1}),/Review Chuncheon/);
});
