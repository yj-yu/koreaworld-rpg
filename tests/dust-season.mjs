// 미세먼지 계절관리제 소식(public/news/news.js, events.json dustSeason): 12~3월 평일에만, 운행 제한 시도마다 한 건
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { dayEvents } from '../public/news/news.js';

const J = JSON.parse(fs.readFileSync('public/data/news/events.json', 'utf8'));
const PU = JSON.parse(fs.readFileSync('public/data/news/pulse.json', 'utf8'));
const en = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8'));
const at = s => Date.parse(s + '+09:00');
const ds = s => dayEvents(at(s), J, PU, []).filter(e => e.k === 'dseason');

const wd = ds('2026-12-14T09:00'); // 월요일
assert.deepEqual(wd.map(e => e.sd).sort(), [...J.dustSeason.sd].sort(), '시도마다 한 건');
assert.equal(wd[0].s, at('2026-12-14T06:00')); assert.equal(wd[0].t, at('2026-12-14T21:00'));
assert.ok(wd.find(e => e.sd === '부산').b.includes('부산'));
assert.equal(ds('2026-12-13T09:00').length, 0, '일요일');
assert.equal(ds('2026-12-25T09:00').length, 0, '성탄절');
assert.equal(ds('2027-03-31T09:00').length, J.dustSeason.sd.length, '3월 31일 수요일');
assert.equal(ds('2027-04-01T09:00').length, 0, '4월');
assert.equal(ds('2026-11-30T09:00').length, 0, '11월');
assert.ok(!J.dustSeason.sd.includes('강원') && !J.dustSeason.sd.includes('제주'));
const T = J.t.dseason; assert.ok(en[T[1]] && en[T[2]], 'en');
// 독감 유행주의보(J.flu, 병원 카드와 같은 기간): 기간 안 월요일에만 전국 소식 한 건
{ const CI = JSON.parse(fs.readFileSync('public/data/city-interact.json', 'utf8'));
  assert.equal(J.flu.from, CI.flu.from); assert.equal(J.flu.until, CI.flu.until);
  const fl = s => dayEvents(at(s), J, PU, []).filter(e => e.k === 'flu');
  assert.equal(fl('2026-12-14T09:00').length, 1, '월요일'); assert.equal(fl('2026-12-15T09:00').length, 0, '화요일');
  assert.equal(fl('2026-09-07T09:00').length, 0, '발령 전 월요일'); assert.equal(fl('2027-05-03T09:00').length, 0, '기간 뒤');
  assert.ok(!fl('2026-12-14T09:00')[0].sd, '전국'); assert.ok(en[J.t.flu[1]] && en[J.t.flu[2]]); }
// 전국 세금 달력(J.taxCal): 기간 안 날마다 전국 소식, 끝 날이 본문에
{ const tx = s => dayEvents(at(s), J, PU, []).filter(e => e.k === 'tax');
  assert.equal(tx('2026-12-15T09:00').length, 0, '자동차세 전'); assert.equal(tx('2026-12-16T09:00').length, 1, '자동차세 첫 날');
  assert.ok(/12월 31일/.test(tx('2026-12-31T09:00')[0].b) && !tx('2026-12-31T09:00')[0].sd, '끝 날, 전국');
  assert.equal(tx('2027-01-20T09:00').length, 2, '부가세와 연말정산'); assert.equal(tx('2027-01-26T09:00').length, 1, '부가세 끝');
  assert.equal(tx('2027-05-31T09:00').length, 1, '종합소득세'); assert.equal(tx('2027-04-10T09:00').length, 0, '4월 없음');
  // 끝 날이 주말이면 다음 평일: 2027-07-25(일) 부가세 -> 7월 26일, 2027-01-31(일) 연말정산 줄은 2월 1일까지
  const vat = s => tx(s).filter(e => e.n === J.t.tax_vat[1]);
  assert.equal(vat('2027-07-26T09:00').length, 1, '부가세 미뤄진 끝'); assert.match(vat('2027-07-20T09:00')[0].b, /7월 26일/);
  assert.equal(vat('2027-07-27T09:00').length, 0);
  for (const [k] of J.taxCal.rows) { const t = J.t['tax_' + k]; assert.ok(t && en[t[1]] && en[t[2]], k); } }
// 바뀌는 택시 요금 소식(REGIONS transit.next): 충북 2026-12-19, 앞 7일부터 뒤 6일까지, 그 시도만
{ const fr = s => dayEvents(at(s), J, PU, []).filter(e => e.k === 'fare');
  assert.equal(fr('2026-12-11T09:00').length, 0); const a = fr('2026-12-12T09:00'); assert.equal(a.length, 1); assert.equal(a[0].sd, '충북'); assert.match(a[0].b, /4,000원에서 4,700원/);
  assert.match(fr('2026-12-20T09:00')[0].b, /전에는 4,000원/); assert.equal(fr('2026-12-26T09:00').length, 0);
  for (const i of [1, 2, 3]) assert.ok(en[J.t.fareTaxi[i]], 'en ' + i); }
// 연말연시 음주운전 특별단속(J.dui): 기간 안 금요일에만, 전국, 17시부터 다음 날 6시까지
{ const du = s => dayEvents(at(s), J, PU, []).filter(e => e.k === 'dui');
  assert.equal(du('2026-12-18T09:00').length, 1, '금요일'); assert.equal(du('2026-12-17T09:00').length, 0, '목요일');
  assert.equal(du('2027-02-05T09:00').length, 0, '기간 뒤'); assert.equal(du('2026-11-27T09:00').length, 0, '기간 전');
  const e = du('2026-12-18T09:00')[0]; assert.ok(!e.sd && e.t - e.s === 13 * 36e5); assert.ok(en[J.t.dui[1]] && en[J.t.dui[2]]); }
console.log('dust-season OK');
