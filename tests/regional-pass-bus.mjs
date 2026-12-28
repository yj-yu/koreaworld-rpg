// node tests/regional-pass-bus.mjs [path/to/regional-transit]
// Optional input is the unpacked regional transit snapshot. No network needed.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { routes } from '../public/journey/regional-pass/bus.js';

// Source IDs refer to https://www.data.go.kr/data/{id}/fileData.do.
// All entries in these snapshots are marked 이용허락범위 제한 없음.
// Chungju order comes from the city's recorded trips, not a future timetable.
const areas = {
  chungju: {
    file: 'kr-chungcheong-chungju',
    sources: [[15131475, '2026-07-31'], [15131482, '2026-02-01'], [15121713, '2026-08-31']],
    bounds: [36.8, 37.1, 127.7, 128.1],
  },
  yangpyeong: {
    file: 'kr-gyeonggi-south-yangpyeong',
    sources: [[15124068, '2026-12-24']],
    bounds: [37.45, 37.65, 127.3, 127.55],
  },
  jeju: {
    file: 'kr-jeju-jeju',
    sources: [[3043887, '2026-12-24'], [15067528, '2026-11-09']],
    bounds: [33.2, 33.52, 126.15, 126.96],
  },
};

// Local trip ID, bus number and zero-based indices into the ordered trip.
// Overlap only the transfer checkpoint. Opposite platforms are not interchangeable.
const checkpoints = {
  'chungju-rowing': [['272000469', '112-1', [0, 2, 3, 12, 13]]],
  'chungju-suanbo': [['272000317', '411', [0, 16, 25, 27]], ['272000149', '240', [4, 13, 26, 37]]],
  'chungju-dam': [['272000179', '301', [4, 12, 24, 42, 43, 44]]],
  'chungju-lake': [['272000198', '316', [7, 26, 40, 42, 52]]],
  'yangpyeong-rivers': [['240000031', '3', [0, 2, 9, 17, 22]], ['240000163', '88-1', [23, 29, 34]]],
  'yangpyeong-flowers': [['240000018', '6-2', [0, 10, 14, 18, 22]]],
  'yangpyeong-art': [['240000176', '30-5', [5, 17, 22]]],
  'jeju-port': [['722-1-b', '722-1', [0, 26, 32, 38, 41]], ['501-a', '501', [14, 15]]],
  'jeju-folk': [['732-1-b', '732-1', [0, 18, 19, 24, 25]]],
  'jeju-pottery': [['761-2-a', '761-2', [0, 1, 17, 21, 26]]],
  'jeju-stone': [['131-b', '131', [1, 6, 8, 11]]],
  'jeju-waterfalls': [['690-a', '690', [5, 14, 31, 49, 63]]],
};

const directory = process.argv[2] || 'public/data/regional-transit';
const packs = new Map();
for (const [key, {file, sources}] of Object.entries(areas)) {
  const path = join(directory, file + '.json');
  if (!process.argv[2] && !existsSync(path)) continue;
  const pack = JSON.parse(readFileSync(path, 'utf8'));
  assert.equal(pack.id, file);
  for (const [id, date] of sources) {
    const src = pack.sources.find(s => s.url?.endsWith('/' + id + '/fileData.do'));
    assert.equal(src?.date, date, 'Recheck source snapshot ' + id);
    assert.equal(src.license, '이용허락범위 제한 없음');
  }
  packs.set(key, pack);
}

assert.deepEqual(routes.map(r => r.id).sort(), Object.keys(checkpoints).map(k => 'bus-' + k).sort());
let checked = 0;
for (const { id, name, en, source, stops } of routes) {
  const key = id.slice(4);
  const area = key.split('-')[0];
  const legs = checkpoints[key];
  const [south, north, west, east] = areas[area].bounds;
  const pack = packs.get(area);
  assert.match(source, /data\.go\.kr/);
  assert.equal(stops.filter(s => s[0].includes('환승')).length, legs.length - 1);
  assert.equal(new Set(stops.map(s => s.slice(2).join())).size, stops.length);
  let position = 0, lastStop;
  for (const [index, [localId, number, indices]] of legs.entries()) {
    assert.ok(name.includes(number + '번') && en.includes(number));
    const trip = pack?.routes.find(r => r.id === area + '-' + localId);
    if (pack) {
      assert.equal(trip?.name, number, id);
      assert.equal(trip.orderEstimated, false);
    }
    for (const [i, seq] of indices.entries()) {
      assert.ok(i === 0 || seq > indices[i - 1]);
      const transfer = i === 0 && index > 0;
      if (transfer) position--;
      const [ko, eng, lat, lon] = stops[position++];
      assert.match(ko, /[가-힣]/);
      assert.match(eng, /^[ -~]+$/);
      assert.ok(south <= lat && lat <= north && west <= lon && lon <= east);
      if (transfer) {
        assert.ok(ko.endsWith(number + '번 환승'));
        assert.ok(eng.endsWith('change to ' + number));
      }
      if (!pack) continue;
      const record = pack.stops[trip.stops[seq]];
      if (transfer) assert.equal(record.id, lastStop);
      assert.deepEqual([ko.split(', ')[0], lat, lon], [record.name, record.lat, record.lon]);
      lastStop = record.id;
      if (!transfer) checked++;
    }
  }
  assert.equal(position, stops.length);
}
const bytes = gzipSync(readFileSync(new URL('../public/journey/regional-pass/bus.js', import.meta.url))).length;
console.log({ routes: routes.length, sourcePacks: packs.size, matchedCheckpoints: checked, gzipBytes: bytes });
