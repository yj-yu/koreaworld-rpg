import assert from 'node:assert/strict';
import test from 'node:test';
import { createCountyLife, countyList } from '../public/npc/county-life.js';

function storage() {
  const m = new Map();
  return { getItem: k => m.get(k) ?? null, setItem: (k,v) => m.set(k,String(v)), removeItem: k => m.delete(k) };
}

test('county life covers county selection, movement, interaction, save/restore and reward', () => {
  globalThis.localStorage = storage();
  const moved = [], rewards = [], notices = [];
  const g = { region: '여수시', teleport: (x,z) => moved.push([x,z]), reward: r => rewards.push(r) };
  const life = createCountyLife({ g, data: { counties: [{ name: '여수시', region: '전라남도', point: { x: 4, z: 8 } }, { name: '춘천시' }] }, toast: x => notices.push(x) });
  assert.equal(countyList({ counties: [{ name: '여수시' }] })[0].name, '여수시');
  assert.equal(life.start('meal'), true);
  assert.deepEqual(moved, [[4, 8]]);
  assert.equal(life.current().stage, 'travel');
  life.step(1);
  assert.equal(life.current().stage, 'meet');
  life.interact();
  assert.equal(life.current().stage, 'meal');
  life.interact();
  assert.equal(life.current(), null);
  assert.equal(rewards[0].points, 25);

  assert.equal(life.start('family'), true);
  life.step(1); life.interact(); life.interact();
  assert.equal(rewards.at(-1).points, 45);
  const restored = createCountyLife({ g, data: { counties: [{ name: '여수시' }] }, toast: () => {} });
  assert.equal(restored.restore(), true);
  assert.equal(restored.current(), null);
  assert.ok(notices.some(x => String(x).includes('완료')));
});

test('adult relationship remains a non-explicit consented social quest', () => {
  globalThis.localStorage = storage();
  const life = createCountyLife({ g: {}, data: { counties: [{ name: '경주시' }] }, toast: () => {} });
  life.start('romance');
  life.step(1); life.interact();
  assert.equal(life.current().kind, 'romance');
  assert.equal(life.current().stage, 'family');
  life.interact();
  assert.equal(life.current(), null);
});
console.log('[PASS] nationwide county life quest flow');

test('regional lists preserve finite game coordinates without holding the source object', () => {
  const pos = { x: 0, z: -8, extra: 'unused' };
  const cities = [
    { name: '문경시', province: '경북', point: { x: NaN, z: 4 }, pos },
    { name: '부여군', entrance: { x: -3, z: 0 } },
    { name: '해남군', point: { x: null, z: 7 } },
  ];
  const rows = countyList({ cities });
  pos.x = 100;
  assert.deepEqual(rows, [
    { name: '문경시', region: '경북', point: { x: 0, z: -8 } },
    { name: '부여군', region: '', point: { x: -3, z: 0 } },
    { name: '해남군', region: '' },
  ]);
});

test('nested lists keep destinations and fallback cities keep their provinces', () => {
  const rows = countyList({ regions: [{ cities: [
    { name: '충주시', entrance: { x: 0, z: -9 } },
    { name: '안동시', pos: { x: 7, z: 4 } },
  ] }] });
  assert.deepEqual(rows.map(c => c.point), [{ x: 0, z: -9 }, { x: 7, z: 4 }]);
  const defaults = countyList();
  assert.equal(defaults.find(c => c.name === '춘천시').region, '강원특별자치도');
  assert.equal(defaults.find(c => c.name === '여수시').region, '전라남도');
  assert.equal(defaults.find(c => c.name === '서귀포시').region, '제주특별자치도');
});

test('county label updates once per visible change, including restore and cancellation', () => {
  globalThis.localStorage = storage();
  const labels = [], data = { cities: [{ name: '여수시' }] };
  const open = () => createCountyLife({ g: {}, data, onLabel: text => labels.push(text) });
  const life = open(), idle = life.label();
  for (let i = 0; i < 300; i++) life.step(1 / 60);
  assert.deepEqual(labels, [idle]);
  life.start();
  const active = life.label();
  assert.notEqual(active, idle);
  for (let i = 0; i < 300; i++) life.step(1 / 60);
  life.interact();
  life.end();
  assert.deepEqual(labels, [idle, active]);
  const next = open();
  assert.ok(next.restore());
  next.interact();
  next.start();
  next.stop();
  assert.deepEqual(labels, [idle, active, active, idle, active, idle]);
});

test('a running local quest still detects a change of day', t => {
  globalThis.localStorage = storage();
  let now = Date.UTC(2026, 1, 28, 23, 59, 59);
  t.mock.method(Date, 'now', () => now);
  const life = createCountyLife({ g: {}, data: { counties: [{ name: '여수시' }] } });
  life.start();
  life.step(1);
  life.interact();
  assert.equal(life.current().stage, 'meal');
  assert.equal(life.current().day, '2026-02-28');
  now += 1000;
  life.step(1);
  assert.equal(life.current().day, '2026-03-01');
  assert.equal(life.current().stage, 'meet');
});
