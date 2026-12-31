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
    ['공항화물터미널', null],
    ['국제크루즈터미널입구', 'port'],
    ['연안페리터미널', 'port'],
    ['호계삼거리.디오슈페리움', null],
    ['수안보 시외버스 정류장(하행선)', 'coach'],
    ['옥천시외버스공영정류소', 'coach'],
    ['영광군청 시외버스 승하차', 'coach'],
    ['건국대(정문.시외방향)', null],
    ['시내버스정류장', null],
    ['고속도로입구', null]
  ]) {
    const stop = { name, id: 'start', x: 0, z: 0 };
    const pack = { stops: [stop, { name: '끝', id: 'end', x: 5, z: 5 }], routes: [{ stops: [0, 1] }] };
    for (const filter of ['port', 'coach']) {
      assert.equal(visible(pack, stop, filter, 'board'), kind === filter, name + ' ' + filter);
    }
    assert.ok(visible(pack, stop, null, 'board'), name);
  }
});

test('roadside intercity calls and harbour signs keep their own boarding and exit platforms', () => {
  for (const [area, kind, ids] of [
    ['kr-chungcheong-danyang', 'coach', ['danyang-K273000038']],
    ['kr-gyeongnam-changwon', 'coach', ['changwon-BSB514930000', 'changwon-BSB514940000']],
    ['kr-gyeongnam-jinju', 'coach', ['jinju-JJB381224002', 'jinju-JJB381224003']],
    ['kr-jeolla-jangseong', 'coach', ['jangseong-KJB916', 'jangseong-KJB921']],
    ['kr-jeolla-yeosu', 'coach', ['yeosu-GGB325500040']],
    ['kr-jeolla-gunsan', 'port', ['gunsan-GUB2602870', 'gunsan-GUB2602880']],
    ['kr-gyeongnam-busan', 'port', ['busan-BSB171170401', 'busan-BSB170970301', 'busan-BSB215480301']],
    ['kr-gyeonggi-south-hwaseong', null, ['hwaseong-GGB209000241']]
  ]) {
    const pack = readArea(area);
    for (const id of ids) {
      const stop = pack.stops.find(s => s.id === id);
      assert.ok(stop, id);
      for (const role of ['board', 'exit']) {
        assert.ok(visible(pack, stop, null, role), id + ' ' + role);
        for (const filter of ['coach', 'port']) {
          assert.equal(visible(pack, stop, filter, role), kind === filter, id + ' ' + filter + ' ' + role);
        }
      }
    }
  }
});

test('station tokens on compound signs retain their second mode and platform identity', () => {
  for (const [area, modes, ids] of [
    ['osm-eb8c80eca084', ['rail'], ['n12778499680', 'n11338234359']],
    ['kr-chungcheong-asan', ['rail'], ['asan-ASB288010529', 'asan-ASB288010530']],
    ['kr-gyeongbuk-daegu', ['rail'], ['daegu-DGB7041006800', 'daegu-DGB7011067300']],
    ['kr-gyeongnam-yangsan', ['rail', 'coach'], ['yangsan-YS2370', 'yangsan-YS2368']],
    ['kr-jeolla-hwasun', ['rail'], ['hwasun-KJB2023', 'hwasun-KJB581']],
    ['kr-chungcheong-chungju', ['coach'], ['chungju-CHB272036035', 'chungju-CHB272036036']],
    ['kr-chungcheong-cheongyang', ['coach'], ['cheongyang-CNB296000466', 'cheongyang-CNB296000687']],
    ['kr-chungcheong-danyang', ['coach'], ['danyang-TSB282000419', 'danyang-TSB282000418']],
    ['kr-gyeongbuk-daegu', [], ['daegu-DGB7041063000', 'daegu-DGB7041062900']],
    ['kr-jeolla-mokpo', [], ['mokpo-MPB324000080']]
  ]) {
    const pack = readArea(area);
    for (const id of ids) {
      const stop = pack.stops.find(s => s.id === id);
      assert.ok(stop, id);
      for (const role of ['board', 'exit']) {
        assert.ok(visible(pack, stop, null, role), id + ' ' + role);
        for (const kind of ['rail', 'coach', 'port']) {
          assert.equal(visible(pack, stop, kind, role), modes.includes(kind), id + ' ' + role + ' ' + kind);
        }
      }
    }
  }
});

test('districts, directions, housing and ordinary local stops do not imply a transfer', () => {
  const labels = ['공장지역입구', '경서3구역입구', '화북공업지역입구', '자유무역지역후문', '방역센터',
    '황고개.더포레마제(광역)', '동대구역화성파크드림', '구로디지털단지역아파트',
    '신영1리(공주역방향)', '구역전', '마을버스정류소', '시내버스정류장', '화물 터미널'];
  const stops = labels.map((name, i) => ({ name, id: String(i), x: i * 100, z: 0 }));
  const pack = { stops, routes: [{ stops: [...stops.keys(), 0] }] };
  for (const stop of stops) {
    assert.ok(visible(pack, stop, null, 'board'));
    for (const kind of ['rail', 'coach', 'port']) {
      assert.equal(visible(pack, stop, kind, 'board'), false, stop.name);
    }
  }
});

test('a warmed station filter reranks both sides and retains terminal-only exits', () => {
  const stops = ['배방역 입구', '마을', '배방역 입구 건너', '배방역'].map((name, i) =>
    ({ name, index: i, id: String(i), x: 100 * i, z: 0 }));
  const pack = { stops, routes: [{ name: '101', stops: [0, 1, 2, 3] }] };
  const search = (i, q, role) => findStops(pack, stops[i], q, String, (s, text) => s.includes(text),
    'rail', role, 480).map(([s]) => s.index);
  assert.deepEqual(search(0, '', 'board'), [0, 2]);
  assert.deepEqual(search(3, '', 'exit'), [3, 2]);
  assert.deepEqual(search(2, '101', 'board'), [2, 0]);
  assert.deepEqual(search(2, '건너', 'exit'), [2]);
  assert.deepEqual(search(3, '', 'board'), [2, 0]);
});

test('former stations and directions keep their signs without implying a rail transfer', () => {
  for (const [area, id] of [
    ['osm-eab2bdeca3bc', 'n12343738882'],
    ['kr-chungcheong-boryeong', 'boryeong-CNB296000063'],
    ['kr-chungcheong-gongju', 'gongju-GOB286031031'],
    ['kr-chungcheong-seocheon', 'seocheon-CNB295000490'],
    ['kr-gangwon-wonju', 'wonju-WJWJB251058011']
  ]) {
    const pack = readArea(area);
    const stop = pack.stops.find(s => s.id === id);
    assert.ok(stop, id);
    for (const role of ['board', 'exit']) {
      assert.ok(visible(pack, stop, null, role), id);
      assert.equal(visible(pack, stop, 'rail', role), false, id);
    }
  }
  // A real station can also carry a direction to another station.
  const pack = readArea('kr-gyeongbuk-cheongdo');
  const station = pack.stops.find(s => s.id === 'cheongdo-TSB366000545');
  assert.ok(visible({ ...pack, hubs: [] }, station, 'rail', 'board'));
  // A direction alone is insufficient, but a nearby mapped station still counts.
  const area = readArea('kr-chungcheong-buyeo');
  const near = area.stops.find(s => s.id === 'buyeo-GOB286071067');
  assert.ok(visible(area, near, 'rail', 'board'));
  assert.equal(visible({ ...area, hubs: [] }, near, 'rail', 'board'), false);
});

test('school and apartment aliases respect the selected facility and platform role', () => {
  for (const [area, id, alias, kind] of [
    ['kr-chungcheong-jecheon', 'jecheon-CHB273014008', '남당초교 앞 제천역', 'rail'],
    ['kr-gyeongbuk-yeongju', 'yeongju-ADB356000024', '봉현초교', 'coach'],
    ['kr-jeju-jeju', 'jeju-JEB405002753', '한전사원APT', 'port']
  ]) {
    const pack = readArea(area);
    const stop = pack.stops.find(s => s.id === id);
    assert.ok(stop, id);
    for (const role of ['board', 'exit']) {
      const found = filter => findStops(pack, stop, alias, String,
        (s, q) => s.toLowerCase().replace(/\s+/g, '').includes(q), filter, role).some(([s]) => s === stop);
      assert.ok(found(null), id);
      assert.ok(visible(pack, stop, kind, role), id);
      assert.ok(found(kind), id);
      assert.equal(found(kind === 'port' ? 'rail' : 'port'), false, id);
    }
  }
});
