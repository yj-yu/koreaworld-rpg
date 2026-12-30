import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { museumDetails, packFacts, pageFacts } from '../scripts/journey/museum-details.mjs';
import { amenities, describe, facilities, operator, operators, museumRows, findMuseums,
  sources } from '../public/journey/museum-directory-core.js';

const root = fileURLToPath(new URL('../',import.meta.url));
const read = url=>JSON.parse(readFileSync(url,'utf8'));
const source = read(new URL('../data/places/museum-facilities.json',import.meta.url));
const entries = new Map(source.rows.map(row=>[JSON.stringify(row.slice(0,3)),row.slice(3)]));
const lookup = museumDetails(root);
const at = {x:0,z:0};
const project = (lat,lon)=>[Math.round(lat*1e6),Math.round(lon*1e6)];
const seen = new Set(), counties = new Set();
const coverage = Array(6).fill(0);
let accessRows = 0, countyRows = 0;
let total = 0, detailed = 0, rural = 0, selections = 0;
for (const [province,,url] of sources) {
  const page = read(url);
  const expectedPage = pageFacts(page.rows,lookup);
  assert.deepEqual(page.facts,expectedPage.facts);
  assert.deepEqual(page.mobility,expectedPage.mobility);
  assert.ok(page.facts.every(code=>code<2**24));
  const rows = museumRows(page,province,at,project,x=>x);
  for (const [ward,indices] of Object.entries(page.wards ?? {})) {
    for (const i of indices) {
      const [city,name,lat,lon] = page.rows[i];
      const query = [city,ward,name].join(' ');
      const hits = findMuseums(rows,{province,query});
      assert.deepEqual(hits.map(row=>[row.x,row.z]),[project(lat,lon)]);
      assert.deepEqual(findMuseums(rows,{province,query,district:'다른군'}),[]);
    }
  }
  if (province==='전북') {
    for (const prefix of ['전라북도','전북특별자치도']) {
      const query = prefix+' 전주시 완산구 국립전주박물관';
      assert.equal(findMuseums(rows,{province,query})[0].name,'국립전주박물관');
      assert.deepEqual(findMuseums(rows,{province,query:query.replace(prefix,'강원도')}),[]);
    }
  }
  const details = new Map();
  for (const [,name,lat,lon] of page.rows) {
    const key = JSON.stringify([name,lat,lon]);
    const info = entries.get(key);
    assert.ok(info,key);
    details.set(project(lat,lon).join(','),info);
  }
  for (const row of rows) {
    const [stamp,kind,keys] = details.get([row.x,row.z].join(','));
    assert.equal(operators[operator(row.facts)][0],kind);
    const active = facilities.filter((f,i)=>amenities(row.facts)&(1<<i));
    assert.deepEqual(active.map(f=>f[0]),keys);
    if (row.facts>>>24) {
      accessRows++;
      if (row.area.name.endsWith('군')) countyRows++;
      for (let i=0;i<6;i++) if (amenities(row.facts)&(1<<(10+i))) coverage[i]++;
    }
    assert.equal(describe(row.facts,false),[kind,stamp,...active.map(f=>f[1])].join(' / '));
    assert.doesNotMatch(describe(row.facts,true),/[가-힣]/);
    for (const key of keys) seen.add(key);
    total++;
    if (keys.length) {
      detailed++;
      if (row.area.name.endsWith('군')) {
        rural++;
        counties.add(province+row.area.name);
      }
    }
  }
  for (const owner of ['',...operators.map((_,i)=>String(i))]) {
    for (const feature of ['',...facilities.map((_,i)=>String(i))]) {
      const expected = rows.filter(r=>{
        const [,kind,keys] = details.get([r.x,r.z].join(','));
        return (!owner || kind===operators[owner][0]) && (!feature || keys.includes(facilities[feature][0]));
      });
      assert.deepEqual(findMuseums(rows,{owner,feature}),expected);
      selections++;
    }
  }
}
assert.equal(total,769);
assert.deepEqual([accessRows,countyRows],[27,11]);
assert.deepEqual(coverage,[21,3,2,1,1,1]);
assert.equal(seen.size,facilities.length);
const stamp = '2026-11-25';
const code = packFacts(stamp,'국립',['parking','auditorium']);
const legacy = {v:1,province:'경남',rows:[['고성군','고성미술관',35,128]]};
const decode = data=>museumRows(data,'경남',at,project,x=>x);
assert.equal(findMuseums(decode(legacy),{owner:'0'}).length,0);
const items = decode({...legacy,facts:[code]});
const noted = decode({...legacy,facts:[code],mobility:{0:32}});
assert.deepEqual(findMuseums(noted,{feature:'15'}),noted);
assert.deepEqual(findMuseums(noted,{feature:'14'}),[]);
assert.equal(describe(noted[0].facts,true),describe(code,true)+' / Wheelchair provision');
for (const feature of ['16','010','-1','32']) assert.deepEqual(findMuseums(noted,{feature}),[]);
for (const mobility of [null,[],{0:0},{0:64},{0:1.5},{1:1},{0:'2'},{'00':2}]) {
  assert.throws(()=>decode({...legacy,facts:[code],mobility}));
}
assert.throws(()=>decode({...legacy,mobility:{0:1}}));
assert.deepEqual(findMuseums(items,{query:'고성',theme:'art',district:'고성군',owner:'0',feature:'9'}),items);
for (const filter of [{owner:'1'},{owner:'4'},{feature:'-1'},{feature:'10'},{feature:'5'}]) {
  assert.deepEqual(findMuseums(items,filter),[]);
}
for (const facts of [[],[0],[code,code],[1.2],[2**32],['2'],[null],{}]) {
  assert.throws(()=>decode({...legacy,facts}));
}
for (const info of [[stamp,'기관',[]],['2026-02-30','국립',[]],[stamp,'국립',['hall']],
  [stamp,'대학',['rest','rest']]]) assert.throws(()=>packFacts(...info));
console.log({total,detailed,rural,counties:counties.size,selections});
