import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import test from 'node:test';
import { dayOf,departures } from '../public/traffic-ext/bus-net.js';
import { parkBuses } from '../public/app-ext/regional/district/park-bus-index.js';
import { checkPack,parkList,parkTrips } from '../public/app-ext/regional/district/park-bus-core.js';
import { parkEndpoints,parkServices,namedPark } from '../scripts/journey/park-links.mjs';
import { loadAreas } from '../scripts/regional-services/areas.mjs';
import { groundAt } from '../scripts/lib/korea-landcover.mjs';

test('Exclude numbered planning labels, closed or residential locations',()=>{
  for (const name of ['제14호공원','근린공원/19','아파트 정원','조성중인 문화공원']) assert.ok(!namedPark(name));
  assert.ok(namedPark('강하 체육공원'));
});

function checkFilters(pack) {
  for (const back of [0,1]) for (const strict of [false,true]) for (const day of [1,2,4]) {
    const state = {pack,back,strict,day,pos:{x:0,z:0}};
    const available = new Set(parkList(state).map(p=>p.id));
    for (const [i,p] of pack.parks.entries()) {
      const expected = new Set();
      for (const [h,b,l] of pack.legs.slice(p[5],p[5]+p[6])) {
        const [no,mask,est] = pack.lines[l];
        if (b===back && (mask&day) && (!strict || !est)) expected.add(h+'/'+no);
      }
      assert.equal(available.has(i),expected.size>0);
      const choices = parkTrips(state,i);
      assert.equal(choices.length,expected.size);
      assert.deepEqual(new Set(choices.map(([h,,l])=>h+'/'+pack.lines[l][0])),expected);
    }
  }
}

test('Every park leg is present in playable bus tiles, with independent return evidence',()=>{
  const geo = loadAreas();
  const {hubs,parks} = parkEndpoints(geo);
  const routes = new Map(), packs = [], seen = new Set();
  for (const [id,url] of Object.entries(parkBuses)) {
    const bytes = readFileSync(url);
    assert.ok(bytes.length<=55000 && gzipSync(bytes).length<=16000);
    const pack = checkPack(JSON.parse(bytes),Number(id),geo.names[id]);
    assert.ok(!pack.area.startsWith('서울'));
    packs.push(pack);
    for (const line of pack.lines) routes.set(line[3],null);
  }
  for (const route of parkServices()) if (routes.has(route.key)) {
    assert.equal(routes.get(route.key),null);
    routes.set(route.key,route);
  }
  const rounded = s=>[s.name,Math.round(s.x),Math.round(s.z)];
  const gap = (a,b)=>Math.hypot(a.x-b[1],a.z-b[2]);
  let legs = 0, documented = 0, strictSites = 0, rural = 0, counties = 0, pairs = 0, returns = 0;
  for (const pack of packs) {
    const service = new Map();
    if (pack.area.endsWith('군')) {
      counties++;
      rural += pack.parks.length;
    }
    for (const [n,x,z,c,t] of pack.hubs) {
      assert.ok(hubs.some(h=>h.name===n && h.x===x && h.z===z && h.county===c && Number(h.type==='station')===t));
    }
    for (const [id,p] of pack.parks.entries()) {
      const [name,x,z,type,date,start,n] = p;
      assert.ok(!seen.has(x+'/'+z));
      seen.add(x+'/'+z);
      const source = parks.find(v=>v.name===name && v.x===x && v.z===z && v.district===pack.district);
      assert.equal(source.reference.type,type);
      assert.equal(source.reference.date,date);
      let strict = false;
      for (const [h,back,l,a,b,next,first,last,i,count] of pack.legs.slice(start,start+n)) {
        const [no,mask,est,key] = pack.lines[l];
        const r = routes.get(key);
        assert.equal(r.no,no);
        assert.equal(r.est,est);
        assert.equal(est&1,0);
        const j = i+count;
        assert.ok(i<j && !(i<r.turn && r.turn<j));
        assert.equal(mask,[1,6,0].reduce((m,d,k)=>m|(departures(dayOf(r,d)).length?1<<k:0),0));
        const from = r.stops[i], to = r.stops[j];
        assert.deepEqual(pack.stops[a],rounded(from));
        assert.deepEqual(pack.stops[next],rounded(r.stops[i+1]));
        assert.deepEqual(pack.stops[b],rounded(to));
        const hub = back?to:from, site = back?from:to;
        for (const stop of [from,to]) assert.ok(groundAt(stop.x,stop.z).every(c=>c!==13 && c!==255));
        assert.equal(geo.names[geo.at(site.x,site.z)],pack.area);
        const left = gap(hub,pack.hubs[h]), right = gap(site,p);
        assert.ok(left<=280 && right<=200);
        assert.deepEqual([first,last],(back?[right,left]:[left,right]).map(Math.round));
        const pair = id+'/'+h;
        if (!service.has(pair)) service.set(pair,[0,0]);
        service.get(pair)[back] |= mask;
        if (!est) { documented++; strict = true; }
        legs++;
      }
      if (strict) strictSites++;
    }
    pairs += service.size;
    returns += [...service.values()].filter(([out,back])=>out&back&1).length;
    checkFilters(pack);
  }
  assert.ok(seen.size>900 && packs.length>100 && counties>=8 && legs>7500);
  console.log({parks:seen.size,districts:packs.length,rural,counties,legs,documented,strictSites,pairs,returns});
});
