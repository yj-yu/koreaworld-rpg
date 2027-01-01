// 지방 도시 택시 요금표(city-interact.json taxiRegion)와 요금 계산이 시도 값을 쓰는지 확인
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const J = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
const A = JSON.parse(readFileSync(new URL('../public/data/korea-atlas.json', import.meta.url)));
const src = readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8');
const R = J.taxiRegion, sidos = new Set(A.regions.map(r => r[0]));
// 1. 표의 키는 지도(detectRegion)가 돌려주는 시도 이름이고, 값 모양이 맞다
for (const [k, v] of Object.entries(R)) {
  if (k === 'note') continue;
  assert.ok(sidos.has(k), `시도 이름 ${k}`);
  assert.ok(v.base >= 3000 && v.base <= 6000 && v.baseM >= 1000 && v.baseM <= 2500 && v.stepM >= 100 && v.stepM <= 160, `${k} 값 범위`);
  assert.ok(Array.isArray(v.night) && v.night.every(([a, b, m]) => a < b && b <= 24 && m > 1 && m <= 1.5), `${k} 할증`);
}
// 2. 고시 값 몇 개 (2026-11 시도 고시 비교표)
assert.equal(R['부산'].base, 4800); assert.equal(R['부산'].baseM, 2000);
assert.equal(R['대구'].base, 4500); assert.equal(R['제주'].base, 4300);
assert.equal(R['서울'], undefined, '서울은 J.fare');
// 3. 계산식이 시도 표를 쓴다
assert.match(src, /const p = st\.pos, F = taxiFare\(p\)/);
assert.match(src, /F\.base \+ Math\.max\(0, Math\.ceil\(\(m - F\.baseM\) \/ F\.stepM\)\)/);
assert.match(src, /J\.taxiRegion\?\.\[sd\]/);
// 4. 같은 5 km라도 부산이 서울보다 싸다(기본거리 길다)
const fare = (F, m) => Math.round((F.base + Math.max(0, Math.ceil((m - F.baseM) / F.stepM)) * J.fare.taxiStep) / 100) * 100;
const S = { base: J.fare.taxiBase, baseM: J.fare.taxiBaseM, stepM: J.fare.taxiStepM };
assert.ok(fare(R['부산'], 5000) < fare(S, 5000), `부산 ${fare(R['부산'], 5000)} 서울 ${fare(S, 5000)}`);
console.log('taxi-region-fares OK', fare(S, 5000), fare(R['부산'], 5000), fare(R['대구'], 5000));
// 5. 플레이어가 택시를 몰 때 받는 요금(public/quests/shift.js)도 손님이 탄 시도의 요금표와 심야 할증을 쓴다
const { taxiFare, taxiMeter, taxiRegion } = await import('../public/quests/shift.js');
const { REGIONS, calcTaxiFare } = await import('../public/lib/kr-life-economy.js');
const at = (sido, h, far = null) => ({ manifest: { origin: { lat: (far || [35.16])[0], lon: far?.[1] ?? 129.06, kx: 88000, kz: 111000 } }, areaAt: () => sido && { sido }, clockH: () => h });
assert.equal(taxiMeter(at('서울', 12), 0, 0, 1000), 4800); assert.equal(taxiMeter(at('서울', 23.5), 0, 0, 1000), 6700, '서울 23~02시 40 %');
assert.equal(taxiMeter(at('서울', 22.5), 0, 0, 1000), 5800, '서울 22~23시 20 %'); assert.equal(taxiMeter(at('서울', 4), 0, 0, 1000), 4800, '04시부터 할증 없음');
assert.equal(taxiMeter(at('부산', 12), 0, 0, 2000), 5300); assert.equal(taxiMeter(at('부산', 1), 0, 0, 1000), 6200, '부산 0~2시 30 %');
for (const [sd, F] of Object.entries(R)) if (sd !== 'note') for (const [h, k] of [[12, 1], ...F.night.map(([a, b, m]) => [(a + b) / 2, m])])
  assert.equal(taxiMeter(at(sd, h), 0, 0, 2000), Math.round((F.base + Math.max(0, Math.ceil((2600 - F.baseM) / F.stepM)) * 100) * k / 100) * 100, `${sd} ${h}시: 손님으로 탈 때와 같은 요금표`);
for (const sd of sidos) assert.equal(taxiRegion(at(sd, 12), 0, 0).label, sd, '지도의 시도마다 요금표가 있다');
// 서울 경계 밖이면 위경도 상자가 서울이라 해도 그 도의 표. 동 자료 전에는 지도의 시군구, 아무것도 없으면 위경도, 게임이 없으면 서울
const early = { ...at(null, 12, [37.43, 126.99]), streamer: { korea: { detectRegion: () => ({ sido: '경기' }) } } };
assert.equal(taxiRegion(early, 0, 0).id, 'gyeonggi'); assert.equal(taxiRegion(at(null, 12), 0, 0).id, 'busan'); assert.equal(taxiRegion(null, 0, 0).id, 'seoul');
assert.equal(taxiFare(1500, REGIONS.jeju, 23.5), calcTaxiFare({ distM: 1500, region: 'jeju', hour: 23.5 }).fare);
// 길거리 손님과 퀘스트 택시가 모두 이 셈을 쓰고, 서울 요금을 따로 적어 두지 않는다
const read = f => readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8');
assert.match(read('carjack/carjack.js'), /meter = m\.taxiMeter[^]*taxi\.fare = meter\(/); assert.match(read('quests/quests.js'), /fare: taxiMeter\(/);
for (const f of ['carjack/carjack.js', 'quests/quests.js', 'quests/shift.js']) assert.doesNotMatch(read(f), /4800 \+/, f);
console.log('taxi driver fares OK');
