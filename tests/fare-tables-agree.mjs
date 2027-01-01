// 교통 요금표가 두 곳(public/data/city-interact.json taxiRegion, transitRegion: E 키 승차, 택시 / public/lib/kr-life-economy.js REGIONS:
// 휴대폰 택시 호출, 생활비)에서 같은 값인지. 한쪽만 고치면 같은 도시에서 휴대폰과 길 위 요금이 달라진다
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { REGIONS, calcTaxiFare, calcTransitFare } from '../public/lib/kr-life-economy.js';
const J = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url), 'utf8'));
const byLabel = Object.fromEntries(Object.values(REGIONS).map(r => [r.label, r]));
let n = 0;
for (const [k, v] of Object.entries(J.taxiRegion)) if (k !== 'note') {
  const t = byLabel[k]?.transit; assert.ok(t, k);
  assert.deepEqual([t.taxiBase, t.taxiBaseM, t.taxiStepM], [v.base, v.baseM, v.stepM], `${k} 택시`);
  assert.deepEqual(t.night, v.night, `${k} 심야 할증`); n++;
}
for (const [k, v] of Object.entries(J.transitRegion)) if (k !== 'note') {
  const t = byLabel[k]?.transit; assert.ok(t, k);
  if (v.bus != null) assert.equal(t.bus, v.bus, `${k} 버스`);
  if (v.subway != null) assert.equal(t.sub, v.subway, `${k} 지하철`); n++;
}
const S = byLabel['서울'].transit; assert.deepEqual([S.taxiBase, S.taxiBaseM, S.taxiStepM, S.bus, S.sub], [J.fare.taxiBase, J.fare.taxiBaseM, J.fare.taxiStepM, J.fare.bus, J.fare.subway], '서울');
// 심야 할증은 시도 구간으로: 부산 1시 1.3배, 경기 3시 1.3배, 인천 22시 반 1.2배, 낮엔 1
const fare = (r, h) => calcTaxiFare({ distM: 3000, region: r, hour: h });
assert.equal(fare('busan', 1).nightRate, 1.3); assert.equal(fare('gyeonggi', 3).nightRate, 1.3); assert.equal(fare('incheon', 22.5).nightRate, 1.2); assert.equal(fare('busan', 14).nightRate, 1);
assert.equal(fare('seoul', 23.5).nightRate, 1.4, '서울은 예전 방식(23~2시 1.4)');
// 지하철 거리 추가운임은 수도권만 (city-interact.js도 지방 모드에서는 받지 않음)
const sub = (r, km) => calcTransitFare({ mode: 'sub', km, region: r, hour: 12 }).fare;
assert.equal(sub('seoul', 30), J.fare.subway + 400); assert.equal(sub('incheon', 30), 1550 + 400);
assert.equal(sub('busan', 30), 1600, '부산 30 km도 기본'); assert.equal(sub('daejeon', 30), 1550);
// 표에 없는 비수도권 도는 길 위(city-interact.js)에서도 같은 생활 경제 모형 값
const ci = fs.readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8');
assert.match(ci, /J\.taxiRegion\?\.\[sd\] \|\| ecoTaxi\(transitAt\(ECO_BY\[sd\]\)\)/); assert.match(ci, /\?\? transitAt\(ECO_BY\[sd\]\)\?\.\[kind === 'bus' \? 'bus' : 'sub'\]/);
// 바뀌는 요금(transit.next): 충북 택시 2026-12-19부터 4,700원 (그 전 날은 4,000원)
{ const { transitAt } = await import('../public/lib/kr-life-economy.js'), cb = REGIONS.chungbuk.transit;
  assert.equal(transitAt(cb, Date.parse('2026-12-18T12:00:00+09:00')).taxiBase, 4000); assert.equal(transitAt(cb, Date.parse('2026-12-19T00:30:00+09:00')).taxiBase, 4700);
  assert.equal(transitAt(cb, Date.parse('2027-01-05T12:00:00+09:00')).taxiStepM, 125); assert.equal(transitAt(REGIONS.busan.transit), REGIONS.busan.transit); }
console.log('fare-tables-agree OK', n);
