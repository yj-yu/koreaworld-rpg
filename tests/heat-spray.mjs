// 폭염 물 뿌리기: 체감온도 33도 이상(폭염주의보 기준)이면 12~16시에 지방 도시 주황 트럭(sweeper 칸)이 큰길에 물을 뿌리며 돈다
// (서울시 폭염 대책 물청소 12~16시 집중 살수, 다른 시도도 같다고 봄, 추정). 솔 대신 앞에 물보라, 속도 SPRAY_V
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createNightServices, heatDuty, HEAT_C, HEAT_H, SPRAY_V, SV, PLOW_V } from '../public/traffic-ext/night-services.js';

assert.deepEqual(HEAT_H, [12, 16]); assert.equal(HEAT_C, 33);
assert.equal(heatDuty(14, { feelsC: 34 }), true);
assert.equal(heatDuty(14, { feelsC: 31 }), false);
assert.equal(heatDuty(9, { feelsC: 36 }), false, '아침은 아님');
assert.equal(heatDuty(16.5, { feelsC: 36 }), false);
assert.equal(heatDuty(13, { liveData: { tempC: 35 } }), true, '체감 없으면 기온');
assert.equal(heatDuty(13, null), false);
assert.ok(SPRAY_V > SV && SPRAY_V < PLOW_V);

const scene = new THREE.Scene(), NS = createNightServices({ THREE, scene });
const edge = { c: 1, L: 200 }, ag = { kind: 'sweeper', active: true, edge, slot: 1, len: 8, wid: 2.4, motion: new Float64Array([0, 5, 0, 0, 10, 0, 20, 1, 0]) };
const ctx = { agents: [ag], edgesNear: () => [], unseen: () => true, place: () => false };
const G = globalThis.__game = { weather: { mode: 'clear', feelsC: 28 } };
NS.update(.1, 100, 0, 0, 14, ctx);
assert.equal(NS.on('sweep'), false, '덥지 않은 한낮엔 없음');
G.weather = { mode: 'clear', feelsC: 35 };
NS.update(.1, 101, 0, 0, 14, ctx);
assert.equal(NS.on('sweep'), true); assert.equal(NS.stats.sprays, 1); assert.equal(NS.stats.plows, 0);
const fn = scene.getObjectByName('regional-water-spray');
assert.ok(fn && fn.visible && fn.count === 1, '물보라 하나');
{ const br = scene.getObjectByName('regional-sweeper-brushes'); assert.ok(!br || (br.count === 0 && !br.visible), '솔 없음'); }
const p = new THREE.Vector3(), M = new THREE.Matrix4(); fn.getMatrixAt(0, M); p.setFromMatrixPosition(M);
assert.ok(Math.abs(p.x - 14) < 1e-6 && Math.abs(p.z - 20) < 1e-6, '트럭 앞');
ag.ns ||= { kind: 'sweeper', gd: 30, t: 0 };
assert.equal(NS.speed(ag, edge, 50, 15, .1, 101), SPRAY_V);
// 저녁이 되면 그침
NS.update(.1, 102, 0, 0, 18, ctx);
assert.equal(NS.on('sweep'), false); assert.equal(fn.visible, false);
NS.dispose(); assert.equal(scene.children.length, 0);
delete globalThis.__game;
console.log('heat-spray OK');
