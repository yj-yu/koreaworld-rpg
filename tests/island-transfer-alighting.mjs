import assert from 'node:assert/strict';
import { piers } from '../public/journey/islands/piers.js';
import { returnView } from '../public/journey/islands/return-view.js';

// At 08:00 the Wando itinerary may start at a ferry, at a road
// connection, or with two consecutive changes of pier.
function notices(from, sheet = { kind: 'home' }) {
  const rows = [];
  const ctx = {
    t: key => key, position: () => piers[from].hall ?? piers[from],
    now: () => new Date(2026, 0, 1, 8),
  };
  const write = (value, row) => row?.push(value);
  returnView(sheet, ctx, {
    title() {}, select() {}, button() {}, text: write, note: write,
    group() { const row = []; rows.push(row); return row; },
  }, {}, { name: id => id });
  const routes = sheet.kind === 'home' ? rows.filter(row => row[0] === 'wando') : rows;
  assert.ok(routes.length, from);
  return routes.map(row => row.filter(line => /선착장 간 이동|다음 배 출발 예정/.test(line)));
}

const sailing = wait => '환승 대기 ' + wait + ' 분, 다음 배 출발 예정: jeju 10:45 → 13:25 / wando';
const fromSeong = '선착장 간 이동 / 08:00 → 09:40 / seong → jeju';
assert.deepEqual(notices('seong'), [[fromSeong, sailing(65)]]);
assert.deepEqual(notices('sani'), [[
  '선착장 간 이동 / 08:00 → 08:20 / sani → unjin',
  '환승 대기 15 분, 선착장 간 이동 / 08:35 → 10:15 / unjin → jeju',
  sailing(30),
]]);
assert.deepEqual(notices('udo'), [['환승 대기 15 분, 선착장 간 이동 / 08:45 → 10:25 / seong → jeju', sailing(20)]]);
const [outbound, back] = notices('seong', {
  kind: 'stay', plan: { stops: ['seong', 'jeju', 'wando'], index: 0 }, stay: 60,
});
assert.deepEqual(outbound, [fromSeong, sailing(65)]);
assert.equal(back.length, 1);
assert.match(back[0], /jeju → seong$/);

console.log('Island pier changes and estimated departures passed');
