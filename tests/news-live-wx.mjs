// 실황을 받은 곳에서는 그 시도의 놀이용 지역 특보를 내지 않음(public/news/news.js fakeHere): 활성 목록과 소식 목록 모두
// Run: node tests/news-live-wx.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../public/news/news.js', import.meta.url), 'utf8');
const m = src.match(/const fakeHere = (e => [^;]+);/); assert.ok(m, 'fakeHere');
const mk = (live, sido, climOn = false) => new Function('G', 'mySido', 'return ' + m[1])({ weather: { liveData: { live }, climOn } }, () => sido);
const ev = { reg: 1, k: 'wx', sd: '부산' };
assert.equal(mk(true, '부산')(ev), true, '실황 있는 부산: 부산 놀이 특보 숨김');
assert.equal(mk(true, '대구')(ev), false, '다른 시도 특보는 그대로');
assert.equal(mk(false, '부산')(ev), false, '실황 없으면 그대로');
assert.equal(mk(true, '부산')({ ...ev, k: 'fest' }), false, '특보 아닌 것은 그대로');
// 평년 날씨(실황 없음, climOn)가 하늘을 맡으면 그 시도 놀이 특보도 숨기고, 폭염, 한파 글은 평년 모형 값(체감, 기온)으로
assert.equal(mk(false, '부산', true)(ev), true, '평년 날씨 부산: 부산 놀이 특보 숨김');
assert.equal(mk(false, '대구', true)(ev), false, '평년 날씨여도 다른 시도는 그대로');
assert.match(src, /live \? \(L\.feelsLive \?\? c\) >= 33 : W\?\.climOn \? W\.feelsC >= 33 : u01/, 'heat climOn');
assert.match(src, /live \? c <= -12 : W\?\.climOn \? L\.tempC <= -12 : u01/, 'cold climOn');
assert.match(src, /today\(\)\.filter\(e => e\.s <= t && t < e\.t && !fakeHere\(e\)\)/, 'active');
assert.match(src, /today\(\)\.filter\(e => e\.s <= t && !e\.minor && local\(e\) && !fakeHere\(e\)\)/, 'list');
console.log('[PASS] news: no made-up regional warning where the live weather is known');
