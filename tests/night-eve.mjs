// 크리스마스 이브, 섣달그믐 밤 번화가 인파 배율(traffic-ext/nightlife.js nightEve): 그 밤과 다음 날 새벽만, 요일 고정 점검에서는 1
import assert from 'node:assert/strict';
import fs from 'node:fs';
const { nightEve, NIGHT_EVE, NIGHT_DEC } = await import('../public/traffic-ext/nightlife.js');
const at = s => Date.parse(s + '+09:00');
assert.equal(nightEve(at('2026-12-24T21:00:00')), NIGHT_EVE['1224']); assert.ok(NIGHT_EVE['1224'] > 1);
assert.equal(nightEve(at('2026-12-25T01:00:00')), NIGHT_EVE['1224'], '새벽은 전날 밤');
assert.equal(nightEve(at('2026-12-25T21:00:00')), NIGHT_DEC, '12월 다른 밤은 송년회 철'); assert.equal(nightEve(at('2026-11-25T21:00:00')), 1); assert.equal(nightEve(at('2027-01-01T01:00:00')), NIGHT_EVE['1231'], '새해 새벽은 그믐밤'); assert.equal(nightEve(at('2026-12-31T23:30:00')), NIGHT_EVE['1231']);
globalThis.__game = { weekday: 5 }; assert.equal(nightEve(at('2026-12-24T21:00:00')), 1, '요일 고정'); delete globalThis.__game;
assert.match(fs.readFileSync('public/npc/regional-crowd.js', 'utf8'), /NIGHT_PED \* \(n\.w \? nightEve\(\) : 1\)/);
console.log('night-eve OK');
