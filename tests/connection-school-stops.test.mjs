import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { dayOf, departures } from '../public/traffic-ext/bus-net.js';
import { districts } from '../public/journey/school-bus-index.js';
import { schoolRows, schoolRequest } from '../public/journey/school-bus-directory.js';
import { filterConnections, targets } from '../public/journey/connection-core.js';
import { areas } from '../public/journey/connection-index.js';
import { schools } from '../scripts/regional-services/schools.mjs';
import { loadAreas } from '../scripts/regional-services/areas.mjs';
import { townshipRoutes } from '../scripts/journey/township-links.mjs';
import { groundAt } from '../scripts/lib/korea-landcover.mjs';

const read = url=>JSON.parse(readFileSync(url));
const rounded = p=>[p.name,Math.round(p.x),Math.round(p.z)];
const gap = (stop,[,x,z])=>Math.hypot(stop.x-x,stop.z-z);
const start = {x:138941,z:-7728};
const sample = districts.find(([area])=>area==='강원 평창군');

test('every public stop matches the transfer hub, KOIES pin, active days and ordered bus tile', async()=>{
  const geo = loadAreas(), pins = new Set(), routes = new Map();
  const terms = new Set(areas.flatMap(([,,url])=>read(url).terms).map(row=>JSON.stringify(row)));
  for await (const p of schools()) pins.add(JSON.stringify(rounded(p)));
  const entries = new Map();
  for (const [area,id,url] of districts) {
    assert.equal(geo.names[id],area);
    assert.ok(!area.startsWith('서울') && !entries.has(area));
    const bytes = readFileSync(url);
    assert.ok(bytes.length<=40960 && gzipSync(bytes).length<=12288);
    const pack = JSON.parse(bytes);
    for (const line of pack.lines) routes.set(line[3],null);
    entries.set(area,pack);
  }
  for (const route of townshipRoutes()) if (routes.has(route.key)) {
    assert.equal(routes.get(route.key),null);
    routes.set(route.key,route);
  }
  let legs = 0, pairs = 0, both = 0, rural = 0, counties = 0;
  const sites = new Set(), hubs = new Set();
  for (const [area,data] of entries) {
    const rows = schoolRows(data,area,start);
    if (area.endsWith('군')) { rural += data.sites.length; counties++; }
    pairs += rows.pairs.length;
    both += filterConnections(rows.pairs,{both:true,day:1}).length;
    for (const hub of data.terms) {
      const key = JSON.stringify(hub);
      assert.ok(terms.has(key));
      hubs.add(key);
    }
    for (const [name,x,z,type] of data.sites) {
      assert.equal(type,'school');
      assert.equal(geo.names[geo.at(x,z)],area);
      const key = JSON.stringify([name,x,z]);
      assert.ok(pins.has(key) && !sites.has(key));
      sites.add(key);
    }
    for (const [h,s,back,l,a,b,first,last,i,n,next] of data.rows) {
      const [no,mask,est,key] = data.lines[l];
      const r = routes.get(key);
      assert.equal(r?.no,no);
      assert.equal(r.est,0);
      assert.equal(est,0);
      const j = i+n;
      assert.ok(i<j && !(i<r.turn && r.turn<j));
      assert.equal(mask,[1,6,0].reduce((m,d,k)=>m|(departures(dayOf(r,d)).length ? 1<<k : 0),0));
      const board = r.stops[i], alight = r.stops[j];
      assert.deepEqual(data.stops[a],rounded(board));
      assert.deepEqual(data.stops[next],rounded(r.stops[i+1]));
      assert.deepEqual(data.stops[b],rounded(alight));
      const stop = back?board:alight;
      assert.equal(geo.names[geo.at(stop.x,stop.z)],area);
      const near = gap(stop,data.sites[s]), transfer = gap(back?alight:board,data.terms[h]);
      assert.ok(near<=200 && transfer<=280);
      assert.deepEqual([first,last],(back?[near,transfer]:[transfer,near]).map(Math.round));
      for (const p of [board,alight]) assert.ok(groundAt(p.x,p.z).every(c=>c!==13 && c!==255));
      legs++;
    }
    for (const pair of rows.pairs) for (const [back,direction] of pair.legs.entries()) {
      for (const leg of direction) {
        assert.deepEqual(targets(pair,leg,back).map(([,p])=>p),[leg.board,leg.alight]);
      }
    }
  }
  assert.ok(entries.size>=90 && counties>=10 && sites.size>=1800 && rural>=75);
  console.log({districts:entries.size,schools:sites.size,hubs:hubs.size,counties,rural,legs,pairs,both});
});

test('school names filter the selected district without assigning a route to a campus', ()=>{
  const [area,,url] = sample;
  const parsed = schoolRows(read(url),area,start);
  const matches = filterConnections(parsed.pairs,{query:'진부 고등학교',day:1});
  assert.ok(matches.length && matches.every(row=>row.pair.site.name==='진부고등학교'));
  assert.equal(filterConnections(parsed.pairs,{query:'연천초등학교'}).length,0);
  for (const change of [
    p=>p.area='서울', p=>p.sites[0][3]='library', p=>p.lines[0][2]=1,
    p=>p.lines[0][2]=4, p=>p.rows[0][p.rows[0][2]?6:7]=201, p=>p.airports={},
  ]) {
    const broken = read(url);
    change(broken);
    assert.throws(()=>schoolRows(broken,area,start));
  }
});

test('stop requests enforce a decoded size limit and reject aborted responses', async t=>{
  const ok = readFileSync(sample[2]);
  const fetch = t.mock.method(globalThis,'fetch',async()=>new Response(ok));
  const signal = new AbortController().signal;
  assert.deepEqual(await (await schoolRequest(sample[2],{signal})).json(),read(sample[2]));
  fetch.mock.mockImplementation(async()=>new Response(new ReadableStream({
    start(c) { c.enqueue(new Uint8Array(40000)); c.enqueue(new Uint8Array(961)); c.close(); }
  })));
  await assert.rejects(schoolRequest(sample[2],{signal}),/40 KiB/);
  await assert.rejects(schoolRequest(sample[2],{signal:AbortSignal.abort()}),{name:'AbortError'});
});
