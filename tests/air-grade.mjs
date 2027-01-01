// 휴대폰 날씨 앱 미세먼지 등급 (public/lib/air-grade.js aqGrade, 환경부 예보 기준)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { aqGrade, AQ_CUT } from '../public/lib/air-grade.js';

assert.equal(aqGrade(10, 20), 0); assert.equal(aqGrade(15, 30), 0, 'edges are still good');
assert.equal(aqGrade(16, 20), 1); assert.equal(aqGrade(10, 31), 1);
assert.equal(aqGrade(36, 40), 2, 'PM2.5 36 bad'); assert.equal(aqGrade(20, 81), 2, 'PM10 81 bad');
assert.equal(aqGrade(76, 40), 3); assert.equal(aqGrade(30, 151), 3, 'yellow dust day: PM10 very bad');
assert.equal(aqGrade(null, null), 0); assert.equal(aqGrade(40, null), 2);
// 나쁨 경계가 weather.js DUST_BAD(뿌연 하늘)와 같다
const wx = fs.readFileSync(new URL('../public/app-ext/weather.js', import.meta.url), 'utf8');
const m = wx.match(/DUST_BAD = \{ pm25: (\d+), pm10: (\d+) \}/);
assert.equal(+m[1], AQ_CUT.pm25[1] + 1); assert.equal(+m[2], AQ_CUT.pm10[1] + 1);
// 배선과 문구
const ph = fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8'), J = JSON.parse(fs.readFileSync(new URL('../public/data/phone.json', import.meta.url), 'utf8'));
const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));
assert.match(ph, /import\(\/\* @vite-ignore \*\/ U\('lib\/air-grade\.js'\)\)\.then\(m => \{ aqGrade = m\.aqGrade; /);
assert.match(ph, /aqGrade \? esc\(J\.aqG\[aqGrade\(L\.pm25, L\.pm10\)\]\) \+ ': ' : ''/);
assert.deepEqual(J.aqG, ['좋음', '보통', '나쁨', '매우 나쁨']); for (const k of J.aqG) assert.ok(en[k], k);
// 날씨 앱 일출, 일몰 (lib/sun-times.js, 플레이어 자리)
assert.match(ph, /import\(\/\* @vite-ignore \*\/ U\('lib\/sun-times\.js'\)\)\.then\(m => \{ sunT = m\.sunTimes;/);
assert.ok(ph.includes('s = sunT(la, lo)') && ph.includes('(O.lat - P.z / O.kz, O.lon + P.x / O.kx)'), 'sun times at the player position');
assert.equal(J.t.sunRS, '일출 {r}, 일몰 {s}'); assert.ok(en[J.t.sunRS]);
assert.equal(J.t.sunNy, '🌅 새해 첫 해돋이: 1월 1일 {r}'); assert.ok(en[J.t.sunNy]); assert.ok(fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8').includes("md === '12-31' || md === '01-01' ? note(f('sunNy'"));
// 자외선 지수 단계 (기상청 생활기상지수: 낮음 0~2, 보통 3~5, 높음 6~7, 매우 높음 8~10, 위험 11 이상)
{ const { uvGrade, UV_CUT } = await import('../public/lib/air-grade.js');
  assert.deepEqual(UV_CUT, [2, 5, 7, 10]);
  assert.deepEqual([0, 2.4, 2.6, 5, 6, 7.4, 8, 10.4, 11, 13].map(uvGrade), [0, 0, 1, 1, 2, 2, 3, 3, 4, 4]);
  assert.equal(uvGrade(NaN), -1);
  assert.equal(J.uvG.length, 5); assert.equal(J.uvC.length, 5);
  for (const k of [...J.uvG, J.t.uv]) assert.ok(en[k], 'en ' + k);
  assert.match(ph, /uv_index_max&forecast_days=7/);
  assert.match(ph, /uvGrade = m\.uvGrade/);
  assert.match(ph, /uvRow\(dl\.uv_index_max\?\.\[0\]\)/); }
// 황사면 날씨 앱에 한 줄 (weather.dustY, 추정 표시)
assert.match(ph, /\$\{w\.dustY \? note\(T\.yDust\) : ''\}/); assert.match(J.t.yDust, /황사/); assert.match(J.t.yDust, /추정/); assert.ok(en[J.t.yDust]);
// 실황 가시거리가 10 km 아래면 한 줄 (안개, 먼지, 비)
assert.match(ph, /w\.liveOn && L\.visM > 0 && L\.visM < 1e4 \? note\(f\('visKm'/); assert.ok(en[J.t.visKm]); assert.match(J.t.visKm, /\{v\} km/);
// 시민 바깥 모임: npc-places airGrade는 같은 등급 경계를 써야 함(실황만)
{
  const { airGrade } = await import('../public/npc/npc-places.js');
  const { aqGrade } = await import('../public/lib/air-grade.js');
  for (const [a, b] of [[10, 20], [20, 40], [40, 90], [80, 100], [30, 160], [35.4, 80.4], [75.6, 10]]) assert.equal(airGrade({ liveOn: true, liveData: { pm25: a, pm10: b } }), aqGrade(a, b), `${a} ${b}`);
  assert.equal(airGrade({ liveOn: false, liveData: { pm25: 90, pm10: 200 } }), 0, '실황 아니면 모름');
  assert.equal(airGrade(undefined), 0);
  // 오존: 미세먼지가 좋아도 오존이 나쁘면(0.091 ppm 넘음, 약 178 ㎍/㎥) 축구 쉼, 매우 나쁨(296 이상)이면 모임도 쉼
  assert.equal(airGrade({ liveOn: true, liveData: { pm25: 10, pm10: 20, o3: 50 } }), 0);
  assert.equal(airGrade({ liveOn: true, liveData: { pm25: 10, pm10: 20, o3: 120 } }), 1);
  assert.equal(airGrade({ liveOn: true, liveData: { pm25: 10, pm10: 20, o3: 200 } }), 2);
  assert.equal(airGrade({ liveOn: true, liveData: { pm25: 10, pm10: 20, o3: 300 } }), 3);
  const src = (await import('node:fs')).readFileSync(new URL('../public/npc/npc-places.js', import.meta.url), 'utf8');
  assert.match(src, /stayIn = wx\(\) === 'snow' \|\| harshTemp\(\) \|\| aG >= 3/, '매우 나쁨: 공연, 모임 쉼');
  assert.match(src, /hT = harshTemp\(\) \|\| aG >= 2/, '나쁨: 축구 쉼');
}
console.log('air-grade OK');
// 우산 알림 rainSoon: 12시간 안 처음 60 % 이상 칸
{ const { rainSoon, RAIN_CUT } = await import('../public/lib/air-grade.js');
  const assert2 = (await import('node:assert/strict')).default, fs2 = (await import('node:fs')).default;
  assert2.equal(RAIN_CUT, 60); assert2.equal(rainSoon([10, 30, 50]), null);
  assert2.deepEqual(rainSoon([0, 20, 60, 90]), { i: 2, p: 60 }); assert2.deepEqual(rainSoon([70]), { i: 0, p: 70 });
  assert2.equal(rainSoon(Array(12).fill(0).concat([90])), null, '12시간 뒤는 안 봄');
  const ph = fs2.readFileSync('public/phone/phone.js', 'utf8'); assert2.match(ph, /rainSoon\?\.\(hr\.precipitation_probability\)/);
  console.log('rain umbrella hint ok'); }
// 큰 일교차 daySwing: 10도 이상이면 그 차
{ const { daySwing } = await import('../public/lib/air-grade.js'); const a = (await import('node:assert/strict')).default, fs3 = (await import('node:fs')).default;
  a.equal(daySwing(-3, 5), 0); a.equal(daySwing(2, 12.4), 10); a.equal(daySwing(undefined, 12), 0);
  a.match(fs3.readFileSync('public/phone/phone.js', 'utf8'), /daySwing\?\.\(dl\.temperature_2m_min\[0\], dl\.temperature_2m_max\[0\]\)/);
  console.log('day swing hint ok'); }
// 눈 코드 snowCode: 눈이면 우산 대신 눈 알림
{ const { snowCode } = await import('../public/lib/air-grade.js'); const a = (await import('node:assert/strict')).default, fs4 = (await import('node:fs')).default;
  a.ok(snowCode(71) && snowCode(75) && snowCode(86) && !snowCode(61) && !snowCode(3));
  const ph = fs4.readFileSync('public/phone/phone.js', 'utf8'); a.match(ph, /snowCode\?\.\(hr\.weather_code\[rs\.i\]\)/);
  const PJ = JSON.parse(fs4.readFileSync('public/data/phone.json', 'utf8')), T = PJ.t || PJ; a.ok(T.fcSnow && T.fcSnowNow);
  console.log('snow hint ok'); }
// 해돋이 하늘(평년 날씨 모형, 추정): 1월 1일 climWeek 구름 70% 넘거나 9시 전 비면 가려짐 글, 아니면 잘 보임 글
{ const J2 = JSON.parse(fs.readFileSync(new URL('../public/data/phone.json', import.meta.url), 'utf8')), en2 = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));
  for (const k of ['sunNyC', 'sunNyS']) { assert.ok(J2.t[k] && en2[J2.t[k]], k); assert.match(J2.t[k], /추정/); }
  assert.ok(fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8').includes("note(T[cw.wet && cw.from < 9 || cw.c >= 70 ? 'sunNyC' : 'sunNyS'])")); console.log('new year sky OK'); }
// 내일 미세먼지 예보(dayPm): 그날 24칸 평균을 환경부 등급으로, 칸이 18개 미만이면 null; 휴대폰이 hourly pm10, pm2_5를 받고 대기질 카드에 줄
{ const { dayPm } = await import('../public/lib/air-grade.js'); const fs = await import('node:fs');
  const time = [...Array(48)].map((_, i) => `2026-12-${15 + (i >= 24)}T${String(i % 24).padStart(2, '0')}:00`), H = { time, pm2_5: time.map((_, i) => i < 24 ? 10 : 40), pm10: time.map(() => 50) };
  const t = dayPm(H, '2026-12-16'); assert.equal(t.pm25, 40); assert.equal(t.pm10, 50); assert.equal(t.g, 2);
  assert.equal(dayPm(H, '2026-12-15').g, 1); assert.equal(dayPm(H, '2026-12-17'), null); assert.equal(dayPm(null, '2026-12-16'), null);
  assert.equal(dayPm({ ...H, pm2_5: H.pm2_5.map((v, i) => i > 30 ? null : v) }, '2026-12-16'), null);
  const ph = fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8');
  assert.ok(ph.includes('&hourly=pm10,pm2_5&forecast_days=2') && ph.includes('pmTmrRow(F0.airH)') && ph.includes('dayPm = m.dayPm'), 'phone tomorrow PM row');
  console.log('air-grade dayPm OK'); }
