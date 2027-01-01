// 의원, 한의원 본인부담금(public/lib/clinic-copay.js): 2026, 2027 진찰료, 토요일, 휴일, 밤 가산, 65세 이상 정액제 구간, 6세 미만, 의료급여
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLINIC, COPAY, clinicWon, copayOf } from '../public/lib/clinic-copay.js';
import { onLivelihood } from '../public/god/body.js';
const J = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url), 'utf8'));
const [DOC, ACU] = Object.keys(CLINIC), at = s => Date.parse(s + ':00+09:00');
const won = (when, age, o = {}, name = DOC) => clinicWon(name, { age, h: +when.slice(11, 13), t: at(when), ...o });
// 2026-12-29 화요일, 2027-01-05 화요일
assert.equal(won('2026-12-29T10:00', 40), 5600); assert.equal(won('2027-01-05T10:00', 40), 6300);
assert.equal(won('2026-12-29T10:00', NaN), 5600, '나이를 모르면 어른');
assert.equal(won('2026-12-29T10:00', 3), 3900);
assert.equal(won('2026-12-31T23:59', 40, { h: 12 }), 5600); assert.equal(won('2027-01-01T00:00', 40, { day: 'wd', h: 12 }), 6300, '새해부터');
// 어르신: 토요일 초진은 20 % 구간 4,600원(데일리팜 예), 2027년에는 평일도 2만 원을 넘어 20 %
assert.equal(won('2026-12-29T10:00', 70), 1800); assert.equal(won('2026-12-26T10:00', 70), 4600);
assert.equal(won('2027-01-05T10:00', 70), 4200); assert.equal(won('2027-01-09T10:00', 70), 7800, '2만 5천 원을 넘으면 어른과 같음');
assert.equal(won('2027-01-05T10:00', 64), 6300);
// 구간의 끝
for (const [t, w] of [[13370, 1500], [15000, 1500], [15001, 1500], [20000, 2000], [20001, 4000], [20310, 4000], [25000, 5000], [25001, 7500]]) assert.equal(copayOf(t, 65), w, '총 ' + t);
// 가산: 토요일 오전, 일요일, 공휴일(새해 첫날), 평일 18시부터 9시
assert.equal(won('2026-12-26T10:00', 40), 6900); assert.equal(won('2026-12-27T10:00', 40), 6900); assert.equal(won('2026-12-25T10:00', 40), 6900);
assert.equal(won('2027-01-01T10:00', 40), 7800);
assert.equal(won('2026-12-29T17:00', 40), 5600); assert.equal(won('2026-12-29T18:00', 40), 6900); assert.equal(won('2026-12-29T08:00', 40), 6900); assert.equal(won('2026-12-29T09:00', 40), 5600);
// 한의원
assert.equal(won('2026-12-29T10:00', 40, {}, ACU), J.menu.kmed[0][1]); assert.equal(won('2026-12-26T10:00', 40, {}, ACU), 7400); assert.equal(won('2026-12-29T10:00', 70, {}, ACU), 1900);
assert.equal(won('2027-01-05T10:00', 40, {}, ACU), 6200); assert.equal(won('2027-01-05T10:00', 70, {}, ACU), 4100, '2027년에는 2만 원을 넘어 20 %');
// 의료급여: 생계급여로 지내는 시민은 언제나 1,000원
const poor = { age: 45, occupation: '무직', family_type: '혼자 거주', uuid: 'a' };
assert.ok(onLivelihood(poor, at('2026-12-29T10:00')));
assert.equal(won('2026-12-26T10:00', 45, { aid: true }), COPAY.aid);
// 가게 카드: 메뉴 이름과 기본값이 맞고, 다른 물건 값은 건드리지 않는다
assert.equal(J.menu.hosp.find(r => r[0] === DOC)[1], 5600); assert.ok(J.menu.kmed.some(r => r[0] === ACU));
for (const k of [DOC, ACU]) assert.ok(!J.agePrice?.[k], '값은 한 곳에서');
assert.equal(clinicWon('독감 예방접종', { age: 70 }), null);
assert.match(readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8'), /who = \{ age: \+p\?\.age, aid: !!p && !!onAid\?\.\(p\), h: hourNow\(\) \}, w = clinicWon\(name, who\)/);
console.log('clinic-copay OK');
