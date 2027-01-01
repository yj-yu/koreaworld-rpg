// 지방 시민 집 형태 (public/npc/regional-citizen.js regionHouse, HOUSE_SIDO): 2025 인구주택총조사 시도 거처종류 구성으로.
//   서울 구성을 따르는 묶음을 옮기면 시도 구성에 가깝다(전남 단독 47.5 %, 세종 아파트 79.4 %)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { regionHouse, HOUSE_SIDO, HOUSE_KINDS, regionPool } from '../public/npc/regional-citizen.js';
for (const [k, v] of Object.entries(HOUSE_SIDO)) assert.ok(Math.abs(v.reduce((a, b) => a + b, 0) - 100) < .25, k);
const S = HOUSE_SIDO.서울, draw = (sido, N = 20000) => { const c = HOUSE_KINDS.map(() => 0); let s = 1;
  for (let i = 0; i < N; i++) { const r = (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648, u = (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648, v = (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
    let x = r * 100, k = 0; while ((x -= S[k]) > 0 && k < 5) k++; c[HOUSE_KINDS.indexOf(regionHouse(HOUSE_KINDS[k], sido, u, v))]++; }
  return c.map(x => x / N * 100); };
for (const sd of ['전남', '세종', '제주', '부산']) { const d = draw(sd); console.log('[info]', sd, d.map(x => x.toFixed(1)).join(' '));
  d.forEach((x, i) => assert.ok(Math.abs(x - HOUSE_SIDO[sd][i]) < 1.5, sd + ' ' + HOUSE_KINDS[i] + ' ' + x)); }
assert.equal(regionHouse('아파트', '서울', .99, .5), '아파트'); assert.equal(regionHouse('모름', '전남', .99, .5), '모름');
// 지방 묶음에서 실제로 바뀜: 전남 군 시민 묶음 단독주택이 서울 묶음보다 많다
const SC = JSON.parse(fs.readFileSync('public/data/npc/seoul-citizens.json', 'utf8')).citizens, T = JSON.parse(fs.readFileSync('public/data/npc/templates.json', 'utf8'));
const hash = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619); return x >>> 0; };
const pool = ['가', '나', '다', '라'].flatMap(g => regionPool(SC, { sido: '전남', sigungu: g + '군', lat: 35, lon: 127 }, [], T, hash, () => []));
const det = a => a.filter(n => n.housing_type === '단독주택').length / a.length;
console.log('[info] 단독주택 서울 묶음', det(SC).toFixed(2), '전남 묶음', det(pool).toFixed(2));
assert.ok(det(pool) > det(SC) + .2);
console.log('[PASS] region-housing');
