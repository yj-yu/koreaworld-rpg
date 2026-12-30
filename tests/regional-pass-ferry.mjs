// Run directly for offline checks. Pass the original municipal CSV as the only
// argument to additionally verify every checkpoint against its source record.
// https://www.data.go.kr/cmm/cmm/fileDownload.do?atchFileId=FILE_000000002818754&fileDetailSn=1
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { routes } from '../public/journey/regional-pass/ferry.js';

// Primary and secondary port IDs in play order. The guide's weekend Nangdo
// crossing continues beyond Chudo. The Geomundo course selects the Daedong call.
// A port ID alone is ambiguous, e.g. Gaedo has three separately named landings.
const calls = {
  'ferry-nangdo': ['3173.0', '3321.0', '3561.0', '3339.0', '3586.0'],
  'ferry-hamgumi': ['9614.0', '3519.0', '3123.3', '3486.0', '9660.0', '9659.0'],
  'ferry-yeondo': ['9607.0', '9608.0', '9606.0', '3419.0', '9610.0', '9611.0'],
  'ferry-geomundo': ['9614.0', '3389.0', '3559.1', '3253.0', '3349.0', '3131.0'],
};

function municipalPorts(path) {
  const csv = new TextDecoder('euc-kr', { fatal: true }).decode(readFileSync(path));
  const [header, ...rows] = csv.trimEnd().split(/\r?\n/);
  assert.equal(header, '지자체,주기항지아이디,부기항지아이디,기항지이름,영문기항지이름,기항지명 줄임,주소,사용여부,경도,위도');
  assert.equal(rows.length, 64, 'changed snapshot, review port IDs before updating');
  const ports = new Map();
  for (const line of rows) {
    // This particular snapshot has no quoted commas and swaps the two axis
    // headings. Do not apply this interpretation to other datasets.
    const values = line.split(',');
    assert.equal(values.length, 10);
    const [, primary, secondary, , , , , status, north, east] = values;
    if (status !== '사용') continue;
    const key = primary + '.' + secondary;
    assert.ok(!ports.has(key), key);
    ports.set(key, [Number(north), Number(east)]);
  }
  return ports;
}

const source = process.argv[2] ? municipalPorts(process.argv[2]) : null;
const seen = new Map();
assert.deepEqual(routes.map(r => r.id).sort(), Object.keys(calls).sort());
for (const route of routes) {
  const keys = calls[route.id];
  assert.equal(route.stops.length, keys.length);
  assert.match(route.name, /[가-힣]/);
  assert.doesNotMatch(route.en, /[가-힣]/);
  for (const [i, stop] of route.stops.entries()) {
    const key = keys[i];
    const [ko, en, lat, lon] = stop;
    assert.match(ko, /[가-힣]/);
    assert.match(en, /^[A-Za-z ,]+$/);
    assert.ok(lat > 34 && lat < 34.75 && lon > 127.2 && lon < 127.82, key);
    if (source) assert.deepEqual([lat, lon], source.get(key), key);
    if (seen.has(key)) assert.deepEqual(stop, seen.get(key), key);
    seen.set(key, stop);
    if (i === 0) continue;
    const [, , prevLat, prevLon] = route.stops[i - 1];
    const distance = Math.hypot((prevLat - lat) * 111, (prevLon - lon) * 92);
    assert.ok(distance > 0.8 && distance < 65, ko);
    if (route.id === 'ferry-nangdo') assert.ok(lon > prevLon, ko);
    if (route.id === 'ferry-yeondo' || route.id === 'ferry-geomundo') assert.ok(lat < prevLat, ko);
  }
}
assert.equal(seen.size, 22);
console.log('Regional ferries passed for 4 courses, 22 ports' + (source ? ' with municipal CSV' : ''));
