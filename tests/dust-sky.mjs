// 미세먼지, 황사 하늘 (app-ext/weather.js dust/dustY, environment.js setOvercast 먼지 인자)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene, Fog, Vector3, HemisphereLight, DirectionalLight } from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import * as THREE from '../src/three-ns.js';
import { SkyProbe } from '../src/sky-probe.js';
import { createWeatherSystem } from '../src/weather.js';
import { createEnvironment, setTodPresets, setSkyFrag } from '../src/environment.js';

// 1. 날씨: 실황 먼지 짙기와 황사 판정
globalThis.document ??= { createElement: () => ({ width: 64, height: 64, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
const AIR = { v: { pm2_5: 10, pm10: 20 } };
const NOW = { rain: 0, snowfall: 0, weather_code: 0, temperature_2m: 12, wind_speed_10m: 2, wind_direction_10m: 0, cloud_cover: 0, visibility: 20000 };
const ft = async url => /air-quality/.test(url) ? { ok: true, json: async () => ({ current: AIR.v }) } : { ok: true, json: async () => ({ current: NOW }) };
globalThis.fetch = ft;
const sc = new THREE.Scene(); sc.fog = new THREE.Fog(0xffffff, 260, 5800);
const W = createWeatherSystem({ scene: sc, origin: { lat: 37.5665, lon: 126.978, kx: 88200, kz: 111000 }, autoFetch: true });
await new Promise(r => setTimeout(r, 0));
const settle = () => { for (let i = 0; i < 80; i++) W.update(.25, null, 'noon'); return W.dust; };
assert.equal(W.mode, 'clear'); assert.equal(settle(), 0, 'clean air, no dust sky');
AIR.v = { pm2_5: 80, pm10: 120 }; await W.syncLiveWeather(ft, [37.5, 127]);
assert.equal(W.mode, 'haze');
const fine = settle();
assert.ok(fine > .7 && fine <= 1, 'very bad fine dust is a thick sky: ' + fine);
assert.equal(W.dustY, false, 'PM2.5 heavy haze is not yellow dust');
AIR.v = { pm2_5: 40, pm10: 300 }; await W.syncLiveWeather(ft, [37.5, 127]);
assert.ok(settle() > .9); assert.equal(W.dustY, true, 'coarse PM10 heavy air is yellow dust');
AIR.v = { pm2_5: 38, pm10: 60 }; await W.syncLiveWeather(ft, [37.5, 127]);
const light = settle(); assert.ok(light > 0 && light < .2, 'just bad: faint ' + light); assert.equal(W.dustY, false);
// 고른 박무는 중간 짙기, 안개(짙은 안개 코드)는 먼지 아님, 다른 모드는 0
W.setWeather('clear', true); AIR.v = { pm2_5: 10, pm10: 20 }; await W.syncLiveWeather(ft, [37.5, 127]);
W.setWeather('haze', true); assert.ok(Math.abs(settle() - .45) < 1e-3); assert.equal(W.dustY, false);
W.setWeather('rain', true); assert.equal(settle(), 0);
W.dispose();

// 2. 하늘: 먼지가 안개를 누렇게, 탁도를 올리고, 걷히면 그대로 돌아온다
const presets = JSON.parse(readFileSync('public/data/world-static.json')).todPresets;
setTodPresets(presets); setSkyFrag(JSON.parse(readFileSync('public/data/streamer-shaders.json')).skyFrag);
const sky = new Sky(), scene = new Scene(); scene.fog = new Fog();
const doc = globalThis.document; globalThis.document = { getElementById: () => null };
let bakes = 0; SkyProbe.prototype.fromScene = function () { bakes++; return { texture: {}, dispose() {} }; };
try {
  const sun = new DirectionalLight(), env = createEnvironment({ scene, sky, renderer: {}, sunDir: new Vector3(), hemi: new HemisphereLight(), sun });
  env.applyTod(presets.findIndex(p => p.id === 'noon'));
  const f0 = scene.fog.color.clone(), tb0 = sky.material.uniforms.turbidity.value, s0 = sun.intensity, b0 = bakes;
  env.setOvercast(0, false, 1, false);
  const fGrey = scene.fog.color.clone();
  assert.ok(sky.material.uniforms.turbidity.value > tb0 + 7, 'dust raises turbidity');
  assert.ok(sun.intensity < s0 * .7, 'dust dims the sun');
  assert.ok(fGrey.b / fGrey.r < f0.b / f0.r, 'dust fog is warmer');
  assert.equal(bakes, b0 + 1, 'one reflection bake for the dusty sky');
  env.setOvercast(0, false, 1, true);
  const fY = scene.fog.color.clone();
  assert.ok(fY.b / fY.r < fGrey.b / fGrey.r, 'yellow dust is more yellow than haze');
  env.setOvercast(0, false, 1, true); assert.equal(bakes, b0 + 1, 'steady dust does not rebake');
  env.setOvercast(0, false, 0, false);
  assert.ok(scene.fog.color.equals(f0)); assert.equal(sky.material.uniforms.turbidity.value, tb0); assert.equal(sun.intensity, s0);
  // 시간대를 바꿔도 먼지는 남는다(applyTod가 같은 값으로 다시 굽기)
  env.setOvercast(0, false, .8, true); env.applyTod(presets.findIndex(p => p.id === 'sunset'));
  assert.ok(sky.material.uniforms.turbidity.value > 6);
  env.dispose();
} finally {
  delete SkyProbe.prototype.fromScene;
  if (doc) globalThis.document = doc; else delete globalThis.document;
}
// 3. main.js가 날씨 먼지 값을 넘긴다
assert.match(readFileSync('src/main.js', 'utf8'), /env\.setOvercast\([^\n]*, false, weather\.dust \|\| 0, weather\.dustY, weather\.air\)/);
console.log('dust-sky OK');
