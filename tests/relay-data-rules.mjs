// Small fixtures exercise the decisions that must stay true as tiles change.
import assert from 'node:assert/strict';
import { districts, metres } from '../scripts/regional-relay/districts.mjs';
import { boundaryLookup, checkAnchors, districtKey } from '../scripts/regional-relay/geography.mjs';
import { areaIndex } from '../scripts/regional-services/areas.mjs';
import { project, classify } from '../scripts/regional-relay/stops.mjs';
import { englishLabel } from '../scripts/regional-relay/labels.mjs';
import { routeId, select } from '../scripts/regional-relay/circuits.mjs';
import { checkGeometry, checkSpacing, verifyStop } from '../scripts/regional-relay/validate.mjs';

const point = (m, name = 'stop') => ({ lat: 37 + m / 111195, lon: 128, name });
const area = { ...point(0), name: '평창군', en: 'Pyeongchang-gun', id: 'test', region: 'gw' };
const stop = (name, m) => ({ ...point(m, name), ...classify(name) });
const office = stop('평창우체국', 0);
const health = stop('보건지소', 700);
const hall = stop('새마을회관', 1500);

assert.equal(englishLabel(office, area), 'Pyeongchang Post Office');
assert.equal(englishLabel(stop('중앙 도서관 건너편', 0), area), 'Central Library (opposite)');
assert.equal(englishLabel(stop('초등학교[남]', 0), area), 'Elementary School (south)');
assert.equal(classify('새마을회관').role, 'village');
assert.equal(classify('장터전통시장').en, 'Traditional Market');
assert.equal(classify('시외버스터미널').role, 'depot');
assert.equal(englishLabel(stop('경마공원역1번출구', 0), area), 'Seoul Racecourse Park Station Exit 1');
assert.equal(englishLabel(stop('삼가정류소', 0), area), 'Samga Bus Stop');
assert.equal(classify('우편집중국').role, 'post');
for (const label of ['전시장', '우체국.시장', '구 삼선초등학교', '우체국사거리', '정문', '', '<학교>']) {
  assert.equal(classify(label), null, label);
}

// Opposite stops with the same service label and direction variants must
// not create extra visits or compete with another district's selected stop.
const pool = [office, stop('평창우체국앞', 40), health, hall];
const occupied = [];
const routes = select(area, pool, occupied);
assert.equal(routes.length, 1);
assert.equal(occupied.length, 3);
assert.deepEqual(routes[0].stops.map(row => row[0]), [office.name, health.name, hall.name]);
assert.deepEqual(select(area, pool.slice().reverse(), []), routes);
assert.deepEqual(select(area, pool, occupied), []);
assert.deepEqual(select(area, [office, hall], []), []);
assert.deepEqual(select(area, [office, stop('서부우체국', 750), stop('동부우체국', 1450)], []), []);

const route = [office, health, hall];
const id = routeId(area, route);
assert.equal(routes[0].id, id);
assert.equal(routeId({ ...area, en: 'New spelling' }, route), id);
assert.equal(routeId(area, route.map(p => ({ ...p, en: 'Updated' }))), id);
assert.notEqual(routeId(area, route.slice().reverse()), id);
assert.notEqual(routeId(area, [office, health, stop('새마을회관', 1550)]), id);
assert.notEqual(routeId({ ...area, id: 'other' }, route), id);

assert.ok(Math.abs(checkGeometry(route) - 1500) < 0.01);
assert.throws(() => checkGeometry([point(0), point(1100), point(200)]), /Overlapping/);
assert.throws(() => checkGeometry([point(0), point(1300), point(800)]), /doubles back/);
assert.throws(() => checkGeometry([point(0), point(4900), point(5200)]), /too long/);
assert.throws(() => checkGeometry([point(0), point(4000), point(7800)]), /too long/);
// Either scale alone is insufficient. Here the game plane is the tighter one.
const jeju = { lat: 33.4, lon: 126.5 };
const east = { ...jeju, lon: jeju.lon + 0.00245 };
assert.ok(metres(jeju, east) > 220);
assert.throws(() => checkSpacing(jeju, east), /Overlapping/);
assert.throws(() => checkSpacing(point(0), point(219)), /Overlapping/);
assert.ok(checkSpacing(point(0), point(230)) > 220);

const origin = { lat: 37.5, lon: 127, kx: 88000, kz: 111000 };
assert.deepEqual(project(88000, -111000, origin), { lat: 37.6, lon: 127.1 });
const centers = districts([
  ['고성군', '강원특별자치도', '군', 0, 0, '', [38.4, 128.5], 'Q1'],
  ['고성군', '경상남도', '군', 0, 0, '', [35, 128.3], 'Q2'],
  ['제주시', '제주특별자치도', '행정시', 0, 0, '', [33.5, 126.5], null],
  ['강남구', '서울특별시', '구', 0, 0, '', [37.5, 127], 'Q3'],
]);
assert.equal(centers[2].id, 'jj-jeju');
assert.equal(districtKey('경기 수원시 권선구'), '경기 수원시');
assert.equal(districtKey('전남광주 신안군'), '전남 신안군');
assert.equal(districtKey('전남광주 북구'), null);
assert.equal(districtKey(''), null);

// Microdegree deltas like the SGIS extract. Two unrelated Goseong counties,
// a hole, a shared border and a point beyond the mapped territory.
const square = (x, y, side) => [x, y, side, 0, 0, side, -side, 0, 0, -side];
const index = areaIndex([
  ['11001', '강원 고성군', [[square(128490000, 38390000, 20000)]]],
  ['11002', '경남 고성군', [[square(128290000, 34990000, 20000), square(128301000, 35001000, 1000)]]],
  ['11003', '제주 제주시', [[square(126490000, 33490000, 20000)]]],
  ['11004', '경남 통영시', [[square(128310000, 34990000, 20000)]]],
]);
const lookup = boundaryLookup(centers, index);
checkAnchors(centers, lookup);
assert.equal(lookup({ lat: 35, lon: 128.3 }).id, 'q2');
assert.equal(lookup({ lat: 38.4, lon: 128.5 }).id, 'q1');
assert.equal(lookup({ lat: 35.0015, lon: 128.3015 }), undefined);
assert.equal(lookup({ lat: 35, lon: 128.31 }), undefined);
assert.equal(lookup(origin), undefined);
assert.throws(() => checkAnchors([{ ...centers[0], lat: 35, lon: 128.3 }], lookup), /Misplaced/);
assert.throws(() => boundaryLookup([...centers, centers[0]], index), /Ambiguous/);
const first = routes[0].stops[0];
assert.throws(() => verifyStop(first, area, lookup), /Ambiguous/);
assert.throws(() => verifyStop(first, area, () => centers[1]), /wrong district/);
assert.throws(() => verifyStop([first[0], first[1], NaN, 128], area, lookup), /latitude/);
assert.throws(() => verifyStop([first[0], 'Clinic', 37, 128], area, lookup), /role/);
assert.throws(() => verifyStop(['우체국', '우체국', 37, 128], area, lookup));
console.log('[PASS] Relay stop labels, identity, eligibility, grouping and separation');

import { identityPoint } from '../scripts/regional-relay/identity.mjs';

// Same label at another municipality or a materially different position
// must not restore the old delivery. Keep the playable coordinate untouched.
const pin = Object.freeze({name:'진천중학교',lat:36.8638,lon:127.44612});
const anchor = ['진천중학교',36.863699,127.44612];
assert.deepEqual(identityPoint('q50327',pin),anchor);
assert.equal(identityPoint('other',pin)[1],pin.lat);
assert.equal(identityPoint('q50327',{...pin,lat:36.865})[1],36.865);
assert.equal(identityPoint('q50327',{...pin,name:'진천중학교앞'})[1],pin.lat);
