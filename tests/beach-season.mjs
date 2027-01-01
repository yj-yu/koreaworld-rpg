// 바닷가 산책로, 모래사장 철 배율(public/npc/regional-crowd.js promSeason, PROM_SEASON, SAND_SEASON; 추정):
//   1) 8월이 가장 붐비고 1월이 가장 한산, 모래 위는 산책로보다 겨울에 더 줄어듦
//   2) __game.month가 있으면 그 달, 요일만 정해 둔 점검(__game.weekday)에서는 1, 둘 다 없으면 실제 KST 달
//   3) promChains 소스: 해변 줄의 조각은 beach 1을, 모래 위 조각은 sand 1도 가짐
//   4) npc.js promW가 산, 성곽은 빼고 해변, 모래 조각에만 promSeason을 곱함(소스 확인)
import assert from 'node:assert/strict';
import fs from 'node:fs';
const M = await import('../public/npc/regional-crowd.js');
const at = (m, s) => M.promSeason(s, m);
assert.equal(Math.max(...[...Array(12)].map((_, i) => at(i + 1))), at(8)); assert.equal(Math.min(...[...Array(12)].map((_, i) => at(i + 1))), at(1));
assert.ok(at(1, true) / at(1) < at(8, true) / at(8), 'sand thins more in winter');
assert.ok(at(1, true) < .3 && at(8, true) > 2, 'winter sand quiet, summer sand busy');
globalThis.__game = { month: 7 }; assert.equal(M.promSeason(false), M.PROM_SEASON[6]);
globalThis.__game = { weekday: 3 }; assert.equal(M.promSeason(true), 1, 'fixed weekday checks stay neutral');
globalThis.__game = {}; const real = Date.now; Date.now = () => Date.parse('2026-12-31T20:00:00+09:00'); assert.equal(M.promSeason(false), M.PROM_SEASON[11]);
Date.now = () => Date.parse('2026-12-31T16:00:00Z'); assert.equal(M.promSeason(false), M.PROM_SEASON[0], 'KST month (UTC still December)'); Date.now = real;
const src = fs.readFileSync(new URL('../public/npc/regional-crowd.js', import.meta.url), 'utf8');
assert.match(src, /\.\.\.\(ln\.beach \? \{ beach: 1 \} : \{\}\), \.\.\.\(ln\.beach && d > 1 \? \{ sand: 1 \} : \{\}\)/);
const npc = fs.readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8');
assert.match(npc, /c\.hill \|\| c\.wall \|\| !\(c\.beach \|\| c\.sand\) \? 1 : sz\[c\.sand \? 1 : 0\]/);
// 단풍, 벚꽃철 산길과 성곽길(hillSeason): 서울 위도 11월 초 단풍 주말 1.6, 평일 1.2, 그 밖 1, 요일 고정 점검 1
{ const at = s => Date.parse(s + 'T12:00:00+09:00'); globalThis.__game = {};
  assert.equal(M.hillSeason(37.57, true, at('2026-11-08')), 1.6); assert.equal(M.hillSeason(37.57, false, at('2026-11-09')), 1.2); assert.equal(M.hillSeason(37.57, true, at('2026-12-13')), 1);
  assert.equal(M.hillSeason(35.1, true, at('2026-11-08')), 1, 'Busan foliage comes later'); assert.ok(M.hillSeason(35.1, true, at('2026-11-17')) > 1);
  globalThis.__game = { weekday: 6 }; assert.equal(M.hillSeason(37.57, true, at('2026-11-08')), 1); globalThis.__game = {}; }
assert.match(npc, /c\.hill \? \(promM\.HILL_K \|\| 1\) \* hz : c\.wall \? \(promM\.WALL_K \|\| 1\) \* hz : 1/);
console.log('[PASS] beach season: busiest in August, quiet sand in winter, neutral in fixed-weekday checks');
// 산길 철(hillSeason)도 경도를 주면 벚꽃 지역 차: 강릉(평년 개화 4/4)은 서울보다 먼저 만개 철
{ const R = await import('../public/npc/regional-crowd.js'); let gn = null, se = null;
  for (let d = 85; d < 120 && (gn == null || se == null); d++) { const t = Date.UTC(2027, 0, d, 3); if (gn == null && R.hillSeason(37.75, true, t, 128.89) > 1) gn = d; if (se == null && R.hillSeason(37.57, true, t, 126.97) > 1) se = d; }
  assert.ok(gn < se, 'gangneung ' + gn + ' seoul ' + se); assert.match((await import('node:fs')).readFileSync('public/npc/npc.js', 'utf8'), /promM\.hillSeason\(cLat, wkEnd, Date\.now\(\), cLon\)/); console.log('hill season lon OK', gn, se); }
