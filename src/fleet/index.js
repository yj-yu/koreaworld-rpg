// 통합 차량 · 항공 플릿 & 낙하산 매니저 (T22)
import * as THREE from '../three-ns.js';
import { FleetSpecs, FLEET_ORDER, setFleetSpecs } from './specs.js';
import * as FleetModels from './models.js';
import { createCessna, createHeli, createParachute, updateAircraft } from './aircraft.js';
import { disposeObject3D } from '../zero-hitch.js';

export { FleetSpecs, FLEET_ORDER, setFleetSpecs };
export { loadFleetPack } from './models.js';

const { sin, cos, abs, min, max, atan2, pow, floor, PI } = Math, { clamp } = THREE.MathUtils;

export function createFleetManager({ scene, st, coll, heightAt, surfaceAt, clampWorld, onToast, onModeChange }) {
  const sAt = surfaceAt || heightAt, root = new THREE.Group();
  root.name = 'player-vehicle'; scene.add(root);
  let currentId = 'avante', activeModel = null, sirenOn = false, sirenPhase = 0, paraMesh = null, paraOpen = false, garageOpen = false;
  const isAir = id => { const k = FleetSpecs[id]?.kind; return k === 'plane' || k === 'heli'; };
  const garageEl = document.getElementById('garage');
  const renderGarageSelection = () => garageEl?.querySelectorAll('[data-veh]').forEach(b => b.classList.toggle('active', b.dataset.veh === currentId));

  function selectVehicle(id, silent = false) {
    if (!FleetSpecs[id]) id = 'avante';
    currentId = id;
    if (activeModel) { root.remove(activeModel); disposeObject3D(activeModel); }
    const model = id === 'cessna' ? createCessna() : id === 'heli' ? createHeli() : FleetModels.create(id);
    model.rotation.y = PI; root.add(activeModel = model);
    const c = st.car;
    Object.assign(c, { id, speed: 0, steer: 0, pitch: 0, roll: 0, vy: 0 });
    const g = sAt(c.pos.x, c.pos.z, c.pos.y);
    if (!isAir(id) || c.pos.y < g) c.pos.y = g;
    root.position.copy(c.pos); root.rotation.set(0, c.yaw, 0);
    renderGarageSelection();
    if (!silent) { const sp = FleetSpecs[id]; onToast?.(`${sp.icon} ${sp.name} 선택`); }
    return FleetSpecs[id];
  }

  function toggleSiren() {
    if (currentId !== 'ioniq5police') { onToast?.('💡 경광등은 아이오닉 5 순찰차에서 작동해요 (V 키로 변경)'); return false; }
    onToast?.((sirenOn = !sirenOn) ? '🚨 순찰차 경광등 ON' : '🚓 순찰차 경광등 OFF');
    return sirenOn;
  }

  function deployParachute(person, force = false) {
    if (paraOpen) return true;
    if (!force && (st.onGround || st.pos.y - sAt(st.pos.x, st.pos.z, st.pos.y) < 5.5)) return false;
    paraMesh ||= createParachute();
    if (paraMesh.parent !== person) person.add(paraMesh);
    paraMesh.visible = paraOpen = true;
    st.vy = max(st.vy, -4.5);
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

  const kd = (keys, a, b) => keys.has(a) || keys.has(b);

  function updateParachuteMotion(person, keys, dt, velVec) {
    if (!paraOpen) return false;
    const g = sAt(st.pos.x, st.pos.z, st.pos.y);
    const fwd = +kd(keys, 'KeyW', 'ArrowUp') - +kd(keys, 'KeyS', 'ArrowDown');
    const side = +kd(keys, 'KeyD', 'ArrowRight') - +kd(keys, 'KeyA', 'ArrowLeft');
    const glide = fwd || side ? (kd(keys, 'ShiftLeft', 'ShiftRight') ? 16 : 11) : 5.5;
    const a = fwd || side ? st.camYaw + PI - atan2(side, fwd) : st.yaw;
    const tx = sin(a), tz = cos(a);
    st.pos.x += tx * glide * dt; st.pos.z += tz * glide * dt;
    if (fwd || side) { const d = a - st.yaw; st.yaw += atan2(sin(d), cos(d)) * min(1, dt * 8); }
    st.vy = max(-4.6, st.vy - 9.8 * dt); st.pos.y += st.vy * dt;
    velVec.set(tx * glide, st.vy, tz * glide);
    coll.push(st.pos, .45, st.pos.y + .5); clampWorld(st.pos);
    if (st.pos.y <= g + .05) { st.pos.y = g; st.vy = 0; st.onGround = true; stowParachute(true); onToast?.('🪂 안전 착지!'); }
    person.position.copy(st.pos); person.rotation.set(0, st.yaw, 0);
    const u = person.userData;
    if (u?.la) { u.la.rotation.set(0, 0, -.45); u.ra.rotation.set(0, 0, .45); u.ll.rotation.x = .25; u.rl.rotation.x = -.15; }
    return true;
  }

  function updateGroundVehicle(dt, keys, velVec) {
    const c = st.car, spec = FleetSpecs[currentId] || FleetSpecs.avante;
    c.nitro ??= 1;
    if (c.raceLock) {
      c.speed = c.drift = 0; c.boosting = false; velVec.set(0, 0, 0);
      root.position.copy(c.pos); root.rotation.set(0, c.yaw, 0); return;
    }
    const acc = kd(keys, 'KeyW', 'ArrowUp'), brk = kd(keys, 'KeyS', 'ArrowDown');
    const steerIn = +kd(keys, 'KeyA', 'ArrowLeft') - +kd(keys, 'KeyD', 'ArrowRight');
    const hand = keys.has('Space'), boost = (kd(keys, 'ShiftLeft', 'ShiftRight') || (c.raceMode && keys.has('KeyN'))) && c.nitro > .03;
    c.boosting = !!(boost && acc);
    const fx = -sin(c.yaw), fz = -cos(c.yaw), halfL = max(1, spec.length * .38), halfW = max(.4, spec.width * .45), cy = c.pos.y;
    const hSf = sAt(c.pos.x + fx * 2, c.pos.z + fz * 2, cy), hSb = sAt(c.pos.x - fx * 2, c.pos.z - fz * 2, cy);
    const slope = abs(hSf - hSb) < 3.5 ? (hSf - hSb) / 4 : 0;
    if (acc) c.speed += spec.accel * (boost ? 1.98 : 1) * dt;
    if (brk) c.speed -= (c.speed > 0 ? spec.brake * 1.4 : spec.accel * .65) * dt;
    if (!acc && !brk) c.speed *= pow(.6, dt);
    const spd = abs(c.speed), dr = hand && spd > 9;
    c.nitro = c.boosting ? max(0, c.nitro - dt * .24) : min(1, c.nitro + dt * (dr ? .24 : .14));
    if (hand) c.speed *= pow(dr ? (acc ? .62 : .36) : .15, dt);
    c.speed = clamp(c.speed - slope * 5.88 * dt, -12, boost ? spec.boostSpeed * 1.08 : spec.maxSpeed);

    c.steer += (steerIn * spec.steer - c.steer) * min(1, dt * 7.5);
    const tgtD = dr ? clamp(c.steer * min(1, spd / 24) * .56, -.44, .44) : 0;
    c.drift = (c.drift || 0) + (tgtD - (c.drift || 0)) * min(1, dt * (dr ? 6.5 : steerIn * (c.drift || 0) < 0 ? 9.5 : 5.5));
    if (spd < 2) c.drift *= .8;
    c.yaw += c.steer * c.speed / max(3, spec.length * .85) / (1 + spd / 30) * (dr ? 1.52 : hand ? 1.35 : 1) * dt;
    const my = c.yaw - c.drift * .58, mx = -sin(my), mz = -cos(my), ox = c.pos.x, oz = c.pos.z;
    c.pos.x += mx * c.speed * dt; c.pos.z += mz * c.speed * dt;

    const hit = coll.push(c.pos, clamp(spec.width * .88, 1.1, 2.6), c.pos.y + .6);
    if (hit) {
      const dot = fx * hit.nx + fz * hit.nz;
      if (dot < -.3 && spd > 3) onToast?.('💥 쾅!');
      c.speed *= dot < -.3 ? -.25 : .9; c.drift *= .3;
    }
    const ceil = coll?.roadCeilAt ? coll.roadCeilAt(c.pos.x, c.pos.z, c.pos.y, c.pos.y + 1.45) : Infinity;
    if (c.pos.y + 1.45 > ceil) { c.pos.x = ox; c.pos.z = oz; c.speed *= -.25; }
    clampWorld(c.pos);

    const rx = cos(c.yaw), rz = -sin(c.yaw), hC = sAt(c.pos.x, c.pos.z, cy, 3.2);
    const wy = (dx, dz) => { const h = sAt(c.pos.x + dx, c.pos.z + dz, cy, 3.2); return abs(h - hC) > 2.4 ? hC : max(hC - .35, h); };
    const hF = wy(fx * halfL, fz * halfL), hB = wy(-fx * halfL, -fz * halfL), hL = wy(-rx * halfW, -rz * halfW), hR = wy(rx * halfW, rz * halfW);
    const tgtY = max(hC, (hF + hB + hL + hR) * .25) + (hC > heightAt(c.pos.x, c.pos.z) + .35 ? .02 : .09);
    if (tgtY >= c.pos.y || c.pos.y - tgtY <= .35) { c.pos.y = tgtY; c.vy = 0; }
    else { c.vy = max(-45, (c.vy || 0) - 22 * dt); if ((c.pos.y += c.vy * dt) <= tgtY) { c.pos.y = tgtY; c.vy = 0; } }
    velVec.set(mx * c.speed, c.vy || 0, mz * c.speed);
    const damp = min(1, dt * 11);
    c.pitch += (atan2(hF - hB, halfL * 2) - c.pitch) * damp;
    const lean = spec.kind === 'moto' ? clamp(-c.steer * (c.speed / 24) * .65, -.45, .45) : clamp(-c.steer * min(1, spd / 34) * .055 - c.drift * .08, -.09, .09);
    c.roll += (atan2(hR - hL, halfW * 2) + lean - c.roll) * damp;

    root.position.copy(c.pos); root.rotation.set(0, 0, 0);
    root.rotateY(c.yaw); root.rotateX(c.pitch); root.rotateZ(c.roll);
    if (currentId === 'roadster' && activeModel) FleetModels.thrust(activeModel, boost && spd > 8 ? min(1, spd / 45) : 0, boost && acc, dt);
  }

  function update(dt, keys, velVec) {
    if (activeModel && currentId === 'ioniq5police') {
      const r = activeModel.getObjectByName('patrol-red'), b = activeModel.getObjectByName('patrol-blue');
      if (r && b) {
        if (!sirenOn) r.visible = b.visible = false;
        else { sirenPhase += dt * 11; const t = !(floor(sirenPhase) & 1); r.visible = t; b.visible = !t; }
      }
    }
    if (st.mode !== 'drive') { root.position.copy(st.car.pos); return; }
    if (isAir(currentId) && activeModel) updateAircraft(root, currentId, st.car, keys, dt, (x, z) => sAt(x, z, st.car.pos.y, 1.8), clampWorld, velVec, coll);
    else updateGroundVehicle(dt, keys, velVec);
    st.pos.copy(st.car.pos); st.yaw = st.car.yaw + PI;
  }

  function toggleGarage(force) {
    garageOpen = force != null ? !!force : !garageOpen;
    if (garageEl) { garageEl.style.display = garageOpen ? 'flex' : 'none'; if (garageOpen && document.pointerLockElement) document.exitPointerLock(); }
    return garageOpen;
  }

  const listEl = garageEl?.querySelector('.g-list');
  if (listEl) {
    listEl.innerHTML = '';
    for (const id of FLEET_ORDER) {
      const s = FleetSpecs[id], b = document.createElement('button');
      b.type = 'button'; b.dataset.veh = id;
      b.innerHTML = `<span class="ico">${s.icon}</span><span class="nm"><b>${s.name}</b><small>${s.desc}</small></span>`;
      b.onclick = () => { selectVehicle(id); toggleGarage(false); if (st.mode !== 'drive') onModeChange?.('summon'); b.blur(); };
      listEl.appendChild(b);
    }
  }
  const fb = document.getElementById('fleet-btn'), cb = document.getElementById('garage-close');
  if (fb) fb.onclick = () => { toggleGarage(); fb.blur(); };
  if (cb) cb.onclick = () => toggleGarage(false);
  selectVehicle('avante', true);

  return {
    root, specs: FleetSpecs, order: FLEET_ORDER,
    get currentId() { return currentId; }, get currentSpec() { return FleetSpecs[currentId]; }, get isAircraft() { return isAir(currentId); },
    get paraOpen() { return paraOpen; }, get garageOpen() { return garageOpen; }, get sirenOn() { return sirenOn; },
    selectVehicle, toggleGarage, toggleSiren, deployParachute, stowParachute, updateParachuteMotion, update,
    dispose() { scene.remove(root); disposeObject3D(root); if (paraMesh?.parent) paraMesh.parent.remove(paraMesh); disposeObject3D(paraMesh); },
  };
}
