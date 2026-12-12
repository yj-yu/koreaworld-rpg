// Regional road traffic on weekends and public holidays (public/traffic-ext/regional.js RUSH_SHARE_WE, rushDensity(h, wd), jamLevel):
// no 08:00 commute jam on a Saturday, Sunday or holiday, a flatter mid afternoon plateau instead, and the traffic manager passes the
// day (nightlife.js weekday(), which reports holidays as weekend days through lib/kr-holidays.js).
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
const src = fs.readFileSync(new URL('../src/traffic/index.js', import.meta.url), 'utf8');
assert.match(src, /RX\.rushDensity\(rushH, RX\.weekdayNow\?\.\(\)\)/);
assert.match(src, /RX\.jamLevel\(rushH, RX\.weekdayNow\?\.\(\)\)/);
console.log('[PASS] weekend and holiday road traffic: no commute peaks, afternoon plateau, wired into the traffic manager');
