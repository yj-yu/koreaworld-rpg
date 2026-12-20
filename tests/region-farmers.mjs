// 농사짓는 지방 시민 (public/npc/regional-citizen.js farmShare, FARM_OCC): 서울 시민 묶음을 지방 사람으로 바꿀 때 일하는 사람 가운데
//   지역 농업 몫만큼 농부로 (전남, 경북 많고 광역시 적음, 65세 이상은 더). 농부는 자영(body SELF), 6~7시 출근(work-day farm), 농림어업 임금 비
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { regionPool, farmShare, FARM_OCC } from '../public/npc/regional-citizen.js';
import { SELF, indPayK, IND_AGRI, IND_ALL } from '../public/god/body.js';
import { jobKind } from '../public/npc/work-day.js';
import { earns } from '../public/lib/kr-occupation.js';
const SC = JSON.parse(fs.readFileSync('public/data/npc/seoul-citizens.json', 'utf8')).citizens, T = JSON.parse(fs.readFileSync('public/data/npc/templates.json', 'utf8'));
const hash = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619); return x >>> 0; };
assert.ok(Math.abs(farmShare('전남', 40) - .177) < .001 && Math.abs(farmShare('서울', 40) - .0104) < .001);
assert.equal(farmShare('경북', 70), .6, '노인 상한'); assert.ok(farmShare('부산', 70) > farmShare('부산', 40) * 3);
const count = sido => { let w = 0, f = 0; for (const gu of ['가', '나', '다', '라', '마', '바', '사', '아']) for (const n of regionPool(SC, { sido, sigungu: gu + '군', lat: 35, lon: 127 }, [], T, hash, () => [])) { const o = SC.find(c => c.uuid === n.base); if (earns(o)) { w++; if (n.occupation === FARM_OCC) f++; } } return f / w; };
const jn = count('전남'), sl = count('서울'), bs = count('부산');
console.log('[info] 일하는 지방 시민 중 농부: 전남', (jn * 100).toFixed(1), '%, 부산', (bs * 100).toFixed(1), '%');
assert.ok(jn > .12 && jn < .35, '전남 ' + jn); assert.ok(bs < .08, '부산 ' + bs);
assert.ok(SELF.test(FARM_OCC) && jobKind(FARM_OCC) === 'farm' && indPayK({ occupation: FARM_OCC }) === IND_AGRI / IND_ALL);
// 농부가 된 시민의 평일 일과: 6~7시에 일 시작, 0~24시 빈틈없이 (원래 일과는 서울 사무직 꼴)
{ const R = JSON.parse(fs.readFileSync('public/data/npc/routines.json', 'utf8')); const { varyDay } = await import('../public/npc/work-day.js');
  const base = SC.map(c => { const p = varyDay(R.plans[c.uuid], c); return { ...c, planW: p, plan: p }; });
  let nf = 0;
  for (const gu of ['가', '나', '다', '라']) for (const n of regionPool(base, { sido: '경북', sigungu: gu + '군', lat: 36, lon: 128.5 }, [], T, hash, () => [])) {
    if (n.occupation !== FARM_OCC) continue; nf++;
    assert.ok(/들녘 논밭$/.test(n.anchors.work.label), '일터는 논밭'); const dk = Math.hypot((n.anchors.work.lat - 36) * 111, (n.anchors.work.lon - 128.5) * 111 * Math.cos(36 * Math.PI / 180)); assert.ok(dk >= 1.4 && dk <= 4.1, '논밭 거리 ' + dk);
    const w = n.planW.find(r => r[2] === 'work_focus'); assert.ok(w && w[0] >= 6 && w[0] <= 7.1, 'farmer starts ' + w?.[0]);
    let t = 0; for (const r of n.planW) { assert.ok(Math.abs(r[0] - t) < 1e-6 && r[1] > r[0]); t = r[1]; } assert.ok(Math.abs(t - 24) < 1e-6);
  }
  assert.ok(nf >= 5, 'farmers ' + nf); console.log('[info] 경북 네 군 농부', nf, '명, 6~7시 일 시작'); }
const en = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8')); assert.ok(en[FARM_OCC]);
console.log('[PASS] region-farmers');
