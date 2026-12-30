// The tide of the game against the official forecast of a day that was not used to fit it
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { argument, between, level, reach, tideAt, turns, nextTurn, PARTS } from '../public/nature/tides.js';
import { errors, fit, when, HELD_OUT } from '../scripts/fit-tides.mjs';

execFileSync(process.execPath, ['scripts/fit-tides.mjs', '--check']);
const tables = JSON.parse(readFileSync('data/sea/tide-tables.json', 'utf8'));
const { ports } = JSON.parse(readFileSync('public/data/nature/tides.json', 'utf8'));
const port = name => ports.find(q => q.name === name);

// ---- the day left out ----

const used = Object.entries(tables.days).filter(([d]) => d !== HELD_OUT);
let worst = 0;
for (const { name, parts } of ports) {
  const f = fit(used, name);
  assert.deepEqual(f.parts, parts);
  const range = 2 * reach(parts) * 100;
  for (const { minutes, cm } of errors(tables, name, f, HELD_OUT)) {
    worst = Math.max(worst, minutes);
    assert(minutes < 40, `${name}: ${minutes.toFixed(0)} min off`);
    assert(cm < Math.max(6, range * .12), `${name}: ${cm.toFixed(0)} cm off of ${range.toFixed(0)}`);
  }
}
// published by others, not used here
const m2 = name => port(name).parts[PARTS.indexOf('M2')];
assert(Math.abs(m2('인천')[0] - 2.857) < .1, 'M2 of Incheon');
assert(Math.abs(m2('군산')[0] - 2.158) < .1, 'M2 of Gunsan');
const lag = (m2('여수')[1] - 359.6 + 540) % 360 - 180;
assert(Math.abs(lag) < 4, `phase of M2 at Yeosu ${lag}`);

// ---- the sky ----

// 25 December 2026: full moon on the 24th, so sun and moon pull together and the tide is large
const noon = when('2026-12-25', '12:00');
const range = day => { const t = turns(port('인천').parts, when(day, '00:00'), when(day, '23:59')).map(q => q.level); return Math.max(...t) - Math.min(...t); };
assert(range('2026-12-25') > 1.7 * range('2026-12-18'), 'spring and neap tide');
// one lunar day later the same phase of M2 comes back 50 minutes later
const phase = ms => ((argument(ms).M2[0] % 360) + 360) % 360;
const turned = Math.abs(phase(noon) - phase(noon + 2 * 12.4206012 * 36e5));
assert(Math.min(turned, 360 - turned) < .1, `${turned}`);

// ---- between the ports ----

const near = between(ports, port('목포').lat, port('목포').lon);
near.forEach(([a], i) => assert(Math.abs(a - port('목포').parts[i][0]) < .02, 'a port keeps its own tide'));
assert(2 * reach(between(ports, 37.6, 126.4)) > 8, 'Ganghwa');
assert(2 * reach(between(ports, 38.0, 128.75)) < .5, 'Yangyang');
const south = 2 * reach(between(ports, 34.84, 127.49));
assert(south > 2.5 && south < 5, `Suncheon ${south}`);
const t = tideAt(ports, 37.45, 126.59, when('2026-12-25', '11:39'));
assert(t.share < .06, `lowest water of the day at Incheon ${t.share}`);
assert(tideAt(ports, 37.45, 126.59, when('2026-12-25', '17:59')).share > .9);
assert.equal(tideAt(ports, 37.45, 126.59, when('2026-12-25', '14:30')).rising, true);
assert(Math.abs(level(port('속초').parts, noon)) < .3);
// ---- only the next turning point ----

const forecast = 13 * 36e5;
const coast = [[37.595, 126.42], [34.84, 127.49], [34.72, 125.98], [36.90, 126.36], [33.24, 126.56]];
const locations = [...ports.map(p => p.parts), ...coast.map(([lat, lon]) => between(ports, lat, lon))];
for (const parts of locations) {
  for (const month of [0, 3, 6, 9]) {
    const first = Date.UTC(2026, month, 15);
    for (let hour = 0; hour < 24; hour += 1.5) {
      const from = first + hour * 36e5, to = from + forecast;
      const expected = turns(parts, from, to).find(t => t.ms > from) || null;
      assert.deepEqual(nextTurn(parts, from, to), expected);
    }
  }
  // Splitting a day at an arbitrary instant or exactly at a turn must
  // neither lose nor repeat an event, even for sub-sample windows.
  const from = Date.UTC(2026, 11, 25, -9);
  const end = from + 864e5;
  const day = turns(parts, from, end);
  const near = day[0].ms;
  for (const split of [from + 1234567, near, near + 1, end - 1]) {
    assert.deepEqual([...turns(parts, from, split), ...turns(parts, split, end)], day);
  }
  for (const event of day) {
    const t = event.ms;
    assert(t >= from && t < end);
    assert.equal(nextTurn(parts, t - 1, t), null);
    assert.equal(nextTurn(parts, t, t + 1), null);
    assert.deepEqual(nextTurn(parts, t - 1, t + 1), event);
    assert.deepEqual(turns(parts, t, t + 1), [event]);
  }
  for (const delta of [-1, 0, 1, 30e3, 3e5]) {
    const start = near + delta;
    assert.deepEqual(nextTurn(parts, start, start + forecast),
      turns(parts, start, start + forecast).find(t => t.ms > start) || null);
  }
  assert.equal(nextTurn(parts, from, from), null, 'empty forecast window');
}
assert.equal(nextTurn(PARTS.map(() => [0, 0]), noon, noon + forecast), null, 'no changing tide');

// A pure solar tide peaking five minutes after midnight has equal
// readings on both sides. The earlier centre owns the half-step tie.
const solar = PARTS.map(k => k === 'S2' ? [1, 2.5] : [0, 0]);
const peak = { ms: 3e5, level: 1, high: true };
assert.deepEqual(turns(solar, 0, 6e5), [peak]);
assert.deepEqual(turns(solar, 3e5, 6e5), [peak]);
assert.deepEqual(turns(solar, 0, 3e5), []);
assert.equal(nextTurn(solar, 3e5, 6e5), null);

console.log(`[OK] 14 ports, at most ${worst.toFixed(0)} minutes off on ${HELD_OUT}`);
