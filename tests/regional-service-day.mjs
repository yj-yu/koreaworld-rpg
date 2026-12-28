// node tests/regional-service-day.mjs
// The game models public holidays with a Sunday timetable. These checks
// cover that approximation, not operator holiday extras or live train times.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tableWeekday } from '../public/lib/kr-holidays.js';
import { serviceTime, serviceWeekday } from '../public/props-ext/timetable/calendar.js';
import { createService } from '../public/props-ext/timetable/service.js';
import { delayOf } from '../public/props-ext/timetable/delay.js';
import { decodeTile, keysNear } from '../public/props-ext/timetable/store.js';

const read = name => JSON.parse(readFileSync(new URL('../public/' + name, import.meta.url)));
const index = read('data/regional-trains.json');
const DAY = 864e5, dayNo = date => Date.parse(date) / DAY;
const realNow = Date.now;
try {
  // Exercise the default clock path, including a Saturday public holiday,
  // the day before a weekday holiday, and consecutive holidays.
  for (let t = Date.parse(index.from); t <= Date.parse(index.to); t += DAY) {
    Date.now = () => t;
    assert.equal(serviceWeekday(), tableWeekday(t));
    for (const h of [0, 2.99, 3, 23.99]) {
      const at = serviceTime(h);
      assert.equal(at.wd, tableWeekday(t - (h < 3 ? DAY : 0)));
      assert.equal(at.min, h * 60 + (h < 3 ? 1440 : 0));
    }
  }
} finally { Date.now = realNow; }
assert.deepEqual(serviceTime(.5, 0), { min: 1470, wd: 6 });
assert.equal(serviceWeekday({ weekday: 5 }), 5);

// 대전 00:06 출발. 앞 운행일 월~목에는 390편, 금~일에는 380편이다.
// 같은 시각의 다른 편이 안내판과 선로에 섞이지 않는지 실제 타일로 확인한다.
const station = index.stations.findIndex(s => s[0] === '대전');
const [, px, pz] = index.stations[station];
const tiles = keysNear(px, pz).filter(key => index.tiles.includes(key)).map(key => decodeTile(read('korea/tt_' + key + '.json')));
const no = p => index.trains[p.train][1];
const runs = [];
for (const tile of tiles) {
  const ways = new Set(tile.passes.filter(p => no(p) === 390 || no(p) === 380).map(p => p.way));
  for (const k of ways) {
    const { p, D, L } = tile.ways[k];
    runs.push({ pts: Array.from(D, (_, i) => [p[2 * i], p[2 * i + 1]]), D, L });
  }
}
let available = true, date = dayNo('2026-10-08');
const store = { index, near: () => available ? tiles : null };
const service = createService({ store, day: () => date });
service.setRuns(runs);
function step(h) { return service.step(.25, { h, px, pz, free: () => false }); }
function board(h) {
  for (let i = 0; i < 200; i++) {
    step(h);
    const rows = service.departures(station, Infinity);
    if (rows) return rows;
  }
  assert.fail('Daejeon timetable did not finish');
}
function check(h, expected, serviceDate) {
  const rows = board(h).filter(r => r.no === 380 || r.no === 390);
  assert.deepEqual(rows.map(r => [r.no, r.time]), [[expected, '00:06']]);
  const active = service.list.filter(p => no(p) === 380 || no(p) === 390);
  assert.deepEqual(active.map(no), [expected]);
  const delay = delayOf(index.trains[rows[0].train], dayNo(serviceDate));
  assert.equal(rows[0].late, delay);
  assert.equal(active[0].late, delay);
}

check(23.99999, 390, '2026-10-08');
const beforeMidnight = service.list;
check(23.99999, 390, '2026-10-08'); // frozen clock, train clock has crossed midnight
assert(service.min >= 1440);
date++;
check(.01, 390, '2026-10-08');
assert.equal(service.list, beforeMidnight, 'midnight retains the active overnight timetable');
assert.equal(service.weekday, 4);
board(3);
assert.equal(service.weekday, 0, '03:00 on a public holiday');
date++;
check(.01, 380, '2026-10-09');

// Sunday and substitute holiday Monday both use Sunday masks. Stale work
// must still be discarded and the delay seed advanced at the service cut.
date = dayNo('2026-10-04');
board(12);
const sunday = service.list;
date++;
available = false;
step(12);
assert.equal(service.departures(station), null);
assert.equal(service.list.length, 0);
available = true;
board(12);
assert.equal(service.weekday, 0);
assert.notEqual(service.list, sunday);
assert(service.list.some(p => p.late !== delayOf(index.trains[p.train], date - 1)));
for (const p of service.list) assert.equal(p.late, delayOf(index.trains[p.train], date));
console.log('Regional trains: holiday masks, midnight continuity, day change, Daejeon overnight departures passed');
