// 농번기 농부는 쉬는 날에도 일한다 (public/npc/work-day.js farmBusy, restWorks): 4~6월, 9~11월(FARM_MONTH >= .8) 주말, 공휴일에도 평일 일과.
//   한겨울은 쉬는 날 일과. 전국 시민 목록(national-citizens), 지방 시민 묶음(regional-citizen), npc.js restSync가 같은 규칙 (추정)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { farmBusy, restWorks, FARM_J, planForDay } from '../public/npc/work-day.js';
import { createDirectory } from '../public/npc/national-citizens.js';
import { regionPool, FARM_OCC } from '../public/npc/regional-citizen.js';
globalThis.__game = { month: 5 };
assert.equal(farmBusy(), true); assert.equal(farmBusy(10), true); assert.equal(farmBusy(1), false); assert.equal(farmBusy(8), false);
assert.equal(restWorks({ occupation: FARM_OCC }), true); assert.equal(restWorks({ occupation: '사무 보조원' }), false);
const get = f => JSON.parse(fs.readFileSync('public/data/npc/' + f + '.json'));
const R = get('routines'), d = createDirectory(get('citizen-areas'), get('ko-personas-tables'), get('seoul-citizens'), R, get('spawn-pool'));
const area = d.regions.find(r => r.stops && /전라남도|전남|경상북도|경북/.test(r.sido)) || d.regions.find(r => r.stops);
const chk = mon => { globalThis.__game.month = mon; const L = d.list(area, true), f = L.filter(n => FARM_J.test(n.occupation) && n.planW?.some(r => r[2] === 'work_focus'));
  return { n: f.length, work: f.filter(n => n.plan === n.planW).length, other: L.filter(n => !FARM_J.test(n.occupation) && n.planR && n.plan !== n.planR).length }; };
const may = chk(5), jan = chk(1);
console.log('[info]', area.sido, area.district, '농부', may.n, '명: 5월 쉬는 날 일함', may.work, ', 1월', jan.work);
assert.ok(may.n >= 2 && may.work === may.n, '5월 쉬는 날에도 일'); assert.equal(jan.work, 0, '1월 쉬는 날은 쉼'); assert.equal(may.other, 0, '농부 아닌 사람은 쉬는 날 일과');
// 지방 시민 묶음: 쉬는 날(plan = planR)에 만든 묶음에서 농부는 5월이면 평일 일과
const SC = get('seoul-citizens').citizens.map(c => ({ ...c, planW: R.plans[c.uuid], planR: R.plansRest[c.uuid] })).map(c => ({ ...c, plan: c.planR }));
const hash = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619); return x >>> 0; };
globalThis.__game.month = 5;
const pool = ['가', '나', '다'].flatMap(g => regionPool(SC, { sido: '경북', sigungu: g + '군', lat: 36, lon: 128.5 }, [], get('templates'), hash, () => []));
const fm = pool.filter(n => n.occupation === FARM_OCC && n.planR);
assert.ok(fm.length >= 3 && fm.every(n => n.plan === n.planW), 'regional farmers work on a May rest day');
const src = fs.readFileSync('public/npc/npc.js', 'utf8');
assert.match(src, /c\.plan = planForDay\(c, restOn, dayK, snOn\)/);
for (const n of fm) {
  assert.equal(planForDay(n, true, null), n.planW, 'a farmer works on a busy weekend');
  assert.equal(planForDay(n, true, null, false, Date.UTC(2026, 0, 10)), n.planR, 'winter replay ignores the live month');
}
console.log('[PASS] farm-rest-work');
