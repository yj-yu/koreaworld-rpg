// 공중전화 131 날씨 안내(city-interact.js): 어디서나 '오늘 서울은'이던 것을 지금 있는 시도 이름으로
import assert from 'node:assert/strict';
import fs from 'node:fs';
const J = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url), 'utf8'));
const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));
const src = fs.readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8');
assert.match(J.t.wx, /\{s\}/); assert.doesNotMatch(J.t.wx, /서울/); assert.match(en[J.t.wx], /\{s\}/);
assert.match(src, /s: hereSido\(\)/);
const m = src.match(/const hereSido = (\(\) => \{[^\n]*\});/); assert.ok(m);
const mk = (sido, st = { pos: { x: 0, z: 0 } }) => new Function('g', 'st', 'return ' + m[1])({ toLL: () => [35.1, 129], streamer: { korea: { detectRegion: () => sido ? { sido } : null } } }, st);
assert.equal(mk('부산')(), '부산'); assert.equal(mk(null)(), '서울', '서울 안(시도 목록 밖)이면 서울');
const fmt = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
assert.equal(fmt(J.t.wx, { s: '제주', w: J.t.wxN.rain }), `☎️ 131: 오늘 제주 날씨는 ${J.t.wxN.rain}입니다`);
console.log('payphone-131 OK');
