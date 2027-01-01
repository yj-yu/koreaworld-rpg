// 체감온도(app-ext/weather.js feelsC): 게임 시각 기온 + (실황 체감 - 실황 기온). 폭염 작업 중지(freight heatStop 35, farm FARM_HEAT 33)가 씀
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { createWeatherSystem } from '../src/weather.js';
import { heatStop } from '../public/traffic-ext/freight.js';
globalThis.document ??= { createElement: () => ({ width: 64, height: 64, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
const NOW = { v: { rain: 0, snowfall: 0, weather_code: 0, temperature_2m: 33, apparent_temperature: 36.5, wind_speed_10m: 2, wind_direction_10m: 0 } };
globalThis.fetch = async url => /air-quality/.test(url) ? { ok: true, json: async () => ({ current: { pm2_5: 10, pm10: 20 } }) } : { ok: true, json: async () => ({ current: NOW.v }) };
const W = createWeatherSystem({ scene: new THREE.Scene(), origin: { lat: 37.5665, lon: 126.978, kx: 88200, kz: 111000 }, autoFetch: true });
await new Promise(r => setTimeout(r, 0));
assert.equal(W.liveData.feelsLive, 36.5);
assert.ok(Math.abs(W.feelsC - (W.liveData.tempC + 3.5)) < 1e-9, `feelsC ${W.feelsC}`);
// 기온 33도라도 체감 36.5면 15시 옥외 작업 중지 (전에는 기온 35 기준이라 아님)
globalThis.__game = { weather: W }; W.liveData.tempC = 33; assert.equal(heatStop(15), true); assert.equal(heatStop(12), false);
NOW.v = { ...NOW.v, apparent_temperature: 31 }; await W.syncLiveWeather(globalThis.fetch, [37.5, 127]); W.liveData.tempC = 33; assert.equal(heatStop(15), false, '건조해서 체감이 낮으면 아님');
delete globalThis.__game;
// 실황 체감 없으면 기온
NOW.v = { ...NOW.v }; delete NOW.v.apparent_temperature; await W.syncLiveWeather(globalThis.fetch, [37.5, 127]); assert.equal(W.feelsC, W.liveData.tempC);
const fv = fs.readFileSync(new URL('../public/traffic-ext/farm-vehicles.js', import.meta.url), 'utf8');
assert.match(fv, /g\.weather\.feelsC \?\? g\.weather\.liveData\?\.tempC/);
console.log('feels-heat OK');

// 거리 시민(tempCrowd)과 자전거(rideTemp)도 체감온도
{
  const { rideTemp } = await import('../public/traffic-ext/cyclists.js');
  const g0 = globalThis.__game;
  globalThis.__game = { weather: { feelsC: -12, liveData: { tempC: -2 } } };
  assert.ok(rideTemp() < rideTemp(-2), 'wind chill keeps riders home');
  globalThis.__game = { weather: { liveData: { tempC: 20 } } };
  assert.equal(rideTemp(), 1, 'no feels value falls back to tempC');
  globalThis.__game = g0;
  const npc = (await import('node:fs')).readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8');
  assert.match(npc, /tempCrowd\(weather\?\.feelsC \?\? weather\?\.liveData\?\.tempC, h\)/);
  console.log('feels-heat crowd OK');
}

// 휴대폰 날씨 앱은 실황 체감온도를 기온과 1도 넘게 다를 때 보여 주고, 피드 시민 글(춥다, 덥다)도 체감온도
{
  const fs2 = (await import('node:fs')).default, rd = p => fs2.readFileSync(new URL(p, import.meta.url), 'utf8');
  const ph = rd('../public/phone/phone.js'), J = JSON.parse(rd('../public/data/phone.json')), en = JSON.parse(rd('../public/i18n/en.json'));
  assert.match(ph, /\(w\.liveOn \|\| !L\.live\) && w\.feelsC != null && L\.tempC != null && Math\.abs\(w\.feelsC - L\.tempC\) >= 1 \? m\('<br>' \+ f\(w\.liveOn \? 'feels'/);
  assert.equal(J.t.feels, '체감 {t}°'); assert.ok(en[J.t.feels], 'feels english');
  assert.match(rd('../public/phone/feed.js'), /t = W\?\.feelsC \?\? W\?\.liveData\?\.tempC/);
  { const F = JSON.parse(rd('../public/data/phone-feed.json')).sz; assert.ok(F.xmas?.length >= 2 && F.ny?.length >= 2, 'xmas, ny feed');
    assert.ok(F.seol?.length >= 2 && F.chu?.length >= 2 && F.lunEve?.length >= 2, 'lunar feed'); assert.ok(F.suneung?.length >= 2 && F.payday?.length >= 2 && F.payYe?.length >= 2 && F.payHi?.length >= 2, 'suneung, payday, settlement feed'); assert.ok(F.icy?.length >= 2 && F.fog?.length >= 2 && F.dust?.length >= 2 && F.dry?.length >= 2, 'icy fog dust dry feed'); assert.ok(F.bok?.length >= 2 && rd('../public/phone/feed.js').includes("HO?.bokOf?.(now) && 'bok'"), 'bok feed'); assert.ok(F.boreum?.length >= 2 && rd('../public/phone/feed.js').includes("HO?.isDaeboreum?.(now) && 'boreum'"), 'boreum feed'); assert.ok(F.sari?.length >= 2 && /HO\?\.tideWest\?\.\(.+\) && \(m => typeof m === 'number' && m >= 6 && m <= 8\)\(HO\.mulTtae\?\.\(now, true\)\) && 'sari'/.test(rd('../public/phone/feed.js')), 'sari feed'); assert.ok(F.grad?.length >= 2 && F.entr?.length >= 2 && rd('../public/phone/feed.js').includes('HO?.schoolCeremony?.(now),'), 'ceremony feed'); assert.ok(F.ipchun?.length >= 2 && F.haji?.length >= 2 && F.dongji?.length >= 2 && rd('../public/phone/feed.js').includes("({ 입춘: 'ipchun', 하지: 'haji', 동지: 'dongji' })[ST?.solarTerm?.(now)]"), 'solar term feed'); assert.ok(F.blossom?.length >= 2 && F.maple?.length >= 2 && rd('../public/phone/feed.js').includes("pk === 'bloom' ? 'blossom' : pk === 'foliage' ? 'maple'"), 'tree feed'); assert.ok(rd('../public/phone/feed.js').includes("W?.icy && 'icy', W?.liveData?.live && W.liveData.rhLive != null && W.liveData.rhLive <= 30 && 'dry', W?.foggy && 'fog', (W?.dustY || ((W?.liveOn || W?.climOn) && W?.liveData?.pm25 >= 36)) && 'dust'")); assert.match(rd('../public/phone/feed.js'), /HO\?\.isSuneung\?\.\(now\) && 'suneung', HO\?\.isPayDay\?\.\(now\) && mo === 2 && 'payYe', HO\?\.isPayDay\?\.\(now\) && mo === 4 && 'payHi', HO\?\.isPayDay\?\.\(now\) && 'payday'/);
    assert.match(rd('../public/phone/feed.js'), /\/설날\/\.test\(hn\) && 'seol', \/추석\/\.test\(hn\) && 'chu', HO\?\.lunarEve\?\.\(now, null\) && 'lunEve'/);
    assert.match(rd('../public/phone/feed.js'), /\(dd === '1224' \|\| dd === '1225'\) && 'xmas', dd === '0505' && 'kids', \(dd === '1231' \|\| dd === '0101'\) && 'ny'/); }
  console.log('feels-heat phone OK');
}
// 평년보다 5도 넘게 다르면 시민 글(anomUp, anomDn)
{ const fs3 = (await import('node:fs')).default, F = JSON.parse(fs3.readFileSync('public/data/phone-feed.json', 'utf8')).sz; assert.ok(F.anomUp?.length >= 2 && F.anomDn?.length >= 2);
  assert.match(fs3.readFileSync('public/phone/feed.js', 'utf8'), /\(W\?\.liveOn \|\| W\?\.climOn\) && W\.anomC >= 5 && 'anomUp', \(W\?\.liveOn \|\| W\?\.climOn\) && W\.anomC <= -5 && 'anomDn'/); console.log('anom feed OK'); }
// 여름 휴가 절정 시민 글(summerPk)
{ const fs4 = (await import('node:fs')).default; assert.ok(JSON.parse(fs4.readFileSync('public/data/phone-feed.json', 'utf8')).sz.summerPk?.length >= 2); assert.match(fs4.readFileSync('public/phone/feed.js', 'utf8'), /HO\?\.summerPeak\?\.\(now\) && 'summerPk'/); console.log('summer feed OK'); }
