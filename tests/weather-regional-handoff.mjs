// Regional fallback and in-flight travel, no network or wall-clock dependency.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { createWeatherSystem, normalTempC } from '../src/weather.js';
import { climDays, climAnom, climateMode, liveSnowHour } from '../public/app-ext/weather.js';

// Jeju observation at 15:30 UTC. This is a weather parser check only.
{
  const time = ['14:30','14:45','15:00','15:15','15:30','15:45'].map(t => '2026-12-31T'+t);
  const now = {time:time[4],interval:900,snowfall:.23};
  const quarters = {time,snowfall:[.39,.39,.39,.23,.23,0]};
  assert.ok(Math.abs(liveSnowHour(now,quarters)-1.24)<1e-8);
  assert.equal(liveSnowHour({...now,snowfall:0},quarters),0);
  assert.equal(liveSnowHour({...now,interval:3600},quarters),.23);
  assert.equal(liveSnowHour({...now,interval:undefined},quarters),.23);
  assert.equal(liveSnowHour({...now,snowfall:null},quarters),null);
  assert.equal(liveSnowHour(now,{...quarters,time:time.with(2,time[1])}),.92);
  assert.equal(liveSnowHour(now,{...quarters,snowfall:quarters.snowfall.with(3,null)}),.92);
}

globalThis.document ??= { createElement: () => ({
  getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} })
}) };
const origin = { lat: 37.5665, lon: 126.978, kx: 88200, kz: 111000 };
const at = (lat, lon) => new THREE.Vector3((lon - origin.lon) * origin.kx, 0, (origin.lat - lat) * origin.kz);
const coast = at(37.8, 128.92);
const jeju = at(33.27, 126.6);
const inland = at(36.57, 128.71);
const create = () => createWeatherSystem({ scene: new THREE.Scene(), origin, autoFetch: false });
const reply = current => ({ ok: true, json: async () => ({ current }) });
const winter = { weather_code: 75, temperature_2m: -7, snow_depth: .43, snowfall: 4, visibility: 100 };
const marine = { sea_surface_temperature: 1.5, wave_height: 1.7 };
const saved = { fetch: globalThis.fetch, now: Date.now };
const stamp = Date.parse('2027-08-10T11:00:00+09:00');
let now = stamp;
Date.now = () => now;
let calls = 0;
let respond;
globalThis.fetch = async url => {
  calls++;
  return respond(url.includes('marine-api') ? 'sea' : url.includes('air-quality') ? 'air' : 'weather');
};
const snowy = kind => reply(kind === 'weather' ? winter : kind === 'sea' ? marine : { pm2_5: 110 });
const unavailable = () => ({ ok: false });
const clear = kind => reply(kind === 'weather' ? { weather_code: 0, temperature_2m: 26 } : {});

try {
  const w = create();
  const ref = w.liveData;
  respond = snowy;
  await w.liveTick(coast);
  assert.equal(w.mode, 'snow');
  assert.equal(ref.sst, 1.5);
  respond = unavailable;
  const moving = w.liveTick(jeju);
  assert.equal(ref.sst, null, 'no prior sea data while waiting');
  await moving;
  w.update(1 / 60, jeju);
  assert.equal(w.liveData, ref);
  assert.equal(w.liveOn, false);
  assert.equal(w.climOn, true);
  assert.equal(ref.live, false);
  assert.equal(ref.source, 'kma-normal');
  const local = normalTempC(now, null, 33.27, 1, 126.6, 0);
  assert.equal(ref.tempC, local);
  assert.equal(w.mode, climateMode(now, local + climAnom(now), climDays(33.27, 126.6)));
  for (const key of ['lat', 'lon', 'tempLive', 'waveM', 'sst', 'snowDepthM', 'visM']) assert.equal(ref[key], null, key);
  assert.equal(w.snowCover, 0);
  assert.equal(calls, 6);
  for (let i = 0; i < 120; i++) assert.equal(w.liveTick(jeju), null);
  assert.equal(calls, 6, 'stationary offline does not retry per frame');
  now += 15 * 60e3;
  respond = clear;
  await w.liveTick(jeju);
  assert(!w.climOn, 'live and estimated weather never own the sky together');
  w.update(1 / 60, jeju);
  assert(w.liveOn && !w.climOn);
  assert.equal(ref.tempLive, 26);
  assert.equal(calls, 9);
  w.setWeather('wind', true);
  respond = unavailable;
  await w.liveTick(inland);
  assert.equal(w.mode, 'wind', 'manual override during failure');
  respond = clear;
  await w.liveTick(inland, true);
  assert.equal(w.mode, 'wind', 'manual override after recovery');
  w.dispose();

  // Hold the marine leg after the main forecast resolves. Two moves during
  // that wait must produce just one follow-up batch for the final location.
  const delayed = create();
  const start = calls;
  const gate = Promise.withResolvers();
  respond = kind => kind === 'sea' ? gate.promise : snowy(kind);
  const first = delayed.liveTick(coast);
  await new Promise(resolve => setImmediate(resolve));
  assert(!delayed.liveData.live, 'no partial forecast');
  assert.equal(delayed.livePending, true);
  delayed.liveTick(jeju);
  const last = delayed.liveTick(inland);
  assert.equal(calls - start, 3);
  respond = clear;
  gate.resolve(reply(marine));
  await Promise.all([first, last]);
  assert.equal(calls - start, 6);
  assert.equal(delayed.liveData.lat, 36.6);
  assert.equal(delayed.liveData.lon, 128.7);
  assert.equal(delayed.liveData.sst, null);
  assert.equal(delayed.liveData.waveM, null);
  assert.equal(delayed.liveData.tempLive, 26);
  assert.equal(delayed.mode, 'clear');
  assert.equal(delayed.livePending, false);
  delayed.dispose();

  // Direct callers bypass liveTick. An incomplete inland report cannot use
  // a coastal grid's wind, temperature, warning or weather code as defaults.
  const transfer = create();
  await transfer.syncLiveWeather(async url => url.includes('forecast?')
    ? reply({ ...winter, wind_speed_10m: 17, wind_direction_10m: 180 }) : reply(marine), [37.8, 128.9]);
  transfer.liveData.planDay = '2027-08-11';
  const partial = transfer.syncLiveWeather(async () => reply({ cloud_cover: 20 }), [36.57, 128.71]);
  assert.equal(transfer.liveData.sst, null);
  const data = await partial;
  assert.equal(data.planDay, null);
  assert.equal(data.tempLive, normalTempC(now, null, 36.57, 1, 128.71));
  assert.equal(data.windSpeedMs, 3.6);
  assert.equal(data.windDirDeg, 285);
  assert.equal(data.weatherCode, 0);
  assert.equal(data.cloudPct, 20);
  transfer.dispose();

  // Direct synchronizations may finish in either order. Neither late data
  // nor a late failure should replace a newer successful observation.
  for (const late of [reply(winter), unavailable()]) {
    const direct = create();
    const gate = Promise.withResolvers();
    const old = direct.syncLiveWeather(async url =>
      url.includes('forecast?') ? gate.promise : reply(marine), [37.8, 128.92]);
    await direct.syncLiveWeather(async url =>
      url.includes('forecast?') ? clear('weather') : reply({}), [36.57, 128.71]);
    gate.resolve(late);
    await old;
    assert.equal(direct.liveData.tempLive, 26);
    assert.equal(direct.liveData.lat, 36.6);
    assert.equal(direct.liveData.sst, null);
    assert.equal(direct.liveData.live, true);
    direct.dispose();
  }

  // A successful HTTP response can carry only the observation timestamp.
  // Neither the timestamp nor the optional sea report is a weather reading.
  const empty = create();
  for (const current of [{}, [], { time: '2027-08-10T02:00', interval: 900, temperature_2m: null, rain: '2' }]) {
    respond = snowy;
    await empty.liveTick(coast, true);
    assert.equal(empty.mode, 'snow');
    respond = kind => kind === 'weather' ? reply(current) : snowy(kind);
    await empty.liveTick(coast, true);
    empty.update(.016, coast);
    assert.equal(empty.liveData.source, 'kma-normal');
    assert.equal(empty.liveData.tempLive, null);
    assert.equal(empty.liveData.sst, null);
    assert(empty.climOn && !empty.liveOn);
  }
  respond = kind => reply(kind === 'weather' ? { temperature_2m: 0 } : {});
  await empty.liveTick(coast, true);
  assert.equal(empty.liveData.tempLive, 0);
  assert.equal(empty.liveData.source, 'open-meteo');
  empty.dispose();

  // A failed refresh in place must also release ownership to local normals.
  const still = create();
  respond = snowy;
  await still.liveTick(coast);
  now += 15 * 60e3;
  respond = unavailable;
  await still.liveTick(coast);
  still.update(.016, coast);
  assert(still.climOn && !still.liveOn);
  assert.equal(still.liveData.sst, null);
  assert.equal(still.liveData.waveM, null);
  still.dispose();
} finally {
  globalThis.fetch = saved.fetch;
  Date.now = saved.now;
}
console.log('[OK] coastal weather, inland fallback, late responses, overrides and recovery');
