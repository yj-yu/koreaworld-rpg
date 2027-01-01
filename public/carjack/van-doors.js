// 내가 모는 119 구급차의 뒷문 (번들 밖 모듈). carjack.js가 환자를 싣고 내릴 때 부른다.
// 플레이어 구급차는 거리의 119 구급차와 같은 모형이라 traffic-ext/ambulance-kit.js가 여는 문, 환자실, 들것을 그대로 쓴다.
// 문이 열린 동안만 그 모습을 놓고 원래 차를 숨긴다. 대원 없이 문이 열리고 환자가 들것에 오르는 것은 단순화다.
import { openVan, createStretcher, createGear, BED, FLOOR } from '../traffic-ext/ambulance-kit.js';

const { min, max, sin, cos, PI } = Math;
const SWING = 1.1, STAY = 1.2, ROLLING = 1.5; // 문이 도는 시간(초), 다 열린 채 두는 시간(초), 이보다 빨리 달리면 닫는다(m/s)
const INSIDE = -1.16, LOW = .30, HEAD = .16;  // 실은 들것의 자리(차 가운데에서 앞뒤 m)와 높이, 머리끝에서 들것 끝까지(m)

/** env: { THREE, scene, root: () => 내 차의 묶음, source: () => 거리 구급차 배치(rIM이 있는 것), veil: 켜면 원래 차를 숨긴다 } */
export function createVanDoors({ THREE, scene, root, source, veil }) {
  const place = new THREE.Matrix4(), turn = new THREE.Matrix4().makeRotationY(PI), at = new THREE.Vector3();
  let mat = null, van = null, bed = null, gear = null, k = 0, goal = 0, stay = 0, pax = null, sig = [0];
  const pose = m => { const r = root(); r.updateMatrixWorld(true); return m.multiplyMatrices(r.matrixWorld, turn); };
  const sound = open => globalThis.__koopSfx?.cue?.(open ? 'door_open' : 'door_close', .5, place.elements[12], place.elements[14], { rate: .85 });
  function start() {
    const im = source(); if (!im?.rIM || !root()) return false;
    pose(place); mat ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72 });
    van = openVan(THREE, scene, { slot: 0, im: { rIM: im.rIM, sigA: sig, getMatrixAt: (i, m) => m.copy(place) } }, mat, (ag, on) => veil(on));
    bed = createStretcher(THREE, mat); bed.set(LOW, 1); gear = createGear(THREE, scene, mat, van, [bed.o]); return true;
  }
  function stop() { if (!van) return; van.dispose(); gear.dispose(); bed.dispose(); van = bed = gear = null; k = goal = 0; pax?.done?.(); pax = null; }
  return {
    get open() { return k; }, get busy() { return !!van; },
    /** 뒷문을 연다. body: 들것에 누일 사람(Object3D), empty: 들것이 병원으로 나간 뒤라 비어 있다. 열지 못하면 false */
    swing({ empty = false } = {}) { if (!van && !start()) return false; if (!goal) sound(true); goal = 1; stay = STAY; bed.o.visible = !empty; return true; },
    /** 환자를 들것에 누인다. done: 문이 닫혀 더 보이지 않을 때 */
    lay(body, done) { if (!van) return false; pax = { body, done }; return true; },
    stop,
    step(dt, speed, flash) {
      if (!van) return;
      if (Math.abs(speed) > ROLLING) stay = 0;
      if (goal && k >= 1 && (stay -= dt) <= 0 || goal && stay <= 0 && k > 0) { goal = 0; sound(false); }
      k = max(0, min(1, k + (goal ? 1 : -1) * dt / SWING));
      if (!goal && !k) return stop();
      pose(van.root.matrix); van.root.matrixWorldNeedsUpdate = true; place.copy(van.root.matrix);
      const e = place.elements, yaw = Math.atan2(e[8], e[10]); sig[0] = flash;
      bed.o.position.copy(at.set(0, FLOOR, INSIDE).applyMatrix4(place)); bed.o.rotation.y = yaw;
      if (pax) { const s = INSIDE - BED / 2 + HEAD; pax.body.position.copy(at.set(0, FLOOR + LOW + .09, s).applyMatrix4(place)); pax.body.rotation.set(-PI / 2, yaw + PI, 0, 'YXZ'); }
      van.swing(k); van.step(); gear.step();
    },
  };
}
