// 실황 없을 때 평년 날씨(public/app-ext/weather.js RAIN_DAYS, rainBlock, climateMode; public/app-ext/weather.js climTick):
//  1) 한 해 비 오는 날 수가 표(108.8일)에 가깝고 7월이 1월보다 훨씬 많음
//  2) 덩어리는 4~11시간, 시작 3~18시; 덩어리 안이면 rain, 평년 기온 1도 아래면 snow, 밖이면 clear; 자정 넘는 덩어리 이어짐
//  3) weather.js: liveTick 끝에 climTick, 실황이 있으면 손 뗌, 맑음이거나 지난 평년 모드일 때만 바꿈(소스)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { normalTempC } from '../src/weather.js';
import { RAIN_DAYS, CLIM_ST, climDays, DUST_DAYS, climDust, climCloud, WIND_MS, climWind, RH_MONTH, climRH, heatFeel, TEMP_ST, RH_ST, rhMean, rainBlock, climateMode, climGround } from '../public/app-ext/weather.js';
const D = 864e5, t0 = Date.parse('2027-01-01T12:00:00+09:00');
let n = 0, jan = 0, jul = 0; const yrs = 6;
for (let d = 0; d < 365 * yrs; d++) { const t = t0 + d * D, b = rainBlock(t), m = new Date(t + 9 * 36e5).getUTCMonth(); if (b) { n++; if (m === 0) jan++; if (m === 6) jul++; assert.ok(b[0] >= 3 && b[0] <= 18 && b[1] - b[0] >= 4 && b[1] - b[0] <= 11, String(b)); } }
const want = RAIN_DAYS.reduce((a, b) => a + b, 0);
assert.ok(Math.abs(n / yrs - want) < 12, `rain days a year ${n / yrs} vs ${want}`); assert.ok(jul > jan * 1.8, `july ${jul} january ${jan}`);
{ let d = 0, b; while (!(b = rainBlock(t0 + d * D))) d++; const day = Date.parse(new Date(t0 + d * D + 9 * 36e5).toISOString().slice(0, 10) + 'T00:00:00+09:00');
  assert.equal(climateMode(day + (b[0] + .5) * 36e5, 10), 'rain'); assert.equal(climateMode(day + (b[0] + .5) * 36e5, -3), 'snow');
  if (b[0] >= 1 && !rainBlock(day - D)) assert.equal(climateMode(day + (b[0] - .5) * 36e5, 10), 'clear');
  if (b[1] > 24) assert.equal(climateMode(day + D + (b[1] - 24 - .5) * 36e5, 10), 'rain', 'block runs past midnight'); }
// 4) climGround: 추운 날 눈 덩어리 뒤엔 눈이 쌓여 있고(0.5 cm/시), 따뜻하면 녹음; 비 덩어리 뒤 dryH는 그친 뒤 시간
{ let d = 0, b; while (!(b = rainBlock(t0 + d * D)) || b[1] > 22) d++; const day = Date.parse(new Date(t0 + d * D + 9 * 36e5).toISOString().slice(0, 10) + 'T00:00:00+09:00');
  const after = day + (b[1] + 1.2) * 36e5, L = b[1] - b[0];
  const cold = climGround(after, () => -5); assert.ok(Math.abs(cold.cm - .5 * L) < .51 + .5 * 24 * 3, 'snow piles up ' + cold.cm); assert.ok(cold.cm > 0, 'this block piles snow ' + cold.cm + ' ' + L); /* 세기는 날마다 흔들리고 관측소 눈 깊이 배율(SNOW_K)이 곱해짐 */
  const warm = climGround(after + 36e5 * 2, () => 8); assert.notEqual(climGround(after + 36e5 * 2, () => -9, 'north').cm, warm.cm, 'cache keyed by place'); assert.ok(warm.cm < cold.cm, 'melts when warm'); assert.ok(warm.dryH >= 2 && warm.dryH <= 4, 'dry hours ' + warm.dryH); }
const src = fs.readFileSync('public/app-ext/weather.js', 'utf8');
assert.match(src, /climOn = climM !== null && mode === climM && !liveData\.live;/); assert.match(src, /cg = climOn \? climGround\(Date\.now\(\), ms => normalTempC\(ms, null, cLa, 1, cLo, cY\) \+ climAnom\(ms\), cLa \+ ':' \+ cLo \+ ':' \+ cY \+ ':' \+ CLIM_ST\.findIndex\(c => c\[3\] === cD\), cD\)/); assert.match(src, /D = climDays\(p\[0\], p\[1\]\), want = climateMode\(Date\.now\(\), normalTempC\(Date\.now\(\), null, p\[0\], 1, p\[1\], hereY\) \+ climAnom\(\), D\)/);
assert.match(src, /finally\(\(\) => \{ liveBusy = false; climTick\(p\); \}\)/); assert.match(src, /if \(liveData\.live\) \{ climM = null; return; \}/); assert.match(src, /climM === null \? mode === 'clear' : mode === climM/);
// 6) 지역 표: 가까운 관측소(제주시, 광주, 부산, 강릉, 대구, 서울); 같은 날 해시라 대구에 비 오는 1월 날은 서울도 비; 제주 1월 비 날이 서울보다 많음
{ const at = (la, lo) => CLIM_ST.find(c => c[3] === climDays(la, lo))[0];
  assert.equal(at(33.5, 126.5), 'jeju'); assert.equal(at(35.16, 126.85), 'gwangju'); assert.equal(at(35.18, 129.07), 'busan'); assert.equal(at(37.8, 128.9), 'gangneung');
  assert.equal(at(35.87, 128.6), 'daegu'); assert.equal(at(37.45, 126.7), 'seoul'); assert.equal(climDays(), RAIN_DAYS);
  const J = climDays(33.5, 126.5), G = climDays(35.87, 128.6); let js = 0, ss = 0;
  for (let d = 0; d < 365 * yrs; d++) { const t = t0 + d * D, m = new Date(t + 9 * 36e5).getUTCMonth(); if (m !== 0) continue;
    if (rainBlock(t, J)) js++; if (rainBlock(t)) ss++; if (rainBlock(t, G)) assert.ok(rainBlock(t), 'daegu rain day is a seoul rain day'); }
  assert.ok(js > ss * 1.4, `jeju january ${js} seoul ${ss}`); }
// 7) 봄 황사: 한 해 3~5월 날수가 표(5.9일)에 가깝고 다른 달은 없음; 비 덩어리 밖이면 haze, 평년 날씨면 누런 먼지(dustY, 소스)
{ let sp = 0, other = 0, seen = false; const Y = 20;
  for (let d = 0; d < 365 * Y; d++) { const t = t0 + d * D, m = new Date(t + 9 * 36e5).getUTCMonth(); if (!climDust(t)) continue; if (m >= 2 && m <= 4) sp++; else other++;
    const day = Date.parse(new Date(t + 9 * 36e5).toISOString().slice(0, 10) + 'T00:00:00+09:00');
    for (let h = 0; h < 24; h++) { const tt = day + (h + .5) * 36e5; if (!rainBlock(tt) && !rainBlock(tt - D)) { assert.equal(climateMode(tt, 12), 'haze'); seen = true; break; } } }
  const want = DUST_DAYS.reduce((a, b) => a + b, 0); assert.equal(other, 0); assert.ok(seen); assert.ok(Math.abs(sp / Y - want) < 1.5, `dust days ${sp / Y} vs ${want}`); }
assert.match(fs.readFileSync('public/app-ext/weather.js', 'utf8'), /yellowDust\(liveData\) \|\| climOn && mode === 'haze'/);
// 8) 구름: 비 덩어리 1시간 앞은 짙고(70% 넘음), 그친 1시간 뒤는 걷히는 중, 4시간 앞이나 비 없는 날 한낮은 null; 소스는 평년 맑음일 때 climCloud
{ let d = 0, b; const day0 = x => Date.parse(new Date(x + 9 * 36e5).toISOString().slice(0, 10) + 'T00:00:00+09:00');
  while (!(b = rainBlock(t0 + d * D)) || b[0] < 6 || b[1] > 20 || rainBlock(t0 + (d - 1) * D) || rainBlock(t0 + (d + 1) * D)) d++;
  const day = day0(t0 + d * D);
  assert.ok(climCloud(day + (b[0] - 1) * 36e5) > 70, 'dark before rain'); assert.equal(climCloud(day + (b[0] - 4) * 36e5), null);
  const af = climCloud(day + (b[1] + 1) * 36e5); assert.ok(af > 40 && af < 90, 'clearing ' + af);
  d = 0; while (rainBlock(t0 + d * D) || rainBlock(t0 + (d - 1) * D) || rainBlock(t0 + (d + 1) * D)) d++; assert.equal(climCloud(day0(t0 + d * D) + 12 * 36e5), null); }
assert.match(fs.readFileSync('public/app-ext/weather.js', 'utf8'), /climOn && mode === 'clear' \? cloudOvc\(climSkyCloud\(Date\.now\(\), cD, cP\[0\], cP\[1\]\)\)/);
// 9) 하루 기온 폭: 4월 중순(서울 평년 9.9도)이 7월 중순(6.7도)보다 크고, 비 오는 동안(damp .5) 절반
{ const sw = (mo, dmp = 1) => normalTempC(Date.UTC(2027, mo, 15, 6), 15, 37.5665, dmp) - normalTempC(Date.UTC(2027, mo, 15, 6), 3, 37.5665, dmp);
  assert.ok(Math.abs(sw(3) - 9.9) < .6, 'april ' + sw(3)); assert.ok(Math.abs(sw(6) - 6.7) < .6, 'july ' + sw(6)); assert.ok(Math.abs(sw(3, .5) - sw(3) / 2) < .2, 'rain halves');
  assert.match(fs.readFileSync('public/app-ext/weather.js', 'utf8'), /climOn && \(mode === 'rain' \|\| mode === 'snow'\) \? WET_DAMP : climOn \? skyAmp\(/); }
// 10) 바람: 한 해 평균 2.3 m/s 근처, 3월이 9월보다 셈, 오후가 새벽보다 셈, 겨울 북서; 평년 날씨가 맡을 때만 liveData 바람을 바꿈(소스)
{ const avg = WIND_MS.reduce((a, b) => a + b, 0) / 12; assert.ok(Math.abs(avg - 2.3) < .1, 'annual ' + avg);
  const day = mo => Date.UTC(2027, mo, 15, 3); let sum = 0; for (let h = 0; h < 24; h++) sum += climWind(day(3), h).s; assert.ok(Math.abs(sum / 24 - WIND_MS[3]) < .15, 'daily mean ' + sum / 24);
  assert.ok(climWind(day(2), 14).s > climWind(day(8), 14).s); assert.ok(climWind(day(0), 14.5).s > 2 * climWind(day(0), 3).s); assert.equal(climWind(day(0)).d, 315);
  assert.ok(climWind(day(0), 12, true).s > climWind(day(0), 12).s);
  assert.match(fs.readFileSync('public/app-ext/weather.js', 'utf8'), /if \(climOn\) \{ const w = climWind\(Date\.now\(\), gh, mode === 'rain' \|\| mode === 'snow', true, hereLL\[0\]\); liveData\.windSpeedMs = w\.s; liveData\.windDirDeg = w\.d; const cd = climDays\(hereLL\[0\], hereLL\[1\]\), cr = climRainMm\(Date\.now\(\), cd, climMm\(hereLL\[0\], hereLL\[1\]\)\); liveData\.precipMm = mode === 'rain' \? cr : null; liveData\.snowCm = mode === 'snow' \? \(wetAt\(Date\.now\(\), cd\) \? Math\.round\(cr \* snowK0\(cd\) \* 10\) \/ 10 : FLURRY_MM\) : null; const pm = climPm\(Date\.now\(\), hereLL\[0\], mode === 'rain' \|\| mode === 'snow'\); liveData\.pm25 = pm\.pm25; liveData\.pm10 = pm\.pm10;/); }
// 11) 습도와 여름 체감: 7월 평균 습도가 가장 높고, 오후가 새벽보다 낮고, 비 오면 90 이상; 기상청 여름 식은 습하면 기온보다 높고 건조하면 낮음
{ assert.equal(Math.max(...RH_MONTH), RH_MONTH[6]); const d = Date.UTC(2027, 6, 15, 3);
  assert.ok(climRH(d, 15) < climRH(d, 4)); assert.ok(climRH(d, 15, true) >= 90);
  assert.ok(heatFeel(33, 80) > 35 && heatFeel(33, 80) < 38, '33 80 ' + heatFeel(33, 80)); assert.ok(heatFeel(30, 30) < 30, 'dry ' + heatFeel(30, 30)); assert.ok(heatFeel(33, 80) > heatFeel(33, 50));
  assert.match(fs.readFileSync('public/app-ext/weather.js', 'utf8'), /mo >= 4 && mo <= 8 \? Math\.round\(heatFeel\(L\.tempC, climRH\(/); }
// 12) 관측소 섞은 평년 기온(경도를 줄 때): 각 관측소 자리 하루 평균이 그 달 평년(0.6도 안), 강릉 겨울이 같은 위도 서울보다 2도 넘게 따뜻, 대구 8월 한낮이 서울보다 더움; 경도 없으면 예전 위도 모형
{ const day = (mo, la, lo) => { let s = 0; for (let d = 1; d <= 31; d += 2) for (let h = 0; h < 24; h++) s += normalTempC(Date.UTC(2027, mo, d, 0), h, la, 1, lo); return s / 24 / 16; }; /* 그 달 하루 평균(R494부터 달 가운데 날 값이 아니라 달 평균이 평년과 맞음) */
  for (const [n, la, lo, mean] of TEMP_ST) for (const mo of [0, 7]) assert.ok(Math.abs(day(mo, la, lo) - mean[mo]) < .6, `${n} ${mo} ${day(mo, la, lo)} vs ${mean[mo]}`);
  assert.ok(day(0, 37.75, 128.89) > day(0, 37.57, 126.98) + 2); assert.ok(normalTempC(Date.UTC(2027, 7, 15, 6), 15, 35.87, 1, 128.6) > normalTempC(Date.UTC(2027, 7, 15, 6), 15, 37.57, 1, 126.98));
  assert.equal(normalTempC(Date.UTC(2027, 0, 15, 6), 15, 35.1), normalTempC(Date.UTC(2027, 0, 15, 6), 15, 35.1, 1, NaN));
  const src = fs.readFileSync('public/app-ext/weather.js', 'utf8');  assert.match(src, /normalTempC\(Date\.now\(\), null, p\[0\], 1, p\[1\], hereY\)/); }
// 13) 관측소별 습도: 그 자리면 그 관측소 값에 가깝고(2%p 안), 1월 제주가 강릉보다 습함; 좌표 없으면 서울 표; 날씨 객체는 마지막 플레이어 자리(hereLL)로
{ for (const [la, lo, R] of RH_ST) assert.ok(Math.abs(rhMean(0, la, lo) - R[0]) < 2.5, `${la} ${rhMean(0, la, lo)} vs ${R[0]}`);
  assert.ok(rhMean(0, 33.51, 126.53) > rhMean(0, 37.75, 128.89) + 10); assert.equal(rhMean(5), RH_MONTH[5]);
  assert.ok(climRH(Date.UTC(2027, 0, 15, 6), 15, false, 33.51, 126.53) > climRH(Date.UTC(2027, 0, 15, 6), 15, false, 37.75, 128.89));
  assert.match(fs.readFileSync('public/app-ext/weather.js', 'utf8'), /cP = hereLL = focusPos/); }
// 14) 높이: 해발 1,050 m는 50 m보다 6.5도 낮고, 높이를 모르면 그대로; 날씨 객체는 플레이어 높이(100 m 단위)로
{ const t = Date.UTC(2027, 0, 15, 6); assert.ok(Math.abs(normalTempC(t, 15, 37.7, 1, 128.7, 50) - normalTempC(t, 15, 37.7, 1, 128.7, 1050) - 6.5) < .11);
  assert.equal(normalTempC(t, 15, 37.7, 1, 128.7), normalTempC(t, 15, 37.7, 1, 128.7, 20));
  const src = fs.readFileSync('public/app-ext/weather.js', 'utf8'); assert.match(src, /const cY = hereY = Math\.round\(\(focusPos\?\.y \?\? NaN\) \/ 100\) \* 100/); assert.match(src, /normalTempC\(ms, null, cLa, 1, cLo, cY\) \+ climAnom\(ms\)/); assert.match(src, /curOrigin\.lon, focusPos\?\.y, climOn && mode !== 'rain' && mode !== 'snow' \? dryUp\(Date\.now\(\), .+?\)\) : 1\) \+ \(climOn \? climAnom\(\) \+ wetShift\(Date\.now\(\), .+?\)\)\) : 0\);/); }
// 5) 평년 날씨가 맡을 때 서리(맑은 영하 아침)와 빙판(영하에 젖거나 눈 덮인 땅)도(소스)
assert.match(src, /\|\| climOn && climSkyCloud\(Date\.now\(\), cD, cP\[0\], cP\[1\]\) < 40\) && mode === 'clear' && t <= 0 && gh >= 4\.5/); assert.match(src, /\|\| climOn && liveData\.tempC <= 0\) && \(wetCover > 0 \|\| snowCover > 0\)/);
console.log('[PASS] offline climate weather: rain days by month, rain or snow in a daily block');
// 9) 비 없는 날도 평년 가조율로 구름(climSky): 7월 평균이 10월보다 훨씬 흐림, 0~100, climSkyCloud는 비 앞 짙은 구름과 큰 값
{ const { climSky, climSkyCloud, SUN_PCT } = await import('../public/app-ext/weather.js'); const avg = m => { let s = 0; for (let d = 1; d <= 28; d++) s += climSky(Date.UTC(2026, m - 1, d, 3)); return s / 28; };
  const j = avg(7), o = avg(10); assert.ok(j > 60 && o < 55 && j - o > 15, 'jul ' + j + ' oct ' + o); assert.equal(SUN_PCT.length, 12);
  for (let d = 0; d < 60; d++) { const v = climSky(Date.UTC(2026, 0, 1 + d, 3)); assert.ok(v >= 0 && v <= 100); }
  assert.ok(climSkyCloud(Date.UTC(2026, 6, 10, 3)) >= climSky(Date.UTC(2026, 6, 10, 3))); console.log('clim sky OK', Math.round(j), Math.round(o)); }
// 10) 평년 날씨 서리도 구름 40% 아래(맑은 새벽)일 때만
assert.match(fs.readFileSync('public/app-ext/weather.js', 'utf8'), /liveData\.cloudPct < 40 \|\| climOn && climSkyCloud\(Date\.now\(\), cD, cP\[0\], cP\[1\]\) < 40\) && mode === 'clear'/);
// 11) 지역 가조율(SUN_ST): 제주 1월은 서울보다 훨씬 흐리고 강릉 1월은 더 맑음
{ const { sunPct, climSky } = await import('../public/app-ext/weather.js'); assert.ok(sunPct(0, 33.5, 126.53) < 30 && sunPct(0, 37.75, 128.89) > 57, [sunPct(0, 33.5, 126.53), sunPct(0, 37.75, 128.89)].join());
  const t = Date.UTC(2027, 0, 10, 3); assert.ok(climSky(t, 33.5, 126.53) > climSky(t, 37.75, 128.89) + 20); console.log('sun stations OK'); }
// 12) 평년 날씨 기온 치우침(climAnom): 며칠씩 이어지고, 겨울이 여름보다 폭이 큼, 평균은 0 가까이
{ const { climAnom } = await import('../public/app-ext/weather.js'); const D = 864e5, sd = (m0) => { let s = 0, s2 = 0, n = 0; for (let y = 2020; y < 2030; y++) for (let d = 0; d < 28; d++) { const v = climAnom(Date.UTC(y, m0, 1 + d, 3)); s += v; s2 += v * v; n++; } return [s / n, Math.sqrt(s2 / n - (s / n) ** 2)]; };
  const [mj, sj] = sd(0), [ma, sa] = sd(7); assert.ok(Math.abs(mj) < 1 && Math.abs(ma) < .6, [mj, ma].join()); assert.ok(sj > sa * 1.6 && sj > 2 && sa > .9, [sj, sa].join());
  const t = Date.UTC(2027, 0, 10, 3); assert.ok(Math.abs(climAnom(t) - climAnom(t + D)) < 3, '하루 사이 급변 없음');
  assert.match(fs.readFileSync('public/app-ext/weather.js', 'utf8'), /: 1\) \+ \(climOn \? climAnom\(\) \+ wetShift\(/); console.log('clim anom OK', sj.toFixed(2), sa.toFixed(2)); }
// 15) 맑은 날 일교차 크고 흐린 날 작음(skyAmp): 한 달 평균은 1 가까이, 0.6~1.4
{ const { skyAmp, climSky } = await import('../public/app-ext/weather.js'); let s = 0, n = 0, lo = 9, hi = 0, cl = null, ov = null;
  for (let d = 1; d <= 28; d++) for (let y = 2020; y < 2030; y++) { const t = Date.UTC(y, 0, d, 3), a = skyAmp(t, 37.57, 126.97); s += a; n++; lo = Math.min(lo, a); hi = Math.max(hi, a); const c = climSky(t, 37.57, 126.97); if (c < 25) cl = a; if (c > 75) ov = a; }
  assert.ok(Math.abs(s / n - 1) < .05 && lo >= .6 && hi <= 1.4, [s / n, lo, hi].join()); assert.ok(cl > 1.15 && ov < .85, [cl, ov].join());
  const t = Date.UTC(2027, 0, 10, 3), A = skyAmp(t, 37.57, 126.97); assert.ok(Math.abs(normalTempC(t, 15, 37.57, A, 126.97) - normalTempC(t, 3, 37.57, A, 126.97) - A * (normalTempC(t, 15, 37.57, 1, 126.97) - normalTempC(t, 3, 37.57, 1, 126.97))) < .25);
  console.log('sky amp OK', (s / n).toFixed(3), cl, ov); }
// 16) 날마다 바람 세기(windDay): 평균 1 가까이, 변동 계수 0.25~0.45, 하루 사이 급변 없음; 지붕 그늘막도 평년 바람으로 접힘
{ const { windDay, climWind } = await import('../public/app-ext/weather.js'); let s = 0, s2 = 0, n = 0; for (let d = 0; d < 3650; d++) { const v = windDay(Date.UTC(2020, 0, 1 + d, 3)); s += v; s2 += v * v; n++; }
  const m = s / n, cv = Math.sqrt(s2 / n - m * m) / m; assert.ok(Math.abs(m - 1) < .05 && cv > .25 && cv < .45, [m, cv].join());
  const t = Date.UTC(2027, 0, 10, 3); assert.ok(Math.abs(windDay(t) - windDay(t + 864e5 / 4)) < .3); assert.equal(climWind(t, 14).s, climWind(t + 864e5 * 2, 14).s, 'daily 없으면 그대로');
  assert.match(fs.readFileSync('public/app-ext/rooftops.js', 'utf8'), /!!\(W\?\.liveOn \|\| W\?\.climOn\) && W\.liveData\?\.windSpeedMs >= SHADE_WIND/); console.log('wind day OK', m.toFixed(3), cv.toFixed(3)); }
// 17) 눈, 비 가름과 평년 눈 쌓임도 그날 치우침(climAnom)을 더한 기온으로: 서울 12월, 3월은 해마다 눈 날과 비 날이 섞임
{ const { climAnom, climateMode, climGround } = await import('../public/app-ext/weather.js'); let diff = 0;
  for (let d = 0; d < 400; d++) { const t = Date.UTC(2020, 11, 1, 3) + d * 864e5 * 3.3; const T0 = normalTempC(t, null, 37.57, 1, 126.97); if (climateMode(t, T0) !== climateMode(t, T0 + climAnom(t))) diff++; }
  assert.ok(diff > 0, 'anom changes some rain/snow');
  const a = climGround(Date.UTC(2027, 0, 20, 3), ms => normalTempC(ms, null, 37.5, 1, 127, 50), 'x0'), b = climGround(Date.UTC(2027, 0, 20, 3), ms => normalTempC(ms, null, 37.5, 1, 127, 50) + climAnom(ms), 'x1');
  assert.ok(Number.isFinite(a.cm) && Number.isFinite(b.cm)); console.log('anom snow/rain OK', diff); }
// 18) 겨울 한파 날은 맑고 바람 셈(winterZ): 1월 추운 날 구름 평균이 포근한 날보다 낮고 바람은 셈, 여름은 영향 없음
{ const { winterZ, climSky, windDay, climAnom } = await import('../public/app-ext/weather.js'); const c = [[0, 0, 0], [0, 0, 0]];
  for (let y = 2020; y < 2030; y++) for (let d = 1; d <= 31; d++) { const t = Date.UTC(y, 0, d, 3), z = winterZ(t); if (Math.abs(z) < .5) continue; const i = z < 0 ? 0 : 1; c[i][0] += climSky(t, 37.57, 126.97); c[i][1] += windDay(t); c[i][2]++; }
  const cold = c[0].map(v => v / c[0][2]), warm = c[1].map(v => v / c[1][2]); assert.ok(cold[0] < warm[0] - 5 && cold[1] > warm[1], [cold, warm].join('|'));
  assert.equal(winterZ(Date.UTC(2027, 6, 10, 3)), 0); console.log('winter z OK', cold.map(v => v.toFixed(2)).join(), warm.map(v => v.toFixed(2)).join()); }
// 19) 평년 비 세기(climRainMm): 7월 평균이 1월의 5배 넘고, 날마다 흔들림(큰비 날 있음), 빗줄기 수와 우산도 이 값으로
{ const { climRainMm, RAIN_MM } = await import('../public/app-ext/weather.js'); const avg = m => { let s = 0, mx = 0; for (let y = 2020; y < 2030; y++) for (let d = 1; d <= 28; d++) { const v = climRainMm(Date.UTC(y, m, d, 3)); s += v; mx = Math.max(mx, v); } return [s / 280, mx]; };
  const [j, jm] = avg(0), [l, lm] = avg(6); assert.ok(l > j * 5 && l > 2.5 && l < 4.5 && j < .6 && lm > 10, [j, l, lm].join()); assert.equal(RAIN_MM.length, 12);
  const src = fs.readFileSync('public/app-ext/weather.js', 'utf8'); assert.match(src, /rain && \(autoMode !== null && mode === autoMode \|\| climOn\) \? rainK\(liveData\.precipMm\)/);
  assert.match(fs.readFileSync('public/npc/npc-places.js', 'utf8'), /const mm = \(W\?\.liveOn \|\| W\?\.climOn\) && W\.mode === 'rain'/); console.log('clim rain mm OK', j.toFixed(2), l.toFixed(2), lm); }
// 20) 평년 눈 쌓임도 그날 세기로(climRainMm cm/h), 눈송이 수도
assert.match(fs.readFileSync('public/app-ext/weather.js', 'utf8'), /if \(m === 'snow'\) cm \+= wetAt\(tt, DAYS\) \? climRainMm\(tt, DAYS, MM\) \* snowK0\(DAYS\) : FLURRY_MM; \/\* 눈발은 거의 안 쌓임 \*\/ else/);
assert.match(fs.readFileSync('public/app-ext/weather.js', 'utf8'), /autoMode !== null && mode === autoMode \|\| climOn \? snowK\(liveData\.snowCm\)/);
// 21) 지역 비 세기(CLIM_ST 다섯째 월 강수량): 부산 4월은 서울보다 세고, 강릉 9월 큰비, 대구 7월은 서울보다 약함
{ const { climMm, climRainMm, climDays, CLIM_ST } = await import('../public/app-ext/weather.js'); for (const c of CLIM_ST) assert.equal(c[4]?.length, 12, c[0]);
  const at = (m, la, lo) => { let s = 0; for (let d = 1; d <= 28; d++) s += climRainMm(Date.UTC(2027, m, d, 3), climDays(la, lo), climMm(la, lo)); return s / 28; };
  assert.ok(at(3, 35.1, 129.03) > at(3, 37.57, 126.97) * 1.4); assert.ok(at(8, 37.75, 128.89) > at(8, 37.57, 126.97) * 1.1); assert.ok(at(6, 35.88, 128.62) < at(6, 37.57, 126.97));
  assert.match(fs.readFileSync('public/app-ext/weather.js', 'utf8'), /cr = climRainMm\(Date\.now\(\), cd, climMm\(hereLL\[0\], hereLL\[1\]\)\)/); console.log('regional rain mm OK'); }
// 23) 평년 최고, 최저와 폭염(R475): 15시 값이 관측소 평년 최고, 3시 값이 평년 최저(0.8도 안, 관측소 섞임)이고 하루 평균은 평년, 평년 날씨 여름 몇 해에
//   폭염일(최고 33도 이상)이 서울, 대구 모두 나오고 대구가 더 많음(기상청 신평년 서울 8.7일, 대구 27.0일; 모형은 그보다 적게 나옴, 추정)
{ const { TEMP_ST: TS } = await import('../public/app-ext/weather.js');
  for (const [n, la, lo, , hi, lw] of TS) for (const mo of [0, 7]) { const av = h => { let s = 0; for (let d = 1; d <= 31; d += 2) s += normalTempC(Date.UTC(2027, mo, d, 0), h, la, 1, lo); return s / 16; }; /* 달 평균 최고, 최저 */ assert.ok(Math.abs(av(15) - hi[mo]) < .8, `${n} ${mo} max ${av(15)}`); assert.ok(Math.abs(av(3) - lw[mo]) < .8, `${n} ${mo} min ${av(3)}`); }
  const { createWeatherSystem } = await import('../src/weather.js'); const THREE = await import('../src/three-ns.js');
  globalThis.document ??= { createElement: () => ({ width: 64, height: 64, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
  const W = createWeatherSystem({ scene: new THREE.Scene() }), hw = (la, lo) => { let c = 0; for (let y = 2025; y < 2031; y++) c += W.climWeek(Date.parse(y + '-05-01T03:00Z'), 153, la, lo, NaN).filter(d => d.hi >= 33).length; return c / 6; };
  const se = hw(37.57, 126.97), dg = hw(35.88, 128.62); assert.ok(se >= 3 && se <= 15, 'seoul heat days ' + se); assert.ok(dg > se && dg >= 8 && dg <= 35, 'daegu heat days ' + dg);
  // 한파(아침 최저 -12도 이하): 서울이 한 해 한 번 넘게, 부산은 거의 없음(신평년 서울 3.1, 부산 0.1일; 모형은 적게, 추정)
  const cw = (la, lo) => { let c = 0; for (let y = 2025; y < 2031; y++) c += W.climWeek(Date.parse(y + '-01-01T03:00Z'), 365, la, lo, NaN).filter(d => d.lo <= -12).length; return c / 6; };
  const sc = cw(37.57, 126.97), bc = cw(35.10, 129.03); assert.ok(sc >= .5 && sc <= 6 && bc <= .3, 'cold days ' + sc + ' ' + bc);
  // 호우(하루 100 mm 이상): 서울 한 해 1~3일 무렵(신평년 1.9일), 대구가 서울보다 적음
  const hv = (la, lo) => { let c = 0; for (let y = 2025; y < 2031; y++) c += W.climWeek(Date.parse(y + '-01-01T03:00Z'), 365, la, lo, NaN).filter(d => d.wet && !d.snow && d.mm * (d.to - d.from) >= 100).length; return c / 6; };
  const sh = hv(37.57, 126.97), dh = hv(35.88, 128.62); assert.ok(sh >= .7 && sh <= 4 && dh < sh, 'heavy rain days ' + sh + ' ' + dh);
  console.log('heat days OK', se.toFixed(1), dg.toFixed(1), 'cold', sc.toFixed(1), 'heavy', sh.toFixed(1)); }
// 24) 겨울 눈발(flurryBlock): 비 덩어리 없는 날만, 11~3월만, 그 시각 2도 아래일 때만 눈, 쌓임은 FLURRY_MM. 서울 눈 온 날이 한 해 15~35일
//   (기상청 신평년 24.0일), 부산은 10일 아래(4.2일), 광주가 대구보다 많음
{ const { flurryBlock, climateMode, rainBlock, FLURRY_MM, CLIM_ST: CS, climAnom: ca, wetAt } = await import('../public/app-ext/weather.js');
  const D = d => CS.find(c => c[0] === d)[3];
  for (let i = 0; i < 400; i++) { const t = Date.UTC(2026, 0, 1, 3) + i * 864e5, b = flurryBlock(t, D('seoul')); if (b) { assert.equal(rainBlock(t, D('seoul')), null); const m = new Date(t + 9 * 36e5).getUTCMonth(); assert.ok(m <= 2 || m >= 10); assert.ok(b[0] >= 7 && b[1] <= 20); } }
  const jul = Date.UTC(2026, 6, 10, 3); for (let i = 0; i < 30; i++) assert.equal(flurryBlock(jul + i * 864e5, D('seoul')), null);
  const days = (n, la, lo) => { let c = 0; for (let d = 0; d < 365 * 3; d++) { const t0 = Date.UTC(2025, 0, 1, -9) + d * 864e5; for (let h = 7; h < 20; h++) { const t = t0 + h * 36e5 + 18e5; if (climateMode(t, normalTempC(t, h + .5, la, 1, lo) + ca(t), D(n)) === 'snow') { c++; break; } } } return c / 3; };
  const se = days('seoul', 37.57, 126.97), bs = days('busan', 35.10, 129.03), gj = days('gwangju', 35.17, 126.89), dg = days('daegu', 35.88, 128.62);
  assert.ok(se >= 15 && se <= 35 && bs < 10 && gj > dg, ['snow days', se, bs, gj, dg].join(' '));
  assert.ok(FLURRY_MM <= .2 && typeof wetAt === 'function'); assert.match(fs.readFileSync('public/app-ext/weather.js', 'utf8'), /cm \+= wetAt\(tt, DAYS\) \? climRainMm\(tt, DAYS, MM\) \* snowK0\(DAYS\) : FLURRY_MM/);
  console.log('flurry OK', se.toFixed(1), bs.toFixed(1), gj.toFixed(1), dg.toFixed(1)); }
// 25) 관측소 눈 깊이 배율(SNOW_K): 강릉, 광주가 서울보다 크고(바다 건너온 눈), 평년 주간 cm은 눈 덩어리 날만
{ const { SNOW_K, snowK0, CLIM_ST: CS } = await import('../public/app-ext/weather.js'); assert.ok(SNOW_K.gangneung > SNOW_K.seoul && SNOW_K.gwangju > SNOW_K.daejeon);
  assert.equal(snowK0(CS.find(c => c[0] === 'gangneung')[3]), SNOW_K.gangneung); assert.equal(snowK0([1, 2]), 1);
  const { createWeatherSystem } = await import('../src/weather.js'), THREE = await import('../src/three-ns.js'), W = createWeatherSystem({ scene: new THREE.Scene() });
  const wk = W.climWeek(Date.parse('2027-01-01T03:00Z'), 60, 37.75, 128.89, NaN); assert.ok(wk.every(d => d.cm === 0 || d.wet && d.snow));
  const ps = (la, lo) => { let c = 0; for (let y = 2025; y < 2033; y++) c += W.climWeek(Date.parse(y + '-01-01T03:00Z'), 365, la, lo, NaN).filter(d => d.cm >= 5).length; return c / 8; };
  const gn = ps(37.75, 128.89), se = ps(37.57, 126.97); assert.ok(gn > se && gn >= 2 && se <= 3, 'heavy snow days ' + gn + ' ' + se);
  const cj = ps(36.64, 127.44), jj = ps(35.84, 127.12); assert.ok(Math.abs(cj - 1.9) < .6 && Math.abs(jj - 1.9) < .6, 'cheongju, jeonju heavy snow ' + cj + ' ' + jj); /* 신평년 폭설일 1.9, 1.9 */
  console.log('snow depth OK', gn, se, cj, jj); }
// 26) 여름 비 날 서늘, 마른 날 더움(wetShift): 6~9월만, 그달 평균은 0(비 날 비율로)
{ const { wetShift, climDays: cdz, WET_COOL } = await import('../public/app-ext/weather.js'); const t = Date.UTC(2027, 6, 15, 3), p = cdz(37.57, 126.98)[6] / 31;
  assert.equal(wetShift(Date.UTC(2027, 0, 15, 3), 37.57, 126.98, true), 0); assert.equal(wetShift(t, 37.57, 126.98, true), -WET_COOL);
  assert.ok(Math.abs(p * wetShift(t, 37.57, 126.98, true) + (1 - p) * wetShift(t, 37.57, 126.98, false)) < 1e-9); console.log('wet shift OK'); }
// 27) 제주 해기차 눈(SEA_SNOW): 제주는 비 덩어리, 눈발 문턱이 올라가 3도 비도 눈, 서울은 그대로. 제주 눈 온 날이 한 해 10~26일(신평년 18.2)
{ const { SEA_SNOW, snowT, flurryT, FLURRY_T, climAnom } = await import('../public/app-ext/weather.js'); const JD = climDays(33.51, 126.53), SD = climDays(37.57, 126.98);
  assert.equal(snowT(JD), 1 + SEA_SNOW.jeju); assert.equal(flurryT(JD), FLURRY_T + SEA_SNOW.jeju); assert.equal(snowT(SD), 1); assert.equal(flurryT(SD), FLURRY_T);
  let wt = 0; for (let d = 0; d < 400 && !wt; d++) { const t0 = Date.UTC(2027, 0, 1, -9) + d * 864e5, b = rainBlock(t0, JD); if (b && new Date(t0 + 9 * 36e5).getUTCMonth() < 2) wt = t0 + (b[0] + .5) * 36e5; }
  assert.ok(wt); assert.equal(climateMode(wt, 3, JD), 'snow'); assert.equal(climateMode(wt, 5, JD), 'rain');
  let days = 0; for (let d = 0; d < 365 * 2; d++) { const t0 = Date.UTC(2027, 0, 1, -9) + d * 864e5; let sn = false; for (let h = 0; h < 24 && !sn; h++) { const t = t0 + h * 36e5 + 18e5; if (climateMode(t, normalTempC(t, h + .5, 33.51, 1, 126.53) + climAnom(t), JD) === 'snow') sn = true; } days += sn; }
  assert.ok(days / 2 >= 10 && days / 2 <= 26, 'jeju snow days ' + days / 2); console.log('jeju sea snow OK', days / 2); }
// 28) 달 평균 보존(mp): 평년 곡선의 한 달 하루 평균이 그 달 평년 평균과 서울 0.1도, 관측소 0.25도 안(관측소 섞임, 꼭대기 달 8월, 1월도)
{ for (const [n, la, lo, mean] of [['seoul', 37.5665, 126.97, [-1.9, .7, 6.1, 12.6, 18.2, 22.4, 25.3, 26.1, 21.6, 14.8, 7.2, .4]], ...TEMP_ST.filter(s => s[0] === 'busan' || s[0] === 'daegu').map(s => [s[0], s[1], s[2], s[3]])])
    for (const m of [0, 7]) { let s = 0, k = 0; const nd = new Date(Date.UTC(2027, m + 1, 0)).getUTCDate(); for (let d = 1; d <= nd; d++) for (let h = 0; h < 24; h += 3) { s += normalTempC(Date.UTC(2027, m, d, h - 9), h, la, 1, n === 'seoul' ? NaN : lo); k++; }
      assert.ok(Math.abs(s / k - mean[m]) < (n === 'seoul' ? .1 : .25), n + ' ' + (m + 1) + '월 ' + (s / k).toFixed(2) + ' / ' + mean[m]); }
  console.log('month mean kept OK'); }
// 29) 평년 습도, 바람도 날짜 따라 매끄럽게(monthAt): 6월 30일 밤과 7월 1일 새벽 사이 습도가 2 %p 넘게 뛰지 않고, 7월 한 달 평균은 평년(0.5 %p 안)
{ const { monthAt, monthNodes } = await import('../public/app-ext/weather.js');
  const a = climRH(Date.UTC(2027, 5, 30, 14, 59), 0), b = climRH(Date.UTC(2027, 5, 30, 15, 1), 0); assert.ok(Math.abs(a - b) <= 1, 'rh jump ' + a + ' ' + b);
  const v = d => monthAt(monthNodes(RH_MONTH), Date.UTC(2027, 6, d, 3)); assert.ok(Math.abs(monthAt(monthNodes(RH_MONTH), Date.UTC(2027, 5, 30, 14, 59)) - monthAt(monthNodes(RH_MONTH), Date.UTC(2027, 5, 30, 15, 1))) < 2);
  let s = 0; for (let d = 1; d <= 31; d++) s += v(d); assert.ok(Math.abs(s / 31 - RH_MONTH[6]) < .5, 'july rh ' + s / 31);
  const w1 = climWind(Date.UTC(2027, 7, 31, 14, 59), 12).s, w2 = climWind(Date.UTC(2027, 7, 31, 15, 1), 12).s; assert.ok(Math.abs(w1 - w2) <= .1, 'wind ' + w1 + ' ' + w2); console.log('smooth rh wind OK'); }
// 30) 평년 안개(climFog, FOG_DAYS 대전): 한 해 안개 날 12~20일(평년 15.9), 4시 전과 10시 뒤에는 없음, 안개 시각 climateMode는 haze(비 덩어리면 비), 곳마다 다른 날
{ const { climFog, FOG_DAYS } = await import('../public/app-ext/weather.js'); const SD = climDays(37.57, 126.98), BD = climDays(35.10, 129.03); let days = 0, late = 0, same = 0, bd = 0;
  for (let d = 0; d < 365 * 4; d++) { const t0 = Date.UTC(2027, 0, 1, -9) + d * 864e5, f = climFog(t0 + 6 * 36e5, SD), g = climFog(t0 + 6 * 36e5, BD); days += f; bd += g; same += f && g;
    if (climFog(t0 + 3 * 36e5, SD) || climFog(t0 + 10.5 * 36e5, SD)) late++;
    if (f) { const mo = climateMode(t0 + 6 * 36e5, 10, SD); assert.ok(mo === 'haze' || mo === 'rain' || mo === 'snow', mo); } }
  const want = FOG_DAYS.reduce((a, b) => a + b, 0); assert.ok(Math.abs(days / 4 - want) < 4, 'fog days ' + days / 4); assert.equal(late, 0); assert.ok(same < days / 2, 'same days ' + same);
  const W = fs.readFileSync('public/app-ext/weather.js', 'utf8'); assert.match(W, /climFog\(Date\.now\(\), D\); \/\* 평년 안개/); assert.match(W, /setWeather\(want, true, false, fg\)/);
  assert.match(fs.readFileSync('public/traffic-ext/ferries.js', 'utf8'), /W\?\.climOn && !!W\.foggy/); console.log('clim fog OK', days / 4, bd / 4); }
// 31) 하루 비 확률도 매끄럽게(rainBlock): 6월 하순 열흘과 7월 초순 열흘의 비 날 비율 차이가 두 달 평균 차이보다 작고, 7월 한 달 비 날은 평년 근처(여러 해)
{ const D = RAIN_DAYS; let a = 0, b = 0, j = 0; const Y = 30;
  for (let y = 2025; y < 2025 + Y; y++) { for (let d = 21; d <= 30; d++) a += !!rainBlock(Date.UTC(y, 5, d, 3), D); for (let d = 1; d <= 10; d++) b += !!rainBlock(Date.UTC(y, 6, d, 3), D); for (let d = 1; d <= 31; d++) j += !!rainBlock(Date.UTC(y, 6, d, 3), D); }
  const jump = (b - a) / 10 / Y, step = D[6] / 31 - D[5] / 30; assert.ok(jump < step * .8, 'jump ' + jump + ' step ' + step); assert.ok(Math.abs(j / Y - D[6]) < 1.5, 'july ' + j / Y + ' ' + D[6]); console.log('smooth rain OK', jump.toFixed(3), step.toFixed(3)); }
// 관측소 표가 서로 맞음: 비 관측소(CLIM_ST)마다 눈발 확률(FLURRY), 눈 깊이 배율(SNOW_K)이 있고, 기온 관측소(TEMP_ST)도 같은 이름(서울 빼고)
{ const { FLURRY, SNOW_K, CLIM_ST: CS, TEMP_ST: TS, RH_ST: RS, SUN_ST: SS } = await import('../public/app-ext/weather.js');
  for (const [n] of CS) { assert.ok(FLURRY[n] != null && SNOW_K[n] != null, 'flurry, snow k ' + n); if (n !== 'seoul') assert.ok(TS.some(s => s[0] === n), 'temp ' + n); }
  assert.equal(RS.length, CS.length); assert.equal(SS.length, CS.length); console.log('station tables OK', CS.length); }
