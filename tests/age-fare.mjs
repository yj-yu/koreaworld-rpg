// 나이별 교통카드 요금 공용 계산(lib/age-fare.js): 개찰구(city-interact)와 휴대폰 지하철 앱이 같은 표를 쓴다
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ageFareOf } from '../public/lib/age-fare.js';
const J = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url), 'utf8')), A = J.fare.age;
const t26 = Date.UTC(2026, 11, 13, 3);
assert.equal(ageFareOf(A, 'subway', NaN, '서울', t26), null, '나이 모르면 어른');
assert.equal(ageFareOf(A, 'subway', 40, '서울', t26), null);
assert.deepEqual(ageFareOf(A, 'subway', 4, '서울', t26), { cat: 'free', n: 0 });
assert.deepEqual(ageFareOf(A, 'subway', 9, '서울', t26), { cat: 'child', n: A.subway.child });
assert.deepEqual(ageFareOf(A, 'subway', 16, '서울', t26), { cat: 'youth', n: A.subway.youth });
assert.deepEqual(ageFareOf(A, 'subway', 66, '서울', t26), { cat: 'free', n: 0 });
assert.equal(ageFareOf(A, 'bus', 70, '서울', t26), null, '서울 버스는 어르신도 유료');
assert.equal(ageFareOf(A, 'subway', 66, '대구', t26), null, '대구 2026 도시철도 68세부터');
assert.deepEqual(ageFareOf(A, 'bus', 72, '대구', t26), { cat: 'free', n: 0 });
assert.deepEqual(ageFareOf(A, 'subway', 9, '부산', t26), { cat: 'free', n: 0 });
assert.deepEqual(ageFareOf(A, 'busNight', 15, '서울', t26), { cat: 'youth', n: 1600 });
const ph = fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8');
assert.match(ph, /import\(U\('lib\/age-fare\.js'\)\)/);
assert.equal((ph.match(/res = subFareAge\(km\)/g) || []).length, 2, '두 지하철 결제 길 모두');
assert.match(fs.readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8'), /import \{ ageFareOf, flatBusAt, sggOf \} from '\.\.\/lib\/age-fare\.js';/);
console.log('age-fare ok');
// 시군구 어린이 무료(A.city): 창원시 2027-01-01부터 시내버스, 그 전이나 지하철, 다른 시군구는 아님
{ const t27 = Date.parse('2027-01-02T03:00Z'), t26b = Date.parse('2026-12-20T03:00Z');
  assert.deepEqual(ageFareOf(A, 'bus', 9, '경남', t27, '창원시 성산구'), { cat: 'free', n: 0 });
  assert.equal(ageFareOf(A, 'bus', 9, '경남', t26b, '창원시 성산구').cat, 'child');
  assert.equal(ageFareOf(A, 'bus', 9, '경남', t27, '김해시').cat, 'child');
  assert.equal(ageFareOf(A, 'bus', 14, '경남', t27, '창원시 마산합포구').cat, 'youth');
  assert.equal(ageFareOf(A, 'bus', 9, '경남', t27).cat, 'child', '시군구 모르면 시도 표만'); console.log('city child free OK'); }
// 시군 버스 전면 무료(fare.age.freeBus)와 시군 어림(sggOf, korea-gov.json 중심점과 면적)
{ const { sggOf, freeBusAt, flatBusAt } = await import('../public/lib/age-fare.js'); const U = JSON.parse((await import('node:fs')).readFileSync(new URL('../public/data/gov/korea-gov.json', import.meta.url), 'utf8')).units, FB = A.freeBus;
  assert.equal(sggOf(U, 36.4328, 129.06), '청송군'); assert.equal(sggOf(U, 38.07, 128.17), '인제군'); assert.equal(sggOf(U, 38.106, 127.708), '화천군'); assert.equal(sggOf(U, 36.586, 128.186), '문경시'); assert.equal(sggOf(U, 35.2819, 127.2919), '곡성군'); assert.equal(sggOf(U, 34.311, 126.755), '완도군'); assert.equal(freeBusAt(FB, '곡성군', Date.parse('2025-12-20T03:00Z')), false); assert.equal(freeBusAt(FB, '곡성군', Date.parse('2026-01-02T03:00Z')), true);
  assert.equal(freeBusAt(FB, '청송군', Date.parse('2026-12-20T03:00Z')), true); assert.equal(freeBusAt(FB, '인제군', Date.parse('2026-12-20T03:00Z')), false); assert.equal(freeBusAt(FB, '인제군', Date.parse('2027-01-02T03:00Z')), true);
  assert.equal(freeBusAt(FB, '수원시', Date.parse('2027-01-02T03:00Z')), false); assert.equal(freeBusAt(FB, null), false); for (const k of Object.keys(FB)) if (k !== 'note') assert.ok(U.some(u => u.name === k), k);
  const src = (await import('node:fs')).readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8'); assert.match(src, /fw = flatBusAt\(J\.fare\.age\.freeBus, regionSgg\(st\.pos\)\), free = fw === 0/); /* 한 가지 요금 단계: 인제 1,000원 뒤 2027 무료, 하동 100원 */ assert.equal(flatBusAt(FB, '인제군', Date.parse('2026-12-20T03:00Z')), 1000); assert.equal(flatBusAt(FB, '인제군', Date.parse('2027-01-02T03:00Z')), 0); assert.equal(flatBusAt(FB, '하동군', Date.parse('2024-06-20T03:00Z')), null); assert.equal(flatBusAt(FB, '하동군', Date.parse('2026-12-20T03:00Z')), 100); assert.equal(freeBusAt(FB, '하동군'), false); assert.equal(flatBusAt(FB, '청송군'), 0); assert.equal(sggOf(U, 35.067, 127.751), '하동군');
  const CJ = JSON.parse((await import('node:fs')).readFileSync(new URL('../public/data/city-interact.json', import.meta.url), 'utf8')), EN = JSON.parse((await import('node:fs')).readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8')); assert.ok(CJ.t.busFlat.includes('{n}') && EN[CJ.t.busFlat]); console.log('free bus counties OK'); }
// 제주, 충남: 만 6~18세 버스 무료(youthFree), 지하철 표나 다른 시도 청소년은 그대로
{ const A = JSON.parse(fs.readFileSync('public/data/city-interact.json', 'utf8')).fare.age;
  assert.equal(ageFareOf(A, 'bus', 15, '제주')?.cat, 'free'); assert.equal(ageFareOf(A, 'bus', 9, '충남')?.n, 0); assert.equal(ageFareOf(A, 'bus', 18, '충남')?.cat, 'free');
  assert.equal(ageFareOf(A, 'bus', 15, '전북')?.cat, 'youth'); assert.equal(ageFareOf(A, 'bus', 19, '제주'), null);
  console.log('youth free bus OK'); }
