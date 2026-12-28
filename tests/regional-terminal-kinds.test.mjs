import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { preparePack } from '../public/phone/transit/catalog.js';
import { findStops } from '../public/phone/transit/directory.js';

function readArea(id) {
  const path = new URL('../public/data/regional-transit/' + id + '.json', import.meta.url);
  return preparePack(JSON.parse(readFileSync(path, 'utf8')), id,
    (lat, lon) => [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950]);
}

function visible(pack, stop, kind, role) {
  return findStops(pack, stop, stop.name, s => s, (s, q) => s.replace(/\s+/g, '').includes(q),
    kind, role).some(([candidate]) => candidate === stop);
}

for (const [area, ids] of [
  ['kr-jeolla-gangjin', ['gangjin-K336000040', 'gangjin-K336000109']],
  ['kr-jeolla-haenam', ['haenam-TSB337001199']],
  ['kr-gangwon-yangyang', ['yangyang-GGB267500030', 'yangyang-K267000460']],
  ['kr-gyeongnam-gimhae', ['gimhae-GHB2240', 'gimhae-GHB2266', 'gimhae-GHB2267']]
]) {
  test(area + ' bus terminals stay out of ferry results', () => {
    const pack = readArea(area);
    for (const id of ids) {
      const stop = pack.stops.find(s => s.id === id);
      assert.ok(stop, id);
      for (const role of ['board', 'exit']) {
        assert.equal(visible(pack, stop, 'port', role), false, id + ' ' + role);
        assert.equal(visible(pack, stop, 'coach', role), true, id + ' ' + role);
      }
    }
  });
}

test('terminal signs without mapped hubs distinguish ferries, coaches, airports and freight', () => {
  for (const [name, kind] of [
    ['제주연안여객터미널', 'port'],
    ['인천항신국제여객터미널(송도방향)', 'port'],
    ['강정크루즈 여객터미널', 'port'],
    ['인천여객터미널', 'port'],
    ['월송자동차 여객 터미널', 'coach'],
    ['인천공항 제2여객터미널', null],
    ['공항화물터미널', null]
  ]) {
    const stop = { name, id: 'start', x: 0, z: 0 };
    const pack = { stops: [stop, { name: '끝', id: 'end', x: 5, z: 5 }], routes: [{ stops: [0, 1] }] };
    for (const filter of ['port', 'coach']) {
      assert.equal(visible(pack, stop, filter, 'board'), kind === filter, name + ' ' + filter);
    }
    assert.ok(visible(pack, stop, null, 'board'), name);
  }
});
