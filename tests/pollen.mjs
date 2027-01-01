// 꽃가루 단계(public/lib/air-grade.js pollenLevel, 기상청 꽃가루농도위험지수 철: 3~6월 나무, 8~10월 잡초, 20~30도와 바람 2 m/s 안팎이 가장 높음).
//   휴대폰 대기질 카드(실황, 평년 날씨 둘 다)에 철일 때만 한 줄.
// Run: node tests/pollen.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pollenLevel, POLLEN_MONTH } from '../public/lib/air-grade.js';
for (const m of [1, 2, 7, 11, 12]) assert.equal(pollenLevel(m, 25, 2), null, 'out of season ' + m);
assert.deepEqual(pollenLevel(5, 25, 2), { g: 3, tree: true }, 'May, warm, light wind: very high');
assert.deepEqual(pollenLevel(9, 25, 2), { g: 3, tree: false }, 'September weeds');
assert.equal(pollenLevel(5, 25, 2, true).g, 0, 'rain washes it out');
assert.equal(pollenLevel(3, 8, 2).g, 0, 'cold March: low');
assert.ok(pollenLevel(4, 16, 6).g >= 1 && pollenLevel(4, 16, 6).g < 3, 'April mild and windy: moderate or high');
assert.ok(pollenLevel(5, 25, 2).g > pollenLevel(5, 25, 7).g, 'strong wind lower than 2 m/s');
assert.equal(Object.keys(POLLEN_MONTH).length, 7);
const ph = fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8'), J = JSON.parse(fs.readFileSync(new URL('../public/data/phone.json', import.meta.url), 'utf8'));
assert.match(ph, /\+ o3Row\(a\.ozone\) \+ pollenRow\(\)[ )]/); assert.match(ph, /W\.liveData\.pm25, \[15, 35, 75\]\)\) \+ pollenRow\(\)[ )]/);
assert.equal(J.polL.length, 4); assert.ok(J.t.pollen && J.t.pollenTree && J.t.pollenWeed);
const ns = fs.readFileSync(new URL('../public/news/news.js', import.meta.url), 'utf8'), ET = JSON.parse(fs.readFileSync(new URL('../public/data/news/events.json', import.meta.url), 'utf8')).t, en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));
assert.match(ns, /if \(!k && T\.wxPollen && \(live \|\| W\?\.climOn\) && h >= 10 && h < 17 && pollenLevel\(K\.m, L\?\.tempC, L\?\.windSpeedMs/, 'news: very high pollen notice');
for (const k of ['wxPollen', 'wxPollenW']) { assert.match(ET[k][1], /\{s\}/); for (const t of ET[k].slice(1)) assert.ok(en[t], t); }
const fd = fs.readFileSync(new URL('../public/phone/feed.js', import.meta.url), 'utf8'), FJ = JSON.parse(fs.readFileSync(new URL('../public/data/phone-feed.json', import.meta.url), 'utf8'));
assert.match(fd, /AG\?\.pollenLevel\?\.\(mo, W\.liveData\?\.tempC, W\.liveData\?\.windSpeedMs/, 'feed: citizen posts on high pollen days');
for (const k of ['pollen', 'pollenW']) { assert.ok(FJ.sz[k]?.length >= 3, k); for (const t of FJ.sz[k]) assert.ok(en[t], t); }
console.log('[PASS] pollen: KMA seasons (trees 3 to 6, weeds 8 to 10), highest warm with light wind, washed out by rain; phone air card row');
