import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { libraryAreas, initialArea, libraryFile } from '../public/journey/reading-areas.js';
import { libraryRows, selectLibraries } from '../public/journey/reading-catalog.js';
import { englishSite } from '../public/journey/heritage-directory-core.js';
import { distinctRooms } from '../scripts/journey/reading-rooms.mjs';
import { libraryPacks } from '../scripts/journey/reading-bake.mjs';
import { xz } from '../scripts/lib/korea-cells.mjs';

const read = path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const dictionary = JSON.parse(read('public/i18n/en.json'));
assert.equal(dictionary['공공도서관 장서와 열람석'],'Public library collections');
assert.match(read('public/quests/quests.js'),/guide\('공공도서관 장서와 열람석',[\s\S]{0,155}openReadingDirectory/);
const win = {__i18nStrict:false,__i18nDict:Promise.resolve({ok:true,json:async()=>dictionary})};
const context = vm.createContext({
  window:win, URL, fetch:()=>win.__i18nDict,
  document:{documentElement:{lang:'en',nodeType:0},baseURI:'http://localhost/'},
  MutationObserver:class { observe() {} disconnect() {} takeRecords() {return [];} },
});
vm.runInContext(read('public/i18n/i18n.js'),context);
await win.__i18n.enable();

const pins = JSON.parse(read('data/places/portal-regions.json')).groups.library.rows;
const source = JSON.parse(read('data/places/public-libraries.json'));
assert.deepEqual(source.fields,['pin','province','district','date','seats','books']);
const register = new Map();
for (const [index,,,stamp,seats,books] of source.rows) {
  const [name,lat,lon] = pins[index];
  const [x,z] = xz(lon,lat);
  if (!register.has(name)) register.set(name,[]);
  register.get(name).push({x,z,stamp,seats,books});
}

const origin = {x:45887,z:60658};
const decode = (page,name)=>libraryRows(page,name,origin,s=>englishSite(s,win.__i18n));
assert.equal(initialArea({position:origin},()=>({id:'충북 음성군'})),'충북');
assert.equal(initialArea({position:origin},()=>({id:'광주 동구'})),'전남광주');
assert.equal(initialArea({position:origin,cities:[{id:'세종',regions:[origin]}]}),'세종시');
const packs = libraryPacks();
assert.deepEqual(libraryAreas.map(([name])=>name),packs.map(p=>p.region));
const counties = new Set(), districts = new Set();
let total = 0, rural = 0, lookups = 0;
for (const {region,rows,bytes,gzip,text} of packs) {
  const file = libraryAreas.find(([area])=>area===region)[2];
  assert.equal(readFileSync(file,'utf8').replaceAll('\r\n','\n'),text);
  assert(bytes<=32768 && gzip<=10240);
  const translated = [];
  const list = libraryRows(JSON.parse(text),region,origin,name=>{
    translated.push(name);
    return englishSite(name,win.__i18n);
  });
  selectLibraries(list,{query:'도서관',order:'seats'});
  selectLibraries(list,{query:'ㄷㅅㄱ',books:10000});
  assert.equal(translated.length,0,region+' Korean browsing');
  for (const row of list.slice(0,5)) void row.en;
  assert.equal(translated.length,Math.min(list.length,5),region+' visible titles');
  assert.equal(list.length,rows.length);
  total += rows.length;
  let distance = -1;
  for (const r of list) {
    assert.ok(r.distance>=distance);
    distance = r.distance;
    const id = region+' '+r.area.name;
    districts.add(id);
    if (id.endsWith('군')) { rural++; counties.add(id); }
    assert.doesNotMatch(r.en,/[가-힣]/,r.name);
    assert.doesNotMatch(r.area.en,/[가-힣]/,id);
    assert.ok(selectLibraries(list,{query:r.name}).includes(r),r.name);
    assert.ok(selectLibraries(list,{query:r.en}).includes(r),r.en);
    const entries = register.get(r.name).filter(p=>Math.hypot(r.x-p.x,r.z-p.z)<=1);
    assert.equal(entries.length,1,r.name);
    const [entry] = entries;
    assert.deepEqual([r.date,r.seats,r.books],[entry.stamp,entry.seats,entry.books]);
  }
  const labels = list.length + new Set(list.map(r=>r.area.name)).size;
  assert.equal(translated.length,labels,region+' one translation per branch or district');
  selectLibraries(list,{query:'library'});
  assert.equal(translated.length,labels,region+' cached Latin query');
  for (const seats of [0,50,100,200]) for (const books of [0,10000,50000,100000]) {
    for (const order of ['near','seats','books']) {
      const expected = list.filter(r=>Number(r.seats)>=seats && Number(r.books)>=books);
      if (order!=='near') expected.sort((a,b)=>Number(b[order])-Number(a[order]) || a.distance-b.distance);
      assert.deepEqual(selectLibraries(list,{order,seats,books}),expected);
      lookups++;
    }
  }
}

const county = decode(JSON.parse(packs.find(p=>p.id==='cb').text),'충북');
const nearest = county[0];
assert.equal(nearest.name,'삼성도서관');
assert.equal(nearest.area.name,'음성군');
assert.deepEqual([nearest.seats,nearest.books,nearest.date],[70,13817,'2025-12-24']);
assert.ok(selectLibraries(county,{district:'음성군',query:'ㅅㅅㄷㅅㄱ'}).includes(nearest));
assert.ok(!selectLibraries(county,{query:nearest.name,seats:100}).includes(nearest));
assert.ok(!selectLibraries(county,{query:nearest.name,district:'진천군'}).includes(nearest));
const pin = ['삼성도서관','음성군',45887,60658,'2025-12-24',null,13817];
const valid = {v:1,region:'충북',rows:[pin]};
assert.equal(selectLibraries(decode(valid,'충북'),{seats:50}).length,0);
for (const [i,value] of [[0,'<invalid>'],[1,''],[2,Infinity],[3,1.2],[4,'2026-02-30'],
  [5,-1],[5,0],[6,10000001],[6,'12'],[6,null]]) {
  assert.throws(()=>decode({...valid,rows:[pin.with(i,value)]},'충북'));
}
for (const page of [{...valid,v:2},{...valid,region:'충남'},{...valid,rows:[pin,pin]},
  {...valid,rows:[]},{...valid,rows:Array(321).fill(pin)}]) assert.throws(()=>decode(page,'충북'));

const original = globalThis.fetch;
try {
  const signal = new AbortController().signal;
  globalThis.fetch = async()=>Response.json(valid);
  const page = await libraryFile('fixture',{signal});
  assert.deepEqual(await page.json(),valid);
  globalThis.fetch = async()=>new Response('x',{headers:{'content-length':'32769'}});
  await assert.rejects(libraryFile('fixture',{signal}));
  globalThis.fetch = async()=>new Response(new ReadableStream({start(controller) {
    controller.enqueue(new Uint8Array(32768));
    controller.enqueue(new Uint8Array(1));
    controller.close();
  }}));
  await assert.rejects(libraryFile('fixture',{signal}),/Oversized/);
  await assert.rejects(libraryFile('fixture',{signal:AbortSignal.abort()}),{name:'AbortError'});
} finally {
  globalThis.fetch = original;
}
const older = {region:'전남광주',values:['전라남도교육청장흥도서관','장흥군',-5965,320098,'2026-01-13']};
const later = {region:'전남광주',values:['전남광주통합특별시교육청장흥도서관','장흥군',-5959,320109,'2026-11-10']};
const nearby = {region:'전남광주',values:['정남진도서관','장흥군',-6300,320875,'2025-11-17']};
assert.deepEqual(distinctRooms([older,later,nearby]),[later,nearby]);
assert.deepEqual(distinctRooms([later,older]),[later]);
assert.deepEqual(distinctRooms([later,{...older,values:older.values.with(2,10000)}]),[]);
assert.deepEqual(distinctRooms([later,{...older,values:older.values.with(0,'다른도서관')}]),[]);
// The invalid Singwang position used to suppress a different library
// five metres away. Preserve the neighbor's own dated figures only.
const pohang = packs.find(pack=>pack.region==='경북').rows;
assert.deepEqual(pohang.filter(row=>row[0]==='어린이영어도서관'), [
  ['어린이영어도서관','포항시 남구',209751,173051,'2026-03-05',43,27492],
]);
assert(!pohang.some(row=>row[0]==='신광면/비학산 작은도서관'));
assert.equal(total,952);
assert.deepEqual(pohang.filter(row=>row[0]==='칠곡군립도서관'), [
  ['칠곡군립도서관','칠곡군',125434,176544,'2026-08-19',582,94567],
]);
assert(!pohang.some(row=>row[0]==='영양공공도서관' && row[2]===188231 && row[3]===100418));
assert.equal(districts.size,219);
assert.equal(counties.size,78);
assert.equal(rural,171);
console.log({total,districts:districts.size,counties:counties.size,rural,lookups});
