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
assert.deepEqual(districtMatches(mock,'  '),[]);
assert.deepEqual(districtMatches(mock,'[.*]'),[]);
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
