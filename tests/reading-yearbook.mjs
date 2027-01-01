import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import vm from 'node:vm';
import { libraryAreas } from '../public/journey/reading-areas.js';
import { englishSite } from '../public/journey/heritage-directory-core.js';
import { collectionRows, libraryRows, selectCollections, selectLibraries } from '../public/journey/reading-catalog.js';
import { yearbook } from '../scripts/journey/reading-yearbook.mjs';

const read = file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const dictionary = JSON.parse(read('public/i18n/en.json'));
const win = {__i18nStrict:false,__i18nDict:Promise.resolve({ok:true,json:async()=>dictionary})};
vm.runInNewContext(read('public/i18n/i18n.js'),{
  window:win, URL, fetch:()=>win.__i18nDict,
  document:{documentElement:{lang:'en',nodeType:0},baseURI:'https://local.test/'},
  MutationObserver:class { observe() {} disconnect() {} takeRecords(){return [];} }
});
await win.__i18n.enable();
const english = name=>englishSite(name,win.__i18n);
const origin = {x:0,z:0};
const sources = new Map(libraryAreas.map(([p,,url])=>[p,JSON.parse(readFileSync(url))]));
const groups = new Map([...sources].map(([p,page])=>[p,page.rows]));
const extras = yearbook(groups);
const ids = rows=>rows.map(row=>row.x+','+row.z);
let aliases = 0, holdings = 0, oldQueries = 0;
const allNames = new Set();

for (const [region,page] of sources) {
  assert.deepEqual(page.yearbook,extras.get(region));
  const old = libraryRows(page,region,origin,english);
  const rows = collectionRows(page,region,origin,english);
  const pins = list=>list.filter(r=>!r.yearbook);
  assert.deepEqual(ids(old),ids(pins(rows)));
  const legacy = {...page,yearbook:undefined};
  assert.deepEqual(collectionRows(legacy,region,origin,english),libraryRows(legacy,region,origin,english));
  const bytes = JSON.stringify(page)+'\n';
  assert(Buffer.byteLength(bytes)<=32768 && gzipSync(bytes).length<=10240);
  for (const row of old) {
    for (const query of [row.name,row.area.name+row.name,row.en]) {
      const filter = {query,district:row.area.name};
      assert.deepEqual(ids(pins(selectCollections(rows,filter))), ids(selectLibraries(old,filter)));
      oldQueries++;
    }
  }
  for (const order of ['near','seats','books']) {
    for (const seats of [0,50,100,200]) for (const books of [0,10000,50000,100000]) {
      const options = {order,seats,books};
      assert.deepEqual(ids(pins(selectCollections(rows,options))),ids(selectLibraries(old,options)));
    }
  }
  for (const row of rows) {
    if (row.alias) {
      const query = row.alias.name;
      aliases++;
      assert.doesNotMatch(row.alias.en,/[가-힣]/);
      assert.deepEqual(selectLibraries(old,{query}),[]);
      assert.deepEqual(selectCollections(rows,{query}),[row]);
      assert.deepEqual(selectCollections(rows,{query:query.replace(/\s/g,'')}),[row]);
      assert.deepEqual(selectCollections(rows,{query,district:'다른군'}),[]);
      assert.deepEqual(selectCollections(rows,{query:query+'분관'}),[]);
      assert.deepEqual(selectCollections(rows,{query,seats:10001}),[]);
      assert.deepEqual(selectCollections(rows,{query,books:10000001}),[]);
    }
    if (!row.yearbook) continue;
    holdings++;
    assert(!('x' in row || 'z' in row || 'distance' in row));
    assert.equal(row.date,'2026-01-01');
    assert.ok(row.seats>0 && row.books>0);
    assert.doesNotMatch(row.en,/[가-힣]/);
    const district = row.area.name;
    assert(district.endsWith('군'));
    assert(!allNames.has(row.name));
    allNames.add(row.name);
    for (const query of [row.name,row.en]) {
      assert(selectCollections(rows,{query,district}).includes(row));
      assert(!selectCollections(rows,{query,district,books:row.books+1}).includes(row));
    }
  }
}
assert.deepEqual([aliases,holdings],[14,14]);
assert.equal(oldQueries,[...groups.values()].reduce((n,rows)=>n+3*rows.length,0));
const gw = sources.get('강원');
// Repeated municipal dates may share validation, never a different date or pin.
const [a,b] = gw.rows;
const pair = (date,x=b[2],z=b[3])=>libraryRows({...gw,rows:[a,[b[0],b[1],x,z,date,b[5],b[6]]]},'강원',origin,english);
assert.equal(pair(a[4]).length,2);
for (const date of ['2026-02-29','2025-04-31','2025-00-01','2024-02-29','2027-01-01',null]) {
  assert.throws(()=>pair(date));
}
assert.throws(()=>pair(a[4],a[2],a[3]));
const sample = gw.yearbook.holdings[0];
for (const holdings of [[sample,sample],[sample.concat(0)],[['평창군','<img>',80,1200]],
  [['평창군','새 도서관',0,2000]],[['평창군','새 도서관',45.5,3000]]]) {
  assert.throws(()=>collectionRows({...gw,yearbook:{...gw.yearbook,holdings}},'강원',origin,english));
}
const gn = sources.get('경남');
const alias = gn.yearbook.aliases[0];
for (const aliases of [[alias,alias],[['거창군','없는 이름',alias[2]]]]) {
  assert.throws(()=>collectionRows({...gn,yearbook:{...gn.yearbook,aliases}},'경남',origin,english));
}
const data = JSON.parse(read('data/places/library-yearbook.json'));
const changed = JSON.parse(JSON.stringify(data));
changed.aliases[0][5]++;
assert.throws(()=>yearbook(groups,changed));
console.log({aliases,holdings,oldQueries});
