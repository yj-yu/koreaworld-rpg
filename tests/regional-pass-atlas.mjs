import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {assemble,build,packAtlas,sourceRoutes} from '../scripts/regional-pass/atlas-build.mjs';
import {
  areaProgress,categoryFor,decodeAtlas,loadAtlas,makeDirectory,nearestStarts
} from '../public/journey/regional-pass/atlas-index.js';
import {CITY_DATA} from '../public/journey/city-data.js';
import {toWorld} from '../scripts/heritage-kr/ground.mjs';

const stats = build(true);
const pack = JSON.parse(readFileSync(new URL('../public/data/regional-pass/atlas.json',import.meta.url)));
const routes = sourceRoutes();
const areas = decodeAtlas(pack);
assert.equal(stats.routes,routes.length);
assert.equal(stats.areas,areas.length);
assert.ok(stats.areas>=131);
assert.ok(stats.routes>=320);
assert.ok(stats.gzip<=9000);

const byId = new Map(routes.map(route=>[route.id,route]));
const byArea = new Map(areas.map(a=>[a.area,a]));
// Province-level municipalities outside Gyeonggi now all have a departure.
for (const {id} of CITY_DATA.cities) {
  if (/^(강원|경남|경북|전남|전북|제주|충남|충북) /.test(id))
    assert.ok(byArea.has(id), 'missing regional stamps: '+id);
}
const references = areas.flatMap(area=>area.routes);
assert.equal(references.length,routes.length);
assert.equal(byId.size,routes.length);
assert.equal(byArea.size,areas.length);
for (const ref of references) {
  const route = byId.get(ref.id);
  assert.ok(route,ref.id);
  assert.deepEqual([ref.lat,ref.lon],route.stops[0].slice(2,4));
  if (ref.ko) assert.deepEqual([ref.ko,ref.en],route.stops[0].slice(0,2));
}
const categories = new Set(references.map(ref=>ref.category));
assert.deepEqual(categories,new Set(['tourism','trails','bus','ferry','delivery']));
for (const id of [null,undefined,123,'bus-','test-bus','cargo-../','tourism-!']) {
  assert.equal(categoryFor(id),null);
}
for (const [area,id] of [
  ['제주 서귀포시','bus-jeju-folk'],
  ['제주 제주시','bus-jeju-stone'],
  ['전남 여수시','ferry-nangdo'],
  ['경기 양평군','bus-yangpyeong-art'],
  ['충북 충주시','bus-chungju-rowing'],
  ['강원 평창군','cargo-pyeongchang']
]) assert.ok(byArea.get(area).routes.some(ref=>ref.id===id));

const empty = new Set();
const directory = makeDirectory(areas,{done:empty,favorites:empty});
assert.equal(directory.near,false);
assert.equal(directory.started,0);
assert.equal(directory.finished,0);
assert.equal(directory.find().total,stats.areas);
assert.equal(directory.find({filter:'empty'}).total,stats.areas);
assert.equal(directory.find({filter:'saved'}).total,0);
assert.equal(directory.find({filter:'finished'}).total,0);
assert.equal(directory.find({filter:'started'}).total,0);
// Pasted addresses use both the former and current province names.
const official = {
  강원:['강원도','강원특별자치도'], 경기:['경기도'],
  충남:['충청남도'], 충북:['충청북도'], 경남:['경상남도'], 경북:['경상북도'],
  전남:['전라남도'], 전북:['전라북도','전북특별자치도'],
  제주:['제주도','제주특별자치도'], 대구:['대구광역시'], 울산:['울산광역시']
};
for (const area of areas) {
  const district = area.area.split(' ')[1];
  for (const name of official[area.province]) {
    for (const query of [name+district, district+' '+name]) {
      const result = directory.find({query});
      assert.equal(result.total,1,query);
      assert.equal(result.items[0].area,area,query);
    }
  }
}
assert.equal(directory.find({query:'경상남도 고ㅅ'}).items[0].area.area,'경남 고성군');
assert.equal(directory.find({query:'고성'}).total,2);
assert.equal(directory.find({query:'고성 강원'}).items[0].area.area,'강원 고성군');
assert.equal(directory.find({query:'고ㅅ ㄱ원'}).items[0].area.area,'강원 고성군');
assert.equal(directory.find({query:'고ㅅ 경ㄴ'}).items[0].area.area,'경남 고성군');
assert.equal(directory.find({query:'고ㅅ.*'}).total,0);
for (const area of areas) {
  const query = area.area.replace(/ ([가-힣])/,(_,c)=>
    ' '+'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((c.charCodeAt(0)-0xac00)/588)]);
  assert.ok(directory.find({query}).items.some(item=>item.area===area),query);
}
assert.equal(directory.find({query:'Goseong Gyeongnam'}).items[0].area.area,'경남 고성군');
assert.equal(directory.find({query:'강원'.normalize('NFD'),province:'전남'}).total,0);
assert.equal(directory.find({province:'서울'}).total,0);
assert.equal(directory.find({filter:'constructor'}).total,areas.length);

let total = 0;
for (const [province,group] of directory.provinces) {
  assert.ok(group.count);
  assert.equal(group.started,0);
  assert.equal(group.finished,0);
  total += group.count;
  const subset = directory.find({province});
  assert.equal(subset.total,group.count);
  const hits = [];
  for (let page=0;page<subset.pages;page++) {
    const result = directory.find({province,page});
    assert.equal(result.index,page);
    assert.ok(result.items.length>0 && result.items.length<=6);
    for (const entry of result.items) {
      assert.equal(entry.area.province,province);
      hits.push(entry.area.area);
    }
  }
  assert.equal(new Set(hits).size,group.count);
}
assert.equal(total,areas.length);
assert.equal(directory.find({page:-20}).index,0);
assert.equal(directory.find({page:1e6}).index,directory.find().pages-1);

const county = byArea.get('강원 평창군');
const origin = county.routes[0];
const [x,z] = toWorld(origin.lat,origin.lon);
const position = {x,z};
const favorites = new Set([origin.id,'retired-route']);
const done = new Set([origin.id]);
const progress = areaProgress(county,done,favorites);
assert.equal(progress.completed,1);
assert.equal(progress.saved,1);
assert.ok(progress.types>=3);
assert.equal(progress.visited,1);
assert.equal(progress.finished,false);
const state = {done,favorites,position,toXZ:toWorld};
const nearby = makeDirectory(areas,state);
assert.equal(nearby.started,1);
assert.equal(nearby.finished,0);
assert.equal(nearby.find({near:true}).items[0].area,county);
assert.equal(nearby.find({near:true}).items[0].km,0);
assert.equal(nearby.find({filter:'saved'}).total,1);
assert.equal(nearby.find({filter:'started'}).total,1);
assert.equal(nearby.find({filter:'empty'}).total,areas.length-1);
assert.equal(nearby.find({filter:'multi'}).total,areas.filter(a=>new Set(a.routes.map(r=>r.category)).size>1).length);
const starts = nearestStarts(county,position,toWorld);
assert.equal(starts[0].km,0);
for (let page=0;page<nearby.find().pages;page++) {
  for (const entry of nearby.find({page,near:true}).items) {
    assert.equal(entry.km,nearestStarts(entry.area,position,toWorld)[0].km);
  }
}
for (let i=1;i<starts.length;i++) assert.ok(starts[i-1].km<=starts[i].km);
assert.equal(nearestStarts(county,null,toWorld)[0].km,null);

for (const route of county.routes) done.add(route.id);
const finished = makeDirectory(areas,state);
assert.equal(finished.finished,1);
assert.equal(finished.provinces.get(county.province).finished,1);
assert.equal(finished.find({filter:'finished'}).items[0].area,county);
assert.equal(finished.find({filter:'started'}).total,0);
const all = makeDirectory(areas,{done:new Set(byId.keys()),favorites});
assert.equal(all.started,areas.length);
assert.equal(all.finished,areas.length);

// A tab with a cached v1 directory must see the same IDs, coordinates,
// bilingual names, order and optional checkpoint labels as a fresh tab.
const originalPack = assemble(routes);
assert.deepEqual(areas,decodeAtlas(originalPack));
assert.deepEqual(pack,packAtlas(originalPack));
const valid = originalPack.areas[0];
const row = valid[2][0];
const withRef = ref=>({v:1,areas:[[valid[0],valid[1],[ref]]]});
for (const broken of [
  null,{}, {v:2,areas:[valid]}, {v:1,areas:[]},
  {v:1,areas:[valid,valid]},
  {v:1,areas:[['',valid[1],[row]]]},
  {v:1,areas:[[valid[0],'<>',[row]]]},
  {v:1,areas:[[valid[0],valid[1],[row,row]]]},
  withRef([]),withRef([row[0],null,127]),withRef([row[0],35,Infinity]),
  withRef(['unknown-route',36,127]),withRef([row[0],35,127,'x']),
  withRef([row[0],35,127,'<tag>','stop'])
]) assert.throws(()=>decodeAtlas(broken),/Invalid regional/);
assert.throws(()=>assemble([{id:'tourism-unmapped',stops:[]}]),/No district/);

const packedArea = point=>({v:2,groups:[['강원','Gangwon',[['강릉시','Gangneung',[point]]]]]});
for (const code of [null,-1,1.5,'100',NaN,Infinity,61e12,8000001]) {
  assert.throws(()=>decodeAtlas(packedArea([row[0],code])),/Invalid regional/);
}
for (const code of [0,60000008000000]) {
  const ref = decodeAtlas(packedArea([row[0],code]))[0].routes[0];
  assert.deepEqual([ref.lat,ref.lon],code ? [39,132] : [33,124]);
}
for (const invalid of [null,[],['강원',null,[]],['강원','Gangwon',[[null,'City',[row]]]]]) {
  assert.throws(()=>decodeAtlas({v:2,groups:[invalid]}),/Invalid regional/);
}
assert.throws(()=>packAtlas({areas:[[valid[0],valid[1],[[row[0],35.1234567,127]]]]}),/precision/);

const original = globalThis.fetch;
try {
  let requests = 0;
  globalThis.fetch = async (url,{signal})=>{
    requests++;
    assert.ok(url.pathname.endsWith('/data/regional-pass/atlas.json'));
    signal.throwIfAborted();
    return Response.json(pack);
  };
  const controller = new AbortController();
  assert.equal((await loadAtlas(controller.signal)).length,areas.length);
  controller.abort();
  await assert.rejects(loadAtlas(controller.signal),{name:'AbortError'});
  assert.equal(requests,2);
  globalThis.fetch = async()=>new Response(null,{status:503});
  await assert.rejects(loadAtlas(new AbortController().signal),/503/);
} finally {
  globalThis.fetch = original;
}

// Full checkpoint search is opt-in. Reuse the same published packs as the
// theme views and ensure every stop is reachable in both languages.
const {checkpointIndex,lookup} = await import('../public/journey/regional-pass/checkpoint-search.js');
const sections = new Map([...categories].map(key=>[key,[key,key,
  ()=>import('../public/journey/regional-pass/'+key+'.js')]]));
try {
  globalThis.fetch = async url=>Response.json(JSON.parse(readFileSync(url)));
  const signal = new AbortController().signal;
  const {rows,missing} = await checkpointIndex(areas,sections,signal);
  assert.equal(missing.size,0);
  assert.equal(rows.length,stats.routes);
  for (const {route} of rows) {
    assert.deepEqual(route.stops,byId.get(route.id).stops);
    for (const stop of route.stops) for (const query of stop.slice(0,2)) {
      const found = lookup(rows,query).find(hit=>hit.row.route===route);
      assert.ok(found,route.id+' '+query);
    }
  }
  const hit = lookup(rows,'충청남도 ㅈ림사지')[0];
  assert.equal(hit.row.route.id,'tourism-buyeo');
  assert.equal(hit.index,1);
  assert.equal(hit.km,null);
  assert.equal(lookup(rows,'정림사지 동헌').length,0);
  assert.equal(lookup(rows,'BUsOsANseong')[0].index,3);
  const ordered = lookup(rows,'',{x:0,z:0},(x,z)=>[x,z]);
  assert.ok(ordered.every((r,i)=>!i || ordered[i-1].km<=r.km));
  // A district can have an unexpanded theme. Keep the other complete
  // themes usable even when every subsequent request fails.
  const ready = new Map(rows.map(row=>[row.category,row.routes]));
  const base = (await sections.get('bus')[2]()).routes;
  ready.set('bus',base);
  const requested = [];
  const offline = await checkpointIndex(areas,sections,signal,async key=>{
    requested.push(key);
    throw Error('offline');
  },ready);
  assert.deepEqual(requested,['bus']);
  assert.deepEqual(offline.missing,new Set(['bus']));
  assert.equal(offline.rows.length,rows.length-rows.filter(r=>r.category==='bus').length+base.length);
  assert.ok(offline.rows.every(r=>r.category==='bus' ? !r.routes : r.routes===ready.get(r.category)));
  const partial = await checkpointIndex(areas,sections,signal,async()=>{throw Error('offline');});
  assert.deepEqual(partial.missing,categories);
  assert.ok(partial.rows.every(row=>row.routes===undefined));
  assert.ok(rows.every(row=>row.routes.includes(row.route)));
  assert.ok(lookup(partial.rows,'정림사지').length);
  const controller = new AbortController();
  await assert.rejects(checkpointIndex(areas,sections,controller.signal,async()=>{
    controller.abort();
    return [];
  }),{name:'AbortError'});
} finally {
  globalThis.fetch = original;
}
console.log('Regional directory validated',stats);
