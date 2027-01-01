// 농사짓는 시민 (public/god/body.js FARM, SELF; public/phone/phone.js farm): 농림어업 직업은 자영(비임금 94 %)으로 보고
//   명절 상여, 연말정산 같은 임금 근로자 몫이 없고, 폰 월급 문자는 '농사 수입'으로 온다
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { FARM, SELF, monthOf } from '../public/god/body.js';
assert.ok(SELF.test('기반산업 농림어업') && FARM.test('기반산업 농림어업'));
assert.ok(!SELF.test('기반산업 기능원') && !FARM.test('제조 사무'));
const mk = (occ, i) => ({ uuid: 'f' + i, age: 55, occupation: occ, job: occ, pay: 300, district: '나주시', sido: '전라남도' });
let hbW = 0, hbF = 0;
for (let i = 0; i < 300; i++) { if (monthOf(mk('제조 기능원', i), Date.UTC(2026, 8, 10, 3)).hb > 0) hbW++; if (monthOf(mk('기반산업 농림어업', i), Date.UTC(2026, 8, 10, 3)).hb > 0) hbF++; }
assert.ok(hbW > 100, '임금 근로자는 추석 상여를 받기도 함 ' + hbW); assert.equal(hbF, 0, '농사짓는 시민은 상여 없음');
const J = JSON.parse(fs.readFileSync('public/data/phone.json', 'utf8')).t, en = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8'));
for (const k of ['farmFrom', 'farmT', 'farmIn']) { assert.ok(J[k], k); assert.ok(en[J[k]], 'en ' + k); }
const src = fs.readFileSync('public/phone/phone.js', 'utf8');
assert.match(src, /const farm = own && !!BD\.FARM\?\.test\(me\.occupation \|\| ''\) && !!T\.farmIn;/);
assert.match(src, /farm \? T\.farmFrom : own \? T\.ownFrom/);
console.log('[PASS] farm-income');
