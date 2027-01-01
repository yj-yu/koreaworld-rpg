// 폭염 KTX 서행 소식(public/news/news.js weatherEvent wxRail): 무더위 글(wxHeat) 자리에서 한낮 레일 온도(props-ext/trains.js railC)가
//   55도 이상이면 고속철도 서행 글로. 실황 글은 {s} 시도와 {c} 기온, 평년 날씨 글(wxRailG)은 숫자 없음. 영어 있음.
// Run: node tests/news-rail-heat.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { railC } from '../public/props-ext/trains.js';
const src = fs.readFileSync(new URL('../public/news/news.js', import.meta.url), 'utf8');
const T = JSON.parse(fs.readFileSync(new URL('../public/data/news/events.json', import.meta.url), 'utf8')).t;
const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));
assert.match(src, /if \(k === 'wxHeat' && T\.wxRail && RC && RC\(W, h\) >= 55\) k = 'wxRail';/);
assert.match(src, /import\('\.\.\/props-ext\/trains\.js'\)\.then\(m => \{ RC = m\.railC; \}/);
assert.match(T.wxRail[1], /\{s\}/); assert.match(T.wxRail[1], /\{c\}/); assert.doesNotMatch(T.wxRailG.join(' '), /\{c\}/);
for (const t of [...T.wxRail.slice(1), ...T.wxRailG.slice(1)]) assert.ok(en[t], t);
// 체감 33도 넘는 맑은 한낮(기온 35도, 14시) 레일 55도: 서행 글, 구름 많으면 아님
const W = (o = {}) => ({ mode: 'clear', liveOn: true, cloudO: 0, liveData: { tempC: 35 }, ...o });
assert.ok(railC(W(), 14) >= 55); assert.ok(railC(W({ cloudO: .6 }), 14) < 55); assert.ok(railC(W(), 18) < 55);
console.log('[PASS] news rail heat: a hot clear afternoon (35 degrees) gives the KTX slow-running notice');
