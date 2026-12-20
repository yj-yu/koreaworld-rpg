// 설날, 추석 연휴에 도시 도로가 한산해진다 (lib/kr-holidays.js lunarPhase, traffic-ext/regional.js lunarRoads, src/traffic 배선)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { lunarPhase } from '../public/lib/kr-holidays.js';
import { lunarRoads, LUNAR_ROADS } from '../public/traffic-ext/regional.js';

const at = d => Date.parse(d + 'T03:00:00Z');
assert.deepEqual(['2027-02-06', '2027-02-07', '2027-02-08', '2027-02-09', '2027-02-10'].map(d => lunarPhase(at(d))), [1, 2, 1, 1, 0], '2027 Seollal with its substitute day');
assert.deepEqual(['2027-09-14', '2027-09-15', '2027-09-16', '2027-10-03'].map(d => lunarPhase(at(d))), [1, 2, 1, 0], 'Chuseok, not other holidays');
// The 2028 Chuseok date also carries the National Foundation Day label.
assert.deepEqual(['2028-10-02', '2028-10-03', '2028-10-04', '2028-10-05'].map(d => lunarPhase(at(d))), [1, 2, 1, 0]);
assert.equal(lunarRoads(false, at('2028-10-03')), LUNAR_ROADS.seoul[2]);
assert.equal(lunarRoads(true, at('2028-10-03')), LUNAR_ROADS.kr[2]);
assert.equal(lunarRoads(false, at('2027-02-07')), LUNAR_ROADS.seoul[2]);
assert.equal(lunarRoads(true, at('2027-02-07') + 6e3), LUNAR_ROADS.kr[2]);
assert.equal(lunarRoads(false, at('2027-03-02')), 1);
assert.ok(LUNAR_ROADS.seoul[2] < LUNAR_ROADS.kr[2] && LUNAR_ROADS.seoul[1] < 1 && LUNAR_ROADS.kr[0] === 1, 'Seoul empties most');
globalThis.__game = { weekday: 3 }; assert.equal(lunarPhase(at('2027-02-07')), 0, 'pinned weekday checks ignore the holiday'); delete globalThis.__game;
assert.match(fs.readFileSync('src/traffic/index.js', 'utf8'), /if \((?:!north && )?RX\?\.lunarRoads\) dn \*= RX\.lunarRoads\(krN > 0\);/);
console.log('[PASS] Seollal and Chuseok city roads');
// 명절 특별수송: 고속버스 운행 약 10% 늘림 (intercity.js LUNAR_EXTRA)
{
  const ic = fs.readFileSync('public/traffic-ext/intercity.js', 'utf8'), { LUNAR_EXTRA } = await import('../public/traffic-ext/intercity.js');
  assert.equal(LUNAR_EXTRA, 1.1); assert.match(ic, /j = Math\.floor\(\(now \+ d\.ph\) \* extraNow\(\) \/ d\.H\)/); assert.match(ic, /lunarPhase\(t\) \? LUNAR_EXTRA : summerPeak\(t\) \? SUMMER_EXTRA : 1/);
  console.log('[PASS] extra express coaches over the lunar holidays');
}
