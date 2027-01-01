// 명절 택배 특별관리기간(freight.js parcelPeak): 명절 당일 18일 앞 ~ 7일 뒤 저녁 택배 차 몫 1.07배(국토교통부 2025 설 +9 %, 2026 추석 +4.9 %, 추정)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
globalThis.__game = {};
const { parcelPeak, PARCEL_PEAK } = await import('../public/traffic-ext/freight.js');
const K = s => Date.parse(s + 'T03:00:00Z');
assert.deepEqual(PARCEL_PEAK, { from: 18, to: 7, k: 1.07 });
assert.equal(parcelPeak(K('2026-09-07')), 1.07, '2026 추석(9/25) 특별관리 시작 무렵');
assert.equal(parcelPeak(K('2026-09-24')), 1.07);
assert.equal(parcelPeak(K('2026-10-02')), 1.07, '추석 7일 뒤');
assert.equal(parcelPeak(K('2026-10-03')), 1);
assert.equal(parcelPeak(K('2026-09-06')), 1);
assert.equal(parcelPeak(K('2027-01-20')), 1.07, '2027 설(2/7) 18일 앞');
assert.equal(parcelPeak(K('2027-01-19')), 1);
assert.equal(parcelPeak(K('2026-12-15')), 1);
assert.equal(parcelPeak(K('2026-05-20')), 1, '부처님오신날은 아님');
globalThis.__game = { weekday: 3 }; assert.equal(parcelPeak(K('2026-09-20')), 1, '요일 고정 점검');
const src = readFileSync(new URL('../public/traffic-ext/freight.js', import.meta.url), 'utf8');
assert.match(src, /1 \+ 1\.5 \* \(parcelOff\(\) \? 0 : homeAt\(h\) \* parcelPeak\(\)\)/);
console.log('parcel-peak OK');
// 폰 시민 소식: 명절 18~2일 앞 'parcelPk' 글
{ const { parcelEve, PARCEL_EVE } = await import('../public/phone/feed.js'); const HO = await import('../public/lib/kr-holidays.js');
  const { PARCEL_PEAK } = await import('../public/traffic-ext/freight.js');
  assert.equal(PARCEL_EVE[0], PARCEL_PEAK.from);
  assert.ok(parcelEve(HO, K('2027-01-20')), '2027 설 18일 앞'); assert.ok(parcelEve(HO, K('2027-02-05')));
  assert.ok(!parcelEve(HO, K('2027-02-06')), '하루 앞은 연휴'); assert.ok(!parcelEve(HO, K('2027-01-19')));
  assert.ok(parcelEve(HO, K('2026-09-20'))); assert.ok(!parcelEve(HO, K('2026-12-15'))); assert.ok(!parcelEve(null, K('2026-09-20')));
  const J = JSON.parse(readFileSync(new URL('../public/data/phone-feed.json', import.meta.url), 'utf8')), en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));
  assert.equal(J.sz.parcelPk.length, 3); for (const s of J.sz.parcelPk) assert.ok(en[s], s);
  assert.match(readFileSync(new URL('../public/phone/feed.js', import.meta.url), 'utf8'), /parcelEve\(HO, now\) && 'parcelPk'/);
  console.log('parcel feed OK'); }
