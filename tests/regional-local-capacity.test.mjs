import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { localGuide } from '../public/app-ext/regional/access/local-guide.js';
import { REGIONS } from '../public/app-ext/regional/access/local-cells.js';

const pin = (name, x, z) => [name, '버스 정류장', 'p', x, z];
const context = { enN: name => name, signal: new AbortController().signal };
const search = stops => localGuide('localleg', '1', { stops }, context);
const details = (access, index) => localGuide('localride', String(index), access, context);

test('a direct regional bus can use the last free stop from either end', async t => {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async url => {
    requests.push(url.href);
    return new Response(readFileSync(url));
  });
  for (const [a,x,z,b,u,v,via] of [
    ['교동하늘채스카이파크', 169786, -22634, '경포고교', 171241, -23770, '이마트'],
    ['용관', -3628, 141020, '부여여자고등학교', -5248, 142362, '부여여객'],
    ['평화성당', 100198, 160363, '감천삼거리', 101976, 160741, '한신아파트'],
    ['구집', 127856, 294013, '전두마을', 126330, 294855, '창포마을']
  ]) {
    const stops = [pin('시작',0,0), pin(a,x,z), pin(b,u,v), pin('마지막',99,99)];
    const full = stops.concat([pin('추가',1000,1000)]);
    requests.length = 0;
    const { access: nearest } = await search(full);
    const files = requests.splice(0);
    assert.equal(nearest.rides.length, 12);
    assert.ok(nearest.partial);
    for (let i = 0; i < 12; i++) {
      const original = await details({ ...nearest, stops }, i);
      assert.match(original.head, /남은 칸이 부족합니다/, a);
    }
    const { access } = await search(stops);
    assert.deepEqual(requests, files);
    assert.ok(access.partial);
    assert.equal(access.rides.length, 12);
    assert.deepEqual(access.rides.slice(0,11), nearest.rides.slice(0,11));
    assert.ok(access.rides[11].access >= nearest.rides[11].access);
    const detail = await details(access, 11);
    assert.match(detail.head, /access:localadd/, a);
    const next = await localGuide('localadd', '', detail.access, context);
    assert.equal(next.access.stops.length, 5);
    assert.deepEqual(next.access.stops.slice(0,2), stops.slice(0,2));
    assert.deepEqual(next.access.stops.slice(3), stops.slice(2));
    assert.ok(next.access.stops[2][6].bus);
    assert.equal(next.access.stops[2][0], via);
    assert.deepEqual(requests, files);
  }
});

test('honor the 15 m pin tolerance and avoid displacing usable or full lists', async t => {
  const grid = { v: 2, grid: REGIONS.map((_, i) => [0, 0, 2, i ? 'AAAA' : '____']) };
  const tile = { s: [], r: [] };
  const add = (no, x, name, u) => {
    const id = tile.s.length;
    tile.s.push([x*10, 40000, 0, 0, name], [u*10, 40000, 0, 0, 'B']);
    tile.r.push([no, no, 4, '', '', 1, 0, [480, 900, 4], null, null, [[0, 0, id, id+1]]]);
  };
  t.mock.method(globalThis, 'fetch', async url =>
    Response.json(String(url).endsWith('bus-cells.json') ? grid : tile));
  const a = pin('A', 1600, 4000), b = pin('B', 6400, 4000);
  const stops = [pin('first',0,0), a, b, pin('last',99,99)];
  const list = async points => (await search(points)).access.rides.map(r => r.no);
  for (let i = 0; i < 12; i++) add(String(i), 1620+i, 'A', 6380);
  const original = await list(stops);
  assert.equal(original.length, 12);
  add('wrong name', 1601, 'Different', 6300);
  add('one metre too far', 1616, 'A', 6300);
  assert.deepEqual(await list(stops), original);
  add('valid', 1615, 'A', 6200);
  add('nearest valid', 1615, 'A', 6250);
  assert.deepEqual(await list(stops), [...original.slice(0,11), 'nearest valid']);
  const saved = (await search(stops)).access.rides[11].to;
  assert.equal((await list([saved, ...stops.slice(1)])).at(-1), 'valid');
  // A two-metre displacement along one axis is a repeat. A diagonal
  // displacement of that size on each axis is outside the repeat radius.
  const offset = (dx, dz) => [saved[0], saved[1], 'p', saved[3]+dx, saved[4]+dz];
  assert.equal((await list([offset(2,0), ...stops.slice(1)])).at(-1), 'valid');
  assert.equal((await list([offset(2,2), ...stops.slice(1)])).at(-1), 'nearest valid');
  // Reject malformed and repeated stops on unrelated legs just as the
  // actual insertion does, while still allowing timetable browsing.
  for (const bad of [pin('bad', NaN, 0), pin('<bad>', 0, 0), stops[3]]) {
    assert.deepEqual(await list([bad, ...stops.slice(1)]), original);
  }
  assert.deepEqual(await list(stops.slice(0,3)), original);
  assert.deepEqual(await list([...stops, pin('full',900,900)]), original);
  add('already fits', 1600, 'A', 6399);
  assert.deepEqual(await list(stops), ['already fits', ...original.slice(0,11)]);
});
