// 부서지는 길거리 소품 (2026-12-10): 플레이어 차가 화분, 입간판 같은 가벼운 소품을 들이받으면 원래 인스턴스를 숨기고
// 같은 형상의 사본이 튕겨 날아가며 파편이 흩어진다. 소품 레이어는 createStreetProps API({ mesh, items })를 그대로 쓴다.
// 숨긴 위치는 레이어가 다시 배치돼도(items 배열 교체) 다시 숨기고, 플레이어가 400m 넘게 떠나면 잊는다(다시 나타남).

import { uploadInstances } from '../npc/instance-uploads.js';

const { abs, min, max, random, hypot, sin, cos } = Math;
const key = (x, z) => `${Math.round(x * 4)},${Math.round(z * 4)}`;

export function createBreakables({ THREE, scene, st, onHit }) {
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const layers = [], flyers = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
  const chipGeo = new THREE.BoxGeometry(0.16, 0.08, 0.12), chipMat = new THREE.MeshLambertMaterial({ vertexColors: false });
  const CH = 48, chips = Object.assign(new THREE.InstancedMesh(chipGeo, chipMat, CH), { frustumCulled: false, name: 'prop-debris' });
  chips.count = 0; chips.setColorAt(0, new THREE.Color()); scene.add(chips);
  const palette = [0x8a5a3c, 0x6b6f73, 0xd9d4c7, 0x3d7a3a].map(hex => new THREE.Color(hex));
  const applied = new Array(CH);
  const C = Array.from({ length: CH }, () => ({ t: 9, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0, c: null }));
  let ci = 0, broken = 0;
  const col = new THREE.Color();

  function setLayers(list) { layers.length = 0; for (const l of list) if (l && 'items' in l) layers.push({ l, hidden: new Set(), seen: null }); }

  function hide(L) {
    const items = L.l.items, mesh = L.l.mesh;
    let any = false;
    for (let i = 0; i < items.length && i < mesh.count; i++) if (L.hidden.has(key(items[i].x, items[i].z))) { mesh.setMatrixAt(i, ZERO); any = true; }
    if (any) mesh.instanceMatrix.needsUpdate = true;
  }

  function smash(L, i, it, car, spd) {
    const mesh = L.l.mesh;
    L.hidden.add(key(it.x, it.z)); broken++;
    mesh.getMatrixAt(i, m4); mesh.setMatrixAt(i, ZERO); mesh.instanceMatrix.needsUpdate = true;
    const fx = -sin(car.yaw)*Math.sign(car.speed), fz = -cos(car.yaw)*Math.sign(car.speed);
    if (flyers.length < 5) {
      const fm = Object.assign(new THREE.InstancedMesh(mesh.geometry, mesh.material, 1), { frustumCulled: false });
      if (mesh.morphTexture) {
        const shape = { morphTargetInfluences: new Float32Array(mesh.geometry.morphAttributes.position.length) };
        mesh.getMorphAt(i, shape);
        fm.setMorphAt(0, shape);
        fm.morphTexture.needsUpdate = true;
      }
      if (mesh.instanceColor) { mesh.getColorAt(i, col); fm.setColorAt(0, col); }
      m4.decompose(v, q, s);
      scene.add(fm);
      flyers.push({ fm, t: 0, x: v.x, y: v.y, z: v.z, sx: s.x, sy: s.y, sz: s.z, yaw: it.yaw || 0, rx: 0, rz: 0,
        vx: fx * spd * 0.75 + (random() - 0.5) * 3, vy: 3 + spd * 0.22, vz: fz * spd * 0.75 + (random() - 0.5) * 3, wr: (random() - 0.5) * 9, y0: v.y });
    }
    for (let k = 0; k < 10; k++) {
      const c = C[ci]; ci = (ci + 1) % CH;
      Object.assign(c, { t: 0, f: (it.y || 0) + 0.04, x: it.x, y: (it.y || 0) + 0.5, z: it.z, vx: fx * spd * 0.5 + (random() - 0.5) * 5, vy: 2 + random() * 4, vz: fz * spd * 0.5 + (random() - 0.5) * 5, r: random() * 6 });
      c.c = palette[k & 3];
    }
    car.speed *= 0.92;
    globalThis.__koopSfx?.impact?.('prop', abs(spd), it.x, it.z, true); // public/sfx, when sound effects are on
    onHit?.(spd);
  }

  function update(dt, px, pz) {
    for (const L of layers) {
      if (L.l.items !== L.seen) {
        L.seen = L.l.items;
        if (L.hidden.size) {
          for (const k of L.hidden) { const [a, b] = k.split(','); if (hypot(a / 4 - px, b / 4 - pz) > 400) L.hidden.delete(k); }
          hide(L);
        }
      }
    }
    const car = st?.car, spd = abs(car?.speed || 0);
    if (st?.mode === 'drive' && car?.pos && spd > 3.5 && !car.wrecked) {
      const fx = -sin(car.yaw), fz = -cos(car.yaw), cx = car.pos.x + fx * 1.4 * Math.sign(car.speed), cz = car.pos.z + fz * 1.4 * Math.sign(car.speed);
      for (const L of layers) {
        const items = L.l.items, n = min(items.length, L.l.mesh?.count || 0); // a layer from outside the bundle has no mesh until it arrives
        for (let i = 0; i < n; i++) {
          const it = items[i];
          if (abs(it.x - cx) > 2.6 || abs(it.z - cz) > 2.6 || abs((it.y ?? car.pos.y) - car.pos.y) > 2.5) continue;
          const dx = it.x - car.pos.x, dz = it.z - car.pos.z, along = dx * fx + dz * fz, lat = abs(dx * fz - dz * fx);
          if (abs(along) < 2.5 && lat < 1.25 && !L.hidden.has(key(it.x, it.z))) smash(L, i, it, car, spd);
        }
      }
    }
    for (let k = flyers.length - 1; k >= 0; k--) {
      const f = flyers[k];
      f.t += dt; f.vy -= 19 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.rx += f.wr * dt; f.rz += f.wr * 0.6 * dt;
      if (f.y < f.y0 - 0.2) { f.y = f.y0 - 0.2; f.vy *= -0.25; f.vx *= 0.6; f.vz *= 0.6; f.wr *= 0.5; }
      f.fm.setMatrixAt(0, m4.compose(v.set(f.x, f.y, f.z), q.setFromEuler(e.set(f.rx, f.yaw, f.rz)), s.set(f.sx, f.sy, f.sz)));
      f.fm.instanceMatrix.needsUpdate = true;
      if (f.t > 3) { scene.remove(f.fm); f.fm.dispose(); flyers.splice(k, 1); }
    }
    let n = 0, recolor = false;
    for (const c of C) {
      if (c.t > 2.2) continue;
      c.t += dt; c.vy -= 19 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.r += dt * 8;
      if (c.y < c.f) { c.y = c.f; c.vy *= -0.3; c.vx *= 0.7; c.vz *= 0.7; }
      chips.setMatrixAt(n, m4.compose(v.set(c.x, c.y, c.z), q.setFromEuler(e.set(c.r, c.r * 0.7, 0)), s.set(1, 1, 1)));
      // Track the packed draw slot: old chips expire and the ring can wrap at full count.
      if (applied[n] !== c.c) {
        chips.setColorAt(n, c.c);
        applied[n] = c.c;
        recolor = true;
      }
      n++;
    }
    // A shorter pending upload may supersede a longer one before a draw.
    if (n < chips.count) applied.fill(null, n, chips.count);
    chips.count = n; chips.visible = n > 0;
    if (n) uploadInstances(chips.instanceMatrix, n);
    if (recolor) uploadInstances(chips.instanceColor, n);
  }

  return {
    setLayers, update, get broken() { return broken; },
    dispose() { for (const f of flyers) { scene.remove(f.fm); f.fm.dispose(); } flyers.length = 0; scene.remove(chips); chips.dispose(); chipGeo.dispose(); chipMat.dispose(); },
  };
}
