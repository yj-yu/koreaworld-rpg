// node tests/regional-bus-callability.mjs
// A survey waypoint can shape the route without being a place to board.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PASS, placeStop } from '../scripts/lib/bus-place.mjs';
import { xz } from '../scripts/lib/korea-cells.mjs';
import { clean } from '../scripts/bus/lib.mjs';
import { joinTiles } from '../public/traffic-ext/bus-net.js';

const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
for (const name of [
  '달전(무정차)', '전주대회차지(승하차불가)', '삼기(폐쇄)', '임시쉼터(정류장폐쇄)',
  '부두(가상1)', '서귀포버스터미널(가상정류소)', '테스트 정류장20230104',
  '호남고속도로(미정차)', '(가상)두구동', 'BTest',
]) assert(PASS.test(name), name);
for (const name of [
  '가상리(영천방면)', '가상리창고건너', '아화회차지', '고속도로주유소',
  '면허시험장', '구영회차지(기점)', '삼기', '달전',
]) assert(!PASS.test(name), name);

let shelters = 0;
for (const f of fs.readdirSync('public/korea').filter(f => /^bs_.*\.json$/.test(f))) {
  for (const [, , , , name] of read('public/korea/' + f)) {
    assert(!PASS.test(name), f + ' ' + name);
    shelters++;
  }
}

const samples = new Map([
  ['gyeongbuk', ['pohang']],
  ['gyeongnam', ['sacheon', 'ulsan']],
  ['jeolla', ['jeonju', 'wanju']],
]);
let routes = 0, excluded = 0;
for (const [province, cities] of samples) {
  const dir = 'public/bus/' + province + '/';
  const pieces = read(dir + 'index.json').map(key => read(dir + 't_' + key + '.json'));
  const baked = joinTiles(pieces);
  for (const city of cities) {
    const data = read('data/bus/routes/' + province + '/' + city + '.json');
    const points = new Map();
    function point(i) {
      if (!points.has(i)) {
        const [, , lat, lon] = data.stops[i], [x, z] = xz(lon, lat);
        const p = placeStop(x, z);
        points.set(i, typeof p === 'string' ? { x, z } : p);
      }
      return points.get(i);
    }
    let checked = 0;
    for (const r of data.routes) {
      const names = r.stops.map(i => clean(data.stops[i][1]));
      if (!names.some(n => /무정차|승하차불가|폐쇄|가상1|테스트 정류장/.test(n))) continue;
      const key = city + ':' + r.id;
      const actual = baked.get(key);
      assert(actual, key + ' should still run');
      const kept = names.filter(n => !PASS.test(n));
      assert.deepEqual(actual.stops.map(s => s.name), kept, key);
      if (r.turn) assert.equal(actual.turn, names.slice(0, r.turn).filter(n => !PASS.test(n)).length, key);

      // Reconstruct the distance through all source waypoints. Each 10 m
      // fragment offset can be at most 5 m from the unrounded distance.
      let last, distance = 0, cursor = 0;
      for (const [i, id] of r.stops.entries()) {
        const q = point(id);
        if (last) distance += 1.25 * Math.hypot(q.x - last.x, q.z - last.z);
        last = q;
        if (PASS.test(names[i])) continue;
        const stop = actual.stops[cursor++];
        if (i && /무정차|승하차불가|폐쇄|가상1/.test(names[i - 1])) {
          assert(Math.abs(distance - stop.d) <= 5.01, key + ' cuts a detour at ' + stop.name);
        }
      }
      excluded += names.length - kept.length;
      checked++;
    }
    assert(checked, city + ' fixtures');
    routes += checked;
  }
}
console.log('Regional passenger stops', { shelters, routes, excluded });
