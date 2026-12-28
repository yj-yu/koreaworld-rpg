import assert from 'node:assert/strict';
import { REGIONS } from '../public/journey/regional-pass/relay/directory.js';
import { districtMatches, nearby, originFor, koreaDay } from '../public/journey/regional-pass/relay/areas.js';

const mock = [
  {name:'경남',en:'Gyeongnam',districts:[{name:'고성군',en:'Goseong-gun',lat:34.97,lon:128.32}]},
  {name:'강원',en:'Gangwon',districts:[{name:'고성군',en:'Goseong-gun',lat:38.38,lon:128.47}]}
];
for (const q of ['고성군','ㄱㅅㄱ','GOSEONG','go seong-gun','고성'.normalize('NFD')]) {
  assert.equal(districtMatches(mock,q).length,2);
}
assert.equal(districtMatches(mock,'강원 고성')[0].region.en,'Gangwon');
assert.equal(districtMatches(mock,'Gyeongnam Goseong')[0].region.name,'경남');
assert.equal(districtMatches(mock,'고성',1).length,1);
assert.deepEqual(districtMatches(mock,'고ㅅ군').map(({region,rank})=>[region.name,rank]),
  [['경남',2],['강원',2]]);
assert.equal(districtMatches(mock,'고ㅅ',1)[0].region,mock[0]);
assert.equal(districtMatches(mock,'고성군')[0].rank,0);
assert.equal(districtMatches(mock,'고성')[0].rank,1);
assert.deepEqual(districtMatches(mock,'ㅅ군'),[]);
assert.deepEqual(districtMatches(mock,'고ㅅ.*'),[]);
assert.deepEqual(districtMatches(mock,'  '),[]);
assert.deepEqual(districtMatches(mock,'[.*]'),[]);
for (const [query,id] of [
  ['강원도 고성군','q50209'], ['강원특별자치도 ㄱㅅㄱ','q50209'],
  ['강원 고ㅅ','q50209'], ['강원특별자치도 고ㅅ','q50209'],
  ['강원도 ㄱ성군','q50209'], ['경남 고ㅅ군','q50208'],
  ['경상남도 고성군','q50208'], ['경남 ㄱㅅㄱ','q50208']
]) {
  assert.deepEqual(districtMatches(REGIONS,query).map(row=>row.district.id),[id],query);
}
assert.deepEqual(districtMatches(REGIONS,'경기도 고성군'),[]);
assert.equal(districtMatches(REGIONS,'제주시')[0].district.name,'제주시');
const provinces = {
  gw:'강원특별자치도', gg:'경기도', cb:'충청북도', cn:'충청남도',
  jb:'전북특별자치도', jn:'전라남도', gb:'경상북도', gn:'경상남도', jj:'제주특별자치도'
};
let covered = 0;
for (const region of REGIONS) {
  const province = provinces[region.id];
  assert.equal(districtMatches(REGIONS,province,1)[0].region,region);
  for (const district of region.districts) {
    const query = province+' '+district.name;
    assert.equal(districtMatches(REGIONS,query,1)[0]?.district,district,query);
    const name = district.name;
    const initial = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((name.charCodeAt(1)-0xac00)/588)];
    const mixed = name[0]+initial+name.slice(2);
    for (const prefix of ['',region.name,province]) {
      const input = prefix+' '+mixed;
      const results = districtMatches(REGIONS,input,153);
      assert.ok(results.some(row=>row.district===district && row.rank===2),input);
    }
    covered++;
  }
}
assert.equal(covered,153);
assert.equal(koreaDay(Date.parse('2026-12-31T14:59:59Z')),'2026-12-31');
assert.equal(koreaDay(Date.parse('2026-12-31T15:00:00Z')),'2027-01-01');
const toXZ=(lat,lon)=>[(lon-126.98)*88237,(37.5-lat)*110950];
assert.equal(originFor({}),null);
assert.deepEqual(nearby(REGIONS,{}),[]);
assert.equal(originFor({toXZ:()=>[0,0],position:()=>({x:0,z:0})}),null);
for (const region of REGIONS) for (const d of region.districts) {
  const [x,z]=toXZ(d.lat,d.lon);
  const ctx={position:()=>({x,z}),toXZ};
  assert.equal(nearby(REGIONS,ctx)[0].km,0);
  const [lat,lon]=originFor(ctx);
  assert.ok(Math.abs(lat-d.lat)+Math.abs(lon-d.lon)<1e-8);
  for (const q of [d.name,d.en]) assert.ok(districtMatches(REGIONS,q).some(row=>row.district.id===d.id),q);
}
console.log('Search, same-name districts, map projection and Korean day boundary passed');
