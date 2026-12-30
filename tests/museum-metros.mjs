import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';
import { loadAreas } from '../scripts/regional-services/areas.mjs';
import { metroDistrict } from '../scripts/journey/museum-metros.mjs';
import { mapKey, registeredPoints } from '../scripts/regional-access/portal-map.mjs';
import { museumRegion, museumRows, findMuseums, amenities, sources } from '../public/journey/museum-directory-core.js';
import { provinceLoader } from '../public/journey/heritage-directory-core.js';

const position = {x:0,z:0};
const names = new Map([['부산',31],['대구',19],['광주',19],['대전',14],['울산',6],['세종',5],['인천',28]]);
const read = url=>JSON.parse(readFileSync(url));
const index = registeredPoints(process.cwd(),read('public/app-ext/regional-index.json'),'museum',label=>label);
const geo = loadAreas(), pins = new Set(), districts = new Set(), counties = new Set();
let rural = 0, detailed = 0;
for (const [region,,url] of sources) {
  const data = read(url);
  const rows = museumRows(data,region,position,toWorld,s=>s);
  for (const row of rows) {
    const pin = Math.round(row.x)+','+Math.round(row.z);
    assert.ok(!pins.has(pin),row.name);
    pins.add(pin);
  }
  if (!names.has(region)) continue;
  assert.equal(museumRegion([],position,()=>({id:region})),region);
  assert.equal(rows.length,names.get(region));
  assert.ok(gzipSync(readFileSync(url)).length<4096);
  for (const row of rows) {
    const district = row.area.name;
    const area = geo.names[geo.at(row.x,row.z)];
    const expected = region==='세종' ? '세종시' : (region==='광주'?'전남광주':region)+' '+district;
    assert.equal(area,expected);
    assert.equal(index.get(mapKey(row.name,row.x,row.z)),area);
    districts.add(area);
    if (district.endsWith('군')) { rural++; counties.add(area); }
    if (amenities(row.facts)) detailed++;
    assert.deepEqual(findMuseums(rows,{district,query:row.name}).filter(r=>r.name===row.name),[row]);
  }
}
assert.equal(districts.size,40);
assert.deepEqual([counties.size,rural,detailed],[5,10,25]);
assert.equal(museumRegion([],position,()=>({id:'경기 광주시',spots:[]})),'경기');
assert.equal(metroDistrict('전남광주 영광군'),undefined);
assert.equal(metroDistrict('경기 광주시'),undefined);
assert.equal(metroDistrict('서울 중구'),undefined);
assert.deepEqual(metroDistrict('대구 군위군'),{region:'dg',district:'군위군'});
assert.deepEqual(metroDistrict('전남광주 남구'),{region:'gj',district:'남구'});
const controller = new AbortController(), calls = [], shown = [];
const load = provinceLoader(controller.signal,async (url,{signal})=>{
  calls.push({url,signal});
  return {ok:true,json:async()=>read(url)};
},sources);
assert.equal(calls.length,0);
await Promise.all(['부산','울산'].map(key=>load(key,data=>shown.push(data.province),()=>assert.fail())));
assert.deepEqual(calls.map(c=>c.url.pathname.split('/').pop()),['bs.json','us.json']);
assert.equal(calls[0].signal.aborted,true);
assert.deepEqual(shown,['울산']);
controller.abort();
console.log({municipalities:districts.size,countyMuseums:rural,detailed});
