// 통합 차량 · 항공 플릿 & 낙하산 매니저 (T22 — gwanak-rpg 플릿 + 경비행기 · 헬기 · 낙하산)
import * as THREE from '../three-ns.js';
import { FleetSpecs, FLEET_ORDER, setFleetSpecs } from './specs.js';
import * as FleetModels from './models.js';
import { createCessna, createHeli, createParachute, updateAircraft } from './aircraft.js';
import { disposeObject3D } from '../zero-hitch.js';

export { FleetSpecs, FLEET_ORDER, setFleetSpecs };
export { loadFleetPack } from './models.js';

export function createFleetManager({ scene, st, coll, heightAt, surfaceAt, clampWorld, onToast, onModeChange }) {
  const sAt = surfaceAt || heightAt;
  const vehicleRoot = new THREE.Group();
  vehicleRoot.name = 'player-vehicle';
  scene.add(vehicleRoot);

  let currentId = 'avante';
  let activeModel = null;
  let sirenOn = false;
  let sirenPhase = 0;
  let paraMesh = null;
  let paraOpen = false;
  let garageOpen = false;

  const isAircraft = id => {
    const k = FleetSpecs[id]?.kind;
    return k === 'plane' || k === 'heli';
  };

  function buildInnerModel(id) {
    if (id === 'cessna') return createCessna();
    if (id === 'heli') return createHeli();
    return FleetModels.create(id);
  }

  function selectVehicle(id, silent = false) {
    if (!FleetSpecs[id]) id = 'avante';
    currentId = id;
    if (activeModel) {
      vehicleRoot.remove(activeModel);
      disposeObject3D(activeModel);
      activeModel = null;
    }
    const model = buildInnerModel(id);
    // gwanak-rpg 차량·항공 모델은 코가 +Z이므로 엔진 진행 방향(-Z)에 맞춰 Y=π 회전
    model.rotation.y = Math.PI;
    vehicleRoot.add(model);
    activeModel = model;

    const c = st.car;
    c.id = id;
    c.speed = 0;
    c.steer = 0;
    c.pitch = 0;
    c.roll = 0;
    c.vy = 0;
    const g = sAt(c.pos.x, c.pos.z, c.pos.y);
    if (!isAircraft(id) || c.pos.y < g) c.pos.y = g;
    vehicleRoot.position.copy(c.pos);
    vehicleRoot.rotation.set(0, c.yaw, 0);

    renderGarageSelection();
    if (!silent) {
      const sp = FleetSpecs[id];
      onToast?.(`${sp.icon} ${sp.name} 선택`);
    }
    return FleetSpecs[id];
  }

  function toggleSiren() {
    if (currentId !== 'ioniq5police') {
      onToast?.('💡 경광등은 아이오닉 5 순찰차에서 작동해요 (V 키로 변경)');
      return false;
    }
    sirenOn = !sirenOn;
    onToast?.(sirenOn ? '🚨 순찰차 경광등 ON' : '🚓 순찰차 경광등 OFF');
    return sirenOn;
  }

  function updateSirenVisual(dt) {
    if (!activeModel || currentId !== 'ioniq5police') return;
    const red = activeModel.getObjectByName('patrol-red');
    const blue = activeModel.getObjectByName('patrol-blue');
    if (!red || !blue) return;
    if (!sirenOn) {
      red.visible = false;
      blue.visible = false;
      return;
    }
    sirenPhase += dt * 11;
    const toggle = (Math.floor(sirenPhase) % 2) === 0;
    red.visible = toggle;
    blue.visible = !toggle;
  }

  function deployParachute(person, force = false) {
    if (paraOpen) return true;
    const altAbove = st.pos.y - sAt(st.pos.x, st.pos.z, st.pos.y);
    if (!force && (st.onGround || altAbove < 5.5)) return false;
    if (!paraMesh) {
      paraMesh = createParachute();
    }
    if (paraMesh.parent !== person) person.add(paraMesh);
    paraMesh.visible = true;
    paraOpen = true;
    st.vy = Math.max(st.vy, -4.5);
    onToast?.('🪂 낙하산 전개! (WASD 활공 · Space/P 접기)');
    return true;
  }

  function stowParachute(silent = false) {
    if (!paraOpen) return false;
    paraOpen = false;
    if (paraMesh) paraMesh.visible = false;
    if (!silent) onToast?.('🪂 낙하산 접힘');
    return true;
  }

  function updateParachuteMotion(person, keys, dt, velVec) {
    if (!paraOpen) return false;
    const g = sAt(st.pos.x, st.pos.z, st.pos.y);
    const fwd = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
    const side = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    const boost = keys.has('ShiftLeft') || keys.has('ShiftRight');
    const glide = boost ? 16 : 11;

    if (fwd || side) {
      const a = st.camYaw + Math.PI - Math.atan2(side, fwd);
      const tx = Math.sin(a), tz = Math.cos(a);
      st.pos.x += tx * glide * dt;
      st.pos.z += tz * glide * dt;
      velVec.set(tx * glide, st.vy, tz * glide);
      let d = a - st.yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      st.yaw += d * Math.min(1, dt * 8);
    } else {
      const tx = Math.sin(st.yaw), tz = Math.cos(st.yaw);
      st.pos.x += tx * 5.5 * dt;
      st.pos.z += tz * 5.5 * dt;
      velVec.set(tx * 5.5, st.vy, tz * 5.5);
    }

    st.vy = Math.max(-4.6, st.vy - 9.8 * dt);
    st.pos.y += st.vy * dt;
    coll.push(st.pos, 0.45, st.pos.y + 0.5);
    clampWorld(st.pos);

    if (st.pos.y <= g + 0.05) {
      st.pos.y = g;
      st.vy = 0;
      st.onGround = true;
      stowParachute(true);
      onToast?.('🪂 안전 착지!');
    }

    person.position.copy(st.pos);
    person.rotation.set(0, st.yaw, 0);
    const u = person.userData;
    if (u?.la) {
      u.la.rotation.set(0, 0, -0.45);
      u.ra.rotation.set(0, 0, 0.45);
      u.ll.rotation.x = 0.25;
      u.rl.rotation.x = -0.15;
    }
    return true;
  }

  function updateGroundVehicle(dt, keys, velVec) {
    const c = st.car;
    const spec = FleetSpecs[currentId] || FleetSpecs.avante;
    if (c.nitro == null) c.nitro = 1;
    if (c.raceLock) {
      c.speed = 0; c.drift = 0; c.boosting = false;
      velVec.set(0, 0, 0);
      vehicleRoot.position.copy(c.pos);
      vehicleRoot.rotation.set(0, c.yaw, 0);
      return;
    }
    const acc = keys.has('KeyW') || keys.has('ArrowUp');
    const brk = keys.has('KeyS') || keys.has('ArrowDown');
    const steerIn = (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) - (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0);
    const hand = keys.has('Space');
    const wantBoost = keys.has('ShiftLeft') || keys.has('ShiftRight') || (c.raceMode && keys.has('KeyN'));
    const boost = wantBoost && c.nitro > 0.03;
    c.boosting = !!(boost && acc);

    const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw);
    const halfL = Math.max(1.0, spec.length * 0.38);
    const halfW = Math.max(0.4, spec.width * 0.45);

    const cy = c.pos.y;
    const hSf = sAt(c.pos.x + fx * 2, c.pos.z + fz * 2, cy), hSb = sAt(c.pos.x - fx * 2, c.pos.z - fz * 2, cy);
    const slope = Math.abs(hSf - hSb) < 3.5 ? (hSf - hSb) / 4 : 0;
    if (acc) c.speed += (boost ? spec.accel * 1.98 : spec.accel) * dt;
    if (brk) c.speed -= (c.speed > 0 ? spec.brake * 1.4 : spec.accel * 0.65) * dt;
    if (!acc && !brk) c.speed *= Math.pow(0.6, dt);
    const spd = Math.abs(c.speed), drifting = hand && spd > 9;
    if (c.boosting) c.nitro = Math.max(0, c.nitro - dt * 0.24);
    else c.nitro = Math.min(1, c.nitro + dt * (drifting ? 0.24 : 0.14));
    if (hand) c.speed *= Math.pow(drifting ? (acc ? 0.62 : 0.36) : 0.15, dt);
    c.speed -= slope * 9.8 * dt * 0.6;
    const top = boost ? spec.boostSpeed * 1.08 : spec.maxSpeed;
    c.speed = Math.max(-12, Math.min(top, c.speed));

    c.steer += (steerIn * spec.steer - c.steer) * Math.min(1, dt * 7.5);
    const tgtDrift = drifting ? THREE.MathUtils.clamp(c.steer * Math.min(1, spd / 24) * 0.56, -0.44, 0.44) : 0;
    const dRate = drifting ? 6.5 : (steerIn * (c.drift || 0) < 0 ? 9.5 : 5.5);
    c.drift = (c.drift || 0) + (tgtDrift - (c.drift || 0)) * Math.min(1, dt * dRate);
    if (spd < 2) c.drift *= 0.8;
    const turn = c.steer * c.speed / Math.max(3.0, spec.length * 0.85) / (1 + spd / 30) * (drifting ? 1.52 : hand ? 1.35 : 1);
    c.yaw += turn * dt;
    const moveYaw = c.yaw - c.drift * 0.58, mx = -Math.sin(moveYaw), mz = -Math.cos(moveYaw), ox = c.pos.x, oz = c.pos.z;
    c.pos.x += mx * c.speed * dt;
    c.pos.z += mz * c.speed * dt;

    const radius = Math.max(1.1, Math.min(2.6, spec.width * 0.88));
    const hit = coll.push(c.pos, radius, c.pos.y + 0.6);
    if (hit) {
      const dot = fx * hit.nx + fz * hit.nz;
      if (dot < -0.3 && spd > 3) onToast?.('💥 쾅!');
      c.speed *= dot < -0.3 ? -0.25 : 0.9;
      c.drift *= 0.3;
    }
    const ceil = coll?.roadCeilAt ? coll.roadCeilAt(c.pos.x, c.pos.z, c.pos.y, c.pos.y + 1.45) : Infinity;
    if (c.pos.y + 1.45 > ceil) { c.pos.x = ox; c.pos.z = oz; c.speed *= -0.25; }
    clampWorld(c.pos);

    const rx = Math.cos(c.yaw), rz = -Math.sin(c.yaw);
    const hC = sAt(c.pos.x, c.pos.z, cy, 3.2), wy = (dx, dz) => { const h = sAt(c.pos.x + dx, c.pos.z + dz, cy, 3.2); return Math.abs(h - hC) > 2.4 ? hC : Math.max(hC - 0.35, h); };
    const hF = wy(fx * halfL, fz * halfL), hB = wy(-fx * halfL, -fz * halfL), hL = wy(-rx * halfW, -rz * halfW), hR = wy(rx * halfW, rz * halfW);
    const tgtY = Math.max(hC, (hF + hB + hL + hR) * 0.25) + (hC > heightAt(c.pos.x, c.pos.z) + 0.35 ? 0.02 : 0.09);
    if (tgtY >= c.pos.y || c.pos.y - tgtY <= 0.35) {
      c.pos.y = tgtY;
      c.vy = 0;
    } else {
      c.vy = Math.max(-45, (c.vy || 0) - 22 * dt);
      if ((c.pos.y += c.vy * dt) <= tgtY) { c.pos.y = tgtY; c.vy = 0; }
    }
    velVec.set(mx * c.speed, c.vy || 0, mz * c.speed);
    const damp = Math.min(1, dt * 11);
    c.pitch += (Math.atan2(hF - hB, halfL * 2) - c.pitch) * damp;
    const lean = spec.kind === 'moto'
      ? THREE.MathUtils.clamp(-c.steer * (c.speed / 24) * 0.65, -0.45, 0.45)
      : THREE.MathUtils.clamp(-c.steer * Math.min(1, spd / 34) * 0.055 - c.drift * 0.08, -0.09, 0.09);
    c.roll += (Math.atan2(hR - hL, halfW * 2) + lean - c.roll) * damp;

    vehicleRoot.position.copy(c.pos);
    vehicleRoot.rotation.set(0, 0, 0);
    vehicleRoot.rotateY(c.yaw);
    vehicleRoot.rotateX(c.pitch);
    vehicleRoot.rotateZ(c.roll);

    if (currentId === 'roadster' && activeModel) {
      const liftPower = boost && spd > 8 ? Math.min(1, spd / 45) : 0;
      FleetModels.thrust(activeModel, liftPower, boost && acc, dt);
    }
  }

  function update(dt, keys, velVec) {
    updateSirenVisual(dt);
    if (st.mode !== 'drive') {
      vehicleRoot.position.copy(st.car.pos);
      return;
    }
    if (isAircraft(currentId) && activeModel) {
      updateAircraft(vehicleRoot, currentId, st.car, keys, dt, (x, z) => sAt(x, z, st.car.pos.y, 1.8), clampWorld, velVec, coll);
    } else {
      updateGroundVehicle(dt, keys, velVec);
    }
    st.pos.copy(st.car.pos);
    st.yaw = st.car.yaw + Math.PI;
  }

  // ── 차고 / 탈것 선택 UI ────────────────────────────────
  const garageEl = document.getElementById('garage');
  function renderGarageSelection() {
    if (!garageEl) return;
    const btns = garageEl.querySelectorAll('[data-veh]');
    for (const b of btns) {
      const active = b.dataset.veh === currentId;
      b.classList.toggle('active', active);
    }
  }

  function buildGarageUI() {
    if (!garageEl) return;
    const listEl = garageEl.querySelector('.g-list');
    if (!listEl) return;
    listEl.innerHTML = '';
    for (const id of FLEET_ORDER) {
      const s = FleetSpecs[id];
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.veh = id;
      b.innerHTML = `<span class="ico">${s.icon}</span><span class="nm"><b>${s.name}</b><small>${s.desc}</small></span>`;
      b.onclick = () => {
        selectVehicle(id);
        toggleGarage(false);
        if (st.mode !== 'drive') onModeChange?.('summon');
        b.blur();
      };
      listEl.appendChild(b);
    }
    renderGarageSelection();
  }

  function toggleGarage(force) {
    garageOpen = force != null ? !!force : !garageOpen;
    if (garageEl) {
      garageEl.style.display = garageOpen ? 'flex' : 'none';
      if (garageOpen && document.pointerLockElement) document.exitPointerLock();
    }
    return garageOpen;
  }

  const fleetBtn = document.getElementById('fleet-btn');
  if (fleetBtn) {
    fleetBtn.onclick = () => {
      toggleGarage();
      fleetBtn.blur();
    };
  }
  const closeBtn = document.getElementById('garage-close');
  if (closeBtn) {
    closeBtn.onclick = () => toggleGarage(false);
  }

  buildGarageUI();
  selectVehicle('avante', true);

  return {
    root: vehicleRoot,
    get currentId() { return currentId; },
    get currentSpec() { return FleetSpecs[currentId]; },
    get isAircraft() { return isAircraft(currentId); },
    get paraOpen() { return paraOpen; },
    get garageOpen() { return garageOpen; },
    get sirenOn() { return sirenOn; },
    specs: FleetSpecs,
    order: FLEET_ORDER,
    selectVehicle,
    toggleGarage,
    toggleSiren,
    deployParachute,
    stowParachute,
    updateParachuteMotion,
    update,
    dispose() {
      scene.remove(vehicleRoot);
      disposeObject3D(vehicleRoot);
      if (paraMesh?.parent) paraMesh.parent.remove(paraMesh);
      disposeObject3D(paraMesh);
    },
  };
}
