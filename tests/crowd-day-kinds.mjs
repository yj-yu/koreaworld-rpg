// 날 종류에 따른 거리 시민 구성(public/npc/core.js): 수업 시간에는 아이가 드묾(inClass, setSchoolDay, KIDS_AT_SCHOOL), 쉬는 날에는 정장 직장인이 드묾(setRestDay, OFFICE_REST)
// Run: node tests/crowd-day-kinds.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
const C = await import('../public/npc/core.js');
const T = JSON.parse(fs.readFileSync(new URL('../public/data/npc/templates.json', import.meta.url), 'utf8'));
C.setNpcTemplates?.(T);
const kids = C.getNpcTemplates().ar.filter((k, i) => +'001123344'[i] === 3), d = '마포구';
const kw = h => { const w = C.getDistrictCrowdWeights(d, h, 'clear', ''); return kids.reduce((t, k) => t + w[k], 0); };
C.setSchoolDay(() => false); const off11 = kw(11), off16 = kw(16);
C.setSchoolDay(() => true); const on11 = kw(11), on16 = kw(16), on8 = kw(8);
assert.ok(off11 > 0, 'kids out at 11 on a day off');
assert.ok(on11 <= off11 * 0.4 && on11 < off11, `in class at 11: ${on11} vs ${off11}`);
assert.equal(on16, off16, 'after school same as a day off'); assert.equal(on8, kw(8), 'morning walk to school');
assert.equal(C.inClass(9.5), true); assert.equal(C.inClass(13.6), false); assert.equal(C.inClass(8.9), false);
const r = C.expandMultiGenRoster([], { todHour: 11, weather: 'clear', limit: 20 }); assert.ok(Array.isArray(r));
C.setSchoolDay(() => false); assert.equal(C.inClass(10), false);
// 쉬는 날 직장인(arGrp 0)
const office = C.getNpcTemplates().ar.filter((k, i) => +'001123344'[i] === 0), ow = h => { const w = C.getDistrictCrowdWeights('중구', h, 'clear', ''); return office.reduce((t, k) => t + w[k], 0); };
C.setRestDay(() => false); const wdO = ow(12); C.setRestDay(() => true); const reO = ow(12); C.setRestDay(() => false);
assert.ok(wdO > 0 && reO <= wdO * 0.4, `office workers at noon: weekday ${wdO}, rest day ${reO}`);
const src = fs.readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8');
assert.match(src, /setSchoolDay\(\(\) => \{ const w = weekday\(\); return w >= 1 && w <= 5 && !breakNow\(\); \}\)/);
assert.match(src, /setRestDay\(\(\) => \{ const w = weekday\(\); return w === 0 \|\| w === 6; \}\)/);
console.log(`[PASS] kids in class, office workers on rest days ${reO} vs ${wdO}: street kids weight at 11:00 ${on11} on a school day vs ${off11} on a day off; 16:00 ${on16}`);
// 어린이날: 낮 아이 비중 KIDS_DAY배, 밤은 그대로; npc.js가 한국 날짜 05-05로 알려 주고 crowdKey에 넣음
{ C.setSchoolDay(() => false); const k0 = kw(14), n0 = kw(22); C.setKidsDay(() => true); const k1 = kw(14), n1 = kw(22); C.setKidsDay(() => false);
  assert.ok(k1 > k0 * 1.4, `Children's Day kids ${k1} vs ${k0}`); assert.equal(n1, n0, 'night unchanged');
  assert.match(src, /setKidsDay\(\(\) => !Number\.isInteger\(globalThis\.__game\?\.weekday\) && new Date\(Date\.now\(\) \+ 9 \* 36e5\)\.toISOString\(\)\.slice\(5, 10\) === '05-05'\)/);
  assert.match(src, /\$\{kidsDay\(\) \? ':k' : ''\}`;/); console.log('[PASS] Children\'s Day kids', k0, k1); }

// 현장 작업복: 낮 번화가 어른 100명에 2명쯤, 저녁과 쉬는 날에는 1명 아래 (추정, 근거는 ambient-crowd.js workClothes). 예전에는 11 ~ 18명이었다
{
  const { createCitizenDensity } = await import('../public/npc/citizen-density.js'), { workClothes } = await import('../public/npc/ambient-crowd.js'), { castLooks } = await import('../public/people/walkers.js');
  const file = p => fs.readFileSync(new URL('../public/data/citizens/' + p, import.meta.url)), cap = file('capacity.bin');
  const dens = createCitizenDensity(cap.buffer.slice(cap.byteOffset, cap.byteOffset + cap.length), JSON.parse(file('curves.json')));
  for (const [name, lat, lon] of [['강남역', 37.5, 127.0265], ['명동', 37.5637, 126.9838], ['성수', 37.5432, 127.056]]) {
    const tx = Math.floor((lon - 126.978) * 88237.38 / 500), tz = Math.floor((37.5665 - lat) * 110950 / 500);
    const share = (h, rest) => { const m = dens.groupMixAt(tx, tz, h, rest); return m[2] / (m[0] + m[1] + m[2]) * workClothes(h, rest); };
    for (const h of [9, 12.6, 15]) assert.ok(share(h, false) > .01 && share(h, false) < .03, `${name} ${h}시 작업복 ${share(h, false)}`);
    assert.ok(share(20, false) < .01 && share(14, true) < .01, `${name} 저녁과 주말`);
  }
  const w = C.getDistrictCrowdWeights('중구', 12.6, 'clear', ''), all = Object.values(w).reduce((a, b) => a + b, 0);
  assert.ok(w['kr-worker'] / all < .03, '가까운 군중도 같은 만큼');
  for (const season of ['w', 'm', 's']) for (const share of [1, .5]) {          // 형광 조끼는 작업복 입은 사람 가운데도 일부만
    const cast = castLooks([{ id: 'kr-worker' }], share, { season }), vests = cast.filter(m => m.look.wear.some(x => /^work-vest/.test(x.name))).length;
    assert.ok(vests >= 1 && vests <= cast.length / 2, `${season} ${vests}/${cast.length}`);
  }
}
console.log('[PASS] work clothes');
