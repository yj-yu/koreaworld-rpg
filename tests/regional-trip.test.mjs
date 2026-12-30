import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { additions, moveStop, shorterTrip, snapshot } from '../public/app-ext/regional/access/trip.js';
import { matches } from '../public/app-ext/regional/access/plan.js';
import { tripGuide } from '../public/app-ext/regional/access/editor.js';

const stops = [0, 3, 1, 2, 4].map(i => ['역' + i, '기차역', 'p', i * 100, 0]);

test('pinned stops keep independent island landing offsets and discard source pages', () => {
  const row = [...stops[0], 'preview', { island: [20, 40], page: stops }];
  const kept = snapshot([row]);
  assert.deepEqual(kept, [[...stops[0], '', { island: [20, 40] }]]);
  assert.ok(matches(kept, [row]));
  row[6].island[0]++;
  assert.ok(!matches(kept, [row]));
  assert.equal(kept[0][6].island[0], 20);
  const other = ['역 0', '기차역, 평창', 'p', 1, 0];
  assert.deepEqual(additions(kept, [other, stops[1]]), [stops[1]]);
  assert.deepEqual(additions(stops, [other]), []);
  for (const bad of [[], null, [row, other], [...stops, row], [['x', '', 'p', NaN, 0]]]) {
    assert.throws(() => snapshot(bad));
  }
});

test('editing and applying a draft leaves the pinned route intact until confirmed', () => {
  const kept = snapshot(stops);
  const step = (command, previous, value) => tripGuide(command, value, { previous, kept, enN: s => s });
  const initial = step('tripresume');
  const editor = step('tripedit', initial);
  assert.throws(() => step('tripup', editor, '01'));
  assert.throws(() => step('tripreplace', initial));
  const edited = step('tripremove', step('tripup', editor, '2'), '4');
  const applied = step('tripapply', edited);
  assert.deepEqual(applied.access.stops, [stops[0], stops[2], stops[1], stops[3]]);
  assert.equal(applied.tripUpdate, undefined);
  const prompt = step('tripkeep', applied);
  assert.equal(prompt.tripUpdate, undefined);
  assert.deepEqual(step('tripreplace', prompt).tripUpdate, applied.access.stops);
  assert.deepEqual(step('tripresume').access.stops, stops);
  assert.equal(step('tripclear', initial).tripUpdate, null);
  for (const [i, delta] of [[0, -1], [4, 1], [2, 2], [1.5, 0], [-1, 0]]) {
    assert.throws(() => moveStop(stops, i, delta));
  }
  assert.throws(() => moveStop([stops[0]], 0, 0));
  assert.equal(shorterTrip(shorterTrip(stops)), undefined);
});

test('five-stop district trips minimize straight-line length with fixed endpoints', t => {
  const read = path => JSON.parse(readFileSync('public/' + path + '.json', 'utf8'));
  const districts = new Map();
  for (const box of read('app-ext/regional-index').nearby.bus) {
    for (const [name, x, z, , id] of read('korea/regional-pages/' + box[4])) {
      if (!id) continue;
      if (!districts.has(id)) districts.set(id, new Map());
      const group = districts.get(id);
      if (group.size < 5) group.set(name, [name, '버스 정류장', 'p', x, z]);
    }
  }
  const orders = ['123', '132', '213', '231', '312', '321'];
  const length = rows => rows.slice(1).reduce((sum, row, i) => {
    const dx = row[3] - rows[i][3], dz = row[4] - rows[i][4];
    return sum + Math.sqrt(dx * dx + dz * dz);
  }, 0);
  let count = 0;
  for (const group of districts.values()) {
    if (group.size < 5) continue;
    const rows = snapshot([...group.values()]);
    const routes = orders.map(order => Array.from('0' + order + '4', i => rows[i]));
    const best = Math.min(...routes.map(length));
    for (const route of routes) {
      const result = shorterTrip(Object.freeze(route)) || route;
      assert.equal(result[0], rows[0]);
      assert.equal(result[4], rows[4]);
      assert.deepEqual(new Set(result), new Set(rows));
      assert.ok(Math.abs(length(result) - best) <= 0.500001);
      count++;
    }
  }
  t.diagnostic(count + ' district itineraries checked');
  assert.ok(count > 1200);
});
