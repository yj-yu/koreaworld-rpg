// 번들 밖 carjack 모듈 계약: 사양에 크기가 빠진 차, 교통 차, 길거리 물체와 부딪혀도 플레이어 위치가 유한해야 한다(NaN이면 화면이 검게 됨).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../src/three-ns.js';

const listeners = {};
const el = () => ({ style: {}, classList: { contains: () => false }, append() {}, appendChild() {}, blur() {}, set textContent(v) {}, get textContent() { return ''; } });
globalThis.document = { createElement: el, body: el(), activeElement: null, baseURI: 'http://x/', head: el() };
globalThis.addEventListener = (k, f) => { (listeners[k] ||= []).push(f); };
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.fetch = () => Promise.reject(new Error('offline'));
const scene = new THREE.Scene();
const agent = { active: true, edge: {}, model: 'avante', len: 4.7, wid: 1.85, isBus: false, motion: new Float64Array(14) };
agent.motion.set([0, 0, 0, 0, 3, 0, 0, 1, 0, Math.PI / 2], 0);
const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.1, 9).translate(0, 4.5, 0), new THREE.MeshBasicMaterial(), 1);
pole.name = 'streetlights'; pole.setMatrixAt(0, new THREE.Matrix4().makeTranslation(-2, 0, 0)); scene.add(pole);
// 로딩 전 대체 객체처럼 currentSpec에 길이,폭이 없다
const fleet = { currentSpec: { kind: 'car' }, currentId: 'avante', specs: {}, root: new THREE.Group() };
globalThis.window = { __game: { traffic: { agents: [agent] }, fleet, scene, manifest: { origin: { lat: 37.5, lon: 127, kx: 88000, kz: 111000 } } } };
const st = { mode: 'walk', pos: new THREE.Vector3(0.5, 0, 0), vy: 0, yaw: 0, onGround: true, camYaw: 0, camPitch: 0.3, car: { pos: new THREE.Vector3(0.3, 0, 0.2), yaw: 0, speed: 0 } };
const person = new THREE.Group();
const src = fs.readFileSync('public/carjack/carjack.js', 'utf8');
assert.ok(!/^import /m.test(src), 'carjack.js must not import bundled modules');
const { createCarjack } = await import('../public/carjack/carjack.js');
const cj = createCarjack({ THREE, st, keys: new Set(), camera: new THREE.PerspectiveCamera(), velVec: new THREE.Vector3(), toast() {}, getPerson: () => person, setMode: m => { st.mode = m; }, surfaceAt: () => 0, coll: { push: () => null } });
for (let i = 0; i < 120; i++) { cj.update(1 / 60); st.pos.x += 0.05; st.onWalk(person, true); }
assert.ok([st.pos.x, st.pos.y, st.pos.z, st.car.pos.x, st.car.pos.z].every(Number.isFinite), 'player/car position must stay finite');
// 정면으로 걸어 들어가도 교통 차 안으로 들어가지 않는다 (차 폭 절반 + 반지름)
st.pos.set(3, 0, -3);
for (let i = 0; i < 60; i++) { st.pos.z += 0.1; st.onWalk(person, true); }
assert.ok(Math.abs(st.pos.z) >= 0.92 + 0.35 || Math.abs(st.pos.x - 3) >= 2.3, `walked into a car: ${st.pos.toArray()}`);
// NaN이 들어와도 마지막 정상 위치로 되돌린다
st.pos.x = NaN; st.onWalk(person, false);
assert.ok(Number.isFinite(st.pos.x), 'NaN guard must restore position');
assert.ok(cj.obstacles.length >= 1, 'streetlight obstacle indexed');
console.log(`[PASS] carjack: finite positions with spec-less car, car blocks walking, NaN guard, ${cj.obstacles.length} prop obstacles`);
