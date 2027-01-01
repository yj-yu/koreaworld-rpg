// 집으로 찾아가기 (public/god/visit.js): 문을 열어 줄 확률(모형 추정), 관계, 늦은 시각, 공동현관, 영어 문구
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { OPEN, tie, opens, late, shared, TEXTS, NEAR, MIN, backList } from '../public/god/visit.js';

assert.ok(OPEN.knows > OPEN.met && OPEN.met > OPEN.stranger, 'people open more for those they know');
assert.ok(OPEN.stranger <= 0.3, 'strangers mostly get the intercom in a Korean city');
// 같은 사람, 같은 날에는 같은 결과 (다시 눌러 운을 바꿀 수 없다), 많은 사람에서 비율이 표의 값에 가깝다
assert.equal(opens('u1', '2026-12-19', 'stranger'), opens('u1', '2026-12-19', 'stranger'));
for (const k of Object.keys(OPEN)) {
  let y = 0; const N = 4000; for (let i = 0; i < N; i++) y += opens('c' + i, '2026-12-19', k);
  assert.ok(Math.abs(y / N - OPEN[k]) < 0.03, `${k} ${y / N}`);
}
const me = { uuid: 'me', rel: [['f1', 'f']] };
assert.equal(tie({ uuid: 'f1' }, me, false), 'knows');
assert.equal(tie({ uuid: 'x', rel: [['me', 'n']] }, me, false), 'knows');
assert.equal(tie({ uuid: 'me:fam:sp0' }, me, false), 'knows', 'own family');
assert.equal(tie({ uuid: 'y' }, me, true), 'met');
assert.equal(tie({ uuid: 'y' }, null, false), 'stranger');
assert.ok(late(23) && late(6.5) && !late(8) && !late(20));
assert.ok(shared('아파트') && shared('다세대주택') && shared('주택 이외의 거처') && !shared('단독주택'));
for (const k of Object.keys(TEXTS.TALK)) assert.ok(MIN[k] > 0 && MIN[k] <= 60, 'talk minutes ' + k);
assert.ok(MIN.lonely > MIN.busy);
assert.ok(NEAR >= 15 && NEAR <= 40);
// 영어: 화면에 나오는 모든 문구 (이름 자리 {n}은 {0}으로 바뀌어 번역된다)
const en = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8'));
for (const t of Object.values(TEXTS.T)) assert.ok(en[t.replace('{n}', '{0}')], t);
for (const t of Object.values(TEXTS.TALK)) assert.ok(en[t.replace('{n}', '{0}')], t);
const src = fs.readFileSync('public/god/visit.js', 'utf8');
for (const m of src.matchAll(/trace\(n, '([^']+)'\)/g)) assert.ok(en[m[1]], m[1]);
const pf = JSON.parse(fs.readFileSync('public/data/phone-feed.json', 'utf8'));
assert.ok(en[pf.ui.gohome], 'feed gohome');
for (const k of ['door', 'apt']) { assert.ok(pf.nt?.[k]?.length >= 2, 'note posts ' + k); for (const t of pf.nt[k]) assert.ok(en[t], t); }
assert.ok(!/[\u2014\u2013\u00B7]/.test(src));
// 다시 온 날: 어제까지 도운 사람만, 최근 순, 식구(':' uuid) 빼고, 5명까지
const bs = { b: { a: [1, '2026-12-17'], b: [2, '2026-12-18'], c: [1, '2026-12-19'], 'd:fam:sp0': [1, '2026-12-18'], e: [1, '2026-12-10'], f: [1, '2026-12-11'], g: [1, '2026-12-12'], h: [1, '2026-12-13'] } };
assert.deepEqual(backList(bs, '2026-12-19'), ['b', 'a', 'h', 'g', 'f']);
assert.deepEqual(backList({}, '2026-12-19'), []);
assert.ok(en['마음이 버거움']);
console.log('visit ok');
