// Audit the compact directory against the routes actually loaded by bus-service.
// The two directions are checked independently, including which side to board.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { areas } from '../public/journey/connection-index.js';
import { connections, filterConnections, nearestArea, targets, serviceDay } from '../public/journey/connection-core.js';
import { dayOf, departures, joinTiles } from '../public/traffic-ext/bus-net.js';
import { links, pointLookup, radii } from '../scripts/journey/connection-matches.mjs';
import { piers } from '../public/journey/islands/piers.js';
import { terminals as airports } from '../scripts/airport-bus/game.mjs';
import { PORTS } from '../public/harbours/ports.js';
import { createRailCore } from '../public/journey/rail-core.js';
import { RAIL_DATA } from '../public/journey/rail-data.js';
import { xz } from '../scripts/lib/korea-cells.mjs';
import { provinces } from '../scripts/journey/rail-provinces.mjs';

const read = name => JSON.parse(readFileSync(new URL('../public/'+name+'.json',import.meta.url)));
const served = new Set(), sites = new Set(), checks = new Map();
let legs=0, largest=0, roundTrips=0, railTrips=0, estimated=0;
// Exercise the game's actual stamp poll at every published station, both
// as a departure hub and as a destination. Keep an already usable centre
// rather than replacing its working bus stops with a different selection.
const rail = createRailCore(RAIL_DATA,(lat,lon)=>xz(lon,lat),{});
const exits = new Map(rail.stations.map(s=>[s.name.replace(/역?$/,'역'),s]));
const moved = new Set();
function verifyStation(name,x,z) {
  const s = exits.get(name);
  assert.ok(s,name);
  const [,lat,lon] = RAIL_DATA.stations[s.i];
  const centre = xz(lon,lat).map(Math.round);
  const stamped = (a,b)=>{
    const {stamped} = rail.stamp(a,b);
    for (const station of stamped) delete rail.saved[station.name];
    return stamped;
  };
  if (stamped(...centre).includes(s)) assert.deepEqual([x,z],centre,name);
  else {
    assert.deepEqual([x,z],[Math.round(s.x),Math.round(s.z)],name);
    moved.add(name);
  }
  assert.deepEqual(stamped(x,z).map(station=>station.name),[s.name],name);
}
const stations = new Set();
// Some playable ferry departures are in the island journey book only.
// The existing berth coordinates must still win for names in both sources.
const berths = new Map();
for (const p of Object.values(PORTS)) {
  if (!p.ship && !berths.has(p.name)) berths.set(p.name,p.at.map(Math.round));
}
const meetings = new Map(Object.values(piers).map(p=>[p.name,xz(p.lon,p.lat).map(Math.round)]));
const airfields = new Map(airports().map(t=>[t.ko,t]));
const servedAirports = new Set();
const connectionsByPier = new Map();
const position = {x:0,z:0};
assert.equal(areas.length,16);
assert.equal(nearestArea(areas,{x:-40000,z:449000}),'jeju');
assert.deepEqual([0,1,2,3,4,5,6].map(serviceDay),[4,1,1,1,1,1,2]);
for (const [key,province,url,centers] of areas) {
  const source = readFileSync(url);
  largest = Math.max(largest,gzipSync(source).length);
  let translated = 0;
  const packed = JSON.parse(source), directory = connections(packed,key,position,s=>{
    translated++;
    return s==='정동진역' ? 'Jeongdongjin Station' : s;
  });
  // A v2 client that does not know about airport hubs sees only
  // original hub types and valid indices. New clients must also read
  // pre-airport packs, with no visible change to those journeys.
  const {airports:extra,...base} = packed;
  assert.ok(base.terms.every(t=>t[4]===0 || t[4]===1));
  assert.ok(base.rows.every(r=>r[0]<base.terms.length));
  if (extra) {
    const legacy = connections(base,key,position);
    const before = legacy.pairs.map(({terminal,site})=>[terminal.id,site.name]);
    assert.deepEqual(directory.pairs.filter(p=>p.terminal.type!=='airport')
      .map(({terminal,site})=>[terminal.id,site.name]),before);
    assert.throws(()=>connections({...packed,airports:{...extra,rows:[base.rows[0]]}},key,position));
    assert.throws(()=>connections({...base,terms:base.terms.concat(extra.terms)},key,position));
  }
  const data = extra ? {...base,terms:base.terms.concat(extra.terms),rows:base.rows.concat(extra.rows)} : base;
  // Every direction owns its list, even for one-way services. Do not
  // truncate routes that alternate between weekdays and weekends.
  const directions = directory.pairs.flatMap(pair=>pair.legs);
  assert.equal(new Set(directions).size,2*directory.pairs.length);
  assert.ok(directions.every(Array.isArray));
  assert.equal(directions.reduce((total,list)=>total+list.length,0),data.rows.length);
  const original = read('data/bus-terminals/'+key).t;
  assert.deepEqual(centers,data.terms.flatMap(([,x,z])=>[x,z]));
  for (const [n,x,z,,type] of data.terms) {
    if (type===2) {
      const airport = airfields.get(n);
      assert.ok(airport,n);
      assert.deepEqual([x,z],xz(airport.lon,airport.lat).map(Math.round));
      assert.ok(!original.some(([,a,b])=>Math.hypot(a-x,b-z)<=500));
      assert.equal(nearestArea(areas,{x,z}),key);
      assert.ok(!servedAirports.has(airport.code));
      servedAirports.add(airport.code);
      continue;
    }
    if (type===1) {
      verifyStation(n,x,z);
      assert.equal(provinces.get(exits.get(n).name),province);
      stations.add(n);
      continue;
    }
    assert.ok(original.some(([name,a,b])=>n===name && x===Math.round(a) && z===Math.round(b)));
    served.add([n,x,z].join('|'));
  }
  for (const p of data.sites) {
    sites.add(JSON.stringify(p));
    if (p[3]==='rail') verifyStation(p[0],p[1],p[2]);
  }
  assert.throws(()=>connections({...data,v:0},key,position));
  assert.throws(()=>connections({...data,rows:[[0,0,0,-1]]},key,position));
  const forward = filterConnections(directory.pairs,{both:true});
  assert.ok(translated<=data.terms.length,'browsing must not translate every route or stop');
  const byRail = filterConnections(directory.pairs,{both:true,hub:'station'});
  assert.ok(byRail.every(({pair})=>pair.terminal.type==='station' && pair.site.type!=='rail'));
  const byAir = filterConnections(directory.pairs,{both:true,hub:'airport'});
  for (const back of [0,1]) {
    for (const {pair,routes} of filterConnections(directory.pairs,{hub:'airport',back})) {
      assert.equal(pair.terminal.type,'airport');
      assert.ok(airfields.has(pair.terminal.name));
      for (const leg of routes) {
        const points = targets(pair,leg,back).map(([,p])=>p);
        assert.ok(points.includes(leg.board) && points.includes(leg.alight));
        assert.ok(!points.includes(pair.terminal));
      }
    }
  }
  assert.equal(byRail.length+byAir.length+filterConnections(directory.pairs,{both:true,hub:'terminal'}).length,forward.length);
  if (key==='ulsan') {
    // The first stop after boarding distinguishes services to the same
    // station. Its label belongs to one direction of one bus.
    const search = (query,back=0)=>filterConnections(directory.pairs,{hub:'airport',query,back})
      .flatMap(row=>row.routes.map(leg=>[leg.line.no,leg.board.name,leg.alight.name]));
    assert.deepEqual(search('울산공항 울산역 5005 북구청앞'),[['5005','울산공항','울산역(종점)']]);
    assert.deepEqual(search('태화강역 482 화봉중학교앞'),[['482','울산공항','태화강역(2번 정류소)']]);
    assert.deepEqual(search('태화강역 762 화봉중학교앞'),[]);
    assert.deepEqual(search('태화강역 482 화봉중학교앞',1),[]);
    assert.deepEqual(search('태화강역 482 평창리비에르아파트앞',1),[['482','태화강역(1번 정류소)','울산공항']]);
  }
  railTrips += byRail.length;
  if (key==='gangwon') {
    const found = filterConnections(directory.pairs,{hub:'station',query:'Jeongdongjin 등명사지',both:true,exact:true});
    assert.equal(found.length,1);
    assert.equal(found[0].pair.terminal.name,'정동진역');
    assert.equal(found[0].pair.site.name,'등명사지오층석탑');
  }
  roundTrips += forward.length;
  const reverse = new Set(filterConnections(directory.pairs,{both:true,back:1}).map(item=>item.pair));
  assert.equal(forward.length,reverse.size);
  for (const {pair,routes} of forward) {
    assert.ok(reverse.has(pair));
    assert.ok(routes.length && routes.length<=3);
    assert.equal(new Set(routes.map(r=>r.line.no)).size,routes.length);
  }
  for (const item of filterConnections(directory.pairs,{exact:true,day:4})) {
    assert.ok(item.routes.every(r=>!(r.line.est&1) && (r.line.days&4)));
  }
  for (const [name,x,z,type] of data.sites) if (type==='ferry') {
    assert.deepEqual([x,z],berths.get(name) ?? meetings.get(name),name);
  }
  for (const back of [0,1]) {
    for (const {pair,routes} of filterConnections(directory.pairs,{category:'ferry',back})) {
      for (const r of routes) assert.ok(targets(pair,r,back).every(([,target])=>target.type!=='ferry'));
      const key = pair.site.name+'/'+pair.terminal.name;
      connectionsByPier.set(key,(connectionsByPier.get(key) || 0) | (1<<back));
    }
  }
  for (const row of data.rows) {
    const routeKey = data.lines[row[3]][3], region = routeKey.split('/')[0];
    if (!checks.has(region)) checks.set(region,[]);
    checks.get(region).push({data,row});
  }
}

// Check each direction on weekdays. Returning from the port does not
// imply that the player can board the same bus towards a sailing.
for (const [id,hubs] of [
  ['wando',['완도공용버스터미널','남창정류소']],
  ['sinjin',['태안공영버스터미널']],
  ['mukho',['동해역','동해시종합버스터미널','삼척시외버스터미널']],
  ['sadong',['천부버스정류장','도동정류소']],
  ['gaochi',['통영종합버스터미널']],
  ['hyang',['영광종합버스터미널']],
  ['unjin',['제주시외버스터미널','서귀포시외버스터미널']],
  ['incheon',['인천종합터미널','부천터미널 소풍']],
  ['paeng',['진도공용터미널']],
  ['tong',['통영종합버스터미널']],
  ['seong',['제주시외버스터미널','서귀포시외버스터미널']],
]) {
  for (const hub of hubs) assert.equal(connectionsByPier.get(piers[id].name+'/'+hub),3,hub);
}
for (const [id,hubs] of [
  ['gang',['강릉역','강릉고속버스터미널','강릉시외버스터미널']],
  ['wando',['고금시외버스터미널','원동버스터미널']],
]) {
  for (const hub of hubs) assert.equal(connectionsByPier.get(piers[id].name+'/'+hub),2,hub);
}

const stopPoint = s=>[s.name,Math.round(s.x),Math.round(s.z)];
function verifyGap(p,s,d,max) {
  assert.equal(Math.round(Math.hypot(p[1]-s.x,p[2]-s.z)),d);
  assert.ok(d<=max);
}
for (const [region,rows] of checks) {
  const dir = 'bus/'+region+'/';
  const routes = joinTiles(read(dir+'index').map(id=>read(dir+'t_'+id)));
  for (const {data,row} of rows) {
    const [t,s,back,line,a,b,d1,d2,start,count,next] = row;
    const [no,mask,est,key] = data.lines[line];
    const route = routes.get(key.slice(region.length+1)), end = start+count;
    assert.ok(route && route.no===no && route.est===est,key);
    assert.ok(end<route.stops.length && end>start && !(start<route.turn && route.turn<end));
    for (const day of [1,6,0]) assert.equal(!!(mask&serviceDay(day)),!!departures(dayOf(route,day)).length, key+' day '+day);
    assert.deepEqual(data.stops[a],stopPoint(route.stops[start]));
    assert.deepEqual(data.stops[next],stopPoint(route.stops[start+1]));
    assert.deepEqual(data.stops[b],stopPoint(route.stops[end]));
    const hub = data.terms[t], nearHub = route.stops[back?end:start];
    const airport = hub[4]===2 && airfields.get(hub[0]);
    if (airport) assert.match(nearHub.name,/공항|국제선청사|국내선청사/);
    verifyGap(hub,nearHub,back?d2:d1,airport ? airport.reach : hub[4] ? radii.station : radii.terminal);
    verifyGap(data.sites[s],route.stops[back?start:end],back?d1:d2,radii[data.sites[s][3]]);
    legs++;
    if (est&1) estimated++;
  }
}

// A one-way service cannot imply a return, service on a zero-run day,
// a ride past a terminus or a stop across a missing section of the route.
const nearby = pointLookup([{type:'terminal',x:0,z:0},{type:'rail',x:2500,z:0}]);
const route = {no:'5',wd:[300,600,5],sat:[0,0,0],sun:[0,0,0],stops:[0,1500,2500].map((x,i)=>({i,x,z:0,name:String(i)}))};
assert.deepEqual([...links(route,nearby)].map(v=>[v.back,v.days,v.count]),[[false,1,2]]);
assert.equal([...links({...route,turn:1},nearby)].length,0);
assert.equal([...links({...route,stops:[route.stops[0],route.stops[2]]},nearby)].length,0);
for (const code of ['CJU','WJU','USN','RSU','HIN','YNY']) assert.ok(servedAirports.has(code),code);
// A passing bus across the fence is not an airport service.
const airportStop = pointLookup([{type:'airport',x:0,z:0,reach:250}]);
assert.equal(airportStop({x:10,z:0,name:'다호마을'}).length,0);
assert.equal(airportStop({x:251,z:0,name:'원주공항'}).length,0);
assert.equal(airportStop({x:250,z:0,name:'원주공항'}).length,1);
assert.ok(legs>=10000 && served.size>=400 && sites.size>=1200 && roundTrips>=2500);
for (const name of ['평택지제역','진주역','조치원역','만종역']) assert.ok(moved.has(name),name);
assert.ok(stations.size>=125 && railTrips>=650);
assert.ok(largest<60000,'largest province gzip '+largest);
// Semantic checks above audit existing legs. Rebuild in memory to catch missing new links too.
execFileSync(process.execPath, ['scripts/journey/connection-bake.mjs','--check'], {cwd:new URL('..',import.meta.url)});
console.log('[PASS]',{legs,estimated,terminals:served.size,stations:stations.size,destinations:sites.size,roundTrips,railTrips,largest});
