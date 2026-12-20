#!/usr/bin/env node
// 오프라인 시민 시뮬레이션(곡선 굽기 도구): 결정성, 메모리(시민당 바이트), 생성/질의 비용, 일과 불변식, 시간대별 타당성
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeCapacity, createPopulation, daySchedule, stateAt, queryLocal, cityStats, ACT, ROLE, NO_CHUNK } from '../scripts/lib/citizen-sim.mjs';
import { createCitizenDensity, crowdMix } from '../public/npc/citizen-density.js';

const raw = fs.readFileSync('public/data/citizens/capacity.bin');
const cap = decodeCapacity(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
assert.equal(cap.n, 2624, 'capacity chunk count matches chunk grid');
assert.ok(cap.estimated, 'capacity is flagged estimated');
const resTotal = cap.res.reduce((s, v) => s + v, 0);
assert.ok(resTotal > 8e6 && resTotal < 1.1e7, `calibrated residents ${resTotal}`);

// 페르소나 압축 목록(자치구, 역할), 실제 페르소나 125명에서 만든 것과 같은 모양
const districts = [{ name: '강남구', x: 12000, z: 5500 }, { name: '종로구', x: -100, z: -1000 }];
const personas = [{ district: '강남구', role: ROLE.WORKER }, { district: '종로구', role: ROLE.RETIREE }];

const N = 200000;
let t0 = performance.now();
const P = createPopulation(cap, { count: N, seed: 2026, personas, districts });
const genMs = performance.now() - t0;
assert.equal(P.bytesPerAgent, 10, 'state is 10 bytes per citizen');
assert.ok(genMs < 30000, `generation ${genMs.toFixed(0)} ms`);

// 결정성
const Q = createPopulation(cap, { count: 5000, seed: 2026, personas, districts });
for (let i = 0; i < 5000; i++) assert.ok(P.home[i] === Q.home[i] && P.work[i] === Q.work[i] && P.role[i] === Q.role[i] && P.seeds[i] === Q.seeds[i], 'deterministic population');
assert.ok([...P.persona.subarray(0, 50000)].some(v => v === 0) && [...P.persona.subarray(0, 50000)].some(v => v === 1), 'personas assigned by district+role');

// 역할 구성, 통근
const roles = new Array(7).fill(0); for (let i = 0; i < N; i++) roles[P.role[i]]++;
assert.ok(Math.abs(roles[ROLE.WORKER] / N - 0.47) < 0.01, 'worker share');
let commuteKm = 0, nc = 0;
for (let i = 0; i < N; i++) if (P.role[i] === ROLE.WORKER && P.work[i] !== NO_CHUNK) { commuteKm += Math.hypot(cap.tx[P.home[i]] - cap.tx[P.work[i]], cap.tz[P.home[i]] - cap.tz[P.work[i]]) * 0.5; nc++; }
const meanCommute = commuteKm / nc;
assert.ok(meanCommute > 2 && meanCommute < 15, `mean straight-line commute ${meanCommute.toFixed(1)} km`);

// 일과 불변식
const seg = new Float32Array(5 * 14);
for (let i = 0; i < N; i += 97) for (const [day, we] of [[100, false], [101, true]]) {
  const n = daySchedule(P, i, day, we, seg);
  assert.ok(n >= 1, 'has segments');
  assert.equal(seg[0], 0, 'starts at 0h');
  assert.equal(seg[(n - 1) * 5 + 1], 24, 'ends at 24h');
  for (let k = 0; k < n; k++) {
    const o = k * 5;
    assert.ok(seg[o + 1] > seg[o], 'positive duration');
    if (k) assert.equal(seg[o], seg[o - 4], 'contiguous');
    if (seg[o + 2] === ACT.TRANSIT) assert.notEqual(seg[o + 3], seg[o + 4], 'transit moves between chunks');
  }
}

// 시간대 타당성(평일)
const S = h => cityStats(P, 100, false, h, 8192), tot = s => s.byAct.reduce((a, b) => a + b, 0);
const s3 = S(3), s8 = S(8.1), s10 = S(10.5), s12 = S(12.4), s19 = S(19.5);
assert.ok(s3.byAct[ACT.HOME] / tot(s3) > 0.9, '03:00 mostly home');
assert.ok((s10.byAct[ACT.WORK] + s10.byAct[ACT.SCHOOL]) / tot(s10) > 0.45, '10:30 most at work/school');
assert.ok(s8.byAct[ACT.TRANSIT] > 10 * Math.max(1, s3.byAct[ACT.TRANSIT]), 'morning rush');
assert.ok(s12.byAct[ACT.OUT] > 5 * Math.max(1, s3.byAct[ACT.OUT]), 'lunch outings');
const we = cityStats(P, 101, true, 14, 8192);
// 주말 근무 비율은 생활인구 주말 곡선에 맞춘 값(직장인 약 25%, 자영업 약 66%, fit-weekend.mjs)
assert.ok(we.byAct[ACT.WORK] < s10.byAct[ACT.WORK] * 0.4, 'weekend: fewer at work');

// 지역 질의: 일자리 최대 청크 주변 3×3, 평가 대상이 도시 전체가 아니라 주변 구역 규모인지, 비용
let best = 0; for (let i = 1; i < cap.n; i++) if (cap.jobs[i] > cap.jobs[best]) best = i;
const near = []; for (let i = 0; i < cap.n; i++) if (Math.abs(cap.tx[i] - cap.tx[best]) <= 1 && Math.abs(cap.tz[i] - cap.tz[best]) <= 1) near.push(i);
queryLocal(P, near, 100, false, 12.4); // warm
// Best of 5 (already warmed above): other tests running in parallel only add time, so the fastest run is the real cost.
let q12, qMs = Infinity;
for (let r = 0; r < 5; r++) { t0 = performance.now(); q12 = queryLocal(P, near, 100, false, 12.4); qMs = Math.min(qMs, performance.now() - t0); }
const q3 = queryLocal(P, near, 100, false, 3);
const out = q => [...q.outdoor.values()].reduce((a, b) => a + b, 0);
assert.ok(q12.evaluated < N * 0.25, `query evaluated ${q12.evaluated} of ${N}`);
assert.ok(qMs < 500, `local query ${qMs.toFixed(1)} ms`);
assert.ok(out(q12) > 3 * Math.max(1, out(q3)), `downtown lunch ${out(q12)} vs 3am ${out(q3)}`);
assert.ok(q12.sample.every(s => near.includes(s.chunk)), 'samples are inside the query area');

// 상태 일관성: 질의 표본의 상태 재계산이 같은 청크
const st = [0, 0, 0, 0];
for (const s of q12.sample.slice(0, 50)) assert.equal(stateAt(P, s.i, 100, false, 12.4, seg, st)[0], s.act, 'stable state');

// ── 런타임 밀도(번들에 들어가는 쪽): 굽힌 곡선 × 수용력 ──
const curves = JSON.parse(fs.readFileSync('public/data/citizens/curves.json', 'utf8'));
assert.ok(curves.estimated && curves.weekday.length === 48 && curves.weekend.length === 48, 'curves shape');
const dens = createCitizenDensity(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), curves);
const bx = cap.tx[best], bz = cap.tz[best];
const lunch = dens.outdoorAt(bx, bz, 12.4, false), night = dens.outdoorAt(bx, bz, 3, false);
assert.ok(lunch > 20 * Math.max(1, night), `downtown density lunch ${lunch.toFixed(0)} vs 3am ${night.toFixed(0)}`);
assert.equal(dens.outdoorAt(9999, 9999, 12, false), 0, 'unknown chunk → 0');
let maxJump = 0;
for (let m = 0; m < 24 * 60; m++) maxJump = Math.max(maxJump, Math.abs(dens.outdoorAt(bx, bz, (m + 1) / 60, false) - dens.outdoorAt(bx, bz, m / 60, false)));
assert.ok(maxJump < lunch * 0.08, `no half-hour pops: max per-minute change ${maxJump.toFixed(1)} vs lunch ${lunch.toFixed(0)}`);
for (const p of [0, 50, 1500, 1e6]) { const m = crowdMix(p); assert.ok(m >= 0.35 && m <= 1.65, 'crowd mix bounds'); }
assert.ok(crowdMix(1e6) > crowdMix(500) && crowdMix(500) > crowdMix(0), 'crowd mix monotonic');
t0 = performance.now(); let acc = 0;
for (let k = 0; k < 100000; k++) acc += dens.outdoorAt(cap.tx[k % cap.n], cap.tz[k % cap.n], (k % 96) / 4, (k & 1) === 1);
const dMs = performance.now() - t0;
assert.ok(dMs < 150 && acc > 0, `100k density lookups ${dMs.toFixed(1)} ms`);

// 묶음 비율(사무, 청년, 현장, 아동, 노년)
assert.deepEqual(curves.groups.names, ['office', 'youth', 'worker', 'child', 'senior'], 'group order matches arGrp');
const gm8 = dens.groupMixAt(bx, bz, 8, false), gm65 = dens.groupMixAt(bx, bz, 6.5, false);
assert.ok(gm8 && Math.abs(gm8.reduce((a, b) => a + b, 0) - 1) < 1e-9, 'group shares sum to 1');
assert.equal(gm8.indexOf(Math.max(...gm8)), 0, `08:00 job hub led by office workers: ${gm8.map(v => v.toFixed(2))}`);
// 06:30: 일자리 중심에는 이미 이른 출근자가 있다(출근 시각 폭을 실제에 가깝게 넓힌 뒤, findings/2026-12-19-commute-spread.md).
// 이른 산책이 노년 위주라는 것은 주거지에서 확인한다(거주가 가장 많고 일자리가 그 5분의 1 아래인 청크).
let home = -1; for (let i = 0; i < cap.n; i++) if (cap.jobs[i] < cap.res[i] / 5 && (home < 0 || cap.res[i] > cap.res[home])) home = i;
const hm65 = dens.groupMixAt(cap.tx[home], cap.tz[home], 6.5, false);
assert.ok(hm65[4] > hm65[0], `06:30 early walkers in a housing area skew senior: ${hm65.map(v => v.toFixed(2))}`);
assert.ok(gm65[4] > .15, `06:30 job hub still has seniors out: ${gm65.map(v => v.toFixed(2))}`);
assert.equal(dens.groupMixAt(9999, 9999, 8, false), null, 'unknown chunk → null');

// 보행 흐름: 업무 비중 경사가 뚜렷한 주거 청크에서 아침은 업무지구 쪽(+), 저녁은 주거지 쪽(-)
assert.equal(dens.flowAt(9999, 9999, 8.5, false), null, 'unknown chunk → null flow');
let fc = -1, fg = 0;
for (let i = 0; i < cap.n; i++) { const f = dens.flowAt(cap.tx[i], cap.tz[i], 8.5, false); if (f && cap.res[i] > cap.jobs[i] && Math.abs(f[2]) > fg) { fg = Math.abs(f[2]); fc = i; } }
assert.ok(fc >= 0, 'some residential chunk has a commute flow at 08:30');
const fm = dens.flowAt(cap.tx[fc], cap.tz[fc], 8.5, false), fe = dens.flowAt(cap.tx[fc], cap.tz[fc], 19, false), fw = dens.flowAt(cap.tx[fc], cap.tz[fc], 8.5, true);
assert.ok(Math.abs(Math.hypot(fm[0], fm[1]) - 1) < 1e-9, 'flow direction is a unit vector');
assert.ok(fm[2] > 0.3, `weekday 08:30 heads toward jobs: bias ${fm[2].toFixed(2)}`);
assert.ok(fe && fe[2] < 0, `weekday 19:00 heads home: bias ${fe && fe[2].toFixed(2)}`);
assert.ok(!fw || Math.abs(fw[2]) < fm[2], 'weekend morning commute flow is weaker than weekday');
// 방향 표본: 경사와 같은 방향 보행로 조각에서 + 방향을 고를 확률(sampleChain과 같은 식)
let plus = 0; const SN = 2000;
for (let k = 0; k < SN; k++) plus += ((((k * 2654435761) >>> 4) % 1e3) / 1e3 < 0.5 + 0.5 * Math.max(-0.9, Math.min(0.9, fm[2]))) ? 1 : 0;
assert.ok(plus / SN > 0.6, `aligned sidewalk: ${(plus / SN * 100).toFixed(0)}% walk toward jobs at 08:30`);

console.log(`[PASS] citizen density: downtown lunch ${lunch.toFixed(0)} outdoor (est) vs 3am ${night.toFixed(0)}, mix ${crowdMix(lunch).toFixed(2)}/${crowdMix(night).toFixed(2)}, 100k lookups ${dMs.toFixed(1)} ms`);
console.log(`[PASS] citizens:${N} agents × ${P.bytesPerAgent} B, gen ${genMs.toFixed(0)} ms, commute ${meanCommute.toFixed(1)} km, ` +
  `weekday home@3h ${(s3.byAct[0] / tot(s3) * 100).toFixed(0)}%, transit@8h ${s8.byAct[2]}, out@12h ${s12.byAct[3]} people(est), ` +
  `downtown 3×3 lunch outdoor ${out(q12)} agents (3am ${out(q3)}), query ${qMs.toFixed(1)} ms / ${q12.evaluated} evaluated`);
