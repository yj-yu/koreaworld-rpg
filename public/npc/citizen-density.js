// 시민 생활 밀도(런타임, 비용 ≈ 0): 청크 야외 추정 인원 = Σ_k w_k(시각, 평일/주말) × 수용력_k(청크)
// 데이터: public/data/citizens/capacity.bin(건물 기반 수용력 추정), curves.json(오프라인 20만 명 일과 시뮬레이션으로 구운 곡선)
// 시민 개체를 만들지 않는다. NPC 매니저가 주변 청크(수십 개) 재계산 때만 호출 → 프레임 비용 없음. 모두 추정치.
import { isRestDay } from '../lib/kr-holidays.js';
const F = ['res', 'jobs', 'stu', 'retail', 'leisure'];

// The simulated day leaves nobody outdoors by shops and offices between lunch and the way home (weekdays 13:30 to 15:30: a hundredth of the
// lunch hour), because its office staff sit inside and its shoppers come after work. Seoul's count of passers-by (OA-21704, 2009 to 2015)
// found no such lull. So from 9 to 18 h a weekday never falls below the counted hours: nine shopping districts for shops, Teheran-ro and
// Yeouido for jobs, 1 = the mean from 7 to 21 h. The same is taken for the other cities, where nobody counted (estimated).
const COUNTED = [null, [.82, .64, 1.04, 2.05, 1.36, .77, .79, .80, .91], null, [.58, .54, .72, 1.09, 1.10, .99, 1.02, 1.08, 1.21], null]; // by the hour from 9 h, columns as F

export function createCitizenDensity(capBuf, curves) {
  const dv = new DataView(capBuf), n = dv.getUint32(8, true), cap = new Map();
  if (dv.getUint32(0, true) !== 0x50414353) throw new Error('capacity.bin: bad magic');
  for (let i = 0; i < n; i++) {
    const o = 24 + i * 20;
    cap.set(dv.getInt16(o, true) + ',' + dv.getInt16(o + 2, true), [dv.getUint32(o + 4, true), dv.getUint32(o + 8, true), dv.getUint32(o + 12, true), dv.getUint16(o + 16, true), dv.getUint16(o + 18, true)]);
  }
  if (curves?.version !== 1 || curves.features?.join() !== F.join()) throw new Error('curves.json: unsupported');
  const B = curves.weekday.length, bh = curves.bucketHours || 0.5, WD = curves.weekday.map(r => [...r]), GW = curves.groups?.weekday.map(G => G.map(r => [...r]));
  const day = [], MEAN = F.map((_, k) => { let s = 0, n = 0; for (let b = 0; b < B; b++) { const h = (b + .5) * bh; if (h > 7 && h < 21) { s += WD[b][k]; n++; day[b] = 1; } } return s / n; });
  COUNTED.forEach((T, k) => {
    if (!T) return;
    // those who are added are of the ages this kind of place has over the day
    const g = GW?.map(G => G.reduce((a, r, b) => a + (day[b] ? r[k] : 0), 0)), all = g?.reduce((a, v) => a + v, 0);
    for (let b = 0; b < B; b++) {
      const h = (b + .5) * bh; if (h < 9 || h > 18) continue;
      const x = Math.max(0, Math.min(T.length - 1, h - 9.5)), i = Math.min(T.length - 2, Math.floor(x)), more = MEAN[k] * (T[i] + (T[i + 1] - T[i]) * (x - i)) - WD[b][k];
      if (more > 0) { WD[b][k] += more; if (all > 0) GW.forEach((G, q) => { G[b][k] += more * g[q] / all; }); }
    }
  });
  /** People outdoors in a tile in a mean hour of a weekday from 7 to 21 h, by the simulated day alone. */
  const weekdayMean = (tx, tz) => (cap.get(tx + ',' + tz) || []).reduce((a, v, k) => a + v * MEAN[k], 0);
  /** 시각 hour(0~24)의 청크 야외 추정 인원. 버킷 사이는 선형 보간(경계에서 튀지 않게). */
  function outdoorAt(tx, tz, hour, weekend) {
    const c = cap.get(tx + ',' + tz); if (!c) return 0;
    const W = weekend ? curves.weekend : WD, x = ((hour / bh - 0.5) % B + B) % B, b0 = Math.floor(x), b1 = (b0 + 1) % B, f = x - b0;
    let s = 0; for (let k = 0; k < 5; k++) s += c[k] * (W[b0][k] * (1 - f) + W[b1][k] * f);
    return s;
  }
  // 화면 아키타입 묶음(사무, 청년, 현장, 아동, 노년) 비율. 곡선이 없으면 null
  const GR = curves.groups;
  function groupMixAt(tx, tz, hour, weekend) {
    const c = cap.get(tx + ',' + tz); if (!c || !GR) return null;
    const G = weekend ? GR.weekend : GW, x = ((hour / bh - 0.5) % B + B) % B, b0 = Math.floor(x), b1 = (b0 + 1) % B, f = x - b0, m = [0, 0, 0, 0, 0];
    let t = 0;
    for (let g = 0; g < 5; g++) { let s = 0; for (let k = 0; k < 5; k++) s += c[k] * (G[g][b0][k] * (1 - f) + G[g][b1][k] * f); t += m[g] = s; }
    if (!(t > 0)) return null;
    for (let g = 0; g < 5; g++) m[g] /= t;
    return m;
  }
  // 보행 흐름: 업무 비중(jobs/(jobs+res)) 경사 방향(인접 8청크) × 시간대 통근 편향(지상 이동 비율 × 직장행-귀가행).
  // 반환 [ux, uz, bias]: 단위 방향과 편향(+면 업무지구 쪽, -면 주거지 쪽). 경사,편향이 약하면 null(무작위 그대로)
  const FL = curves.flow, js = c => (c ? c[1] / (c[0] + c[1] + 1) : 0);
  function flowAt(tx, tz, hour, weekend) {
    const F = FL && (weekend ? FL.weekend : FL.weekday); if (!F) return null;
    const x = ((hour / bh - 0.5) % B + B) % B, b0 = Math.floor(x), b1 = (b0 + 1) % B, f = x - b0;
    const bias = (F.transit[b0] * (1 - f) + F.transit[b1] * f) * (F.toWork[b0] * (1 - f) + F.toWork[b1] * f);
    const s0 = js(cap.get(tx + ',' + tz)); let gx = 0, gz = 0;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if (dx || dz) { const d = js(cap.get((tx + dx) + ',' + (tz + dz))) - s0, l = Math.hypot(dx, dz); gx += d * dx / l; gz += d * dz / l; }
    const g = Math.hypot(gx, gz);
    return g < 0.02 || Math.abs(bias) < 0.05 ? null : [gx / g, gz / g, bias * Math.min(1, g * 4)];
  }
  // [BLDG-B] regional chunks (public/korea/cp_*.bin, same 5 columns and rules as capacity.bin): [[tx, tz, [res, jobs, stu, retail, leisure]], ...]
  function addCells(list) { let n = 0; for (const [tx, tz, c] of list) { const k = tx + ',' + tz; if (!cap.has(k)) { cap.set(k, c); n++; } } return n; }
  return { outdoorAt, weekdayMean, groupMixAt, flowAt, addCells, estimated: true };
}

/** 군중 배율: 0.35(한산) ~ 1.65(포화). 기존 시간대, 보행로 휴리스틱에 곱한다. p0 = 포화 기준 야외 인원 */
export const crowdMix = (people, p0 = 1500) => 0.35 + 1.3 * (1 - Math.exp(-Math.max(0, people) / p0));

/** 기온에 따른 바깥 인구 배율 (추정, 단순화): 10~26도는 1. 추우면 5도 아래부터 줄어 -10도에서 0.7, 더우면 28도 위부터 줄어
 * 35도에서 0.7 (최저 0.6). 더위는 한낮(11~17시)에 다 받고 아침, 저녁에는 절반만 (해가 진 뒤 한강, 공원으로 나오는 여름밤).
 * 근거: 폭염, 한파 때 서울 생활인구와 보행량이 줄어든다는 분석들의 경향만 따르고 숫자는 모형 추정이다. 기온은 weather.feelsC
 * (실황 체감온도, 바람 불면 더 춥고 습하면 더 덥다. 없으면 liveData.tempC, 월 평년값). */
export function tempCrowd(t, h = 12.5) {
  if (!Number.isFinite(t)) return 1;
  const cold = t < 5 ? Math.min(.4, (5 - t) * .02) : 0, hot = t > 28 ? Math.min(.4, (t - 28) * (.3 / 7)) * (h >= 11 && h < 17 ? 1 : .5) : 0;
  return +(1 - cold - hot).toFixed(3);
}

/** 쉬는 날(KST 토, 일, 공휴일과 대체공휴일, lib/kr-holidays.js)은 주말 곡선. 게임 시각(시)은 환경 TOD를 그대로 쓴다. */
// Reuse the calendar lookup across crowd, station and traffic updates. A time
// jump (including rewinding through midnight) still uses the right Korean day.
let lastDay, wasRest;
export function isWeekend(d = Date.now()) {
  const w = globalThis.__game?.weekday; if (Number.isInteger(w)) return w % 6 === 0; // a check pinned the day
  const t = +d, day = Math.floor((t + 9 * 36e5) / 864e5);
  if (lastDay !== day) { wasRest = isRestDay(t); lastDay = day; }
  return wasRest;
}
