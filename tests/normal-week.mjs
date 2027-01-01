// 실시간 예보를 못 받을 때 휴대폰 평년 주간(weather.normalDays)과 맑은 날 자외선 추정(lib/air-grade.js uvClear)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { createWeatherSystem } from '../src/weather.js';
import { uvClear } from '../public/lib/air-grade.js';
globalThis.document ??= { createElement: () => ({ width: 64, height: 64, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
const W = createWeatherSystem({ scene: new THREE.Scene() });
const dec = W.normalDays(Date.parse('2026-12-15T03:00Z'), 7, 37.57, 126.98);
assert.equal(dec.length, 7);
const d0 = dec[0]; assert.ok(d0.lo >= -7 && d0.lo <= -1 && d0.hi >= 1 && d0.hi <= 7, '서울 12월 중순 최저 -4 최고 4 무렵 ' + JSON.stringify(d0));
assert.ok(d0.p >= 15 && d0.p <= 35, '12월 강수일수 7.8/31 ' + d0.p);
const jul = W.normalDays(Date.parse('2026-07-20T03:00Z'), 1, 37.57, 126.98)[0]; assert.ok(jul.p >= 45 && jul.hi >= 27 && jul.hi <= 33, '7월 ' + JSON.stringify(jul));
const bs = W.normalDays(Date.parse('2026-12-15T03:00Z'), 1, 35.18, 129.07)[0]; assert.ok(bs.lo > d0.lo + 2, '부산이 더 따뜻함');
const hi = W.normalDays(Date.parse('2026-12-15T03:00Z'), 1, 37.57, 126.98, 1000)[0]; assert.ok(hi.hi < d0.hi - 4, '높은 곳은 더 추움');
const u6 = uvClear(37.57, Date.parse('2026-06-21T03:00Z')), u12 = uvClear(37.57, Date.parse('2026-12-21T03:00Z'));
assert.ok(u6 >= 10 && u6 <= 12.5, '6월 ' + u6); assert.ok(u12 >= 1.5 && u12 <= 3, '12월 ' + u12); assert.ok(uvClear(33.5, Date.parse('2026-12-21T03:00Z')) > u12, '제주가 높음');
const ph = readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8'), J = JSON.parse(readFileSync(new URL('../public/data/phone.json', import.meta.url), 'utf8'));
assert.match(ph, /if \(!F0\) return note\(T\.fcNo\) \+ normView\(\);/); assert.ok(J.t.fcNorm && J.t.fcNormSrc && J.t.uvClear);
console.log('normal-week OK', d0, jul, { u6, u12 });
// 평년 하늘 구름(climSky)으로 아이콘: c 0~100
{ const d = W.normalDays(Date.parse('2026-07-01T03:00Z'), 7, 37.57, 126.98); assert.ok(d.every(x => x.c >= 0 && x.c <= 100));
  assert.match(readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8'), /d\.c >= 70 \? '☁️' : d\.c >= 35 \? '⛅' : '☀️'/); }
// 평년 날씨 모형의 이번 주(climWeek): 게임이 낼 비 덩어리와 같은 날 비, 추운 날만 눈, 세기, 휴대폰은 평년 날씨일 때 이 카드
{ const { rainBlock, climDays } = await import('../public/app-ext/weather.js'); const t0 = Date.parse('2027-01-01T03:00Z'), wk = W.climWeek(t0, 60, 37.57, 126.98); assert.equal(wk.length, 60);
  let wet = 0; for (const d of wk) { assert.equal(d.wet, !!rainBlock(d.t, climDays(37.57, 126.98))); assert.ok(d.hi > d.lo); if (d.wet) { wet++; assert.ok(d.mm > 0); } else assert.equal(d.mm, 0); if (d.snow) assert.ok(d.wet); }
  assert.ok(wet > 5 && wet < 30, 'wet ' + wet); assert.ok(wk.some(d => d.snow), '1~2월 서울 눈 날');
  const jul = W.climWeek(Date.parse('2027-07-01T03:00Z'), 31, 37.57, 126.98); assert.ok(!jul.some(d => d.snow)); assert.ok(jul.filter(d => d.wet).length > 8);
  const ph = readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8'), J = JSON.parse(readFileSync(new URL('../public/data/phone.json', import.meta.url), 'utf8'));
  assert.match(ph, /if \(W\.climOn && W\.climWeek && T\.fcSim\) return simView\(W\);/); assert.ok(J.t.fcSim && J.t.fcSimSrc); console.log('clim week OK', wet); }
// 오늘 비 시각(from, to: rainBlock 시), 휴대폰 줄
{ const wk = W.climWeek(Date.parse('2027-01-01T03:00Z'), 60, 37.57, 126.98); for (const d of wk) if (d.wet) { assert.ok(d.from >= 3 && d.to > d.from && d.to - d.from <= 11); } else assert.equal(d.from, null);
  const J = JSON.parse(readFileSync(new URL('../public/data/phone.json', import.meta.url), 'utf8')); assert.ok(J.t.fcSimRain.includes('{s}') && J.t.fcSimSnow.includes('{e}'));
  assert.match(readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8'), /f\(nd\[0\]\.snow \? 'fcSimSnow' : 'fcSimRain', \{ s: nd\[0\]\.from, e: nd\[0\]\.to % 24 \}\)/); console.log('clim week hours OK'); }
// 평년 날씨 주간의 눈발(fl): 비 덩어리 날엔 없고, 겨울에 가끔, 여름엔 없음. 휴대폰은 눈 아이콘과 오늘 눈발 시각 한 줄
{ const w = W.climWeek(Date.parse('2027-01-01T03:00Z'), 90, 37.57, 126.98), s = W.climWeek(Date.parse('2027-07-01T03:00Z'), 60, 37.57, 126.98);
  assert.ok(w.every(d => !(d.wet && d.fl))); assert.ok(w.filter(d => d.fl).length >= 3, 'winter flurries ' + w.filter(d => d.fl).length); assert.ok(s.every(d => !d.fl));
  for (const d of w.filter(d => d.fl)) assert.ok(d.fl[0] >= 7 && d.fl[1] <= 20);
  const J = JSON.parse(readFileSync(new URL('../public/data/phone.json', import.meta.url), 'utf8')), en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));
  assert.ok(J.t.fcSimFlurry.includes('{s}') && en[J.t.fcSimFlurry]); assert.match(readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8'), /nd\[0\]\.fl && T\.fcSimFlurry \? note\(f\('fcSimFlurry', \{ s: nd\[0\]\.fl\[0\], e: nd\[0\]\.fl\[1\] \}\)\)/);
  console.log('flurry week OK', w.filter(d => d.fl).length); }
// 평년 주간 새벽 안개(fg): 가을(10~11월) 61일에 몇 번, 비 덩어리가 안개 사이 시작하는 날은 없음, 휴대폰 오늘 줄
{ const w = W.climWeek(Date.parse('2027-10-01T03:00Z'), 61, 37.57, 126.98); assert.ok(w.filter(d => d.fg).length >= 2, 'autumn fog ' + w.filter(d => d.fg).length);
  for (const d of w.filter(d => d.fg)) { assert.equal(d.fg[0], 4); assert.ok(d.fg[1] >= 8 && d.fg[1] <= 10); assert.ok(!(d.wet && d.from < d.fg[1])); }
  const J = JSON.parse(readFileSync(new URL('../public/data/phone.json', import.meta.url), 'utf8')), en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));
  assert.ok(J.t.fcSimFog.includes('{e}') && en[J.t.fcSimFog]); assert.match(readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8'), /nd\[0\]\.fg && T\.fcSimFog \? note\(f\('fcSimFog', \{ e: nd\[0\]\.fg\[1\] \}\)\)/);
  console.log('fog week OK', w.filter(d => d.fg).length); }
// 태풍(climWeek ty): 휴대폰 주간 예보에 🌀와 안내 줄
{ const src = readFileSync("public/phone/phone.js", "utf8"), P = JSON.parse(readFileSync("public/data/phone.json", "utf8"));
  if (!/\$\{d\.ty >= \.3 \? '🌀' :/.test(src) || !/nd\[0\]\.ty >= \.3 && T\.fcSimTy \? note\(T\.fcSimTy\)/.test(src) || !P.t?.fcSimTy && !JSON.stringify(P).includes('fcSimTy')) throw Error('typhoon forecast line');
  console.log('typhoon forecast OK'); }
// 평년 미세먼지(weather.js climPm): 휴대폰 평년 주간 화면에 추정 미세먼지 카드
{ const src = readFileSync("public/phone/phone.js", "utf8"), P = JSON.parse(readFileSync("public/data/phone.json", "utf8"));
  if (!/T\.airSim && W\.liveData\?\.pm25 != null \? card\(T\.airSim,/.test(src) || !JSON.stringify(P).includes('"airSim"')) throw Error('climate air card');
  console.log('climate air card OK'); }
