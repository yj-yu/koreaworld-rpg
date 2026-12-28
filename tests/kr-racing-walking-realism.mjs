// 전국 한국 스트리트 레이싱 코스, 레이싱 타이머/정리/중단 가드, 보행 물리(dt, NaN, lastRoof), 차량 조향 경계 검증
// Run: node tests/kr-racing-walking-realism.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createWalking } from '../src/walking.js';
import { createDrive } from '../public/app-ext/fleet-drive.js';
import { readLine, project, at } from '../public/racing/line-math.js';
import { setFleetSpecs } from '../src/fleet/specs.js';

// 1. 전국 한국 스트리트 레이싱 코스 데이터 검증 (서울 6 + 전국 4: 부산, 제주, 강릉, 대구)
{
  const rc = JSON.parse(fs.readFileSync('public/data/racing-circuits.json', 'utf8'));
  const rm = JSON.parse(fs.readFileSync('public/data/racing-meta.json', 'utf8'));
  const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
  const lines = JSON.parse(fs.readFileSync('public/data/racing-lines.json', 'utf8'));
  const O = manifest.origin;
  const toLL = (x, z) => [O.lat - z / O.kz, O.lon + x / O.kx];

  assert.ok(rc.circuits.length >= 10, `expected >= 10 circuits, got ${rc.circuits.length}`);
  assert.match(rm.modalHtml, /한국 스트리트 레이싱/, 'modal header reflects nationwide Korea racing');
  assert.ok(!/[\u00b7\u2013\u2014]/.test(JSON.stringify(rc) + JSON.stringify(rm)), 'no forbidden punctuation in racing JSON');

  const expectRegional = {
    'busan-gwangan-haeundae': [35.1, 35.2, 129.05, 129.2],
    'jeju-yongduam-iho': [33.45, 33.55, 126.4, 126.55],
    'gangneung-gyeongpo-anmok': [37.75, 37.85, 128.88, 128.98],
    'daegu-suseong-beomeo': [35.8, 35.9, 128.58, 128.68],
  };
  for (const [id, [la0, la1, lo0, lo1]] of Object.entries(expectRegional)) {
    const c = rc.circuits.find(x => x.id === id);
    assert.ok(c, `circuit present: ${id}`);
    assert.ok(c.checkpoints.length >= 7, `${id} has >= 7 checkpoints`);
    assert.ok(c.lengthM >= 4000 && c.lengthM <= 8000, `${id} lengthM ${c.lengthM}`);
    // 모든 체크포인트가 실제 해당 지역 위경도 범위 안에 있고, 방향(yaw)은 그 자리 도로(주행선)의 방향(모퉁이에서는 조금 비스듬하다), 길이는 도로를 따라 잰 길이
    const T = readLine(lines[id]), o = {}; let i = 0;
    const from = project(T, c.checkpoints[0].x, c.checkpoints[0].z).s;
    for (const [k, wp] of c.checkpoints.entries()) {
      const [la, lo] = toLL(wp.x, wp.z);
      assert.ok(la >= la0 && la <= la1 && lo >= lo0 && lo <= lo1, `${id} cp[${k}] in region (${la.toFixed(4)}, ${lo.toFixed(4)})`);
      const q = project(T, wp.x, wp.z, i, 260); i = q.i; at(T, q.s, o, i);
      const err = Math.abs(Math.atan2(Math.sin(wp.yaw - Math.atan2(-o.tx, -o.tz)), Math.cos(wp.yaw - Math.atan2(-o.tx, -o.tz))));
      assert.ok(err < 0.8, `${id} cp[${k}] yaw follows the road (err=${err.toFixed(3)})`);
      if (k === c.checkpoints.length - 1) assert.ok(Math.abs(q.s - from - c.lengthM) < c.lengthM * .04, `${id} lengthM matches the road (${(q.s - from).toFixed(0)} vs ${c.lengthM})`);
    }
  }
}

// 2. public/racing/racing.js 코드 가드 (dt 클램프, 비동기 spawn 중단 해제, 타이머 정리)
{
  const src = fs.readFileSync('public/racing/racing.js', 'utf8');
  assert.match(src, /raceSeq\+\+/, 'monotonic race sequence guard');
  assert.match(src, /if \(seq !== raceSeq\)/, 'aborts stale async race start and disposes loaded GLBs');
  assert.match(src, /clearTimers\(\)/, 'cancels pending fanfare/checkpoint timers on stopRace');
  assert.match(src, /dt = Mn\(\.1, Mx\(0, Number\(dt\) \|\| 0\)\)/, 'clamps dt in racing update');
  assert.ok(!/[\u00b7\u2013\u2014]/.test(src), 'no forbidden punctuation in racing.js');
}

// 3. src/walking.js 보행 물리, 계단/연석, dt 클램프, NaN 지반, null lastRoof 가드
{
  const P = new THREE.Vector3(0, 10, 0);
  const st = { pos: P, vy: 0, onGround: true, yaw: 0, camYaw: 0, walkPhase: 0, bike: false, walkMul: 1 };
  const keys = new Set();
  const velVec = new THREE.Vector3();
  const person = {
    position: new THREE.Vector3(),
    rotation: { set() {} },
    userData: { la: { rotation: { x: 0, z: 0 } }, ra: { rotation: { x: 0, z: 0 } }, ll: { rotation: { x: 0 } }, rl: { rotation: { x: 0 } } },
  };
  let groundY = 10, roofRet = -Infinity;
  const coll = {
    push() {},
    roadAt: () => -Infinity,
    roadCeilAt: () => Infinity,
    roofAt: () => roofRet,
    lastRoof: null,
    byChunk: new Map(),
  };
  const { updateWalk } = createWalking(
    [coll, st, { paraOpen: false }, { tod: 'noon' }, keys, velVec],
    [() => groundY, () => groundY, () => {}, () => person, () => [37.5665, 126.978], () => {}, () => {}],
    { t: Array(24).fill(''), lsK: ['r0', 'r1', 'r2', 'r3', 'r4', 'r5'] },
  );

  // dt = 0, 음수, NaN은 무시되고 위치 유지
  updateWalk(0); updateWalk(-1); updateWalk(NaN);
  assert.equal(P.y, 10);

  // 걷기 속도(1.4 m/s) 및 달리기 속도(5 m/s) 확인
  keys.add('KeyW');
  updateWalk(0.05);
  assert.ok(Math.abs(velVec.length() - 1.4) < 1e-6, `walk speed 1.4 m/s (${velVec.length()})`);
  keys.add('ShiftLeft');
  updateWalk(0.05);
  assert.ok(Math.abs(velVec.length() - 5.0) < 1e-6, `run speed 5.0 m/s (${velVec.length()})`);
  keys.clear();

  // 거대한 dt(5초 탭 전환)도 0.1초로 클램프되어 바닥 관통 방지
  groundY = 10; P.y = 10; st.vy = 0; st.onGround = true;
  keys.add('KeyW');
  const x0 = P.x, z0 = P.z;
  updateWalk(5.0);
  const moved = Math.hypot(P.x - x0, P.z - z0);
  assert.ok(moved <= 1.4 * 0.1 + 1e-6, `dt clamped to 0.1s (moved ${moved.toFixed(3)} m)`);
  keys.clear();

  // NaN 지반(미로딩 DEM 경계)에서도 추락하지 않고 유한 높이 유지
  groundY = NaN;
  updateWalk(0.05);
  assert.ok(Number.isFinite(P.y), `stays finite on NaN terrain (${P.y})`);
  groundY = 10; P.y = 10; st.onGround = true;

  // 점프 시 roofAt > P.y + 0.5 이고 lastRoof === null 이어도 크래시하지 않음
  roofRet = 12; coll.lastRoof = null;
  keys.add('Space');
  updateWalk(0.016);
  assert.ok(st.vy > 0 && Number.isFinite(st.vy), `safe jump with null lastRoof (vy=${st.vy})`);
  keys.clear();
}

// 4. public/app-ext/fleet-drive.js 차량 조향 경계/NaN 가드
{
  const specs = setFleetSpecs(JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8')).fleetSpecs);
  const carSpec = specs.roadster || Object.values(specs).find(s => s.kind === 'car');
  assert.ok(carSpec, 'roadster/car spec loaded');

  const go = (c, steer, dt) => { const D = createDrive(); D.step(c, carSpec, { acc: 0, brk: 0, rev: 0, steer, slope: 0, mu: 1, vmax: 99 }, dt); return D.S.r; };
  // dt <= 0, NaN dt: 그대로. NaN speed: 선 차로 읽는다
  for (const dt of [0, -.05, NaN]) { const c = { speed: 20, steer: 0, yaw: 0 }; assert.equal(go(c, 1, dt), 0); assert.deepEqual([c.speed, c.yaw], [20, 0]); }
  { const c = { speed: NaN, steer: 0, yaw: 0 }; assert.ok(Math.abs(go(c, 1, .016)) < 1e-9 && Math.abs(c.speed) < 1e-9); }

  // NaN steer 자동 복구
  const c1 = { speed: 25, steer: NaN, yaw: 0 }, c2 = { speed: 25, steer: 0, yaw: 0 };
  assert.ok(Math.abs(go(c1, 1, 1 / 60) - go(c2, 1, 1 / 60)) < 1e-12 && Number.isFinite(c1.steer), 'NaN steer recovered');
}

console.log('[PASS] kr-racing-walking-realism: nationwide Korean racing routes, racing guards, walking physics/bounds, vehicle steering guards');
process.exit(0);
