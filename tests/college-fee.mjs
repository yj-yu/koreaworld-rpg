// 자녀의 대학 등록금 (lib/college-fee.js): 발표 값과 맞는지, 장학금 구간, 2월과 8월에만 저축에서 나가는지
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { START, MONTHS, JOIN, SCHOOLS, FIELDS, medianOf, REGIONAL, freeTuition, GRANT, ASSET, FEE_IN_SPEND, collegeOf, yearFee, grantOf, semester, feeIn } from '../public/lib/college-fee.js';
import { monthOf, settleWallet, familyOf, kidAge } from '../public/god/body.js';
const near = (a, b, d, why) => assert.ok(Math.abs(a - b) <= d, `${why}: ${a}, expected ${b}`);
const mean = (a, f) => a.reduce((s, x) => s + f(x), 0) / a.length;

// 표: 국공립과 사립을 재학생 수로 섞으면 일반, 교육대 평균(727만 원)에 가깝고, 계열의 몫은 합이 1이다
const [pub, priv, junior] = SCHOOLS;
near((pub.fee * pub.n + priv.fee * priv.n) / (pub.n + priv.n), 727, 8, 'four-year mean');
near(FIELDS.reduce((s, f) => s + f.w, 0), 1, 1e-9, 'fields');
near(FIELDS.reduce((s, f) => s + f.w * f.fee, 0), 727, 10, 'field mean');

// 다니는 나이: 열아홉부터 전문대 두 해, 나머지 네 해. 같은 집은 늘 같은 학교
const ids = [...Array(40000)].map((_, i) => 'college' + i), at = kid => ids.map(s => collegeOf(kid, s)).filter(Boolean);
assert.deepEqual([-1, START - 1, START + 4].map(k => at(k).length), [0, 0, 0]);
near(at(START).length / ids.length, JOIN, .01, 'entry');
assert.ok(at(START + 2).every(c => c.school !== junior) && at(START + 1).some(c => c.school === junior));
assert.deepEqual(collegeOf(20, 'same'), collegeOf(20, 'same'));

// 네 학년을 섞은 재학생: 학교 종류의 몫, 등록금, 국가장학금, 장학금 전체의 평균(만 원)
const pupils = [0, 1, 2, 3].flatMap(y => at(START + y)), total = SCHOOLS.reduce((s, x) => s + x.n, 0);
for (const s of SCHOOLS) near(mean(pupils, c => +(c.school === s)), s.n / total, .015, s.id);
near(mean(pupils, yearFee), 714, 12, 'mean fee');
const income = i => { const u = (i * 7919 % pupils.length + .5) / pupils.length, v = (i * 104729 % pupils.length + .5) / pupils.length; return 821 * Math.exp(.6 * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) - .18); };
near(mean(pupils.map((c, i) => grantOf(income(i), i % 2 ? 3 : 4, yearFee(c))), v => v), 277, 8, 'state grant');
const aid = ids.flatMap((s, i) => { const r = semester(START + i % 4, income(i) * 1e4, i % 8 < 4 ? 3 : 4, s); return r ? [r] : []; });
near(mean(aid, r => r.aid) * 2 / 1e4, 410, 12, 'all scholarships');
assert.ok(aid.every(r => r.pay >= 0 && r.aid >= 0 && r.pay + r.aid === r.fee));

// 구간의 경계(4인 가구)와 한도: 등록금보다 많이 주지 않고, 소득이 늘면 줄기만 한다
for (const [i, [to, man]] of GRANT.entries()) {
  const edge = medianOf(2026)[3] * to / ASSET;
  assert.equal(grantOf(edge - .01, 4, 2000), man);
  assert.equal(grantOf(edge + .01, 4, 2000), GRANT[i + 1]?.[1] ?? 0);
}
assert.equal(grantOf(100, 4, 425), 425);
assert.equal(grantOf(300, 9, 2000), grantOf(300, 6, 2000));
for (let m = 1; m <= 12; m++) assert.equal(!!feeIn(m, START, 6e6, 4, aidSeed()), MONTHS.includes(m));
function aidSeed() { return ids.find(s => collegeOf(START, s)); }

// 2027년: 기준 중위소득이 6.7 % 올라 같은 소득이면 국가장학금이 줄지 않는다
near(medianOf(2027)[3] / medianOf(2026)[3], 1.067, .0005, 'median 2027');
assert.deepEqual([medianOf(2025), medianOf(2030)], [medianOf(2026), medianOf(2027)]);
for (let v = 50; v < 3000; v += 7) assert.ok(grantOf(v, 4, 2000, 2027) >= grantOf(v, 4, 2000));

// 지방 국립대 전액 지원: 2027학번부터, 의학 계열은 빼고, 소득과 관계없이. 받는 신입생은 한 해 6만 명
const free = (kid, y) => ids.filter(s => { const c = collegeOf(kid, s); return c && freeTuition(kid, c, s, y); });
const first = free(START, 2027), entrants = SCHOOLS.reduce((s, x) => s + x.n / x.years, 0);
near(first.length / at(START).length * entrants, REGIONAL.n, 3000, 'freshmen');
assert.deepEqual([free(START, 2026), free(START + 1, 2027), free(START + 3, 2029)].map(a => a.length), [0, 0, 0]);
assert.deepEqual(free(START + 1, 2028), first); // 다음 해에도 같은 학생이 받는다
assert.deepEqual(free(START + 3, 2030), first);
for (const s of first) {
  const c = collegeOf(START, s), r = semester(START, 3e7, 3, s, 2027);
  assert.ok(c.school === pub && c.field.id !== 'medicine' && r.fee > 0);
  assert.deepEqual([r.pay, r.aid], [0, r.fee]);
}
const others = ids.filter(s => collegeOf(START, s) && !first.includes(s)).slice(0, 2000);
assert.ok(others.every(s => semester(START, 3e7, 3, s, 2027).pay > 0));

// 서울 거리 시민: 대학생 자녀가 있는 집만 2월과 8월에 내고, 덜어 낸 몫은 한 해 등록금과 같다
const read = p => JSON.parse(fs.readFileSync(new URL('../public/' + p, import.meta.url), 'utf8'));
const day = (m, d) => Date.UTC(2026, m - 1, d, 3);
const parents = read('data/npc/seoul-citizens.json').citizens.flatMap(n => [...Array(40)].map((_, i) => ({ ...n, uuid: n.uuid + ':' + i })))
  .filter(n => familyOf(n).some(f => f.k === 'ch')).map(n => ({ n, feb: monthOf(n, day(2, 10)), aug: monthOf(n, day(8, 10)), nov: monthOf(n, day(11, 10)) })).filter(h => h.nov.head && h.nov.stock);
near(-mean(parents, h => h.feb.tf + h.aug.tf) / 12 / mean(parents, h => h.nov.C), FEE_IN_SPEND, .002, 'share of spending');
const paying = parents.filter(h => h.aug.tf < 0);
assert.ok(paying.length > 30 && paying.every(h => kidAge(h.n) >= START && kidAge(h.n) < START + 4));
assert.ok(parents.every(h => Object.is(h.nov.tf, 0)));

// 같은 집이 해를 넘기면: 2027년 2월에는 더 내는 집이 없고, 신입생을 둔 집 일부만 0원이 된다
const day27 = Date.UTC(2027, 1, 10, 3), feb27 = parents.filter(h => h.feb.tf < 0).map(h => ({ h, tf: monthOf(h.n, day27).tf }));
const waived = feb27.filter(x => !x.tf);
assert.ok(waived.length && waived.length < feb27.length && waived.every(x => kidAge(x.h.n) === START && Object.is(x.tf, 0)));
assert.ok(feb27.every(x => x.tf >= x.h.feb.tf));

// 지갑: 8월 월급날(25일)에 저축에서 빠지고, 지갑으로 들어오는 돈은 등록금과 상관없다
const { n } = paying.find(h => h.aug.gross > 0 && !/공무원|교사/.test(h.n.occupation || '')), s = settleWallet(n, 3e6, 48, day(8, 26)), mo = monthOf(n, day(8, 25));
assert.equal(s.pay, 1);
assert.equal(s.save, Math.round((mo.save + mo.jt + mo.tf + mo.ic + mo.it + mo.li + mo.si) / 100) * 100);
assert.equal(s.inc, Math.round((mo.net + mo.ye + mo.hi + mo.hb + mo.ei + mo.cc + mo.pt + mo.rt + mo.ct + mo.ca + mo.pen) / 100) * 100);

// 문구: 휴대폰 문자와 내 몸 화면, 영어
const en = read('i18n/en.json'), src = p => fs.readFileSync(new URL('../public/' + p, import.meta.url), 'utf8');
assert.ok(src('phone/phone.js').includes("f('payTf', { v: won(-mo.tf), a: won(mo.tfAid) })") && src('life/life-ui.js').includes('T.bodyTf'));
assert.ok(en[read('data/phone.json').t.payTf] && en[read('data/life-ui.json').t.bodyTf]);
console.log('[PASS] college-fee', parents.length, paying.length, Math.round(-mean(paying, h => h.aug.tf)));
