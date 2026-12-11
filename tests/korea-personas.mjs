#!/usr/bin/env node
// 전국 페르소나 조각 (scripts/bake-korea-personas.mjs + npc-sim personaFor): 지역 이름 맞추기, 조각 굽기, 거리 시민에 입히기, 메모리 상한.
// 실제 표본이 없어도 돌도록 저장소의 서울 페르소나(public/data/npc/seoul-citizens.json, 같은 데이터셋)를 원료로 쓴다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bake, unitMatcher, trim, COLS } from '../scripts/bake-korea-personas.mjs';
import { create as createSim } from '../public/npc/npc-sim.js';
import { hasAiPunct } from '../scripts/lib/ai-punct.mjs';

const rj = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const units = rj('public/data/gov/korea-gov.json').units;

// 1. 데이터셋 지역 표기 -> korea-gov 시군구
const m = unitMatcher(units);
assert.equal(m('서울-종로구', '서울'), '서울-종로구');
assert.equal(m('부산-해운대구', '부산'), '부산-해운대구');
assert.equal(m('경기-수원시 장안구', '경기'), '경기-수원시');
assert.equal(m('전남-순천시', '전남'), '전남-순천시');
assert.equal(m('광주-북구', '광주'), '광주-북구');
assert.equal(m('경기-없는시', '경기'), null);
assert.ok(trim('가'.repeat(300)).length <= 111);

// 2. 굽기: 감사 통과, 시군구별 상한, 나이순 정렬, 출처와 라이선스
const seoul = rj('public/data/npc/seoul-citizens.json').citizens;
const rows = [...seoul, ...seoul.slice(0, 40).map((c, i) => ({ ...c, uuid: 'b' + i + c.uuid, district: '부산-해운대구', province: '부산' }))];
const { index, shards } = bake(rows, units, { per: 6, meta: { revision: 'test' } });
assert.equal(index.license, 'CC-BY-4.0'); assert.ok(/Nemotron-Personas-Korea/.test(index.attribution)); assert.deepEqual(index.cols, COLS);
assert.ok(index.d['서울-종로구'] && index.d['부산-해운대구']);
assert.equal(index.d['부산-해운대구'][1], 6, 'per-unit cap');
for (const s of shards) { assert.ok(s.length <= 6); for (let i = 1; i < s.length; i++) assert.ok(s[i - 1][2] <= s[i][2], 'sorted by age'); }
assert.ok(!hasAiPunct(JSON.stringify(index)));

// 3. 거리 시민: 조각이 있는 동네의 어른은 그 지역 페르소나 이름과 말투를 쓴다. 조각은 처음 필요할 때만 받는다
const raw = fs.readFileSync('public/data/citizens/capacity.bin'), buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
const kx = 111320 * Math.cos(37.5665 * Math.PI / 180), toLL = (x, z) => [37.5665 - z / 110950, 126.978 + x / kx];
const asked = [];
const big = bake(seoul, units, { per: 50 });
const S = createSim(buf, { dongs: rj('public/data/seoul-dongs.json'), toLL, econ: false, econBase: rj('public/data/economy/base.json'), kp: big.index, kpShard: i => (asked.push(i), big.shards[i]) });
const tiles = []; for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) tiles.push([-2 + dx, 1 + dz]);
S.prep(tiles, 12.5, false);
const names = new Set(big.shards.flat().map(r => r[0]));
let adults = 0, hit = 0;
for (const [tx, tz] of tiles) for (let s = 0; s < 30; s++) {
  const n = S.who(tx, tz, s, 12.5, false, [])?.npc; if (!n || n.age < 19) continue;
  adults++; if (n.npk) { hit++; assert.ok(names.has(n.displayName) && n.persona, 'persona name and text carried'); }
}
assert.ok(adults > 50 && hit > adults * 0.3, `persona names used: ${hit}/${adults}`);
console.log('fetches', asked.length, 'distinct', new Set(asked).size);
assert.equal(asked.length, new Set(asked).size, 'each shard fetched once within the cache bound');
// 색인이 없으면 예전과 같다
const S0 = createSim(buf, { dongs: rj('public/data/seoul-dongs.json'), toLL, econ: false, econBase: rj('public/data/economy/base.json'), kp: null });
S0.prep(tiles, 12.5, false);
assert.ok(S0.who(-2, 1, 0, 12.5, false, [])?.npc);
console.log('korea-personas: PASS', { units: Object.keys(big.index.d).length, adults, hit, shards: asked.length });
