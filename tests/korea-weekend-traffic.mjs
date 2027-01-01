// Regional road traffic on weekends and public holidays (public/traffic-ext/regional.js RUSH_SHARE_WE, rushDensity(h, wd), jamLevel):
// no 08:00 commute jam on a Saturday, Sunday or holiday, a flatter mid afternoon plateau instead, and the traffic manager passes the
// day (nightlife.js weekday(), which reports holidays as weekend days through lib/kr-holidays.js).
// Also the weekend and holiday bus timetables (BUS_WE, busesOut, busHeadway with wd).
// Run: node tests/korea-weekend-traffic.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as RX from '../public/traffic-ext/regional.js';
import { lifeWeekday } from '../public/lib/kr-holidays.js';

assert.equal(RX.RUSH_SHARE_WE.length, 24);
const sum = T => T.reduce((a, b) => a + b, 0), we = RX.RUSH_SHARE_WE, wd = RX.RUSH_SHARE;
assert.ok(sum(we) / sum(wd) > 0.8 && sum(we) / sum(wd) < 1, 'weekend daily volume a little below a weekday');
assert.ok(Math.max(...we) < Math.max(...wd), 'weekend peak below the weekday peak');
const peak = we.indexOf(Math.max(...we)); assert.ok(peak >= 13 && peak <= 16, 'weekend peak in the afternoon ' + peak);
for (const d of [0, 6]) {
  assert.ok(RX.rushDensity(8, d) < RX.rushDensity(8, 3) * 0.6, 'quiet Saturday and Sunday mornings');
  assert.equal(RX.jamLevel(8, d), 0, 'no morning commute jam');
  assert.ok(RX.jamLevel(15, d) > 0.4 && RX.jamLevel(15, d) < 1, 'some afternoon outing traffic, never a full jam');
}
assert.equal(RX.rushDensity(8), RX.rushDensity(8, 3), 'no day given: the weekday curve, as before');
assert.ok(RX.jamLevel(8) > 0.9);
// Christmas 2026 (a Friday) is a weekend day for traffic
assert.equal(RX.jamLevel(8, lifeWeekday(Date.parse('2026-12-25T08:00:00+09:00'))), 0);
globalThis.__game = { weekday: 6 }; assert.equal(RX.weekdayNow(), 6); delete globalThis.__game;
// weekend and holiday bus timetables: fewer buses, longer headways, the same first and last bus
assert.equal(RX.busesOut(12, 10, 3), 12); assert.ok(RX.busesOut(12, 10, 6) === 11 && RX.busesOut(12, 10, 0) === 10, 'Saturday 0.9, Sunday 0.8');
assert.ok(RX.busHeadway(15, 10, 0) > RX.busHeadway(15, 10, 3) && RX.busHeadway(15, 10) === 15);
assert.equal(RX.busesOut(12, 5.2, 0), 0); assert.equal(RX.busesOut(12, 23.5, 6), 0);
const src = fs.readFileSync(new URL('../src/traffic/index.js', import.meta.url), 'utf8');
// One weekday sample drives density, congestion and the service quota.
assert.match(src, /const wd = krN \? RX\?\.weekdayNow\?\.\(\) : undefined;/);
assert.match(src, /dn = RX\.rushDensity\(rushH, wd\)/);
assert.match(src, /RX\.busesOut\(busN,\s*rushH,\s*wd(,\s*plK(\*\*\.5)?)?\)/);
assert.match(src, /RX\.busHeadway\(r\?\.headwayMin \|\| 0, rushH, RX\.weekdayNow\?\.\(\)(, plK(\*\*\.5)?)?\)/);
assert.match(src, /RX\.jamLevel\(rushH, wd\)/);
console.log('[PASS] weekend and holiday road traffic: no commute peaks, afternoon plateau, fewer weekend buses, wired into the traffic manager');
