// 실황 기온은 실제 시각 값: 게임 시계가 다르면 하루 곡선 차이만큼 옮긴 tempC를 쓰고(시민 밀도, 소원, 얼음), 뉴스는 원래 값(tempLive)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { createWeatherSystem, liveTempAt } from '../src/weather.js';
globalThis.document ??= { createElement: () => ({ width: 64, height: 64, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
const K = (h, m = 0) => Date.UTC(2026, 11, 13, h - 9, m); // KST 시각
// 1. 같은 시각이면 그대로, 실제 15시(최고) 실황 5도를 게임 새벽 3시로 보면 8.4도 낮게
assert.equal(liveTempAt(5, 15, K(15)), 5);
assert.equal(liveTempAt(5, 3, K(15)), -3.4);
assert.equal(liveTempAt(5, 15, K(3)), 13.4);
assert.equal(liveTempAt(5, undefined, K(3)), 5, '게임 시계가 없으면 실황 그대로');
// 2. 날씨 모듈: 받은 실황은 tempLive, 게임 시계가 있으면 10초마다 tempC를 옮김
const NOW = { temperature_2m: 2, rain: 0, snowfall: 0, weather_code: 0, wind_speed_10m: 2, wind_direction_10m: 0 };
globalThis.fetch = async url => ({ ok: true, json: async () => ({ current: /air-quality/.test(url) ? { pm2_5: 10, pm10: 20 } : NOW }) });
const W = createWeatherSystem({ scene: new THREE.Scene(), origin: { lat: 37.5665, lon: 126.978, kx: 88200, kz: 111000 }, autoFetch: true });
await new Promise(r => setTimeout(r, 0));
assert.equal(W.liveData.tempLive, 2); assert.equal(W.liveData.tempC, 2);
const realH = ((Date.now() / 36e5 + 9) % 24 + 24) % 24, gh = (realH + 12) % 24;
globalThis.__game = { clockH: () => gh };
W.update(11, new THREE.Vector3(), 'noon');
assert.equal(W.liveData.tempLive, 2, '실황 값은 그대로');
assert.ok(Math.abs(W.liveData.tempC - liveTempAt(2, gh)) < 0.11, `${W.liveData.tempC} vs ${liveTempAt(2, gh)}`);
// 3. 뉴스는 실제 기온(tempLive)
assert.match(readFileSync(new URL('../public/news/news.js', import.meta.url), 'utf8'), /L\.tempLive \?\? L\.tempC/);
W.dispose?.();
console.log('weather-game-clock OK');
process.exit(0);
