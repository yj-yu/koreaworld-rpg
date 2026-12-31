// 번들 밖 모듈(public/app-ext/fleet.js 가 만들고, car-dents.js 의 자국을 가진 내 차와 거리 차가 함께 쓴다)
// 깨진 유리와 등에서 떨어진 조각이 튀어 구르다 도로에 남는다. 그리기 1번, 조각이 있을 때만.
// 틴팅 필름이 붙은 유리는 대부분 창틀에 남으므로 한 장에서 일부만 떨어진다. 앞유리는 접합 유리라 가루만 조금 떨어지고, 등의 덮개는 큰 조각으로 깨진다.
// 조각의 수, 크기, 튀는 빠르기는 추정이다. 치우는 사람이 없으므로 남아 있다가, 자리가 모자라거나 내가 FAR m 넘게 멀어지면 사라진다. 밟혀도 움직이지 않는다(단순화).
export const CAP = 600, FAR = 160;
// 종류마다 [떨어지는 수, 가장 작은 반지름(m), 가장 큰 반지름, 두께 비, 색]. 1 옆과 뒤 유리, 2 앞유리, 3 앞등, 4 뒷등
export const SORTS = { 1: [80, .006, .015, .9, [.7, .86, .8]], 2: [30, .004, .011, .6, [.78, .88, .85]], 3: [24, .012, .045, .35, [.8, .84, .85]], 4: [20, .012, .04, .35, [.55, .012, .01]] };
const { sin, cos, hypot, min, max, random, PI } = Math, V = 12, G = 9.81, GRIP = 5.5; // V: 삼각뿔 하나의 정점 수, GRIP: 아스팔트를 긁는 조각의 감속(m/s2)
const FACES = [0, 2, 1, 0, 1, 3, 1, 2, 3, 2, 0, 3];
let self = null;
/** 지금 게임의 조각 층. 없으면(시험, 정리된 뒤) 아무것도 하지 않는다 */
export const spill = (...a) => self?.spill(...a);

/** floorAt(x, z, y) 는 y 언저리의 바닥 높이 */
export function createGlassBits(THREE, scene, floorAt) {
  const pos = new Float32Array(CAP * V * 3), nor = new Float32Array(CAP * V * 3), col = new Float32Array(CAP * V * 3);
  const bits = Array.from({ length: CAP }, () => ({ on: false, move: false })), c = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], O = { x: 0, y: 0, z: 0 };
  let mesh = null, next = 0, busy = 0, live = 0, t = 0;
  function make() {
    const g = new THREE.BufferGeometry();
    for (const [name, a] of [['position', pos], ['normal', nor], ['color', col]]) { const b = new THREE.BufferAttribute(a, 3); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, b); }
    g.boundingSphere = new THREE.Sphere();
    mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .16, metalness: 0 }));
    mesh.name = 'glass-bits'; mesh.receiveShadow = true; scene.add(mesh);
  }
  // 조각 i 를 지금 자리와 구른 각으로 다시 적는다
  function write(i) {
    const b = bits[i], cy = cos(b.yaw), sy = sin(b.yaw), cp = cos(b.roll), sp = sin(b.roll);
    for (let k = 0; k < 4; k++) {
      const X = b.s[k * 3], Y = b.s[k * 3 + 1], Z = b.s[k * 3 + 2], y = Y * cp - Z * sp, z = Y * sp + Z * cp;
      c[k * 3] = b.x + X * cy + z * sy; c[k * 3 + 1] = b.y + y; c[k * 3 + 2] = b.z - X * sy + z * cy;
    }
    for (let f = 0; f < 4; f++) {
      const o = (i * V + f * 3) * 3, p = FACES[f * 3] * 3, q = FACES[f * 3 + 1] * 3, r = FACES[f * 3 + 2] * 3;
      const ax = c[q] - c[p], ay = c[q + 1] - c[p + 1], az = c[q + 2] - c[p + 2], bx = c[r] - c[p], by = c[r + 1] - c[p + 1], bz = c[r + 2] - c[p + 2];
      const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = hypot(nx, ny, nz) || 1;
      for (let k = 0; k < 3; k++) {
        const w = o + k * 3, s = FACES[f * 3 + k] * 3;
        pos[w] = c[s]; pos[w + 1] = c[s + 1]; pos[w + 2] = c[s + 2]; nor[w] = nx / l; nor[w + 1] = ny / l; nor[w + 2] = nz / l;
      }
    }
  }
  // Slots fill from zero and only wrap once every slot is live. Include
  // sleeping pieces too, in case the renderer skipped their final update.
  function sent(names) {
    for (const name of names) {
      const a = mesh.geometry.attributes[name];
      a.clearUpdateRanges();
      a.addUpdateRange(0, live * V * a.itemSize);
      a.needsUpdate = true;
    }
  }
  function clear() {
    for (const b of bits) b.on = b.move = false;
    pos.fill(0); live = busy = next = 0;
    if (mesh) { mesh.visible = false; mesh.geometry.setDrawRange(0, 0); }
  }
  function drop(sort, x, y, z, car, half, ox, oz) { // ox, oz 는 깨진 면이 바깥을 보는 방향
    const [count, r0, r1, thick, tint] = SORTS[sort];
    for (let n = 0; n < count; n++) {
      const i = next, b = bits[i]; next = (next + 1) % CAP; if (!b.on) live++;
      const r = r0 + (r1 - r0) * random() ** 2, turn = random() * 2 * PI, s = b.s ||= new Float32Array(12);
      for (let k = 0; k < 3; k++) { const a = turn + k * 2.094 + (random() - .5) * .9, q = r * (.7 + random() * .6); s[k * 3] = cos(a) * q; s[k * 3 + 1] = 0; s[k * 3 + 2] = -sin(a) * q; }
      s[9] = (random() - .5) * r; s[10] = r * thick * (.7 + random() * .6); s[11] = (random() - .5) * r;
      const along = (random() * 2 - 1) * half, a = random() * 2 * PI, v = .05 + 2 * random() ** 4, push = .1 + random() ** 2 * .9, off = .03 + random() * .13; // 대부분은 바로 아래로 쏟아지고 몇 개만 멀리 튄다
      // 깨진 면을 따라 흩어져 차 바깥으로 떨어진다. 차가 가던 힘은 일부만 남는다
      b.x = x - O.x - oz * along + ox * off; b.z = z - O.z + ox * along + oz * off; b.y = y - O.y + (random() - .5) * min(.3, half);
      b.vx = (car.vx || 0) * (.35 + random() * .5) + cos(a) * v + ox * push; b.vz = (car.vz || 0) * (.35 + random() * .5) + sin(a) * v + oz * push; b.vy = random() ** 2 * 2.2;
      b.yaw = random() * 2 * PI; b.roll = random() * 6; b.turn = (random() - .5) * 40; b.floor = null; b.on = b.move = true; b.t = 0;
      const shade = .8 + random() * .5;
      for (let k = 0; k < V; k++) for (let e = 0; e < 3; e++) col[(i * V + k) * 3 + e] = tint[e] * shade;
    }
  }
  /**
   * 자국 list 를 가진 차에서 새로 깨진 것만 조각을 떨군다. geos 의 userData.bits 가 깨진 유리와 등의 자리다(차 안의 자리, 왼쪽 +, 앞 +).
   * car: { x, y, z 차의 자리, h 차가 보는 방향(sin h, cos h), vx, vz 빠르기 }. quiet 면 세기만 한다
   */
  function spillFrom(list, geos, car, quiet) {
    const done = list.spilt ||= []; let any = false;
    for (const g of geos) for (const b of g?.userData.bits || []) {
      if (done.some(o => o.sort === b.sort && hypot(o.x - b.x, o.y - b.y, o.z - b.z) < .3)) continue; // 거리마다 형상이 달라 자리가 조금 다르다
      done.push(b); if (quiet || !car) continue;
      if (!mesh) make();
      if (!live) { O.x = car.x; O.y = car.y; O.z = car.z; mesh.position.set(car.x, car.y, car.z); mesh.updateMatrixWorld?.(); } // 먼 지역에서도 작은 조각의 자리가 정확하도록 첫 자리를 원점으로 삼는다
      const fx = sin(car.h), fz = cos(car.h);
      const side = b.sort === 1 && Math.abs(b.x) > .45, q = Math.sign(side ? b.x : b.z) || 1; // 문 유리는 옆으로, 나머지는 앞뒤로
      drop(b.sort, car.x + fx * b.z + fz * b.x, car.y + b.y, car.z + fz * b.z - fx * b.x, car, b.half, side ? fz * q : fx * q, side ? -fx * q : fz * q); any = true;
    }
    if (any) {
      busy = 1; mesh.visible = true; mesh.frustumCulled = false;
      mesh.geometry.setDrawRange(0, live * V);
      step(0); sent(['color']);
    }
  }
  function step(dt) {
    let moving = 0;
    for (let i = 0; i < live; i++) {
      const b = bits[i]; if (!b.move) continue;
      if (b.floor === null) b.floor = floorAt(b.x + O.x, b.z + O.z, b.y + O.y) - O.y + .002;
      if (b.y > b.floor || b.vy > 0) {
        b.vy -= G * dt; b.y += b.vy * dt; b.x += b.vx * dt; b.z += b.vz * dt; b.roll += b.turn * dt;
        if (b.y <= b.floor && b.vy < 0) {
          const f = floorAt(b.x + O.x, b.z + O.z, b.floor + O.y) - O.y + .002; // 떨어진 자리의 바닥(연석, 비탈)
          b.floor = Math.abs(f - b.floor) < 1 ? f : b.floor; b.y = b.floor; b.vx *= .55; b.vz *= .55;
          if (b.vy < -1.2) b.vy *= -.28; else { b.vy = 0; b.roll = 0; }
        }
      } else {
        const v = hypot(b.vx, b.vz), k = max(0, 1 - GRIP * dt / (v || 1)); b.vx *= k; b.vz *= k; b.x += b.vx * dt; b.z += b.vz * dt; b.roll = 0; b.vy = 0;
        if (v < .05) { b.floor = floorAt(b.x + O.x, b.z + O.z, b.y + O.y) - O.y + .002; b.y = b.floor; b.move = false; }
      }
      if ((b.t += dt) > 8) { b.move = false; b.roll = 0; b.y = b.floor; }
      write(i); moving++;
    }
    if (moving) sent(['position', 'normal']);
    return moving;
  }
  function settle() {
    let n = 0, x = 0, y = 0, z = 0, r = 0; const s = mesh.geometry.boundingSphere;
    for (const b of bits) if (b.on) { n++; x += b.x; y += b.y; z += b.z; } x /= n; y /= n; z /= n;
    for (const b of bits) if (b.on) r = max(r, hypot(b.x - x, b.y - y, b.z - z));
    s.center.set(x, y, z); s.radius = r + .1; mesh.frustumCulled = true;
  }
  return self = {
    get mesh() { return mesh; }, get live() { return live; }, get busy() { return busy; }, bits, spill: spillFrom, clear,
    /** at 내 자리. 모두 멈추면 정점을 더 적지 않는다 */
    update(dt, at) {
      if (!live) return;
      if (busy && dt > 0) { busy = step(min(dt, .05)); if (!busy) settle(); }
      if ((t += dt) < 1) return; t = 0;
      if (at && hypot(at.x - O.x, at.z - O.z) > FAR) clear();
    },
    dispose() { if (self === this) self = null; if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); mesh = null; } live = 0; },
  };
}
