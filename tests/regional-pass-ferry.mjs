// Run directly for offline checks. Pass the original municipal CSV as the only
// argument to additionally verify every checkpoint against its source record.
// https://www.data.go.kr/cmm/cmm/fileDownload.do?atchFileId=FILE_000000002818754&fileDetailSn=1
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { piers } from '../public/journey/islands/piers.js';
import { createPass, reach } from '../public/journey/regional-pass/progress.js';
import { remaining } from '../public/journey/regional-pass/wayfinding.js';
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

// The phone sends travellers to the nearest dry road, not the register's
// offshore coordinates. Walk the four courses at their actual spawn points.
const { origin } = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
const project = (lat, lon) => [(lon-origin.lon)*origin.kx, (origin.lat-lat)*origin.kz];
const landings = {
  'ferry-nangdo': ['nangdo', 'sado', 'chudo', 'sanghwa', 'hahwa'],
  'ferry-hamgumi': ['yeosu', 'jedo', 'gaedo', 'jabong', 'songgo', 'hamgumi'],
  'ferry-yeondo': ['yeocheon', 'yusong', 'uhak', 'ando', 'seogoji', 'yeokpo'],
  'ferry-geomundo': ['yeosu', 'sonjuk', 'daedong', 'dongdo', 'seodo', 'geo'],
};
let alternate = 0;
for (const route of routes) {
  const saved = {}, map = { dest: null };
  const ctx = { saved, save() {}, map: () => map, toXZ: project, english: () => false };
  const pass = createPass(ctx);
  pass.start('ferry', route);
  for (const [i, id] of landings[route.id].entries()) {
    const p = piers[id].hall ?? piers[id];
    const [x,z] = project(p.lat,p.lon);
    const [,,lat,lon] = route.stops[i];
    const [mx,mz] = project(lat,lon);
    assert.deepEqual([map.dest.x,map.dest.z], [mx,mz], id);
    if (Math.hypot(x-mx,z-mz) > reach) {
      alternate++;
      assert.deepEqual(route.landings[i], [p.lat,p.lon], id);
      const before = saved.passTrip;
      const away = { x:x+21, z };
      assert.equal(remaining(pass.active,away,project,reach).reached, false);
      assert.equal(pass.step(away.x,z), false);
      assert.equal(pass.step(NaN,z), false);
      assert.equal(saved.passTrip, before);
      const restored = createPass({ ...ctx, saved: { passTrip: before }, map: () => null });
      restored.start('ferry', route, before.index, true);
      assert.ok(restored.step(x+20,z));
      assert.ok(!restored.step(x,z), 'do not advance again at the same landing');
    } else {
      assert.equal(pass.active.landing, undefined);
    }
    const info = remaining(pass.active,{x,z},project,reach);
    assert.equal(info.reached, true, id);
    assert.equal(pass.active.index, i);
    assert.ok(pass.step(x,z), id);
    assert.equal(pass.step(x,z), false);
  }
  assert.equal(pass.active, null);
  assert.deepEqual(saved.passStamps, [route.id]);
}
assert.equal(alternate, 4);
