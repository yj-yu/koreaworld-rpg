// 국민연금 받기 시작하는 나이 (kr-paycheck npStartAge, npOn): 출생 연도별 60~65세, body payOf, 폰 연금 문자
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { npStartAge, npOn, NP_AVG_MAN } from '../public/lib/kr-paycheck.js';
assert.equal(npStartAge(1950), 60); assert.equal(npStartAge(1955), 61); assert.equal(npStartAge(1959), 62);
assert.equal(npStartAge(1963), 63); assert.equal(npStartAge(1966), 64); assert.equal(npStartAge(1975), 65);
const t26 = Date.UTC(2026, 5, 1, 3), t29 = Date.UTC(2029, 5, 1, 3);
assert.equal(npOn(63, t26), true, '2026년 63세(1963년생)');
assert.equal(npOn(62, t26), false, '2026년 62세(1964년생, 63세부터)');
assert.equal(npOn(63, t29), false, '2029년 63세(1966년생, 64세부터)');
assert.equal(npOn(64, t29), true);
assert.equal(npOn(NaN, t26), false);
const { payOf, monthOf } = await import('../public/god/body.js');
const yr = new Date(Date.now() + 9 * 36e5).getUTCFullYear(), a = yr - 1963; // 올해 1963년생 나이 (63세 시작)
assert.equal(payOf({ age: 70, occupation: '은퇴' }), 120, '65세 넘으면 그대로');
assert.equal(payOf({ age: a, occupation: '은퇴' }), npOn(a) ? NP_AVG_MAN : 60);
assert.equal(payOf({ age: 58, occupation: '은퇴' }), 60, '연금 전');
assert.equal(payOf({ age: 64, occupation: '회사원' }), 293, '일하면 월급(60대 표)');
assert.equal(monthOf({ uuid: 'p1', age: 63, occupation: '은퇴' }, t26).np, true);
assert.equal(monthOf({ uuid: 'p2', age: 63, occupation: '회사원' }, t26).np, false);
assert.match(fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8'), /pen = !\(mo\.gross > 0\) && \(\+me\.age >= 65 \|\| !!mo\.np\);/);
console.log('pension-age ok');
