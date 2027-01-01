// 평년 초미세먼지(public/app-ext/weather.js climPm): 실황이 없을 때 달별 전국 평균(2024 연평균 15.6, 계절관리제 12~3월 21에 맞춘 추정),
// 날마다 흔들림(전국 같은 날)으로 한 해 나쁨(36 이상) 날이 전국 약 10일 언저리, 남쪽이 낮고, 비가 씻어 냄, 황사 날 PM10 높음.
// 평년 날씨(climOn)면 자전거(ridePm), 시민 마음(psyche dust), 바깥 모임(airGrade)이 이 값을 본다.
// Run: node tests/clim-pm.mjs
import assert from 'node:assert/strict';
import { climPm, climDust, climPmBad, climateMode, RAIN_DAYS, PM_MONTH } from '../public/app-ext/weather.js';
import { ridePm } from '../public/traffic-ext/cyclists.js';
import { airGrade } from '../public/npc/npc-places.js';

const yr = (la, f) => { let n = 0, s = 0, bad = 0, win = 0, sum = 0; for (let y = 2026; y < 2036; y++) for (let d = 0; d < 365; d++) { const t = Date.UTC(y, 0, 1, 3) + d * 864e5, p = climPm(t, la).pm25, m = new Date(t).getUTCMonth(); n++; s += p; if (p >= 36) bad++; if (m >= 5 && m <= 8) { sum += p; win++; } } return { mean: s / n, bad: bad / 10, summer: sum / win }; };
const seoul = yr(37.57), busan = yr(35.1), jeju = yr(33.5);
assert.ok(seoul.mean > 15 && seoul.mean < 19.5, 'Seoul mean ' + seoul.mean);
assert.ok(jeju.mean < busan.mean && busan.mean < seoul.mean, 'south lower');
const nat = (seoul.bad + busan.bad) / 2; assert.ok(nat > 5 && nat < 16, 'bad days ' + nat);
assert.ok(seoul.summer < 13, 'clean summer ' + seoul.summer);
assert.equal(PM_MONTH.length, 12);
const t = Date.parse('2027-01-20T12:00:00+09:00');
assert.ok(climPm(t, 37.57, true).pm25 < climPm(t, 37.57).pm25, 'rain washes');
assert.equal(climPm(t, 37.57).pm25, climPm(t + 3600e3, 37.57).pm25, 'same day');
let dd = null; for (let d = 0; d < 400 && !dd; d++) { const u = Date.parse('2027-03-01T12:00:00+09:00') + d * 864e5; if (climDust(u)) dd = u; }
assert.ok(dd && climPm(dd, 37.57).pm10 >= 160, 'yellow dust PM10');
// 나쁨 날은 평년 날씨 하늘도 뿌옇게(haze): 비가 안 오는 시각에만
{ let hz = 0, bd = 0; for (let d = 0; d < 365 * 3; d++) { const u = Date.parse('2027-01-01T13:00:00+09:00') + d * 864e5; if (!climPmBad(u)) continue; bd++; if (climateMode(u, 10, RAIN_DAYS) === 'haze') hz++; else assert.notEqual(climateMode(u, 10, RAIN_DAYS), 'clear', 'bad air day is not clear'); }
  assert.ok(bd > 10 && hz / bd > .7, `haze on bad days ${hz}/${bd}`); }
// 쓰는 쪽: 평년 날씨면 값을 봄, 고른 날씨(둘 다 아님)면 그대로
const W = on => ({ ...on, liveData: { pm25: 50, pm10: 90 } });
assert.ok(ridePm(W({ climOn: true })) < 1); assert.equal(ridePm(W({})), 1);
assert.equal(airGrade(W({ climOn: true })), 2); assert.equal(airGrade(W({})), 0);
console.log(`clim pm OK (Seoul ${seoul.mean.toFixed(1)}, bad ${seoul.bad}/yr; Busan ${busan.mean.toFixed(1)}, ${busan.bad}; Jeju ${jeju.mean.toFixed(1)})`);
