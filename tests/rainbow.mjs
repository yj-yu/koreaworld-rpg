// 무지개(public/app-ext/weather.js rainbowOn): 실황이나 평년 날씨에서 비가 막 그친 뒤(땅 물기 > .5), 구름이 걷히고, 해 고도 2~42도일 때
// 해 반대쪽에 주무지개(40.6~42.4도). 해가 높거나 비가 오는 중이거나 구름이 덮이면 없음
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { createWeatherSystem } from '../src/weather.js';
globalThis.document ??= { createElement: () => ({ width: 64, height: 64, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
const H0 = Math.floor(Date.now() / 36e5) * 36e5, iso = t => new Date(t).toISOString().slice(0, 16); // 분까지(시험이 몇 분에 돌든 같은 물기)
const run = (rainAgoH, cloud, sunAltDeg, code = 0) => new Promise(async res => {
  globalThis.fetch = async url => ({ ok: true, json: async () => (/air-quality|marine/.test(url) ? {} : { current: { temperature_2m: 15, rain: 0, snowfall: 0, weather_code: code, wind_speed_10m: 2, wind_direction_10m: 0, cloud_cover: cloud }, hourly: { time: [iso(Date.now() - rainAgoH * 36e5)], rain: [2] } }) });
  const scene = new THREE.Scene(), L = new THREE.DirectionalLight(0xffffff, 1), a = sunAltDeg * Math.PI / 180; L.position.set(-Math.cos(a) * 100, Math.sin(a) * 100, 0); scene.add(L, L.target);
  const W = createWeatherSystem({ scene, origin: { lat: 37.5665, lon: 126.978, kx: 88200, kz: 111000 }, streamer: { setWeatherPbr() {} }, autoFetch: true });
  await W.syncLiveWeather(globalThis.fetch, [37.5665, 126.978]);
  const P = new THREE.Vector3(0, 10, 0); for (let i = 0; i < 40; i++) W.update(0.5, P, 'noon');
  const m = scene.getObjectByName('weather-rainbow'); res({ rings: m.geometry.getAttribute('rbT').array.filter(v => v >= 2).length, on: m.visible, at: m.position.clone(), told: W.rainbow });
});
const r = await run(0.3, 10, 20);
assert.equal(r.on, true, 'after a shower with a low sun'); assert.ok(r.at.x > 900 && r.at.y < 10, 'opposite the sun, below its height ' + r.at.x + ' ' + r.at.y);
assert.ok(r.rings > 100, 'secondary ring vertices ' + r.rings);
assert.equal(r.told, true, 'weather.rainbow for the phone feed');
assert.equal((await run(0.3, 10, 60)).on, false, 'sun too high');
assert.equal((await run(0.3, 95, 20)).on, false, 'still overcast');
assert.equal((await run(2.5, 10, 20)).on, false, 'long dried');
assert.equal((await run(0.3, 10, 20, 61)).on, false, 'still raining');
const src = fs.readFileSync(new URL('../public/app-ext/weather.js', import.meta.url), 'utf8'); assert.match(src, /RB_IN = 40\.6, RB_OUT = 42\.4/);
assert.match(src, /RB2_IN = 50\.1, RB2_OUT = 53\.6, RB_2 = \.43/, 'secondary bow');
const feed = fs.readFileSync(new URL('../public/phone/feed.js', import.meta.url), 'utf8'); assert.ok(feed.includes("W?.rainbow && 'rainbow'"), 'feed key');
assert.ok(JSON.parse(fs.readFileSync(new URL("../public/data/phone-feed.json", import.meta.url), "utf8")).sz.rainbow?.length >= 2, 'feed lines');
console.log('rainbow ok');
