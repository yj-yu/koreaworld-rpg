// 번들 밖 모듈(public/app-ext, src/lazy-entry.js 가 URL로 불러 make(의존성)을 부름; node 테스트,스크립트는 src 의 같은 이름 파일이 같은 make 를 불러 같은 이름으로 내보냄)
// 플레이어 차량 파손 (2026-12-10): 내구도, 흰 연기 → 검은 연기 → 불 → 폭발, 폭발 뒤 탈출.
// 입자는 InstancedMesh 1개(구 20면), 폭발 섬광은 메시 1개. 둘 다 쓸 때만 보인다. 외부 에셋 없음.
export default function make(__lib) {
const { THREE, lifeText } = __lib;

const { max, random, sin, cos, abs } = Math;
const N = 72;

// 하늘 기체(c.smoke 가 있음)는 말과 연기 자리가 다르다
const AIR = { fire: '🔥 기체가 크게 부서졌습니다. 곧 불이 붙을 수 있어요', boom: '💥 기체가 폭발했습니다! 다시 부르면 새 기체가 옵니다', fixed: '🔧 새 기체를 불러왔습니다' };
const BOAT = { fire: '🌊 배에 물이 새기 시작했어요. 가까운 항구로 가세요', boom: '🌊 배가 가라앉고 있어요', fixed: '🔧 새 차를 불러왔습니다' };
function createCarDamage({ scene, st, onToast, onWreck }) {
  const geo = new THREE.SphereGeometry(0.5, 7, 5), mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.62, depthWrite: false });
  const puffs = Object.assign(new THREE.InstancedMesh(geo, mat, N), { frustumCulled: false, name: 'car-damage-fx', renderOrder: 3 });
  // 투명 물(강,호수 renderOrder 1~2, 깊이 씀)보다 뒤에 그려야 깊이 안 쓰는 연기가 물에 덮여 물이 연기를 뚫고 보이지 않는다.
  puffs.count = 0; puffs.setColorAt(0, new THREE.Color()); scene.add(puffs);
  // every slot starts spent (t = life): with t 0 the first update drew all 72 as puffs at the world origin, and they stayed drawn for good once the player got out of the car within a second
  const P = Array.from({ length: N }, () => ({ t: 1, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s0: 1, s1: 2, c: new THREE.Color() }));
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  let next = 0, emitT = 0, warned = 0, lastX = NaN, lastZ = NaN, wreckT = 0;
  const car = () => st.car, say = k => onToast?.(car().boat ? BOAT[k] : car().smoke ? AIR[k] : lifeText(k));

  function emit(x, y, z, hex, s0, s1, life, vy = 1.6, spread = 0.6) {
    const p = P[next]; next = (next + 1) % N;
    Object.assign(p, { t: 0, life, x, y, z, vx: (random() - 0.5) * spread, vy: vy * (0.7 + random() * 0.6), vz: (random() - 0.5) * spread, s0, s1 });
    p.c.setHex(hex);
  }

  function reset() {
    warned = 0; wreckT = 0;
    const c = car(); if (!c) return;
    c.hp = 100; c.wrecked = false;
  }

  // 충돌 세기 imp(m/s)와 부딪힌 방향(nx,nz: 차에서 바깥쪽, 월드)으로 내구도를 깎고 그 자리에 파편 먼지를 날린다.
  function hit(imp, nx = 0, nz = 0, percent) {
    const c = car(); if (!c || c.wrecked) return;
    if (imp > 0) globalThis.__koopSfx?.hit?.(imp); // 충돌 소리(public/sfx, 효과음을 켰을 때만 있음)
    if (percent == null ? imp < 3.5 : percent <= 0) return;
    c.hp = max(0, (c.hp ?? 100) - (percent ?? (imp - 3) * 2.4));
    if (c.hp < 35 && !warned) { warned = 1; say('fire'); }
  }

  function explode() {
    const c = car();
    // 하늘에서 터진 기체는 가던 속도로 떨어진다(fleet-contacts.js fall)
    if (c.smoke) { c.kickX = (c.kickX || 0) - sin(c.yaw) * c.speed; c.kickZ = (c.kickZ || 0) - cos(c.yaw) * c.speed; }
    c.wrecked = true; c.hp = 0; c.speed = 0; wreckT = 0;
    if (c.boat) { // 배는 터지지 않고 물이 차 가라앉는다
      for (let i = 0; i < 30; i++) emit(c.pos.x, c.pos.y + .3, c.pos.z, 0xe4eef2, .5, 2.4, 1.2 + random(), .9, 2.2);
      return say('boom');
    }
    for (let i = 0; i < 40; i++) emit(c.pos.x, c.pos.y + 0.8, c.pos.z, i < 8 ? 0xfff0a0 : i % 3 ? 0xff7a1a : 0x2a2522, i < 8 ? 2 : 0.5, i < 8 ? 7 : 2.6, i < 8 ? 0.35 : 1.4 + random(), 4.5, i < 8 ? 1 : 7);
    if (!(c.agl > 1)) c.vy = 6; // 차체가 들썩인다
    say('boom');
  }

  function update(dt) {
    const c = car(); if (!c?.pos) return;
    // 멀리 순간 이동(차 다시 부르기)하거나 폭발한 차에 다시 타면 수리
    const far = 15 + 2 * dt * (abs(c.speed || 0) + abs(c.kickX || 0) + abs(c.kickZ || 0)); // 빠른 기체는 한 프레임에 15 m 넘게 간다
    const moved = !c.boat && Number.isFinite(lastX) && (abs(c.pos.x - lastX) > far || abs(c.pos.z - lastZ) > far);
    lastX = c.pos.x; lastZ = c.pos.z;
    if ((moved && (c.hp ?? 100) < 100) || (c.wrecked && st.mode === 'drive' && wreckT > 1.5)) { say('fixed'); reset(); onRepair?.(); return; }
    const hp = c.hp ?? 100;
    if (!c.wrecked && hp < 15 && hp > 0) c.hp = max(0, hp - dt * 4.5);
    if (!c.wrecked && hp <= 0) explode();
    if (c.wrecked) { wreckT += dt; if (wreckT > 0.6 && wreckT - dt <= 0.6 && st.mode === 'drive') onWreck?.(); }
    // 엔진룸(차 앞쪽)에서 연기,불
    if (c.boat ? hp < 35 && !c.wrecked : hp < 60 || c.wrecked) {
      emitT -= dt;
      if (emitT <= 0) {
        emitT = c.wrecked ? 0.09 : hp < 15 ? 0.05 : hp < 35 ? 0.1 : 0.2;
        const fx = -sin(c.yaw), fz = -cos(c.yaw), [s, up, f] = c.smoke || [0, 1.05, 1.5], x = c.pos.x + fx * f - fz * s, z = c.pos.z + fz * f + fx * s, y = c.pos.y + up;
        if (!c.boat && hp < 15 && !c.wrecked || (c.wrecked && wreckT < 12 && random() < 0.5)) emit(x, y, z, random() < 0.5 ? 0xff8c1a : 0xffc23a, 0.35, 0.1, 0.5, 2.2, 0.5);
        emit(x, y + 0.2, z, hp < 35 || c.wrecked ? 0x26282b : 0xcfd2d4, 0.3, 1.8, 2.2, 1.4, 0.9);
      }
    }
    let n = 0;
    for (const p of P) {
      if (p.t >= p.life) continue;
      p.t += dt; if (p.t >= p.life) continue;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy *= 1 - dt * 0.4;
      const f = p.t / p.life, sc = p.s0 + (p.s1 - p.s0) * f;
      puffs.setMatrixAt(n, m4.makeScale(sc, sc, sc).setPosition(p.x, p.y, p.z));
      puffs.setColorAt(n, col.copy(p.c).multiplyScalar(1 - f * 0.35));
      n++;
    }
    puffs.count = n; puffs.visible = n > 0;
    if (n) { puffs.instanceMatrix.needsUpdate = true; puffs.instanceColor.needsUpdate = true; }
  }

  let onRepair = null;
  return {
    hit, update, reset,
    set onRepair(fn) { onRepair = fn; },
    dispose() { scene.remove(puffs); puffs.dispose(); geo.dispose(); mat.dispose(); },
  };
}
return { createCarDamage };
}
