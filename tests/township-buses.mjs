// Independent consumer checks use the same timetable classes as the game.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { areas } from '../public/journey/connection-index.js';
import { filterConnections } from '../public/journey/connection-core.js';
import { townshipHubs } from '../public/journey/township-index.js';
import { townshipHubs as villageHubs } from '../public/journey/township-villages.js';
import { signKinds,villageKinds,readTownship } from '../public/journey/township-bus.js';
import { townshipInputs,occupiedGrid } from '../scripts/journey/township-sites.mjs';
import { townshipRoutes } from '../scripts/journey/township-links.mjs';
import { dayOf,departures } from '../public/traffic-ext/bus-net.js';

const grid = occupiedGrid();
const key = (x,z)=>x+','+z;
for (const villages of [false,true]) {
  const directory = villages ? villageHubs : townshipHubs;
  const kinds = villages ? villageKinds : signKinds;
  const {sites,locate,geo} = townshipInputs(villages);
  const pin = new Map(sites.map(p=>[key(p.x,p.z),p]));
  const lines = new Map();
  const seen = new Map(), destinations = new Set();
  const data = [];
  for (const [area] of areas) {
    for (const [hub,url] of directory(area)) {
      const text = readFileSync(url);
      assert.ok(text.length<=50000 && gzipSync(text).length<=14000);
      const pack = JSON.parse(text);
      assert.equal(pack.terms.length,1);
      for (const [,,,id] of pack.lines) lines.set(id,null);
      data.push({pack,area,hub});
    }
  }
  for (const r of townshipRoutes()) if (lines.has(r.key)) lines.set(r.key,r);
  const pos = {x:0,z:0};
  const transfer = data[0];
  const decode = (p,h=transfer.hub)=>readTownship(p,transfer.area,h,pos,undefined,kinds);
  assert.throws(()=>decode({...transfer.pack,township:2}));
  assert.throws(()=>decode(transfer.pack,['wrong',...transfer.hub.slice(1)]));
  assert.throws(()=>decode({...transfer.pack,lines:[['1',1,1]]}));
  assert.equal(directory('unknown').length,0);

  // JSON serializes rounded negative zero at the map meridian as zero.
  const checkStop = (point,stop)=>assert.deepEqual(point,[stop.name,Math.round(stop.x)+0,Math.round(stop.z)+0]);
  let count = 0;
  for (const {pack,area,hub} of data) {
    const {pairs} = readTownship(pack,area,hub,pos,undefined,kinds);
    assert.equal(pairs.length,pack.sites.length);
    for (const [name,x,z,type] of pack.sites) {
      const site = pin.get(key(x,z));
      assert.equal(site.type,type);
      assert.ok(name.endsWith(site.name));
      if (seen.has(site.id)) continue;
      assert.ok(!grid.close(site));
      grid.add(site);
      seen.set(site.id,site);
    }
    for (const [t,s,back,l,a,b,first,last,start,n,next] of pack.rows) {
      assert.equal(t,0);
      const [no,days,est,id] = pack.lines[l];
      const route = lines.get(id);
      assert.equal(route.no,no);
      assert.equal(route.est,est);
      assert.ok(!(est&1));
      const mask = [1,6,0].reduce((m,day,i)=>m|(departures(dayOf(route,day)).length?1<<i:0),0);
      assert.equal(mask,days);
      const from = route.stops[start], to = route.stops[start+n];
      checkStop(pack.stops[a],from);
      checkStop(pack.stops[b],to);
      checkStop(pack.stops[next],route.stops[start+1]);
      const [,x,z] = pack.sites[s], site = pin.get(key(x,z));
      const placeStop = back ? from : to, hubStop = back ? to : from;
      assert.equal(locate(placeStop.x,placeStop.z),site.town);
      assert.equal(geo.names[geo.at(placeStop.x,placeStop.z)],site.district);
      const d = Math.hypot(placeStop.x-x,placeStop.z-z);
      const transfer = Math.hypot(hubStop.x-hub[1],hubStop.z-hub[2]);
      assert.ok(d<=250 && transfer<=280);
      assert.equal(Math.round(d),back?first:last);
      assert.equal(Math.round(transfer),back?last:first);
      count++;
    }
    for (const day of [1,2,4]) for (const timed of [false,true]) for (const back of [0,1]) {
      const valid = leg=>(leg.line.days&day) && (!timed || !(leg.line.est&6));
      const expected = pairs.filter(p=>p.legs[back].some(valid) && p.legs[1-back].some(valid));
      const rows = filterConnections(pairs,{day,timed,back,both:true});
      assert.deepEqual(rows.map(r=>r.pair),expected);
      for (const {routes,pair} of rows) {
        assert.ok(routes.length<=3 && routes.every(valid));
        if (!timed && day===1) destinations.add(key(pair.site.x,pair.site.z));
      }
    }
  }
  assert.deepEqual(new Set([...seen.values()].map(p=>p.type)),new Set(Object.keys(kinds)));
  assert.throws(()=>readTownship(transfer.pack,transfer.area,transfer.hub,pos,undefined,villages ? signKinds : villageKinds));
  if (villages) {
    assert.ok(seen.size>=1000 && count>=7800 && destinations.size>=800);
    assert.ok([...seen.values()].filter(p=>p.district.endsWith('군')).length>=250);
  } else {
    assert.ok(seen.size>=750 && count>=7500 && destinations.size>=650);
  }
  console.log('Township services verified',data.length,'hubs',seen.size,'signs',count,'legs',destinations.size,'weekday round trips');
}
