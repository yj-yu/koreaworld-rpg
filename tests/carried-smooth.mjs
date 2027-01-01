// 남이 모는 헬기와 차에 실려 갈 때(public/life/carried.js) 몸과 카메라가 한 프레임 늦지 않는다. node tests/carried-smooth.mjs
// 예전에는 헬기가 움직이기 전의 자리를 따라가서, 시속 259 km에서 프레임이 16 ms와 33 ms로 섞이면 헬기가 화면에서 1.2 m씩 앞뒤로 튀었다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { carry } from '../public/life/carried.js';

const st = { mode: 'walk', pos: new THREE.Vector3(0, 100, 0), camYaw: 0, camDist: 7, yaw: 0, lastMouse: 0 }, ag = { active: true, spawnN: 1, motion: new Float64Array(16) };
globalThis.__game = { st, velVec: new THREE.Vector3(), getPerson: () => null };
const H = { z: 0 }, ride = carry({ ag, air: true, pose: () => ({ x: 0, y: 100, z: H.z, yaw: 0 }) });
assert.ok(ride && st.seat.air, 'the ride starts, in the air');

// 게임의 한 프레임과 같은 순서: walking.js가 seat(dt), 교통이 헬기를 옮기고, main.js가 late(dt), 그다음 카메라
const V = 72, gaps = [];
for (let i = 0; i < 200; i++) { const dt = i % 3 ? 1 / 60 : 1 / 30; assert.equal(st.seat(dt), true); H.z += V * dt; st.seat.late(dt); gaps.push(H.z - st.pos.z); }
assert.ok(Math.max(...gaps.map(Math.abs)) < 1e-9, `the craft moves ${Math.max(...gaps)} m in the picture`);
assert.ok(Math.abs(st.seat.vel.z - V) < 1e-6, 'the speed is known to the map loader and the crowd');
ride.end('there'); assert.equal(st.seat, null);

const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), frame = main.slice(main.indexOf('function stepWorld'));
const [traffic, late, camera] = ["part('traffic'", "piece('seat', st.seat.late, dt)", "piece('camera'"].map(s => frame.indexOf(s));
assert.ok(traffic > 0 && traffic < late && late < camera, 'main.js: traffic, then the seat, then the camera');
console.log('[PASS] carried in a helicopter at 72 m/s with uneven frames: the picture holds still');
