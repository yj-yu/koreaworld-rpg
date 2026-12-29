// Independently replay the stored departure, next stop, alighting stop,
// direction and day mask against the same game tiles used by bus service.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { tours } from '../public/journey/tour-index.js';
import { connections, filterConnections, serviceDay, tourCategories, tourLabels, acceptsPack, countyTour } from '../public/journey/connection-core.js';
import { joinTiles, dayOf, departures, EST } from '../public/traffic-ext/bus-net.js';
import { loadAreas } from '../scripts/regional-services/areas.mjs';
import { groundAt } from '../scripts/lib/korea-landcover.mjs';

const read = path => JSON.parse(readFileSync('public/'+path+'.json'));
const geo = loadAreas(), index = read('app-ext/regional-index');
const source = new Map(), checked = new Map(), groups = new Map();
const added = new Map(), prior = new Map();
const pins = new Set(), exact = new Set(), districts = new Set(), counties = new Set();
const key = values => JSON.stringify(values);
const pos = {x:130144,z:7344};
const dry = ({x,z}) => groundAt(x,z).every(c=>c!==13 && c!==255);
const stop = s => [s.name,Math.round(s.x),Math.round(s.z)];
let legs = 0, pairs = 0, largest = 0, returns = 0;
for (const type of Object.keys(tourLabels)) {
  for (const box of index.nearby[type]) {
    for (const row of read('korea/regional-pages/'+box.at(-1))) {
      source.set(key(row.slice(0,4)),index.areas[row[4]]);
    }
  }
}

for (const [area,,url] of tours) {
  assert.ok(!checked.has(area));
  const bytes = readFileSync(url);
  const pack = JSON.parse(bytes);
  assert.ok(bytes.length <= 200000);
  largest = Math.max(largest,gzipSync(bytes).length);
  checked.set(area,pack);
  assert.ok(acceptsPack(pack,true));
  assert.equal(pack.tour,pack.sites.some(s=>!Object.hasOwn(tourCategories,s[3])) ? countyTour : 1);
  const travel = read('data/connection-local/'+area);
  const terms = new Set(travel.terms.map(key));
  for (const t of pack.terms) assert.ok(terms.has(key(t)),t[0]);
  for (const site of pack.sites) {
    const [name,x,z] = site, code = key(site);
    assert.ok(source.has(code),name);
    const district = geo.names[geo.at(x,z)];
    assert.ok(district && !district.startsWith('서울') && dry({x,z}),name);
    assert.equal(district,source.get(code));
    if (Object.hasOwn(tourCategories,site[3])) {
      prior.set(code,site);
    } else {
      assert.ok(district.endsWith('군'),district);
      assert.ok(['market','traditional','park'].includes(site[3]));
      added.set(code,site);
    }
    pins.add(code);
    districts.add(district);
    if (district.endsWith('군')) counties.add(district);
  }
  const decoded = connections(pack,area,pos);
  const forward = filterConnections(decoded.pairs,{both:true});
  const reverse = filterConnections(decoded.pairs,{both:true,back:1});
  assert.deepEqual(forward.map(r=>r.pair),reverse.map(r=>r.pair));
  returns += forward.length;
  pairs += decoded.pairs.length;
  for (const row of pack.rows) {
    const line = pack.lines[row[3]];
    const region = line[3].split('/')[0];
    if (!groups.has(region)) groups.set(region,[]);
    groups.get(region).push({row,line,pack});
  }
}

// The same destination can appear in several departure regions. Across
// all packs there should be one distinct pin per nearby place.
const kept = [...prior.values()];
for (const site of added.values()) {
  const [name,x,z] = site;
  for (const [label,a,b] of kept) {
    const same = name.replace(/\s/g,'')===label.replace(/\s/g,'');
    assert.ok(Math.hypot(x-a,z-b)>=(same ? 500 : 75),name+' / '+label);
  }
  kept.push(site);
}
// A deployment can mix an old province response with the new index.
const legacy = checked.get('jeju');
assert.equal(legacy.tour,1);
assert.equal(acceptsPack(legacy,false),false);
assert.equal(acceptsPack({...legacy,tour:99},true),false);
assert.throws(()=>connections({...checked.get('gyeonggi'),tour:1},'gyeonggi',pos),/Unknown bus destination/);
const yeoncheon = connections(checked.get('gyeonggi'),'gyeonggi',pos);
const numbered = query=>filterConnections(yeoncheon.pairs,{query,back:1});
const park = numbered('전곡근린공원 56-1');
assert.ok(park.some(({routes})=>routes.some(leg=>leg.line.no==='56-1')));
assert.deepEqual(numbered('전곡근린공원 561'),park);
for (const [query,type,back] of [['전곡전통시장','traditional',0],['전곡근린공원','park',1]]) {
  const matches = filterConnections(yeoncheon.pairs,{query,back});
  assert.ok(matches.some(row=>row.pair.site.name===query && row.pair.site.type===type));
  assert.equal(filterConnections(yeoncheon.pairs,{query,back,category:'attraction'}).length,0);
}

for (const [region,entries] of groups) {
  const dir = 'bus/'+region+'/';
  const routes = joinTiles(read(dir+'index').map(id=>read(dir+'t_'+id)));
  for (const {row,line,pack} of entries) {
    const [t,s,back,,a,b,first,last,start,count,next] = row;
    const terminal = pack.terms[t], site = pack.sites[s];
    const [number,days,est,id] = line;
    const r = routes.get(id.slice(region.length+1));
    assert.ok(r && r.no===number && r.est===est,id);
    assert.equal(est & EST.stops,0);
    if (!est) exact.add(key(site));
    for (const day of [1,6,0]) assert.equal(Boolean(days & serviceDay(day)),departures(dayOf(r,day)).length>0, id+' day '+day);
    const end = start+count;
    assert.ok(start>=0 && count>0 && count<=100 && end<r.stops.length);
    assert.ok(!(start<r.turn && r.turn<end));
    const boarding = r.stops[start], alighting = r.stops[end];
    assert.deepEqual(stop(boarding),pack.stops[a]);
    assert.deepEqual(stop(alighting),pack.stops[b]);
    assert.deepEqual(stop(r.stops[start+1]),pack.stops[next]);
    const destination = back?boarding:alighting;
    assert.equal(geo.names[geo.at(destination.x,destination.z)],source.get(key(site)));
    for (const [p,point,gap,max] of [[back?alighting:boarding,terminal,back?last:first,280],
        [destination,site,back?first:last,250]]) {
      const distance = Math.hypot(p.x-point[1],p.z-point[2]);
      assert.ok(dry(p) && distance<=max);
      assert.equal(Math.round(distance),gap);
    }
    legs++;
  }
}

const gangwon = checked.get('gangwon');
const loaded = connections(gangwon,'gangwon',pos,n=>n==='봉황마을'?'Bonghwang village':n);
const ko = filterConnections(loaded.pairs,{query:'봉황마을',category:'village',both:true});
assert.ok(ko.length && ko[0].pair.terminal.name==='대화터미널');
assert.deepEqual(filterConnections(loaded.pairs,{query:'Bonghwang 대화터미널',both:true}),ko);
const malformed = structuredClone(gangwon);
malformed.lines[0][2] |= EST.stops;
assert.throws(()=>connections(malformed,'gangwon',pos),/sequence/);
assert.ok(legs>=6000 && pairs>=1900 && returns>=1400 && pins.size>=540 && exact.size>=310);
assert.ok(districts.size>=100 && counties.size>=12 && largest<=60000);
// Semantic checks above audit existing legs. Rebuild in memory to catch missing new links too.
execFileSync(process.execPath, ['scripts/journey/tour-bake.mjs','--check'], {cwd:new URL('..',import.meta.url)});
console.log('Verified', {legs,pairs,returns,sites:pins.size,exact:exact.size,districts:districts.size,
  counties:counties.size,largest});
