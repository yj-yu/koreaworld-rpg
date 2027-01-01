// 한파 작업시간 조정: 체감온도 -12도 이하(한파경보 수준)면 지방 도시 새벽 거리 청소(4:30~7:00)를 9:00~11:30으로 미룬다
// (고용노동부 한파 대책 06시 -> 09시 조정, 시간 길이는 같게 둠, 추정). 쓰레기 수거 시간은 그대로.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createNightServices, coldShift, sweepHours, SWEEP_H, SWEEP_COLD_H, COLD_C } from '../public/traffic-ext/night-services.js';

assert.equal(COLD_C, -12); assert.deepEqual(SWEEP_COLD_H, [9, 11.5]);
assert.equal(SWEEP_COLD_H[1] - SWEEP_COLD_H[0], SWEEP_H[1] - SWEEP_H[0], '시간 길이 같음');
assert.equal(coldShift({ feelsC: -13 }), true);
assert.equal(coldShift({ feelsC: -12 }), true);
assert.equal(coldShift({ feelsC: -11.9 }), false);
assert.equal(coldShift({ liveData: { tempC: -15 } }), true, '체감 없으면 기온');
assert.equal(coldShift(null), false);
assert.equal(sweepHours({ feelsC: 0 }), SWEEP_H);
assert.equal(sweepHours({ feelsC: -14 }), SWEEP_COLD_H);

const scene = new THREE.Scene(), NS = createNightServices({ THREE, scene });
const ctx = { agents: [], edgesNear: () => [], unseen: () => true, place: () => false };
const G = globalThis.__game = { weather: { mode: 'clear', feelsC: -3 } };
NS.update(.1, 100, 0, 0, 5, ctx); assert.equal(NS.on('sweep'), true, '보통 날 새벽 청소');
NS.update(.1, 101, 0, 0, 10, ctx); assert.equal(NS.on('sweep'), false, '보통 날 10시 없음');
G.weather = { mode: 'clear', feelsC: -15 };
NS.update(.1, 102, 0, 0, 5, ctx); assert.equal(NS.on('sweep'), false, '한파 새벽은 쉼');
NS.update(.1, 103, 0, 0, 10, ctx); assert.equal(NS.on('sweep'), true, '한파엔 10시에 청소');
NS.update(.1, 104, 0, 0, 12, ctx); assert.equal(NS.on('sweep'), false);
G.weather = { mode: 'snow', feelsC: -15 };
NS.update(.1, 105, 0, 0, 5, ctx); assert.equal(NS.on('sweep'), true, '눈 오면 제설은 그대로');
NS.dispose?.();
console.log('cold-sweep ok');
