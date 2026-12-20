// 실황 비, 눈 세기로 빗줄기, 눈송이 수 (app-ext/weather.js rainK, snowK: precipitation mm/h, snowfall cm/h, 실황 모드일 때만)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { createWeatherSystem } from '../src/weather.js';

globalThis.document ??= { createElement: () => ({ width: 64, height: 64, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
const O = { lat: 37.5665, lon: 126.978, kx: 88200, kz: 111000 }, urls = [];
const NOW = { v: { rain: 0.2, precipitation: 0.2, snowfall: 0, weather_code: 61, temperature_2m: 8, wind_speed_10m: 2, wind_direction_10m: 0 } };
globalThis.fetch = async url => { urls.push(String(url)); return /air-quality/.test(url) ? { ok: true, json: async () => ({ current: { pm2_5: 10, pm10: 20 } }) } : { ok: true, json: async () => ({ current: NOW.v }) }; };
const scene = new THREE.Scene();
const W = createWeatherSystem({ scene, origin: O, autoFetch: true });
await new Promise(r => setTimeout(r, 0));
assert.ok(urls.some(u => /current=[^&]*precipitation/.test(u)), 'asks for precipitation');
const meshes = []; scene.traverse(o => { if (o.isLineSegments || o.isPoints) meshes.push(o); });
const line = meshes.find(o => o.isLineSegments), pts = meshes.find(o => o.isPoints), N = line.geometry.attributes.position.count / 2;
const drawn = (m, per) => { W.update(0.1, null, 'noon'); return m.geometry.drawRange.count / per / N; };
const set = async v => { NOW.v = { ...NOW.v, ...v }; await W.syncLiveWeather(globalThis.fetch, [37.5, 127]); };
assert.equal(W.mode, 'rain');
const drizzle = drawn(line, 2); assert.ok(drizzle > .25 && drizzle < .4, 'drizzle ' + drizzle);
await set({ rain: 3, precipitation: 3 }); const mid = drawn(line, 2); assert.ok(mid > .6 && mid < .7, '3 mm/h ' + mid);
await set({ rain: 20, precipitation: 20 }); assert.equal(drawn(line, 2), 1, 'heavy rain');
// A sideways camera step should leave the rain in world space. A drop
// crossing the seam can wrap by exactly one full near or far volume.
const pos = line.geometry.attributes.position, color = line.geometry.attributes.color;
const point = new THREE.Vector3(0,20,0);
W.update(0, point);
const first = pos.array.slice();
W.update(0, point.set(1,20,0));
assert.equal(color.itemSize, 4);
for (let i=0; i<N; i++) {
  const x = pos.getX(i*2), delta = Math.abs(x - first[6*i]), radius = i%3 ? 14 : 48;
  assert.ok(Math.abs(x - 1) <= radius);
  assert.ok(delta < 1e-4 || Math.abs(delta - 2*radius) < 1e-4);
  assert.equal(color.getW(2*i+1), 0);
  assert.ok(pos.getY(i*2) < pos.getY(i*2+1));
}
W.update(0, point.set(20000,80,-9000));
for (let i=0; i<N; i++) assert.ok(Math.abs(pos.getX(i*2)-point.x)<=48 && Math.abs(pos.getZ(i*2)-point.z)<=48);
// 플레이어가 고른 비는 다
await set({ rain: .1, precipitation: .1 }); W.setWeather('wind', true); W.setWeather('rain', true);
assert.ok(drawn(line, 2) < .4, 'same mode as live counts as live');
// 눈: 시간당 1 cm면 70%쯤, 3 cm 넘으면 다
await set({ rain: 0, precipitation: 1, snowfall: 1, weather_code: 73, temperature_2m: -2 });
assert.equal(W.mode, 'snow'); const s1 = drawn(pts, 1); assert.ok(s1 > .65 && s1 < .75, 'snow 1 cm/h ' + s1);
await set({ snowfall: 4 }); assert.equal(drawn(pts, 1), 1);
W.setWeather('rain', true); assert.equal(drawn(line, 2), 1, 'rain chosen on a live snow day is full');
const src = fs.readFileSync(new URL('../public/app-ext/weather.js', import.meta.url), 'utf8');
assert.match(src, /lineGeo\.setDrawRange\(0, 2 \* Math\.round\(N \*/);
console.log('live-rain-amount OK');
