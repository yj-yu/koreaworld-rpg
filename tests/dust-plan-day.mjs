// 미세먼지 비상저감조치 날: weather liveData.planDay(한국 날짜)가 오늘이면 도로 교통량(평일 -0.8%, 주말 -4.4%)과
// 지방 도시철도 승객(평일 -0.4%, 주말 -8.6%)이 준다 (서울시 2019-03 발령 주 비교). 요일을 고정한 점검은 __game.dustPlan
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { planRoads, planDay, PLAN_ROADS } from '../public/traffic-ext/regional.js';
import { metroWx, METRO_WX } from '../public/npc/regional-crowd.js';
const today = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
const G = pd => ({ weather: { mode: 'clear', liveData: { planDay: pd } } });
assert.equal(planDay(Date.now(), G(today)), true);
assert.equal(planDay(Date.now(), G('2000-01-01')), false);
assert.equal(planRoads(3, Date.now(), G(today)), PLAN_ROADS.wd);
assert.equal(planRoads(0, Date.now(), G(today)), PLAN_ROADS.we);
assert.equal(planRoads(0, Date.now(), G(null)), 1);
assert.equal(planRoads(3, Date.now(), { weekday: 3, dustPlan: true }), PLAN_ROADS.wd, '요일 고정 점검은 __game.dustPlan');
assert.equal(planRoads(3, Date.now(), { weekday: 3, weather: G(today).weather }), 1, '요일 고정이면 실제 planDay는 안 봄');
assert.ok(PLAN_ROADS.we < PLAN_ROADS.wd && PLAN_ROADS.wd < 1);
// 도시철도
const W = { mode: 'clear', liveData: { planDay: today } };
const g0 = globalThis.__game; globalThis.__game = {};
assert.equal(metroWx(true, 12, W), METRO_WX.plan[1]);
assert.equal(metroWx(false, 12, W), METRO_WX.plan[0]);
assert.equal(metroWx(true, 12, { mode: 'clear', liveData: {} }), 1);
globalThis.__game = { weekday: 6, dustPlan: true }; assert.equal(metroWx(true, 12, { mode: 'clear', liveData: {} }), METRO_WX.plan[1]);
globalThis.__game = g0;
// 교통 매니저가 곱하고, weather.js가 planDay를 정한다
const ix = fs.readFileSync(new URL('../src/traffic/index.js', import.meta.url), 'utf8'); assert.match(ix, /dn \*= RX\.planRoads\(\)/);
const wx = fs.readFileSync(new URL('../public/app-ext/weather.js', import.meta.url), 'utf8');
assert.match(wx, /liveData\.planDay = d1/); assert.match(wx, /if \(pmT > 75 \|\| pmT > 50 && pmY > 50\) liveData\.planDay/);
console.log('dust-plan-day ok');
// 실행: 가짜 대기질 시간별 예보 (17시 넘은 한국 시각이면 내일, 전이면 오늘 평균으로)
{
  const THREE = await import('../src/three-ns.js'); const { createWeatherSystem } = await import('../src/weather.js');
  globalThis.document ??= { createElement: () => ({ width: 64, height: 64, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
  const kst = t => new Date(t + 9 * 36e5).toISOString().slice(0, 16), H0 = Math.floor(Date.now() / 36e5) * 36e5, d0 = kst(Date.now()).slice(0, 10), d1 = new Date(Date.now() + 33 * 36e5).toISOString().slice(0, 10);
  const time = [], pm = []; for (let i = -30; i < 50; i++) { const t = kst(H0 + i * 36e5); time.push(t); pm.push(t.startsWith(d1) ? 90 : 60); }
  globalThis.fetch = async url => ({ ok: true, json: async () => (/air-quality/.test(url) ? { current: { pm2_5: 60, pm10: 90 }, hourly: { time, pm2_5: pm } } : /marine/.test(url) ? {} : { current: { temperature_2m: 3, rain: 0, snowfall: 0, weather_code: 0, wind_speed_10m: 1, wind_direction_10m: 0 } }) });
  const W = createWeatherSystem({ scene: new THREE.Scene(), origin: { lat: 37.5665, lon: 126.978, kx: 88200, kz: 111000 }, streamer: { setWeatherPbr() {} }, autoFetch: false });
  const L = await W.syncLiveWeather(globalThis.fetch, [37.5665, 126.978]);
  assert.equal(L.pm25Tmr, 90); const kh = new Date(Date.now() + 9 * 36e5).getUTCHours();
  if (kh >= 17) { assert.equal(L.pm25Am, 60); assert.equal(L.planDay, d1); } else assert.equal(L.planDay, undefined, '오늘 하루 평균 60은 75 아래');
  console.log('dust-plan-day live ok', kh);
}
// 공사장 공사시간 조정: 비상저감조치 날은 9시 전, 17시부터 공사장(현장 트럭, 도로 공사) 쉼
{ const F = await import('../public/traffic-ext/freight.js'); const g0 = globalThis.__game;
  globalThis.__game = { weekday: 3, dustPlan: true }; assert.equal(F.heatStop(8, 10), true); assert.equal(F.heatStop(12, 10), false); assert.equal(F.heatStop(17.5, 10), true);
  globalThis.__game = { weekday: 3 }; assert.equal(F.heatStop(8, 10), false); assert.equal(F.heatStop(17.5, 10), false);
  const today = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10); globalThis.__game = { weather: { liveData: { planDay: today } } }; assert.equal(F.planOn(), true);
  globalThis.__game = g0; console.log('dust-plan-day works ok'); }
// 휴대폰 날씨 앱 대기질 카드(실황, 평년 둘 다)에 비상저감조치 줄
{ const ph = fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8'); assert.equal((ph.match(/\+ planRow\(\)\)/g) || []).length, 2); assert.match(ph, /const planRow = \(\) => \{ const pd = G\.weather\?\.liveData\?\.planDay/);
  const T = JSON.parse(fs.readFileSync(new URL('../public/data/phone.json', import.meta.url), 'utf8')).t; assert.ok(T.planNow && T.planTmr && T.planNowV); console.log('dust-plan-day phone ok'); }
