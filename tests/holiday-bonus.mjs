// 명절 상여금 (public/lib/kr-paycheck.js holBonus): 설날, 추석 앞 마지막 월급날 달에만, 61 % 회사, 정액 66.5만 또는 정률 37.7 % (실수령 90 % 어림)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { holBonus, HOL_BONUS } from '../public/lib/kr-paycheck.js';
// 2026 추석 9/25(금), 9월 월급날 23일(24~26 연휴라 앞당김) <= 25 -> 9월. 2027 설날 2/7(일), 1월 25일 월급 -> 1월. 2026 설날 2/17은 2월 월급날이 늦어 1월, 2027 추석 9/15는 8월
const seeds = Array.from({ length: 400 }, (_, i) => 's' + i);
const months = new Set();
for (let m = 1; m <= 12; m++) for (const y of [2026, 2027]) if (seeds.some(s => holBonus(4e6, s, y, m).won > 0)) months.add(y * 100 + m);
assert.deepEqual([...months].sort(), [202601, 202609, 202701, 202708], 'months ' + [...months]);
assert.equal(seeds.map(s => holBonus(4e6, s, 2026, 9).kind).find(Boolean), '추석');
assert.equal(seeds.map(s => holBonus(4e6, s, 2027, 1).kind).find(Boolean), '설날');
assert.equal(seeds.map(s => holBonus(4e6, s, 2033, 8).kind).find(Boolean), '추석', 'last payday before September 8');
assert.equal(seeds.map(s => holBonus(4e6, s, 2046, 1).kind).find(Boolean), '설날', 'last payday before February 6');
// 비율과 금액
const got = seeds.map(s => holBonus(4e6, s, 2026, 9).won).filter(v => v > 0);
const share = got.length / seeds.length;
assert.ok(Math.abs(share - HOL_BONUS.share) < 0.07, 'share ' + share);
assert.ok(got.every(v => v === 599000 || v === Math.round(4e6 * .377 * .9 / 1000) * 1000), 'amounts ' + [...new Set(got)]);
// 같은 사람은 해마다 같은 회사 (설에 받으면 추석에도)
for (const s of seeds) assert.equal(holBonus(4e6, s, 2026, 9).won > 0, holBonus(4e6, s, 2027, 1).won > 0);
// 일하지 않으면 0
assert.equal(holBonus(0, 's1', 2026, 9).won, 0);
// body.js: monthOf hb, settleWallet 월급날에 더함
const { monthOf, settleWallet } = await import('../public/god/body.js');
const n = seeds.map(s => ({ uuid: s, age: 40, job: '사무직', pay: 400, district: '마포구' })).find(n => monthOf(n, Date.UTC(2026, 8, 10, 3)).hb > 0);
assert.ok(n, 'a citizen with bonus');
const mo = monthOf(n, Date.UTC(2026, 8, 10, 3));
assert.ok(mo.hb > 0 && mo.hbKind === '추석', JSON.stringify({ hb: mo.hb, k: mo.hbKind }));
assert.equal(monthOf(n, Date.UTC(2026, 9, 10, 3)).hb, 0);
const a = settleWallet(n, 1e6, 48, Date.UTC(2026, 8, 24, 3)), b = settleWallet(n, 1e6, 48, Date.UTC(2026, 9, 24, 3));
assert.ok(a.pay === 1 && a.ye === mo.hb + mo.hi + mo.pt, 'settle ' /* 9월은 자가면 재산세 절반도(lib/tenure.js) */ + JSON.stringify(a));
assert.ok(b.pay === 1 && b.ye === monthOf(n, Date.UTC(2026, 9, 24, 3)).hi, 'settle oct ' + JSON.stringify(b));
// 화면, 폰, 영어
const ui = fs.readFileSync(new URL('../public/life/life-ui.js', import.meta.url), 'utf8'), ph = fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8');
assert.ok(ui.includes('T.bodyHbSeol') && ph.includes('(mo.hb || 0)'));
const lu = JSON.parse(fs.readFileSync(new URL('../public/data/life-ui.json', import.meta.url), 'utf8')), en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));
for (const k of ['bodyHbSeol', 'bodyHbChu']) assert.ok(en[lu.t[k]], k);
console.log('holiday-bonus ok', share.toFixed(2), got.length);
// 공무원 명절휴가비(공무원수당 등에 관한 규정 18조의3): 모두, 월봉급액 60 % (봉급은 보수의 0.65 어림), 20일 보수 지급일 기준 달
{ const civ = seeds.map(s => holBonus(4e6, s, 2026, 9, true).won);
  assert.ok(civ.every(v => v === Math.round(4e6 * HOL_BONUS.civil * HOL_BONUS.netK / 1000) * 1000), 'every civil servant ' + civ[0]);
  assert.equal(holBonus(4e6, 's1', 2026, 8, true).won, 0);
  const { CIVIL } = await import('../public/god/body.js'); assert.ok(CIVIL.test('공공행정 사무') && !CIVIL.test('제조 사무'));
  const fs = await import('node:fs'), ph = fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8'), PJ = JSON.parse(fs.readFileSync(new URL('../public/data/phone.json', import.meta.url), 'utf8'));
  assert.ok(/payHbCiv/.test(ph) && /명절휴가비/.test(PJ.t.payHbCivChu));
  console.log('civil holiday allowance OK'); }
// 자영업자(가게 사장)는 연말정산, 건보 정산, 명절 상여 없음
{ const { monthOf, SELF } = await import('../public/god/body.js');
  assert.ok(SELF.test('도소매 가게 사장') && !SELF.test('제조 사무'));
  const base = { age: 45, district: '마포구', household_type: '1인 가구' }; let hbN = 0, yeN = 0;
  for (const s of seeds) { const emp = monthOf({ ...base, uuid: s, occupation: '도소매 판매' }, Date.UTC(2027, 1, 10, 3)), own = monthOf({ ...base, uuid: s, occupation: '도소매 가게 사장' }, Date.UTC(2027, 1, 10, 3)), own9 = monthOf({ ...base, uuid: s, occupation: '도소매 가게 사장' }, Date.UTC(2026, 8, 10, 3)), emp9 = monthOf({ ...base, uuid: s, occupation: '도소매 판매' }, Date.UTC(2026, 8, 10, 3));
    assert.equal(own.ye, 0); assert.equal(own9.hb, 0); assert.equal(own.hi, 0); if (emp9.hb) hbN++; if (emp.ye) yeN++; }
  assert.ok(hbN > 0 && yeN > 0, 'employees still get them ' + hbN + ' ' + yeN);
  const fs = await import('node:fs'), ph = fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8'), PJ = JSON.parse(fs.readFileSync(new URL('../public/data/phone.json', import.meta.url), 'utf8'));
  assert.ok(/BD\.SELF\?\.test\(me\.occupation/.test(ph) && /'ownIn'/.test(ph) && PJ.t.ownFrom && PJ.t.ownT && /\{v\}/.test(PJ.t.ownIn), 'shop income message');
  console.log('self-employed extras OK'); }
