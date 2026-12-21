// 일하지 않는 65세 이상의 생활비 원천 (public/god/body.js OLD_SRC, oldSrc; public/phone/phone.js 연금 문자 보낸 이):
//   2025 인구주택총조사 표본 표 21 60세 이상(본인 일 뺀 나머지) 비중대로 연금, 정부 지원, 자녀, 이자와 임대, 배우자로 나뉜다
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { OLD_SRC, oldSrc } from '../public/god/body.js';
const sum = OLD_SRC.reduce((a, b) => a + b[1], 0);
assert.ok(Math.abs(sum - (100 - 24.3)) < 0.05, '표 21 60세 이상 본인 일 뺀 합 ' + sum);
const N = 4000, cnt = {};
for (let i = 0; i < N; i++) { const k = oldSrc({ uuid: 'o' + i, age: 72 }); cnt[k] = (cnt[k] || 0) + 1; }
for (const [k, w] of OLD_SRC) { const got = (cnt[k] || 0) / N, want = w / sum; assert.ok(Math.abs(got - want) < 0.025, `${k} ${got.toFixed(3)} vs ${want.toFixed(3)}`); }
assert.equal(oldSrc({ uuid: 'x1' }), oldSrc({ uuid: 'x1' }), '같은 시민은 늘 같은 원천');
const J = JSON.parse(fs.readFileSync('public/data/phone.json', 'utf8')).t, en = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8'));
for (const [k] of OLD_SRC) { assert.ok(J.oldFrom?.[k], 'phone.json oldFrom.' + k); assert.ok(en[J.oldFrom[k]], 'en ' + J.oldFrom[k]); }
const src = fs.readFileSync('public/phone/phone.js', 'utf8');
assert.match(src, /pen \? \(\(\+me\.age >= 65 && T\.oldFrom\?\.\[BD\.oldSrc\?\.\(me\)\]\) \|\| T\.penFrom\)/);
console.log('[PASS] old-income-source', JSON.stringify(cnt));
