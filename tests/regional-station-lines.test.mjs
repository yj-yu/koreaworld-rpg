import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { checkServices } from '../tools/regional-transit/station-services.mjs';
import { connections, nearbyConnections } from '../public/phone/transit/connections.js';

const project = (lat, lon) => [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950];

test('local hall names retain the lines of their own rail station', () => {
  for (const [area, name, line] of [
    ['kr-gyeonggi-south-anseong', '판교(경기)', '중부내륙선'],
    ['osm-ec84b1eb82a8', '판교(판교테크노밸리)', '중부내륙선'],
    ['kr-chungcheong-boryeong', '판교(충남)', '장항선'],
    ['kr-gangwon-pyeongchang', '진부(오대산)', '강릉선'],
    ['kr-jeolla-yeosu', '여수EXPO', '전라선'],
    ['kr-gyeongnam-yangsan', '울산(통도사)', '경부선'],
    ['osm-eab2bdeca3bc', '경주', '경부선']
  ]) {
    const url = new URL('../public/data/regional-transit/' + area + '.json', import.meta.url);
    const hub = JSON.parse(readFileSync(url)).hubs.find(([type, n]) => type === 'station' && n === name);
    const [x, z] = project(hub[2], hub[3]);
    const hall = connections(project, [hub]).find(p => p.kind === 'station' && p.x === x && p.z === z);
    assert.ok(hall.detail.includes(line), name);
    assert.equal(hall.name, name);
  }
});

test('a reachable marker can explain the nearer hall without moving it or changing later searches', () => {
  const hall = { kind: 'station', name: '조치원', x: 0, z: 0, detail: '' };
  const rail = { ...hall, name: '조치원역', x: 370, detail: '충북선' };
  const lookup = (...points) => nearbyConnections(hall, [hall, ...points])[0];
  assert.deepEqual(lookup(rail), { point: { ...hall, detail: '충북선' }, meters: 0 });
  assert.equal(lookup({ ...rail, reach: 369 }).point.detail, '');
  assert.equal(lookup({ ...rail, name: '서조치원' }).point.detail, '');
  assert.equal(lookup(rail, { ...rail, detail: '다른 노선' }).point.detail, '');
  assert.equal(nearbyConnections({ x: -300, z: 0 }, [hall, rail])[0].point.detail, '');
  assert.equal(hall.detail, '');
});

test('the station service table matches the packed timetable and local halls', () => {
  checkServices();
});

test('passenger calls only fill a nearby exact hall with no existing or conflicting lines', () => {
  const hall = { kind: 'station', name: '춘천', x: 65190, z: -35315, detail: '' };
  const entry = point => nearbyConnections(point, [point])[0].point;
  assert.deepEqual(entry(hall), { ...hall, detail: 'ITX-청춘' });
  assert.equal(entry({ ...hall, x: hall.x + 180 }).detail, 'ITX-청춘');
  assert.equal(entry({ ...hall, x: hall.x + 181 }).detail, '');
  assert.equal(entry({ ...hall, name: '남춘천' }).detail, '');
  assert.equal(entry({ ...hall, kind: 'coach' }).detail, '');
  const rail = { ...hall, x: hall.x + 195, detail: '경춘선' };
  assert.equal(nearbyConnections(hall, [hall, rail])[0].point.detail, rail.detail);
  assert.equal(nearbyConnections(hall, [hall, rail, { ...rail, detail: '다른 선' }])[0].point.detail, '');
  assert.equal(hall.detail, '');
});
