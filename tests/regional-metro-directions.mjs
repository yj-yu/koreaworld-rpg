// Compare each playable regional platform with both directional rows of
// the shipped national urban rail standard timetable, across all day types.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { METRO_DATA } from '../public/journey/metro-data.js';
import { normName, openMetroTimes } from '../public/journey/metro-times-core.js';
import {
  CITIES, gateAt, platformAt, metroTimes, readMetroTimesWith, releaseMetroTimes, serviceDay,
} from '../public/journey/metro-times.js';
import { regionalStations } from '../public/metro/metro-path.js';
import { regionalServices, createTimetable } from '../public/metro/metro-service.js';

const read = f => JSON.parse(fs.readFileSync(new URL('../public/' + f, import.meta.url)));
const stations = regionalStations(METRO_DATA, read('props-ext/regional-metro.json'));
const schedule = createTimetable(stations, regionalServices(METRO_DATA, stations), () => 0);
const reads = [];
readMetroTimesWith(async city => {
  reads.push(city);
  return read('data/metro-times/' + city + '.json');
});
const clock = m => (m % 1440) / 60;
let rows = 0, different = 0;
for (const city of CITIES) {
  const data = read('data/metro-times/' + city + '.json');
  const full = openMetroTimes(data);
  const local = stations.filter(s => s.city === city);
  const previous = different;
  assert.equal(metroTimes(city), null);
  await Promise.resolve();
  assert(metroTimes(city));
  for (const s of local) for (const day of ['wd', 'sat', 'rest']) {
    const whole = full.hours(s.name, day);
    const gate = gateAt(s, 12, 0, day);
    assert(gate && !gate.shut);
    for (const line of schedule.lines(s)) {
      const l = Object.values(data.lines).find(l => l.key === line);
      const position = name => l.st.findIndex(q => normName(q) === normName(l.aka?.[name] || name));
      const i = position(s.name);
      for (const p of schedule.platforms(s, line)) {
        const j = position(p.next.name);
        assert(i >= 0 && j >= 0 && i !== j);
        const a = day === 'wd' ? l.wd : day === 'sat' && l.sat || l.hol;
        const offset = 6 * i + (j < i ? 3 : 0);
        const [first, last] = a.slice(offset, offset + 2);
        assert(first >= 0 && last >= first);
        const at = m => platformAt(s, p.next, clock(m), 0, day);
        assert.deepEqual(at(first), { first, last, shut: false }, s.name);
        assert.equal(at(last).shut, false);
        assert.equal(at(first - 1).shut, true);
        assert.equal(at(last + 1).shut, true);
        assert(gate.first <= first && gate.last >= last);
        rows++;
        if (first !== whole.first || last !== whole.last) different++;
      }
    }
  }
  assert(different > previous, city + ' has distinct platform hours');
  if (city === 'busan') {
    const find = name => local.find(s => s.name === name);
    const here = find('증산');
    assert.equal(gateAt(here, 23.5, 0, 'wd').shut, false);
    assert.equal(platformAt(here, find('호포'), 23.5, 0, 'wd').shut, true);
    assert.equal(platformAt(here, find('부산대양산캠퍼스'), 23.5, 0, 'wd').shut, false);
    assert.equal(platformAt(here, find('호포'), 1.5, 26, 'wd').shut, false);
    assert.equal(platformAt(here, { city: 'daegu' }, 12), null);
    assert.equal(gateAt(find('동래'), 5.55, 0, 'wd').shut, true, 'no line 4 in this network');
  }
}
assert.deepEqual(reads, CITIES, 'only one table per city visit');
releaseMetroTimes();

const game = globalThis.__game;
try {
  globalThis.__game = { weekday: 0 };
  assert.equal(serviceDay(0.1), 'sat');
  assert.equal(serviceDay(4), 'rest');
  globalThis.__game.weekday = 1;
  assert.equal(serviceDay(3), 'rest');
  assert.equal(serviceDay(12), 'wd');
} finally {
  if (game === undefined) delete globalThis.__game;
  else globalThis.__game = game;
}
console.log('Regional metro direction checks', { rows, different });
