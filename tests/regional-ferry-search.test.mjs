import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { preparePack } from '../public/phone/transit/catalog.js';
import { withCalendar } from '../public/phone/transit/calendar.js';
import { findStops } from '../public/phone/transit/directory.js';
import { edges } from '../public/journey/islands/network.js';
import { piers } from '../public/journey/islands/piers.js';
import { compile, pierFor, terms } from '../tools/regional-transit/ferry-search.mjs';

const load = id => JSON.parse(readFileSync(new URL('../public/data/regional-transit/' + id + '.json', import.meta.url)));
const project = (lat, lon) => [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950];
const match = (name, q) => name.toLowerCase().replace(/\s+/g, '').includes(q);
const find = (pack, q, role, filter = 'port', at = pack.stops[0]) =>
  findStops(pack, at, q, s => s, match, filter, role, 360, true).map(([s]) => s.index);
const monday = { yesterday: 0, today: 1, tomorrow: 2 };

test('all coastal bus packs agree with the island graph and platform roles', () => {
  const packs = [], sites = new Set(), links = new Set();
  for (const { id } of load('index').regions) {
    const raw = load(id);
    const hubs = raw.hubs?.filter(h => pierFor(h));
    if (!hubs?.length) continue;
    packs.push({ hubs });
    const area = preparePack(raw, id, project);
    const pack = id.startsWith('kr-') ? withCalendar(area, monday) : area;
    for (const hub of hubs) {
      const pier = pierFor(hub);
      const [x, z] = project(hub[2], hub[3]);
      const radius = hub[5] ?? 650;
      for (const role of ['board', 'exit']) {
        const sign = find(pack, hub[1], role, 'port', { x, z });
        for (const edge of edges(pier)) {
          const query = piers[edge.to].name + (role === 'board' ? '발 배편' : '행 배편');
          const found = find(pack, query, role, 'port', { x, z });
          const local = found.filter(i => Math.hypot(pack.stops[i].x - x, pack.stops[i].z - z) <= radius);
          if (edge.land) {
            assert.deepEqual(local, [], query);
            continue;
          }
          if (pier === 'gang' && role === 'exit') {
            // The two bays within 650 m only originate service on this date.
            assert.deepEqual(local, []);
            assert.deepEqual(sign, []);
            continue;
          }
          assert(local.length, id + ' ' + query);
          assert(local.some(i => sign.includes(i)), id + ' ' + query);
          assert(found.length <= 14);
          sites.add(pier);
          links.add([pier, edge.to, role].join('/'));
        }
      }
    }
  }
  const source = readFileSync(new URL('../public/phone/transit/directory.js', import.meta.url), 'utf8');
  assert.equal(source.split('switch (id) {\n')[1].split('\n    default: return false;')[0], compile(packs));
  console.log('served piers', sites.size, 'directional searches', links.size);
  assert.equal(sites.size, 27);
  assert.equal(links.size, 83);
});

test('Jeju links both Udo piers to Seongsan and keeps Marado crossings separate', () => {
  const id = 'kr-jeju-jeju';
  const pack = withCalendar(preparePack(load(id), id, project), monday);
  const udo = find(pack, '우도행 배', 'exit', '');
  assert(udo.length);
  for (const q of ['Ferry to Udo', '우도 천진항행', '하우목동항 배편', '우도행 배편']) {
    assert.deepEqual(find(pack, q, 'exit'), udo);
  }
  assert.deepEqual(find(pack, '우도행 배편', 'board'), []);
  assert.deepEqual(find(pack, 'ferry from udo', 'exit'), []);
  assert.deepEqual(find(pack, '우도 배편', 'exit', 'rail'), []);
  assert.deepEqual(find(pack, '도 배편', 'exit'), []);
  assert.deepEqual(find(pack, '우도|마라도 배편', 'exit'), []);
  const back = find(pack, 'ferry from udo', 'board');
  assert(back.length);
  assert.deepEqual(find(pack, '우도발 배편', 'board'), back);
  const mara = find(pack, '마라도행', 'exit');
  assert(mara.length && mara.every(i => !udo.includes(i)));
  for (const key of ['unjin', 'sani']) {
    const [x, z] = project(piers[key].lat, piers[key].lon);
    assert(mara.some(i => Math.hypot(pack.stops[i].x - x, pack.stops[i].z - z) <= 350));
  }
});

test('land transfers, lookalikes and unmatched ports do not acquire a direct sailing', () => {
  assert(!terms('jeju').includes('우도'));
  assert(!terms('jeo').includes('묵호항'));
  assert(!terms('sadong').includes('포항항'));
  assert.equal(pierFor(['port', '제주 성산항', 37, 128]), undefined);
  assert.equal(pierFor(['coach', '제주 성산항', piers.seong.lat, piers.seong.lon]), undefined);
});

test('Yeosu feeder stops distinguish direct ferries from the Woljeon transfer', () => {
  const id = 'kr-jeolla-yeosu';
  const pack = withCalendar(preparePack(load(id), id, project), monday);
  for (const [island, english] of [['개도 여석','yeoseok'], ['돌산 송도','songdo'], ['월호도','wolhodo']]) {
    const exits = find(pack, island + '행 배편', 'exit');
    const origins = find(pack, island + '발 배편', 'board');
    assert(exits.length && origins.length, island);
    assert.deepEqual(find(pack, 'ferry to ' + english, 'exit'), exits);
    assert.deepEqual(find(pack, 'ferry from ' + english, 'board'), origins);
  }
  assert.deepEqual(find(pack, '월전행 배편', 'exit'), []);
  assert.deepEqual(find(pack, '횡간행 배편', 'exit'), []);
});
