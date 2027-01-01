// 안전안내문자 (lib/safety-alerts.js, phone.js): 실황일 때만, 기준을 넘으면 그 종류를 하루 한 번
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pickAlerts, ALERTS } from '../public/lib/safety-alerts.js';
const W = (o, L = {}) => ({ liveOn: true, feelsC: 20, ...o, liveData: { tempC: 10, ...L } });
assert.deepEqual(pickAlerts(W({ feelsC: 34 }), 14), ['heat']);
assert.deepEqual(pickAlerts(W({ feelsC: 36 }), 14), ['heatX'], '경보면 주의보는 안 보냄');
assert.deepEqual(pickAlerts(W({ feelsC: 34 }), 14, ['heatX']), [], '경보 보낸 날 주의보 없음');
assert.deepEqual(pickAlerts(W({ feelsC: 34 }), 14, ['heat']), [], '하루 한 번');
assert.deepEqual(pickAlerts(W({ feelsC: 34 }), 8), [], '10시 전');
assert.deepEqual(pickAlerts(W({ feelsC: 34, liveOn: false }), 14), [], '실황 아니면 없음 (지어낸 특보 금지)');
assert.deepEqual(pickAlerts(W({}, { tempC: -13 }), 8), ['cold']);
assert.deepEqual(pickAlerts(W({}, { tempC: -11 }), 8), []);
assert.deepEqual(pickAlerts(W({}, { snowCm: 1.2 }), 3), ['snow']);
assert.deepEqual(pickAlerts(W({}, { pm25: 80 }), 12), ['dust']);
assert.deepEqual(pickAlerts(W({}, { pm25: 80 }), 22), []);
assert.deepEqual(pickAlerts(W({}, { tempC: -14, snowCm: 2 }), 9).sort(), ['cold', 'snow']);
assert.deepEqual(pickAlerts(null, 12), []);
const ph = fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8');
assert.match(ph, /import\(\/\* @vite-ignore \*\/ U\('lib\/safety-alerts\.js'\)\)/);
assert.match(ph, /SA\.pickAlerts\(G\.weather, h, al\.k\)/);
const T = JSON.parse(fs.readFileSync(new URL('../public/data/phone.json', import.meta.url), 'utf8')).t;
for (const [k] of ALERTS) assert.ok(T['al_' + k], k);
console.log('safety-alerts ok');
assert.deepEqual(pickAlerts(W({}, { precipMm: 25 }), 2), ['rain']);
assert.deepEqual(pickAlerts(W({}, { precipMm: 10 }), 2), []);
assert.deepEqual(pickAlerts(W({}, { windSpeedMs: 15 }), 2), ['wind']);
console.log('safety-alerts rain wind ok');
// 미세먼지(PM10) 주의보 150: 황사 날. 초미세먼지 문자를 보낸 날에는 겹쳐 보내지 않음
assert.deepEqual(pickAlerts(W({}, { pm10: 180, pm25: 40 }), 12), ['dust10']);
assert.deepEqual(pickAlerts(W({}, { pm10: 120 }), 12), []);
assert.deepEqual(pickAlerts(W({}, { pm10: 180, pm25: 80 }), 12), ['dust']);
assert.deepEqual(pickAlerts(W({}, { pm10: 180 }), 12, ['dust']), []);
{ const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8')); assert.ok(en[T.al_dust10]); }
console.log('safety-alerts dust10 ok');
// 오존주의보(1시간 0.12 ppm, 약 236 ㎍/㎥): 오후 11~18시만
assert.deepEqual(pickAlerts(W({}, { o3: 250 }), 15), ['ozone']);
assert.deepEqual(pickAlerts(W({}, { o3: 200 }), 15), []);
assert.deepEqual(pickAlerts(W({}, { o3: 250 }), 9), [], '오전');
{ const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8')); assert.ok(en[T.al_ozone]); }
assert.match(fs.readFileSync(new URL('../public/app-ext/weather.js', import.meta.url), 'utf8'), /current=pm10,pm2_5,ozone[&`][^]*liveData\.o3 = num\(air\?\.ozone\)/);
console.log('safety-alerts ozone ok');
// 휴대폰 날씨 앱 대기질 카드의 오존 줄: 환경부 등급 경계 0.030, 0.090, 0.150 ppm (x 1,963 ㎍/㎥)
{ const ph2 = fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8');
  assert.match(ph2, /current=pm10,pm2_5,ozone[&`]/); assert.match(ph2, /\[59, 177, 295\]\.findIndex/); assert.match(ph2, /o3Row\(a\.ozone\)/);
  for (const [ppm, ug] of [[.03, 59], [.09, 177], [.15, 295]]) assert.ok(Math.abs(ppm * 1963 - ug) < 1, ppm);
  assert.ok(T.o3); console.log('safety-alerts phone ozone ok'); }
// 도로 살얼음(weather.icy: 젖거나 눈 쌓인 길 + 실황 0도 이하): 아침 5~10시
assert.deepEqual(pickAlerts(W({ icy: true }), 7), ['icy']);
assert.deepEqual(pickAlerts(W({ icy: true }), 14), [], '낮');
assert.deepEqual(pickAlerts(W({ icy: false }), 7), []);
assert.ok(T.al_icy); { const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8')); assert.ok(en[T.al_icy]); }
// 다리 먼저 얼음(bridgeIce): 3시간 안 비, 실황 0~2도, 5~10시. 길 전체 살얼음(icy)이면 그것만
assert.deepEqual(pickAlerts(W({}, { dryH: 1, tempLive: 1.5 }), 7), ['bridgeIce']);
assert.deepEqual(pickAlerts(W({ icy: true }, { dryH: 1, tempLive: 1.5 }), 7), ['icy']);
assert.deepEqual(pickAlerts(W({}, { dryH: 1, tempLive: 1.5 }), 7, ['icy']), []);
assert.deepEqual(pickAlerts(W({}, { dryH: 1, tempLive: 3 }), 7), []); assert.deepEqual(pickAlerts(W({}, { dryH: 5, tempLive: 1 }), 7), []);
assert.deepEqual(pickAlerts(W({}, { dryH: null, tempLive: 1 }), 7), []); assert.deepEqual(pickAlerts(W({}, { dryH: 1, tempLive: 1 }), 12), []);
{ const { BRIDGE_ICE_C, ICE_AFTER_H } = await import('../public/traffic-ext/regional.js'); assert.equal(BRIDGE_ICE_C, 2); assert.equal(ICE_AFTER_H, 3); }
assert.ok(T.al_bridgeIce); { const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8')); assert.ok(en[T.al_bridgeIce]); }
console.log('safety-alerts icy ok');
// 휴대폰 날씨 앱 지금 날씨 카드: weather.icy면 살얼음 줄
{ const ph3 = fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8'); assert.match(ph3, /\$\{w\.icy \? note\(T\.icyNow\) : \(\(r\) => r && r\.dryH != null && r\.dryH >= 0 && r\.dryH < 3 && r\.tempLive > 0 && r\.tempLive <= 2 && T\.bridgeIceNow \? note\(T\.bridgeIceNow\) : ''\)\(w\.climRoad \|\| \(w\.liveOn \? L : null\)\)\}/); assert.ok(T.bridgeIceNow); assert.ok(T.icyNow);
  const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8')); assert.ok(en[T.icyNow]); console.log('safety-alerts phone icy ok'); }
// 풍랑: 실황 파고 3 m 넘으면 sea 문자, 여객선 묶임(ferries.js gale)
{ const W = { liveOn: true, liveData: { waveM: 3.4, windSpeedMs: 6 } }; assert.deepEqual(pickAlerts(W, 10), ['sea']); assert.deepEqual(pickAlerts({ liveOn: true, liveData: { waveM: 2 } }, 10), []);
  const { gale } = await import('../public/traffic-ext/ferries.js'); assert.equal(gale(W), true); assert.equal(gale({ liveOn: true, liveData: { waveM: 1, windSpeedMs: 6 } }), false);
  const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8')); assert.ok(en[T.al_sea]); console.log('sea alert OK'); }
// 미세먼지 비상저감조치(전날 17~21시): 내일 75 초과 예보, 또는 내일 50 초과에 오늘 0~16시 평균 50 초과
assert.deepEqual(pickAlerts(W({}, { pm25Tmr: 80 }), 18), ['dustPlan']);
assert.deepEqual(pickAlerts(W({}, { pm25Tmr: 60, pm25Am: 55 }), 18), ['dustPlan']);
assert.deepEqual(pickAlerts(W({}, { pm25Tmr: 60, pm25Am: 40 }), 18), [], '오늘 낮이 괜찮으면 없음');
assert.deepEqual(pickAlerts(W({}, { pm25Tmr: 80 }), 12), [], '오후 5시 전');
assert.deepEqual(pickAlerts(W({}, { pm25Tmr: null }), 18), []);
{ const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8')); assert.ok(en[T.al_dustPlan]); }
// weather.js가 시간별 예보에서 오늘 0~16시, 내일 평균을 만든다
{ const wx = fs.readFileSync(new URL('../public/app-ext/weather.js', import.meta.url), 'utf8'); assert.match(wx, /hourly=pm2_5&forecast_days=2&timezone=Asia%2FSeoul/); assert.match(wx, /liveData\.pm25Tmr = mean\(/); assert.match(wx, /liveData\.pm25Am = mean\(/); }
console.log('safety-alerts dustPlan ok');
// 한파경보 -15(경보면 주의보 안 보냄), 건조(습도 30% 이하, 여름 빼고)
assert.deepEqual(pickAlerts(W({}, { tempC: -16 }), 8), ['coldX']);
assert.deepEqual(pickAlerts(W({}, { tempC: -13 }), 8, ['coldX']), []);
{ const mo = new Date(Date.now() + 9 * 36e5).getUTCMonth() + 1; assert.deepEqual(pickAlerts(W({}, { rhLive: 25 }), 12), mo >= 6 && mo <= 9 ? [] : ['dry']); }
assert.deepEqual(pickAlerts(W({}, { rhLive: 45 }), 12), []);
{ const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8')); assert.ok(en[T.al_coldX] && en[T.al_dry]); }
console.log('safety-alerts coldX dry ok');
// 짙은 안개(실황 가시거리 200 m 미만): 0~11시
assert.deepEqual(pickAlerts(W({}, { visM: 150 }), 7), ['fog']);
assert.deepEqual(pickAlerts(W({}, { visM: 800 }), 7), []);
assert.deepEqual(pickAlerts(W({}, { visM: 150 }), 14), [], '오후');
{ const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8')); assert.ok(en[T.al_fog]); }
console.log('safety-alerts fog ok');
