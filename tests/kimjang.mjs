// 김장 적기(weather.kimjang): 그 자리 평년 하루 평균 기온이 처음 4.5도 아래로 내려가는 날(기상청 기준 4도, 최저 0도를 평년값으로 어림), 휴대폰 날씨 줄
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { createWeatherSystem } from '../src/weather.js';
globalThis.document ??= { createElement: () => ({ width: 64, height: 64, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
const W = createWeatherSystem({ scene: new THREE.Scene() });
const t = Date.parse('2026-11-20T03:00Z'), md = (la, lo) => { const k = W.kimjang(t, la, lo); return k && k.m * 100 + k.d; };
const se = md(37.57, 126.98), ch = md(37.9, 127.74), gj = md(35.16, 126.85), bs = md(35.18, 129.07);
assert.ok(se >= 1120 && se <= 1205, 'seoul 11월 하순~12월 초 ' + se); assert.ok(ch < se, '춘천이 더 이름');
assert.ok(gj >= 1205 && gj <= 1220, '광주 12월 중순 ' + gj); assert.ok(bs >= 1215 && bs <= 1231, '부산 12월 하순 ' + bs);
assert.equal(W.kimjang(t, 33.5, 126.53), null, '제주 평지는 평년 5도 아래로 안 내려감');
// 같은 겨울: 1월에 물으면 지난 11월 기준, on은 시작부터 14일
const k = W.kimjang(Date.parse('2026-11-26T03:00Z'), 37.57, 126.98); assert.equal(k.on, true);
assert.equal(W.kimjang(Date.parse('2027-01-05T03:00Z'), 37.57, 126.98).m, 11);
assert.equal(W.kimjang(Date.parse('2026-11-20T03:00Z'), 37.57, 126.98).soon, true);
const ph = readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8'), pj = JSON.parse(readFileSync(new URL('../public/data/phone.json', import.meta.url), 'utf8'));
assert.match(ph, /w\.kimjang\?\.\(\)/); assert.ok(pj.t.kimjang && pj.t.kimjangOn);
console.log('kimjang OK', { se, ch, gj, bs });
// 시도별 소식: 그 시도 김장 적기 첫날에 kimjang 소식 하나
{
  const fs = await import('node:fs'); const { dayEvents } = await import('../public/news/news.js');
  const PU = JSON.parse(fs.readFileSync('public/data/news/pulse.json', 'utf8')), MK = JSON.parse(fs.readFileSync('public/data/seoul-markets.json', 'utf8'));
  const J = JSON.parse(fs.readFileSync('public/data/news/events.json', 'utf8')), KR = JSON.parse(fs.readFileSync('public/data/news/korea.json', 'utf8'));
  globalThis.__game = { weather: W };
  const c = KR.sido['서울'], s = W.kimjang(Date.parse('2026-11-20T03:00Z'), c[0], c[1]).start;
  const ev = dayEvents(s - 12 * 3600e3 + 9 * 3600e3, J, PU, MK, undefined, KR).filter(e => e.k === 'kimjang');
  assert.ok(ev.some(e => e.sd === '서울'), '서울 김장 소식 ' + JSON.stringify(ev.map(e => e.sd)));
  const before = dayEvents(s - 5 * 86400e3, J, PU, MK, undefined, KR).filter(e => e.k === 'kimjang' && e.sd === '서울');
  assert.equal(before.length, 0, '닷새 전엔 없음');
  delete globalThis.__game;
  console.log('kimjang news OK', ev.map(e => e.sd).join(','));
}
// 시민 글: 김장 적기(on) 동안 kimjang 글
{ const fs = await import('node:fs'); const F = JSON.parse(fs.readFileSync('public/data/phone-feed.json', 'utf8')).sz;
  assert.ok(F.kimjang?.length >= 3, 'kimjang feed'); assert.match(fs.readFileSync('public/phone/feed.js', 'utf8'), /W\?\.kimjang\?\.\(now, [^)]+\)\?\.on && 'kimjang'/); }
// 시장 흥정: 김장 적기엔 한 쌍 더(npc-places mkEve)
{ const fs = await import('node:fs'); assert.match(fs.readFileSync('public/npc/npc-places.js', 'utf8'), /mkEve = lunarEve\(\+now\(\)\) \? 2 : globalThis\.__game\?\.weather\?\.kimjang\?\.\(\)\?\.on \? 1 : 0;/); }
