// 플레이어 차량 파손 (2026-12-10): 내구도, 찌그러짐(부품 밀림), 흰 연기 → 검은 연기 → 불 → 폭발, 폭발 뒤 탈출.
// 입자는 InstancedMesh 1개(구 20면), 폭발 섬광은 메시 1개. 둘 다 쓸 때만 보인다. 외부 에셋 없음.
import * as THREE from '../three-ns.js';
import { blast } from '../traffic/street-life.js';

const { min, max, random, sin, cos, PI, abs } = Math;
const N = 72;

export function createCarDamage({ scene, st, onToast, onWreck }) {
  const geo = new THREE.SphereGeometry(0.5, 7, 5), mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.62, depthWrite: false });
  const puffs = Object.assign(new THREE.InstancedMesh(geo, mat, N), { frustumCulled: false, name: 'car-damage-fx' });
  puffs.count = 0; puffs.setColorAt(0, new THREE.Color()); scene.add(puffs);
  const flashMat = new THREE.MeshBasicMaterial({ color: 0xffa030, transparent: true, opacity: 0.9, depthWrite: false });
  const flash = Object.assign(new THREE.Mesh(geo, flashMat), { visible: false, name: 'car-explosion' });
  scene.add(flash);
  const P = Array.from({ length: N }, () => ({ t: 0, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s0: 1, s1: 2, c: new THREE.Color() }));
  const m4 = new THREE.Matrix4(), v = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), col = new THREE.Color();
  let next = 0, emitT = 0, flashT = 0, model = null, dents = [], warned = 0, lastX = NaN, lastZ = NaN, wreckT = 0, burnT = 0;
  const car = () => st.car;

  function emit(x, y, z, hex, s0, s1, life, vy = 1.6, spread = 0.6) {
    const p = P[next]; next = (next + 1) % N;
    Object.assign(p, { t: 0, life, x, y, z, vx: (random() - 0.5) * spread, vy: vy * (0.7 + random() * 0.6), vz: (random() - 0.5) * spread, s0, s1 });
    p.c.setHex(hex);
  }

  function reset(m) {
    model = m; dents = []; warned = 0; wreckT = 0; burnT = 0;
    const c = car(); if (!c) return;
    c.hp = 100; c.wrecked = false;
  }

  // 충돌 세기 imp(m/s)와 부딪힌 방향(nx,nz: 차에서 바깥쪽, 월드)으로 내구도를 깎고 가까운 부품을 안쪽으로 민다.
  function hit(imp, nx = 0, nz = 0) {
    const c = car(); if (!c || c.wrecked || imp < 3.5) return;
    c.hp = max(0, (c.hp ?? 100) - (imp - 3) * 2.4);
    if (model && imp > 6) {
      const yaw = c.yaw, lz = -nx * sin(yaw) - nz * cos(yaw), lx = -nx * cos(yaw) + nz * sin(yaw); // 모델 기준(+Z가 앞)
      let best = null, bd = Infinity;
      for (const o of model.children) {
        if (!o.isMesh || dents.length > 24) continue;
        o.geometry.boundingSphere || o.geometry.computeBoundingSphere();
        const b = o.geometry.boundingSphere.center, d = (b.x + o.position.x - lx * 2.2) ** 2 + (b.z + o.position.z - lz * 2.2) ** 2;
        if (d < bd) { bd = d; best = o; }
      }
      if (best) {
        const k = min(0.12, imp * 0.006);
        best.position.x -= lx * k; best.position.z -= lz * k; best.rotation.z += (random() - 0.5) * k; best.rotation.x += (random() - 0.5) * k * 0.6;
        dents.push(best);
      }
    }
    const x = c.pos.x + nx * 1.6, z = c.pos.z + nz * 1.6;
    for (let i = 0; i < min(10, imp * 0.6); i++) emit(x, c.pos.y + 0.6, z, i & 1 ? 0xd8d2c8 : 0x9aa0a6, 0.15, 0.5, 0.5, 2.5, 4);
    if (c.hp < 60 && warned < 1) { warned = 1; onToast?.('💨 엔진에서 연기가 납니다'); }
    else if (c.hp < 30 && warned < 2) { warned = 2; onToast?.('🔥 차가 크게 부서졌습니다. 곧 불이 붙을 수 있어요'); }
  }

  function explode() {
    const c = car();
    c.wrecked = true; c.hp = 0; c.speed = 0; flashT = 0.0001; wreckT = 0;
    flash.visible = true; flash.position.set(c.pos.x, c.pos.y + 1, c.pos.z);
    for (let i = 0; i < 26; i++) emit(c.pos.x, c.pos.y + 0.8, c.pos.z, i % 3 ? 0xff7a1a : 0x2a2522, 0.5, 2.6, 1.4 + random(), 4.5, 7);
    c.vy = 6; // 차체가 들썩인다
    if (model) model.traverse(o => { if (o.isMesh && o.material && !o.userData.burnt) { o.material = o.material.clone(); o.material.color?.multiplyScalar(0.18); o.userData.burnt = 1; } });
    onToast?.('💥 차량이 폭발했습니다! 차를 다시 부르면 새 차가 옵니다');
    blast(c.pos.x, c.pos.z);
  }

  function update(dt) {
    const c = car(); if (!c?.pos) return;
    // 멀리 순간 이동(차 다시 부르기)하거나 폭발한 차에 다시 타면 수리
    const moved = Number.isFinite(lastX) && (abs(c.pos.x - lastX) > 15 || abs(c.pos.z - lastZ) > 15);
    lastX = c.pos.x; lastZ = c.pos.z;
    if ((moved && ((c.hp ?? 100) < 100 || dents.length)) || (c.wrecked && st.mode === 'drive' && wreckT > 1.5)) { onToast?.('🔧 새 차를 불러왔습니다'); reset(null); onRepair?.(); return; }
    const hp = c.hp ?? 100;
    if (!c.wrecked && hp < 15 && hp > 0) { burnT += dt; c.hp = max(0, hp - dt * 4.5); }
    if (!c.wrecked && hp <= 0 && burnT > 0) explode();
    if (c.wrecked) { wreckT += dt; if (wreckT > 0.6 && wreckT - dt <= 0.6 && st.mode === 'drive') onWreck?.(); }
    // 엔진룸(차 앞쪽)에서 연기,불
    if (hp < 60 || c.wrecked) {
      emitT -= dt;
      if (emitT <= 0) {
        emitT = c.wrecked ? 0.09 : hp < 15 ? 0.05 : hp < 35 ? 0.1 : 0.2;
        const fx = -sin(c.yaw), fz = -cos(c.yaw), x = c.pos.x + fx * 1.5, z = c.pos.z + fz * 1.5, y = c.pos.y + 1.05;
        if (hp < 15 && !c.wrecked || (c.wrecked && wreckT < 12 && random() < 0.5)) emit(x, y, z, random() < 0.5 ? 0xff8c1a : 0xffc23a, 0.35, 0.1, 0.5, 2.2, 0.5);
        emit(x, y + 0.2, z, hp < 35 || c.wrecked ? 0x26282b : 0xcfd2d4, 0.3, 1.8, 2.2, 1.4, 0.9);
      }
    }
    let n = 0;
    for (const p of P) {
      if (p.t >= p.life) continue;
      p.t += dt; if (p.t >= p.life) continue;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy *= 1 - dt * 0.4;
      const f = p.t / p.life, sc = p.s0 + (p.s1 - p.s0) * f;
      puffs.setMatrixAt(n, m4.compose(v.set(p.x, p.y, p.z), q, s.set(sc, sc, sc)));
      puffs.setColorAt(n, col.copy(p.c).multiplyScalar(1 - f * 0.35));
      n++;
    }
    puffs.count = n; puffs.visible = n > 0;
    if (n) { puffs.instanceMatrix.needsUpdate = true; puffs.instanceColor.needsUpdate = true; }
    if (flashT > 0) {
      flashT += dt; const f = flashT / 0.55, r = 1 + f * 7;
      flash.scale.set(r, r * 0.8, r); flashMat.opacity = max(0, 0.9 * (1 - f));
      if (f >= 1) { flashT = 0; flash.visible = false; }
    }
  }

  let onRepair = null;
  return {
    hit, update, reset, explode,
    set onRepair(fn) { onRepair = fn; },
    get hp() { return car()?.hp ?? 100; },
    dispose() { scene.remove(puffs, flash); puffs.dispose(); geo.dispose(); mat.dispose(); flashMat.dispose(); },
  };
}
