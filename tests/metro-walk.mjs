import { compileCapital } from '../scripts/lib/capital-network.mjs';
import * as baked from '../public/metro/capital-stops.js';
import { capitalNetwork } from '../public/metro/capital-network.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeChunk } from '../src/chunk-format.js';
import { segDist } from '../src/props/streetlight-placement.js';
import { setImmediate as tick } from 'node:timers/promises';
import { METRO_DATA } from '../public/journey/metro-data.js';
import { applySeoulRoutes } from '../scripts/lib/seoul-metro-routes.mjs';
import { createRailNetwork, platformStep, entrancePoint, fareBarrier, nearestStop, regionalStations, roomFor, stationPath } from '../public/metro/metro-path.js';

import { createRailway, platformTrain, rideAt, trainRoom, LIMIT, DWELL, ACCEL } from '../public/metro/metro-rail.js';
const json = f => JSON.parse(readFileSync(new URL('../public/'+f,import.meta.url)));
const catalog=json('data/subway-stations.json');
const rebuilt=structuredClone(catalog);
applySeoulRoutes(rebuilt);
assert.deepEqual(rebuilt,catalog);
// Recompile the timetable against the current city order. A new station
// must never silently change any of the compact stop indices.
const registry=readFileSync(new URL('../data/transit/capital-stations.tsv',import.meta.url),'utf8').trim().split('\n');
const input=registry.map((r,i)=>{
  const [key,gu,id]=r.split('\t');
  const [title,node,city,lat,lon,exits,,estimated]=baked.extra[i];
  assert.equal(key.split('/')[0]+'역',title);
  assert.equal(gu,city);
  assert.equal(+id,node);
  return [key,node,gu,lat,lon,exits,estimated];
});
assert.deepEqual(compileCapital(catalog,input),{...baked});
const { stations, links, services, lines }=capitalNetwork(catalog);
assert.equal(new Set(stations.map(s=>s.id)).size,661);
assert.equal(stations.length,661);
assert.equal(stations.filter(s=>s.lines.length>1).length,120);
assert.equal(Object.keys(lines).length,25);
assert.equal(services.length,35);
assert.equal(stations.filter(s=>s.exitEst).length,9);
assert.deepEqual(stations.slice(0,catalog.stations.length).map(s=>s.id),catalog.stations.map(s=>s.id));
for(const s of stations) assert.ok(s.exits.length && s.lines.length && s.lines.every(l=>lines[l] && s.codes[l]),s.name);
const regions = regionalStations(METRO_DATA,json('props-ext/regional-metro.json'));
assert.equal(regions.length,METRO_DATA.stations.length);
for (const [i,s] of stations.entries()) {
  Object.assign(s,{x:s.lon*89000,z:-s.lat*111000,_i:i});
}
const network=createRailNetwork(stations,services);
const find=name=>stations.find(s=>s.name===name);
const hub=find('서울역');
for(const s of stations) assert.deepEqual(new Set(network.lines(s)),new Set(s.lines),s.name);
assert.equal(stations.filter(s=>s.name==='양평').length,2);
assert.deepEqual(new Set(find('김포공항').lines),new Set(['5','9','공항','서해','김포골드']));
assert.deepEqual(new Set(find('대곡').lines),new Set(['3','경의중앙','서해','GTX-A']));
for (const s of stations) {
  assert.ok(network.nearby(s),s.name);
  if (s===hub) continue;
  for (const [a,b] of [[s,hub],[hub,s]]) {
    const legs=network.route(a,b);
    assert.equal(legs[0]?.from,a,a.name);
    assert.equal(legs.at(-1)?.to,b,b.name);
    for (const leg of legs) assert.ok(leg.from.lines.includes(leg.line) && leg.to.lines.includes(leg.line));
  }
}
const path=(a,b,line)=>network.route(find(a),find(b),line).map(l=>[l.line,l.to.name]);
assert.deepEqual(path('용두','건대입구'),[['2','성수'],['2','건대입구']]);
assert.deepEqual(path('마천','강일'),[['5','강동'],['5','강일']]);
assert.deepEqual(path('신림','샛강'),[['신림','샛강']]);
assert.deepEqual(path('서울역','김포공항'),[['공항','김포공항']]);
for(const [from,to,line] of [
  ['연천','인천','1'],['서울역','신창','1'],['영등포','광명','1'],['광운대','서동탄','1'],
  ['대화','오금','3'],['진접','오이도','4'],['장암','석남','7'],['별내','모란','8'],
  ['문산','지평','경의중앙'],['문산','임진강','경의중앙'],['청량리','춘천','경춘'],
  ['운정중앙','서울역','GTX-A'],['수서','동탄','GTX-A'],['서울역','인천공항2터미널','공항'],
  ['인천공항1터미널','용유','자기부상'],['양촌','김포공항','김포골드'],
  ['검단호수공원','송도달빛축제공원','인천1'],['검단오류','운연','인천2'],
  ['판교','여주','경강'],['일산','원시','서해'],['기흥','전대에버랜드','용인'],
  ['발곡','차량기지임시승강장','의정부'],['청량리','인천','수인분당']
]) {
  assert.deepEqual(path(from,to,line),[[line,to]]);
  assert.deepEqual(path(to,from,line),[[line,from]]);
}
assert.deepEqual(network.route(find('가산디지털단지'),find('천왕'))[0].stops.map(s=>s.name),
  ['가산디지털단지','철산','광명사거리','천왕']);
assert.ok(path('운정중앙','동탄').length>1);
assert.deepEqual(path('산곡','갈산'),[['7','부평구청'],['인천1','갈산']]);
assert.deepEqual(path('동탄','여주'),[['GTX-A','성남'],['경강','여주']]);
for (const list of [stations,regions]) for (const s of list) {
  const dest=nearestStop(s,list,links);
  assert.ok(dest && s!==dest && s.lines.some(id=>dest.lines.includes(id)),s.name);
  assert.equal(s.city,dest.city);
  const p=stationPath(s.depth);
  assert.ok(p.hall<p.gate && p.gate<p.landing && p.landing<p.platform);
  assert.equal(p.floor(-.1),0);
  assert.equal(p.floor(p.gate),-5.1);
  assert.equal(p.floor(p.edge),-p.bottom);
  let last=0;
  for (const f of p.flights) for (let i=0;i<f.count;i++) {
    const y=p.floor(f.z+i*.3+.15);
    assert.equal(y,f.y-(i+1)*f.step);
    assert.ok(last>y && last-y<=.17001);
    last=y;
  }
  assert.match(roomFor(s),/^[a-z0-9]{1,14}$/);
}
for (const yaw of [0,.63,Math.PI/2,Math.PI,Math.PI*1.5]) for (const scale of [.6,1]) {
  const e={x:101,z:-67,yaw,scale};
  const p=entrancePoint(e,{x:e.x-2.6*scale*Math.sin(yaw),z:e.z-2.6*scale*Math.cos(yaw)});
  assert.ok(Math.hypot(p.x,p.z)<1e-8);
}
const railway=createRailway(stations,services,()=>0);
const run=railway.plan(network.route(find('시청'),find('종로3가'))[0]);
assert.deepEqual(run.order.slice(run.start,run.end+1).map(s=>s.name),['시청','종각','종로3가']);
// Two people entering the same carriage at different stations share
// both physical coordinates and a room, including the line 2 loop seam.
const ring=railway.plan(network.route(find('충정로'),find('을지로입구'),'2')[0]);
assert.deepEqual(ring.order.slice(ring.start,ring.end+1).map(s=>s.name),['충정로','시청','을지로입구']);
const other=railway.plan(network.route(find('시청'),find('을지로입구'),'2')[0]);
const clock=(867*ring.headway+ring.times[ring.start+1]+3)*1000;
const crossing=rideAt(ring,867,clock), joining=platformTrain(other,clock);
assert.equal(trainRoom(ring,867,crossing.index),trainRoom(other,joining.cycle,other.start));
assert.ok(joining.canBoard && crossing.doors===1);
assert.ok(Math.hypot(crossing.pose.x-joining.pose.x,crossing.pose.z-joining.pose.z)<1e-6);
assert.equal(Math.round(run.tracks[run.start].sample(run.tracks[run.start].duration/2).speed*3.6),300);
const trainAt=ms=>platformTrain(run,run.times[run.start]*1000+ms);
assert.equal(DWELL,10);
for (let ms=0; ms<20000; ms+=20) {
  const train=trainAt(ms);
  assert.equal(trainAt(ms+run.headway*1000).cycle,train.cycle+1);
  if (train.canBoard) assert.ok(train.offset===0 && train.doors===1 && train.depart>0);
}
assert.ok(trainAt(8000).canBoard && !trainAt(9300).canBoard);
for (const ms of [-2000,0,300,9400,10000,17500])
  assert.deepEqual(platformStep(trainAt(ms),10,0,9.51,1),{z:9.51,board:false});
const stopped=trainAt(5000);
for (const {line,stops} of services) {
  const route=railway.plan({line,service:stops,stops:stops.map(id=>stations.find(s=>s.id===id))});
  for(let i=route.start;i<route.end;i++) {
    const track=route.tracks[i];
    const at=ms=>rideAt(route,0,route.times[i]*1000+ms);
    assert.ok(track.length>0);
    assert.equal(at(9999).speed,0);
    assert.ok(at(10001).speed>0);
    assert.equal(at(5000).doors,1);
    assert.equal(at(10001).doors,0);
    const mid=at(10000+track.duration*500);
    assert.ok(mid.speed<=LIMIT && mid.speed>0);
    assert.deepEqual(at(10000+track.duration*1000-500).ahead,track.at(track.length));
    assert.equal(mid.doors,0);
    const end=at(10001+track.duration*1000);
    assert.equal(end.speed,0);
    assert.equal(end.index,i+1);
    assert.equal(end.pose,route.platforms[i+1]);
    assert.ok(Math.abs(track.at(track.length).x-end.pose.x)<1e-6);
  }
}
assert.ok(platformStep(stopped,10,4.8,10,.15).board);
assert.ok(!platformStep(stopped,10,4.8,10.14,0).board);
assert.ok(!platformStep(stopped,10,2.4,10,.15).board);
for (const x of [-14.4,-9.6,-4.8,0,4.8,9.6,14.4]) {
  assert.equal(platformStep(stopped,10,x,10,.15,true).board,[0,9.6,-9.6].includes(x));
}
let attempts=0,paid=0,ok=false;
const charge=async active=>{
  attempts++;
  await tick();
  if (!active() || !ok) return null;
  paid++;
  return {paid};
};
const gate=fareBarrier(charge);
let z=9.3;
function advance() {for(let i=0;i<20;i++) z=gate.step(z,z+.22,10);}
advance();
assert.ok(gate.pending && z<10);
await tick();
advance();
assert.equal(attempts,1);
assert.ok(gate.declined && z<10);
ok=true;
z=gate.step(z,8,10);
advance();
await tick();
advance();
assert.ok(gate.ticket && z>10);
z=gate.step(z,7,10);
advance();
assert.equal(paid,1);
const cancelled=fareBarrier(charge);
cancelled.step(9.5,9.6,10);
cancelled.cancel();
await tick();
assert.equal(paid,1);
console.log('[PASS] walkable stairs, gate retry, fares, departure cycles and routes',stations.length,regions.length);

// The station board and every passenger sample the same trains without
// specifying a destination. Test trunk merges in both directions.
const {createTimetable,trainAtPlatform,regionalServices}=await import('../public/metro/metro-service.js');
const scope=['pr','nightly'].includes(process.env.KOOP_TEST_SCOPE);
const cities=regionalServices(METRO_DATA,regions);
assert.equal(cities.length,7);
for(const s of regions) for(const line of s.lines)
  assert.ok(cities.some(r=>r.line===line && r.stops.includes(s.id)),s.name);
let testedPlatforms=0;
for (const [list,patterns] of [[stations,services],[regions,cities]]) {
  const table=createTimetable(list,patterns,()=>0);
  for (const station of list) {
    assert.ok(table.lines(station).length,station.name);
    if (scope && !['강동','구로','성수','응암','서울역','경의선신촌','서면','반월당','구산','가좌','상봉','병점','광운대','김포공항','대곡','부평'].includes(station.name)) continue;
    for (const line of table.lines(station)) for(const platform of table.platforms(station,line)) {
      const runs=table.runs(platform);
      for (const run of runs) {
        assert.equal(run.order[run.start],station);
        assert.equal(table.locate(run,run.start,line),platform);
        const now=(3000*run.headway+run.times[run.start])*1000;
        const at=ms=>trainAtPlatform(runs,now+ms);
        const live=at(2200);
        assert.equal(live.run.id,run.id);
        assert.ok(live.canBoard);
        assert.equal(live.advertised,run);
        assert.equal(live.cycle,3000);
        const next=run.start+1;
        const reached=rideAt(run,live.cycle,now+(run.times[next]-run.times[run.start]+2)*1000);
        assert.equal(reached.index,next);
        assert.equal(reached.doors,1);
        if (runs.length>1) {
          // Beyond a junction a subset of the trunk slots is served.
          const slots=runs.filter(r=>r!==run).map(r=>[(platformTrain(r,now).arrival-now+run.headway*1000)%(run.headway*1000),r]).sort((a,b)=>a[0]-b[0]);
          const [interval,other]=slots[0];
          assert.ok(interval>=23999 && interval<=run.headway*1000-23999,station.name+' '+line);
          assert.equal(at(11000).advertised,other);
          assert.equal(at(11000).run,run);
          assert.equal(at(interval+2000).run,other);
          const a=run.platforms[run.start],b=other.platforms[other.start];
          assert.ok(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<.001,station.name+' platform moved');
        }
        testedPlatforms++;
      }
    }
  }
}
console.log('[PASS]',testedPlatforms,'scheduled departures including alternate branches');

// Verify clock recovery with unrelated device clocks and the same server tick.
const { serviceClock }=await import('../public/metro/metro-clock.js');
const savedClock={fetch:globalThis.fetch,performance:globalThis.performance,now:Date.now,timeout:setTimeout};
const epoch=Date.UTC(2026,11,20,4);
let elapsed=0;
try {
  globalThis.location={protocol:'https:'};
  globalThis.document={baseURI:'https://example.invalid/'};
  globalThis.performance={now:()=>elapsed};
  globalThis.setTimeout=(fn,ms)=>{elapsed+=ms;fn();};
  globalThis.fetch=async()=>{
    elapsed+=12;
    return {ok:true,headers:new Headers({Date:new Date(epoch+elapsed+500).toUTCString()})};
  };
  for(const delta of [-30000,27000]) {
    elapsed=0;
    Date.now=()=>epoch+elapsed+delta;
    const device=serviceClock();
    await device.sync();
    assert.ok(Math.abs(device.now()-epoch-elapsed-500)<120);
    assert.equal(platformTrain(run,device.now()).cycle,platformTrain(run,epoch+elapsed+500).cycle);
  }
} finally {
  Object.assign(globalThis,{fetch:savedClock.fetch,performance:savedClock.performance,setTimeout:savedClock.timeout});
  delete globalThis.location;
  delete globalThis.document;
  Date.now=savedClock.now;
}
console.log('[PASS] shared time with skewed client clocks');

// Check both orders of every mainline train at every stop. The train the
// player sees on the platform must be the one that arrives after boarding.
{
  const {railReserve}=await import('../public/metro/rail-reserve.js');
  const reserve=railReserve();
  const span=(y,kind)=>({points:[-70,70].map(x=>({x,z:-2.2,farX:x,farZ:2.2,y,kind}))});
  const {pierSite}=await import('../public/metro/metro-clearance.js');
  const clearance=railReserve();
  const streamer={rail:clearance,roadSegsAround:()=>[{ax:9,az:-50,bx:9,bz:50,w:8}]};
  assert.ok(!pierSite(streamer,4,0,12,1.2),'the edge of a footing is over a lane');
  assert.ok(pierSite(streamer,2,0,12,1.2));
  clearance.metro.replace('hall',[[-40,0,4,40,0,9,3,4]]);
  assert.ok(!pierSite(streamer,2,0,24,1.2),'the support runs through the hall below');
  assert.ok(clearance.tree(-32,0,0,5) && !clearance.tree(32,0,0,5));
  clearance.metro.replace('hall',[[0,60,4,12,60,4,2,4]]);
  assert.ok(!clearance.tree(-32,0,0,5) && clearance.tree(0,60,0,5));
  clearance.metro.replace('hall');
  assert.ok(!clearance.tree(0,60,0,5));
  const island={points:span(15,2).points.map(p=>({...p,z:-11,farZ:11}))};
  assert.ok(clearance.addMetro(island,'pair') && !clearance.addMetro(island,'pair'));
  for(const z of [-11,11]){
    assert.ok(clearance.tree(-33,z,0,11) && !clearance.tree(-33,z,0,7));
  }
  assert.ok(!clearance.tree(-33,0,0,11),'the space between widely separated decks stays open');
  assert.ok(reserve.add(span(-8,0),'tunnel'));
  assert.ok(!reserve.tree(0,0,0,12),'keep trees on top of tunnels');
  assert.ok(reserve.add(span(16,2),'bridge'));
  assert.ok(!reserve.tree(0,0,0,6),'keep low trees under viaducts');
  assert.ok(reserve.tree(0,0,0,15),'tall crown touches bridge');
  assert.ok(reserve.add(span(2,1),'ground'));
  assert.ok(!reserve.add(span(2,1),'ground'),'index a return trip only once');
  assert.ok(reserve.tree(-64,8,0,8) && !reserve.tree(-64,12,0,8),'include the crown across grid boundaries');
  assert.ok(!reserve.blocked(0,0,25,2),'keep elevated objects');
  const trees=new Float32Array(48);
  for(const [i,z] of [15,2,-15].entries()) {
    trees[i*16+5]=8;
    trees[i*16+14]=z;
  }
  const h={a:trees,cells:[{}]},pool={hs:[h]};
  reserve.refresh(new Map([['pineC',pool]]));
  assert.ok(pool.d && !h.cells && h.a.length===32 && h.a[30]===-15);
  assert.equal(trees[30],2,'trunk and leaf sources stay intact');
  assert.equal(reserve.trim(h.a),h.a,'no copy when all trees are clear');
  const {railNetwork,railAlignment,railLines}=await import('../public/metro/intercity.js');
  const {corridors}=await import('../public/metro/intercity-tracks.js');
  const {origin,chunks}=json('chunks/manifest.json');
  const {stations,services}=railNetwork(origin);
  // Sample the actual paired tracks after platform offsets and curve smoothing.
  // Cover the Seoul throat, Noryangjin, Daebang, Singil, Yeongdeungpo and Guro.
  const walls=new Map(['-2,3','-7,11','-10,11','-11,11','-13,11','-18,14'].map(key=>{
    const raw=readFileSync(new URL('../public/chunks/'+chunks[key].file,import.meta.url));
    const {buildings}=decodeChunk(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength));
    return [key,buildings.map(({pts:p})=>{
      const xs=p.filter((_,i)=>!(i%2)),zs=p.filter((_,i)=>i%2);
      return {p,x0:Math.min(...xs)-3,x1:Math.max(...xs)+3,z0:Math.min(...zs)-3,z1:Math.max(...zs)+3};
    })];
  }));
  function checkClearance(track,line) {
    const visited=new Set();
    for(let d=0;d<track.length;d+=2) {
      const {x,z}=track.at(d);
      const key=Math.floor(x/500)+','+Math.floor(z/500);
      if(!walls.has(key)) continue;
      visited.add(key);
      for(const {p,x0,x1,z0,z1} of walls.get(key)) {
        if(x<x0 || x>x1 || z<z0 || z>z1) continue;
        for(let i=0,j=p.length-2;i<p.length;j=i,i+=2) {
          if(segDist(x,z,p[j],p[j+1],p[i],p[i+1])<3)
            assert.fail(line+' rail too close to wall at '+x+','+z);
        }
      }
    }
    assert.ok(visited.has('-10,11') && visited.has('-11,11'),line+' missed Daebang or Singil');
  }
  const table=createTimetable(stations,services,()=>7,(a,b,line)=>railAlignment(a,b,line,corridors));
  const rooms=new Set();
  assert.equal(services.length,9);
  assert.equal(railLines.M1.indices.length,29);
  let legs=0;
  for(const {line,stops} of services) for(const ids of [stops,stops.slice().reverse()]) {
    const first=stations.find(s=>s.id===ids[0]);
    const run=table.runs(table.platforms(first,line)[0])[0];
    assert.deepEqual(run.order.map(s=>s.id),ids);
    const room=trainRoom(run,500,0);
    assert.ok(!rooms.has(room) && room.startsWith('ric'));
    rooms.add(room);
    const maxKmh=line==='M1'?600:1225;
    assert.equal(railLines[line].maxKmh,maxKmh);
    let fastest=0;
    for(const [i,track] of run.tracks.entries()) {
      if((ids[i]==='rail-1' || ids[i+1]==='rail-1') &&
         [ids[i],ids[i+1]].some(id=>id==='rail-0' || id==='rail-10')) checkClearance(track,line);
      const dep=(500*run.headway+run.times[i])*1000;
      const arr=(500*run.headway+run.times[i+1])*1000;
      const ride=rideAt(run,500,(dep+DWELL*1000+arr)/2);
      const limit=maxKmh/3.6;
      // The absolute clock round trip can miss a triangular profile's peak by a few picoseconds.
      const peak=Math.min(limit,Math.sqrt(ACCEL*track.length));
      assert.ok(ride.speed<=limit && Math.abs(ride.speed-peak)<1e-8);
      fastest=Math.max(fastest,ride.speed);
      assert.equal(ride.doors,0);
      const ahead=track.at(track.sample(track.duration/2+2.5).distance);
      assert.ok(Math.hypot(ride.ahead.x-ahead.x,ride.ahead.z-ahead.z)<1e-5);
      for(const [j,p] of track.points.entries()) if(j && p.kind && !track.points[j-1].kind) {
        assert.ok(track.daylightAt(p.d-200),'exterior already visible before a portal');
      }
      const landing=rideAt(run,500,arr+1200);
      assert.equal(landing.speed,0);
      assert.equal(landing.ahead,null);
      assert.equal(landing.pose,run.platforms[i+1]);
      assert.equal(landing.doors,1);
      assert.ok(track.points.every((p,j,ps)=>Number.isFinite(p.y) &&
        (!j || p.d>ps[j-1].d && Math.cos(p.yaw-ps[j-1].yaw)>.9)),line+' '+ids[i]);
      legs++;
    }
    assert.equal(Math.round(fastest*3.6),maxKmh,line);
  }
  console.log('[PASS]',rooms.size,'intercity runs and',legs,'station pairs in travel order');
}
