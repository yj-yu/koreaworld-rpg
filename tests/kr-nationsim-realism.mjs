// 전국 한국 인구, NationSim 타일 피드, 만약에(What-If) 17개 시도 모형 현실성 및 경계값 단위 검증
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readFileSync } from 'node:fs';
import { decodeCapacity } from '../public/npc/citizen-sim.js';
import { buildWorld, simulate, detectProvince, simulateRegion, KINDS, FICTION, timeline, stories } from '../public/whatif/whatif-model.js';
import { detectProvinceIndex, summarizeKoreaYear } from '../public/population/population.js';
import { decodeTile, unpackHour, positionAt, underAt, gameMsFromUtc, gameClock } from '../public/nationsim/nationsim-feed.js';

const root = new URL('../', import.meta.url);
const J = p => JSON.parse(readFileSync(new URL(p, root), 'utf8'));
const koreaDemo = J('public/data/korea-demography.json');
const nationalEcon = J('public/data/economy/national.json');

// 1) 전국 17개 시도 만약에(What-If) 모형: 지명, 좌표, 17개 시도 전체, 현실 보정, 경계값 안전성
assert.equal(koreaDemo.provinces.length, 17);
assert.equal(detectProvince(koreaDemo, '부산 해운대구'), 1);
assert.equal(detectProvince(koreaDemo, '강릉시'), koreaDemo.provinces.indexOf('강원'));
assert.equal(detectProvince(koreaDemo, '전주시'), koreaDemo.provinces.indexOf('전북'));
assert.equal(detectProvince(koreaDemo, '서귀포시'), koreaDemo.provinces.indexOf('제주'));
assert.equal(detectProvince(koreaDemo, { lat: 35.158, lon: 129.16 }), koreaDemo.provinces.indexOf('부산'));
assert.equal(detectProvince(koreaDemo, { lat: 33.499, lon: 126.531 }), koreaDemo.provinces.indexOf('제주'));
assert.equal(detectProvince(koreaDemo, { lat: 0, lon: 0 }), -1, '한국 밖 좌표는 거절');

for (const prov of koreaDemo.provinces) {
  for (const K of KINDS) {
    const R = simulateRegion({ koreaDemo, nationalEcon }, prov, K.id, 10);
    assert.ok(R.ok, `${prov} ${K.id} ok`);
    assert.equal(R.scope, 'region');
    assert.equal(R.fiction, FICTION);
    assert.equal(R.years.length, 11);
    assert.deepEqual(R.alt[0], { ...R.base[0], work: 0 }, `${prov} ${K.id} year 0 identical`);
    for (const row of [...R.base, ...R.alt]) {
      for (const [k, v] of Object.entries(row)) {
        assert.ok(Number.isFinite(v) && v >= 0, `${prov} ${K.id} ${k}=${v} must be finite >= 0`);
      }
    }
    const tl = timeline(R), st = stories(R, null, 5);
    assert.ok(tl.length >= 1 && tl[0][1].includes('가상'));
    assert.equal(st.length, 4);
  }
}

// 현실 보정: 서울 원룸 월세 > 부산 > 경북, 지방(경북)의 소아과 미충족 비율이 수도권(서울)보다 높다
const rSeoul = simulateRegion({ koreaDemo, nationalEcon }, '서울', 'clinic', 5);
const rBusan = simulateRegion({ koreaDemo, nationalEcon }, '부산', 'clinic', 5);
const rGb = simulateRegion({ koreaDemo, nationalEcon }, '경북', 'clinic', 5);
assert.ok(rSeoul.base[0].rent > rBusan.base[0].rent && rBusan.base[0].rent > rGb.base[0].rent, '지역 월세 계층: 서울 > 부산 > 경북');
assert.ok(rGb.base[0].kidsUnc / Math.max(1, rGb.base[0].kids04) > rSeoul.base[0].kidsUnc / Math.max(1, rSeoul.base[0].kids04), '지방 소아과 접근성 격차 반영');

// 결정성 및 극단 파라미터 클램핑 (NaN, 음수, 999년)
assert.deepEqual(simulateRegion({ koreaDemo, nationalEcon }, '제주', 'daycare', 8), simulateRegion({ koreaDemo, nationalEcon }, '제주', 'daycare', 8));
const rNeg = simulateRegion({ koreaDemo, nationalEcon }, '부산', 'park', -5);
assert.ok(rNeg.ok && rNeg.years.length === 1);
const rHuge = simulateRegion({ koreaDemo, nationalEcon }, '부산', 'park', 999);
assert.ok(rHuge.ok && rHuge.years.length === koreaDemo.scenarios.baseline.years.length);
const rNaN = simulateRegion({ koreaDemo, nationalEcon }, '부산', 'park', NaN);
assert.ok(rNaN.ok && rNaN.years.length === 11);
assert.equal(simulateRegion({ koreaDemo, nationalEcon }, { lat: 0, lon: 0 }, 'park', 5).ok, false);
assert.equal(simulateRegion({ koreaDemo, nationalEcon }, '부산', 'unknown', 5).ok, false);

// 서울 simulate() 경계값 클램핑 확인
const capB = readFileSync(new URL('public/data/citizens/capacity.bin', root));
const W = buildWorld({
  social: J('public/data/social/seoul-social.json'),
  demo: J('public/data/demography.json'),
  econ: J('public/data/economy/base.json'),
  cap: decodeCapacity(capB.buffer.slice(capB.byteOffset, capB.byteOffset + capB.byteLength)),
  stations: J('public/data/subway-stations.json').stations,
});
const [sx, sz] = W.toXZ(37.4842, 126.9297);
const sNeg = simulate(W, 'park', sx, sz, -3);
const sHuge = simulate(W, 'park', sx, sz, 200);
assert.ok(sNeg.ok && sNeg.years.length === 1);
assert.ok(sHuge.ok && sHuge.years.length <= W.years.length);
for (const row of [...sHuge.base, ...sHuge.alt]) for (const [, v] of Object.entries(row)) assert.ok(Number.isFinite(v) && v >= 0);

// 2) 전국 인구 대시보드: 시군구 -> 시도 판별, 좌표 폴백, 수도권/비수도권 비중 요약
assert.equal(detectProvinceIndex('강릉시 경포동', null, koreaDemo.provinces, koreaDemo.centroids), koreaDemo.provinces.indexOf('강원'));
assert.equal(detectProvinceIndex('전주시 완산구', null, koreaDemo.provinces, koreaDemo.centroids), koreaDemo.provinces.indexOf('전북'));
assert.equal(detectProvinceIndex('서귀포시 중문동', null, koreaDemo.provinces, koreaDemo.centroids), koreaDemo.provinces.indexOf('제주'));
assert.equal(detectProvinceIndex('', [35.158, 129.16], koreaDemo.provinces, koreaDemo.centroids), koreaDemo.provinces.indexOf('부산'));
assert.equal(detectProvinceIndex('', [33.499, 126.531], koreaDemo.provinces, koreaDemo.centroids), koreaDemo.provinces.indexOf('제주'));
assert.equal(detectProvinceIndex('', [0, 0], koreaDemo.provinces, koreaDemo.centroids), -1);

const sum0 = summarizeKoreaYear(koreaDemo, 'official', 0);
const sumEnd = summarizeKoreaYear(koreaDemo, 'official', 999);
assert.ok(sum0 && sumEnd);
assert.ok(sum0.capitalShare > 0.45 && sum0.capitalShare < 0.65, '한국 수도권 인구 비중 약 50%');
assert.ok(Math.abs(sum0.capitalShare + sum0.nonCapitalShare - 1) < 1e-9);
assert.ok(sumEnd.share65 > sum0.share65, '시간이 지날수록 전국 고령화율 상승');
assert.ok(sumEnd.oldest.share65 > sumEnd.youngest.share65);

// 3) NationSim 타일 피드: 잘린 버퍼 거절, 경로 끝 보간 NaN 방지, 시계 경계값 안전성
assert.throws(() => decodeTile(new ArrayBuffer(10)), /truncated NSIM tile/);
assert.throws(() => unpackHour(new ArrayBuffer(8)), /truncated NSPK hour pack/);
const badPathRec = { fx: 10, fz: 20, tx: 100, tz: 200, t0: 0, t1: 1000, path: [10, 20, 0, 50, 80, 0.9], ug: [1, 0] };
const [px1, pz1] = positionAt(badPathRec, 1000);
assert.ok(Number.isFinite(px1) && Number.isFinite(pz1), '끝 분율이 1 미만인 경로에서도 NaN 없이 보간');
const [pxN, pzN] = positionAt({ fx: 10, fz: 20, tx: 100, tz: 200, t0: 0, t1: 1000, path: [10, 20, 0] }, NaN);
assert.ok(Number.isFinite(pxN) && Number.isFinite(pzN), '짧은 경로나 NaN 시각에도 NaN 방지');
assert.equal(underAt(badPathRec, 500), true);
assert.equal(underAt(badPathRec, 1000), false);
assert.ok(Number.isFinite(gameMsFromUtc(1000, { realMsPerGameSecond: 0 })), '0 이하 스텝에서도 유한값');
const clk = gameClock(-10000, { originUtcMs: 0, realMsPerGameSecond: 25 });
assert.ok(Number.isFinite(clk.hour) && clk.hour >= 0 && clk.hour < 24 && clk.weekday >= 0 && clk.weekday < 7);

// 4) 금지 문장부호(U+2014, U+2013, U+00B7) 검사
for (const f of [
  'public/nationsim/nationsim-feed.js',
  'public/population/population.js',
  'public/whatif/whatif-model.js',
  'public/whatif/whatif.js',
  'tests/kr-nationsim-realism.mjs',
]) {
  const s = fs.readFileSync(f, 'utf8');
  assert.ok(!/[\u2014\u2013\u00B7]/.test(s), `${f} must not contain banned punctuation`);
}

console.log('[PASS] kr-nationsim-realism: 17 provinces x 5 facilities, demography summary, nationsim bounds');
