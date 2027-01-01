// K-패스 환급(public/lib/kpass.js): 정률형(월 15~60번, 일반 20 %, 청년, 어르신 30 %, 2026-12까지 출퇴근 시차 +30 %p)과
// 모두의 카드(기준금액 넘는 몫 전액) 중 큰 쪽, 다음 달 첫 승차 때 지갑으로 (city-interact kpRide)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { dailyHousing, monthOf } from '../public/god/body.js';
import { KPASS, kpassAdd, kpassRefund, kpassCat, kpassHome, peakShift, monthKey } from '../public/lib/kpass.js';

const T0 = Date.UTC(2026, 10, 10, 3), T1 = Date.UTC(2026, 11, 2, 3); // 2026-11-10, 2026-12-02 정오 KST
assert.equal(monthKey(T0), '2026-11'); assert.equal(monthKey(Date.UTC(2026, 10, 30, 16)), '2026-12', 'KST 자정 넘으면 다음 달');
assert.equal(kpassCat(25), 'young'); assert.equal(kpassCat(45), 'gen'); assert.equal(kpassCat(70), 'elder'); assert.equal(kpassCat(15, { m: '2026-11' }), null); assert.equal(kpassCat(15, { m: '2026-12' }), 'teen', '청소년 2026-12부터'); assert.equal(kpassCat(10, { m: '2027-01' }), null); assert.equal(kpassCat(NaN), 'gen', '깃들지 않은 나는 일반');
// 청소년 정률 20 %, 수도권 기준금액 62,000
{ const t = kpassAdd(null, 0, 12, '서울', Date.UTC(2026, 11, 10, 3)).s; for (let i = 0; i < 20; i++) t.trips.push([1000, 0]); t.won = 20000; assert.equal(kpassRefund(t, 'teen').won, 4000); }
// 서울 기후동행패스(2026-09~): 그달 서울에서 탔으면 만 39세까지 청년, 그 전 달이나 지방만 탄 달은 34세까지
{
  const sep = Date.UTC(2026, 8, 10, 3), aug = Date.UTC(2026, 7, 10, 3);
  const se = kpassAdd(null, 1550, 12, '서울', sep).s, bu = kpassAdd(null, 1550, 12, '부산', sep).s, au = kpassAdd(null, 1550, 12, '서울', aug).s;
  assert.ok(se.seoul && !bu.seoul);
  assert.equal(kpassCat(37, se), 'young'); assert.equal(kpassCat(37, bu), 'gen'); assert.equal(kpassCat(37, au), 'gen', '8월은 전');
  assert.equal(kpassCat(40, se), 'gen'); assert.equal(kpassCat(37), 'gen');
}
assert.equal(peakShift(9.5, T0), true); assert.equal(peakShift(12, T0), false); assert.equal(peakShift(5.6, Date.UTC(2027, 0, 5, 3)), false, '2027엔 시차 인센티브 끝(연장 미확인)');

// 서울 일반: 1,550원 20번(낮) -> 31,000 x 20 % = 6,200
let s = null;
for (let i = 0; i < 20; i++) s = kpassAdd(s, 1550, 13, '서울', T0).s;
assert.equal(s.trips.length, 20); assert.equal(s.won, 31000); assert.ok(s.metro);
assert.deepEqual(kpassRefund(s, 'gen'), { won: 6200, kind: 'rate', n: 20 });
assert.equal(kpassRefund(s, 'young').won, 9300);
// 14번이면 정률형 없음, 기준금액도 안 넘어 0
let s14 = null; for (let i = 0; i < 14; i++) s14 = kpassAdd(s14, 1550, 13, '서울', T0).s;
assert.equal(kpassRefund(s14, 'gen').won, 0);
// 출퇴근 시차 10번 + 낮 10번: 15,500 x 50 % + 15,500 x 20 % = 10,850
let sp = null; for (let i = 0; i < 20; i++) sp = kpassAdd(sp, 1550, i < 10 ? 9.2 : 13, '서울', T0).s;
assert.equal(kpassRefund(sp, 'gen').won, 10850);
// 많이 타면 모두의 카드: 80번 x 1,550 = 124,000, 수도권 기준 62,000 넘는 몫 62,000 (정률 60번 x 310 = 18,600보다 큼)
let sb = null; for (let i = 0; i < 80; i++) sb = kpassAdd(sb, 1550, 13, '서울', T0).s;
assert.deepEqual(kpassRefund(sb, 'gen'), { won: 62000, kind: 'cap', n: 80 });
// 지방(부산 1,550 가정)은 기준 55,000
let sl = null; for (let i = 0; i < 80; i++) sl = kpassAdd(sl, 1550, 13, '부산', T0).s;
assert.ok(!sl.metro); assert.equal(kpassRefund(sl, 'gen').won, 124000 - 55000);
assert.equal(kpassRefund(sl, 'young').won, 124000 - 50000);
// 권역은 사는 곳으로: 특별, 우대지원지역은 기준금액이 더 낮고, 수도권 군(가평)도 우대, 부산과 대구 자치구는 일반 지방권
{
  const at = region => kpassHome({ region });
  assert.deepEqual(kpassHome({ district: '서울-마포구' }), { zone: 'metro', seoul: true });
  for (const [r, z] of [['경기 수원시', 'metro'], ['경기 가평군', 'pref'], ['인천광역시 강화군', 'pref'], ['부산 동구', 'local'], ['대구 남구', 'local'], ['대구 군위군', 'pref'],
    ['강원 고성군', 'pref'], ['경남 고성군', 'special'], ['경상북도 의성군', 'special'], ['전남광주통합특별시 신안군', 'special'], ['제주 제주시', 'local'], ['세종 세종시', 'local']]) assert.equal(at(r).zone, z, r);
  for (const n of [undefined, null, {}, { district: '강북구' }, { districtShort: '중구' }]) assert.equal(kpassHome(n), null, '시도를 모르면 탄 곳으로');
  assert.equal(kpassRefund(sl, 'gen', at('강원 양구군')).won, 124000 - 45000);
  assert.equal(kpassRefund(sl, 'young', at('강원 양구군')).won, 124000 - 40000);
  assert.equal(kpassRefund(sl, 'elder', at('충북 제천시')).won, 124000 - 45000);
  // 부산 시민이 서울에서 한 번 타도 수도권 기준금액으로 오르지 않고, 서울 시민은 부산에서 타도 수도권
  const mix = kpassAdd(sl, 1550, 13, '서울', T0).s;
  assert.ok(mix.metro); assert.equal(kpassRefund(mix, 'gen', at('부산 해운대구')).won, 125550 - 55000);
  assert.equal(kpassRefund(sl, 'gen', at('서울')).won, 125550 - 62000);
  // 청년 나이 넓힘(만 39세)은 서울시민만: 서울에서 탄 경기 시민은 아님
  const se = kpassAdd(null, 1550, 12, '서울', T0).s, bu = kpassAdd(null, 1550, 12, '부산', T0).s;
  assert.equal(kpassCat(37, se, at('경기 수원시')), 'gen'); assert.equal(kpassCat(37, bu, at('서울')), 'young');
}
// 대상 아님(청소년)
assert.equal(kpassRefund(s, null).won, 0);
// 달이 바뀌면 지난달 기록을 done으로 돌려주고 새로 시작
const r = kpassAdd(s, 1550, 13, '서울', T1);
assert.equal(r.done, s); assert.equal(r.s.m, '2026-12'); assert.equal(r.s.trips.length, 1);
assert.equal(kpassAdd(null, 1550, 13, '서울', T1).done, null);
assert.equal(KPASS.cap.metro.gen, 62000);

// 두 정산 자리와 휴대폰 카드가 모두 사는 곳을 넘김
for (const p of ['interact/city-interact.js', 'phone/phone.js']) {
  const src = fs.readFileSync(new URL('../public/' + p, import.meta.url), 'utf8');
  const calls = src.match(/kpassRefund\((?:done|k), [^;]*?home\)/g) || [];
  assert.equal(calls.length, p.startsWith('phone') ? 2 : 1, p);
}
// city-interact가 지하철 개찰, 버스 승차 뒤 kpRide를 부르고 문구가 있음
const ci = fs.readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8');
assert.match(ci, /import \{ kpassAdd, kpassRefund, kpassCat, kpassHome \} from '\.\.\/lib\/kpass\.js'/);
assert.match(ci, /if \(!await pay\(sf,[^\n]+return null;\s+kpRide\(sf\);/);
assert.match(ci, /if \(ok && tr\.toggleBusRide\(\)\) \{ kpRide\(f, sido\);/);
const J = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url), 'utf8'));
const tx = JSON.stringify(J); assert.ok(tx.includes('K-패스 환급'));
assert.ok(JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'))['🪪 K-패스 환급: 지난달 {k}번 탄 교통비에서 {n}원이 들어왔어요']);
console.log('kpass ok');
// 휴대폰 지갑(pay) 앱에 이달 K-패스 카드 (lib/kpass.js 동적 import, static import 금지)
{
  const ph = fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8');
  assert.match(ph, /import\(\/\* @vite-ignore \*\/ U\('lib\/kpass\.js'\)\)/);
  assert.match(ph, /ldJ\('seoulworld-rpg\.kpass\.v1', null\)[^\n]+card\(T\.kpT/);
  const PJ = JSON.parse(fs.readFileSync(new URL('../public/data/phone.json', import.meta.url), 'utf8')).t;
  for (const k of ['kpT', 'kpN', 'kpW', 'kpR', 'kpNo', 'kpNote']) assert.ok(PJ[k], k);
  console.log('kpass phone ok');
}
// 휴대폰은 운행 정보만 조회한다. 결제와 K-패스는 실제 개찰구에서 처리한다.
{
  const ph = fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8');
  assert.doesNotMatch(ph, /pay\(res\.fare, T\.subway\)|kpRec\(res\.fare\)|rideSub\(|\.rideTo\(/);
  assert.ok(ph.includes('S.departures(n.s,l)'));
  assert.match(ph, /const s0 = ldJ\('seoulworld-rpg\.kpass\.v1', null\)[^\n]+\n\s+const \{ s, done \} = KP\.kpassAdd\(s0, w,/);
  console.log('kpass phone subway ok');
}
{
  const ph = fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8');
  assert.match(ph, /if \(tk % 300 === 50\) kpRec\(0\);/);
  assert.match(ph, /if \(!\(w > 0\) && !\(s0\?\.trips\?\.length && s0\.m !== KP\.monthKey\(\)\)\) return;/);
  // 0원 기록: 이달 기록이면 바뀌지 않음(kpRec이 막음), 지난달이면 done
  const r = kpassAdd({ m: '2026-11', trips: [[1550, 0]], won: 1550, metro: true }, 0, 12, '서울', Date.UTC(2026, 11, 2, 3));
  assert.equal(r.done.trips.length, 1); assert.equal(r.s.trips.length, 0);
  console.log('kpass settle ok');
}
{
  const ph = fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8');
  assert.match(ph, /mo\?\.gross \? m\(f\('payNext', \{ d: HD\.daysToPay\(\), v: won\(R\(Math\.max\(0, mo\.net - \(wageOf\(\)\.adv \|\| 0\)\) \/ 1e4\) \* 1e4\) \}\)/);
  assert.ok(JSON.parse(fs.readFileSync(new URL('../public/data/phone.json', import.meta.url), 'utf8')).t.payNext);
  console.log('pay next ok');
}
{
  const ph = fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8');
  assert.match(ph, /const crossed = !!lastPay && !!me\?\.uuid && lastPay\.u === me\.uuid && lastPay\.day !== day;/);
  assert.match(ph, /if \(crossed && \(\(BD\.pays20 \?\? BD\.onLivelihood\)\?\.\(me\) && HD\.isBenefitDay \? HD\.isBenefitDay\(\) : HD\.isPayDay\(\)\) && \(sv\.paid \|\|= \{\}\)\[me\.uuid\] !== day\)/); // 생계급여 시민은 20일
  assert.match(ph, /const v = R\(\(mo\.net - mo\.save \+ \(mo\.ye \|\| 0\) \+ \(mo\.hi \|\| 0\) \+ \(mo\.hb \|\| 0\) \+ \(mo\.ei \|\| 0\) \+ \(mo\.cc \|\| 0\) \+ \(mo\.pt \|\| 0\) \+ \(mo\.rt \|\| 0\) \+ \(mo\.ct \|\| 0\) \+ \(mo\.ca \|\| 0\) \+ \(mo\.pen \|\| 0\)\) \/ 100\) \* 100, pen = !\(mo\.gross > 0\) && \(\+me\.age >= 65 \|\| !!mo\.np\);/);
  console.log('payday live ok');
}
{
  const ph = fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8');
  // since cbc85999 housing is paid as a daily share at each game midnight (npc-ui.js dayEnd), not on the calendar 1st in phone.js
  assert.doesNotMatch(ph, /day\.endsWith\('-01'\)/);
  assert.ok(!/sv\.rent \|\|= \{\}/.test(ph), '실제 달력 1일 주거비는 폰에서 빠짐');
  const ui = fs.readFileSync(new URL('../public/npc/npc-ui.js', import.meta.url), 'utf8');
  assert.match(ui, /base = ow\?\.rents\(\) \? 0 : body\.dailyHousing\(me, q\.state\?\.won\)/);
  assert.match(ui, /if \(!\(hv > 0\) \|\| q\.addWon\(-hv\) === false\) return;/);
  for (const district of ['부산-부산진구', '서울-마포구']) {
    const n = { uuid: 'test:rent:' + district, age: 31, district, occupation: '간호사' };
    for (const t of [Date.UTC(2026, 7, 5), T1]) {
      const mo = monthOf(n, t);
      const expected = Math.round(mo.C * mo.housingShare / 30 / 100) * 100;
      assert.ok(expected > 0);
      for (const balance of [0, 37, expected - 1, expected, 10_000_000])
        assert.equal(dailyHousing(n, balance, t), Math.min(expected, balance));
      assert.equal(dailyHousing(n, undefined, t), 0);
      assert.equal(dailyHousing(n, -1, t), 0);
    }
  }
  const body = fs.readFileSync(new URL('../public/god/body.js', import.meta.url), 'utf8');
  assert.match(body, /\(d === 1 \? C \* housingShare : 0\)/, 'settleWallet과 같은 몫');
  console.log('rent live ok');
}
