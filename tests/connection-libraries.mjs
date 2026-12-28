import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { dayOf, departures } from '../public/traffic-ext/bus-net.js';
import { districts } from '../public/journey/library-bus-index.js';
import { libraryRows } from '../public/journey/library-bus-directory.js';
import { categories, filterConnections, targets } from '../public/journey/connection-core.js';
import { inputs, services, sameDistrict } from '../scripts/journey/library-links.mjs';
import { loadAreas } from '../scripts/regional-services/areas.mjs';
import { groundAt } from '../scripts/lib/korea-landcover.mjs';

assert.equal(categories.library,'공공도서관');
assert.ok(!Object.keys(categories).includes('library'));
assert.ok(sameDistrict('경기 성남시 중원구','경기도','성남시'));
assert.ok(!sameDistrict('경기 성남시 중원구','경기도','분당구'));
assert.ok(!sameDistrict('대구 북구','부산광역시','북구'));
assert.ok(sameDistrict('세종시','세종특별자치시','세종시'));
const geo = loadAreas();
const points = inputs(geo);
const raw = new Map();
const routes = new Map();
const start = {x:124983,z:21844};
const sites = new Set(), areas = new Set();
let legs = 0, pairs = 0, returns = 0, counties = 0, rural = 0;
for (const [area,id,url] of districts) {
  assert.ok(!areas.has(area) && !area.startsWith('서울'));
  areas.add(area);
  assert.equal(geo.names[id],area);
  const bytes = readFileSync(url);
  assert.ok(bytes.length<=32000 && gzipSync(bytes).length<=10000);
  const data = JSON.parse(bytes);
  raw.set(area,data);
  for (const line of data.lines) routes.set(line[3],null);
}
for (const route of services()) if (routes.has(route.key)) {
  assert.equal(routes.get(route.key),null);
  routes.set(route.key,route);
}
const rounded = s=>[s.name,Math.round(s.x),Math.round(s.z)];
const distance = (stop,[,x,z])=>Math.hypot(x-stop.x,z-stop.z);
for (const [area,data] of raw) {
  const parsed = libraryRows(data,area,start);
  pairs += parsed.pairs.length;
  returns += filterConnections(parsed.pairs,{both:true,day:1}).length;
  if (area.endsWith('군')) {
    counties++;
    rural += data.sites.length;
  }
  for (const [name,x,z,type] of data.sites) {
    assert.equal(type,'library');
    assert.ok(points.sites.some(p=>p.name===name && p.x===x && p.z===z && p.area===area));
    assert.ok(!sites.has(x+'/'+z));
    sites.add(x+'/'+z);
  }
  for (const [t,p,back,line,a,b,first,last,i,n,next] of data.rows) {
    const [no,mask,est,key] = data.lines[line];
    const route = routes.get(key);
    assert.equal(route?.no,no);
    assert.equal(est,0);
    assert.equal(route.est,0);
    const j = i+n;
    assert.ok(i<j && !(i<route.turn && route.turn<j));
    assert.equal(mask,[1,6,0].reduce((m,day,k)=>m|(departures(dayOf(route,day)).length ? 1<<k : 0),0));
    const from = route.stops[i], to = route.stops[j];
    assert.deepEqual(data.stops[a],rounded(from));
    assert.deepEqual(data.stops[next],rounded(route.stops[i+1]));
    assert.deepEqual(data.stops[b],rounded(to));
    const site = back ? from : to, hub = back ? to : from;
    assert.equal(geo.names[geo.at(site.x,site.z)],area);
    for (const stop of [from,to]) assert.ok(groundAt(stop.x,stop.z).every(c=>c!==13 && c!==255));
    const h = distance(hub,data.terms[t]), s = distance(site,data.sites[p]);
    assert.ok(h<=280 && s<=250);
    assert.deepEqual([first,last],(back ? [s,h] : [h,s]).map(Math.round));
    legs++;
  }
}
const sample = raw.get('강원 평창군');
const results = filterConnections(libraryRows(sample,'강원 평창군',start).pairs,{query:'평창교육도서관',day:1});
assert.ok(results.length);
const {pair,routes:choices} = results[0];
assert.equal(targets(pair,choices[0],0)[2][1],pair.site);
assert.equal(targets(pair,choices[0],1)[2][1],pair.terminal);
assert.throws(()=>libraryRows(sample,'다른 군',start));
for (const flag of [1,2,4]) {
  const bad = structuredClone(sample);
  bad.lines[0][2] = flag;
  assert.throws(()=>libraryRows(bad,'강원 평창군',start));
}
assert.ok(legs>2000 && sites.size>=250 && areas.size>=70 && returns>300);
console.log({legs,pairs,returns,sites:sites.size,districts:areas.size,counties,rural});
