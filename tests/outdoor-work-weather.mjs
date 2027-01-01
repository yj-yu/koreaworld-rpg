// 옥외작업 기준(고용노동부): 체감 35 이상 14~17시 중지, 38 이상(폭염중대경보) 종일 중지, 한파(체감 -12 이하) 아침 작업은 9시부터.
// 공사장 트럭(freight site)과 도로 공사(roadworks)가 같은 heatStop을 씀
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { heatStop, HEAT_STOP, COLD_SHIFT, dlvStop } from '../public/traffic-ext/freight.js';
assert.equal(HEAT_STOP.all, 38); assert.deepEqual(COLD_SHIFT, { c: -12, h: 9 });
assert.equal(heatStop(15, 36), true); assert.equal(heatStop(10, 36), false, '35~38은 14~17시만');
assert.equal(heatStop(10, 38.5), true, '중대경보는 종일'); assert.equal(heatStop(18, 39), true);
assert.equal(heatStop(7.5, -13), true, '한파 아침 7시 반은 아직'); assert.equal(heatStop(9.5, -13), false, '9시부터 일함');
assert.equal(heatStop(7.5, -5), false); assert.equal(heatStop(7.5, undefined), false); assert.equal(heatStop(15, NaN), false);
globalThis.__game = { weather: { feelsC: -14 } }; assert.equal(heatStop(8), true); delete globalThis.__game;
const rw = readFileSync(new URL('../public/traffic-ext/roadworks.js', import.meta.url), 'utf8');
assert.match(rw, /workHours\(h\) && worksDay\(\) && !heatStop\(h\)/);
// 배달 오토바이: 눈, 빙판엔 멈춤(비는 달림). 차도 배달(freight meal)과 거리 장면 기사(npc-places)가 같은 규칙
assert.equal(dlvStop({ mode: 'snow' }), true); assert.equal(dlvStop({ mode: 'clear', icy: true }), true); assert.equal(dlvStop({ mode: 'rain' }), false); assert.equal(dlvStop(undefined), false);
assert.match(readFileSync(new URL('../public/traffic-ext/freight.js', import.meta.url), 'utf8'), /z === 'meal' \? !dlvStop\(\) &&/);
assert.match(readFileSync(new URL('../public/npc/npc-places.js', import.meta.url), 'utf8'), /dlStop = wx\(\) === 'snow' \|\| globalThis\.__game\?\.weather\?\.icy === true/);
console.log('outdoor-work-weather OK');
