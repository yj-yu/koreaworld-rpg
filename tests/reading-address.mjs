import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { libraryAreas } from '../public/journey/reading-areas.js';
import { collectionRows, selectCollections } from '../public/journey/reading-catalog.js';

const full = {
  강원:'강원특별자치도', 경기:'경기도', 경남:'경상남도', 경북:'경상북도',
  전북:'전북특별자치도', 제주:'제주특별자치도', 충남:'충청남도', 충북:'충청북도',
  세종시:'세종특별자치시',
};
const load = (region,translate = String) => {
  const [, , url] = libraryAreas.find(([key])=>key===region);
  return collectionRows(JSON.parse(readFileSync(url)),region,{x:0,z:0},translate);
};

test('official addresses resolve the registered row, yearbook holdings and exact alias',()=>{
  let names = 0, aliases = 0;
  for (const [region,english] of libraryAreas) {
    const rows = load(region);
    const search = (query,filters)=>selectCollections(rows,{region,query,...filters});
    for (const row of rows) {
      const district = row.area.name;
      const city = district.endsWith('구');
      const prefix = region==='전남광주' ? city ? '광주광역시' : '전라남도' : full[region] || region+'광역시';
      const latin = region==='전남광주' ? city ? 'Gwangju' : 'Jeonnam' : english;
      for (const label of [row,row.alias].filter(Boolean)) {
        names++;
        const local = district+' '+label.name;
        for (const query of [prefix+' '+local, (prefix+local).replace(/\s/g,''), latin+' '+local]) {
          assert.ok(search(query).includes(row), query);
        }
        if (label===row.alias) {
          aliases++;
          const query = prefix+' '+local;
          assert.deepEqual(search(query,{seats:row.seats+1}),[]);
          assert.deepEqual(search(query,{books:row.books+1}),[]);
          assert.deepEqual(search(query,{district:'다른군'}),[]);
          assert.deepEqual(search(query+'분관'),[]);
        }
      }
    }
  }
  assert.equal(names,980);
  assert.equal(aliases,14);
});

test('split Jeonnam and Gwangju by district before ordering without translating',()=>{
  const region = '전남광주';
  const rows = load(region,()=>assert.fail('Korean lookup requested an English label'));
  const search = query=>selectCollections(rows,{region,query});
  const city = rows.filter(row=>row.area.name.endsWith('구'));
  const province = rows.filter(row=>!city.includes(row));
  assert.ok(province.length && city.length);
  assert.deepEqual(search(''),rows);
  assert.deepEqual(search('Jeonnam / Gwangju'),rows);
  assert.deepEqual(search('전남광주'),rows);
  for (const query of ['전라남도','전남','Jeollanam-do']) assert.deepEqual(search(query),province);
  for (const query of ['광주광역시','광주','Gwangju']) assert.deepEqual(search(query),city);
  for (const query of ['광주 목포시','전남 북구']) assert.deepEqual(search(query),[]);
  assert.ok(search('전라남도 곡성군 옥과공공도서관').length);
  assert.ok(search('광주광역시 서구 ㅅㅁㅌ').length);
});

test('English alias addresses reuse the selected county pin',()=>{
  const region = '경남';
  const labels = new Map([['거창군','Geochang-gun'],['경상남도교육청 거창도서관','Provincial Geochang Library']]);
  const rows = load(region,name=>labels.get(name) || name);
  const target = rows.find(row=>row.alias?.name==='경상남도교육청 거창도서관');
  assert.ok(target);
  for (const query of ['Gyeongsangnam-do Geochang-gun Provincial Geochang Library',
    '경남 거창군 Provincial Geochang Library']) {
    assert.deepEqual(selectCollections(rows,{region,query}),[target]);
  }
});
