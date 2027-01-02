// 사고 현장의 견인차, 끌려가는 차, 고깔과 쇠줄 (번들 밖 모듈, 사고 처리, 눈길 구난, 견인차 기사 근무)
// 견인차는 교통 팩의 한 덩어리 모델(scripts/lib/fleet-bake/tow-truck.js)이다. 현장에 있는 동안만 같은 형상을 따로 그려 뒤의 들어 올리는 팔
//   (언더리프트) 꼭짓점을 내리고 늘인다. 원래 배치에서는 그 차를 숨긴다. 모델을 다시 굽지 않는다.
// 끌려가는 차도 거리의 그 차와 같은 형상, 재질, 색(그을린 색 포함)이다.
// 차 좌표: +z 앞, +x 왼쪽.
import { builder } from './ambulance-kit.js';
const { min, max, abs, hypot, sin, cos } = Math;
/** 팔 끝 가로보의 자리(차 가운데에서 뒤로 m), 가로보 윗면 높이, 땅까지 내리는 깊이 */
export { BAR } from './tow-link.js';
export const TOP = .47, DROP = .30;
/** 쇠줄이 나오는 자리 [옆, 높이, 앞] */
export const REEL = [.13, 1.60, -3.38];

/** 팔을 이루는 꼭짓점: [번호, 내려가는 몫 0..1, 뒤로 늘어나는가] */
export function armOf(p) {
  const out = [];
  for (let i = 0; i < p.count; i++) {
    const x = abs(p.getX(i)), y = p.getY(i), z = p.getZ(i);
    if (z < -3.55 && y < .60 && (x > .11 || z < -3.8)) out.push([i, 1, 1]);                                        // 가로보와 바퀴 받침
    else if (x < .11 && z < -2.95 && y < .80 + .359 * (z + 2.7) + .14) out.push([i, min(1, (-2.7 - z) / .92), 0]); // 접이식 팔과 유압 실린더 끝
  }
  return out;
}
const own = q => { q.onUpload(function () { this.clearUpdateRanges(); }); return q; };
// 거리의 차 한 칸(im, slot)과 같은 모습의 따로 그리는 차. moved: 꼭짓점 자리를 따로 가진다
function single(THREE, scene, im, slot, name, moved) {
  const src = im.rIM || im, A = src.geometry.attributes, Inst = A.aSig?.constructor || THREE.InstancedBufferAttribute, g = new THREE.BufferGeometry(), color = new THREE.Color(1, 1, 1), one = new THREE.Matrix4();
  for (const k in A) if (!A[k].isInstancedBufferAttribute) g.setAttribute(k, moved && k === 'position' ? own(A[k].clone()) : A[k]);
  g.setIndex(src.geometry.index);
  const sig = new Inst(new Float32Array(1), 1); g.setAttribute('aSig', sig); g.setAttribute('aPool', new Inst(new Int16Array(4), 4));
  if (im.instanceColor) im.getColorAt(slot, color);
  const o = new THREE.InstancedMesh(g, src.material, 1); o.name = name; o.setMatrixAt(0, one); o.setColorAt(0, color); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; o.rotation.order = 'YXZ'; scene.add(o);
  return {
    o, g,
    light(v) { v += 32 * (slot + 2048); if (sig.array[0] !== v) { sig.array[0] = v; sig.needsUpdate = true; } }, // 2048부터는 빈 좌석
    put(m) { o.matrix.copy(m); o.matrixWorldNeedsUpdate = true; },
    pose(x, y, z, yaw, pitch = 0) { o.position.set(x, y, z); o.rotation.set(pitch, yaw, 0); o.updateMatrix(); o.matrixWorldNeedsUpdate = true; },
    // 꼭짓점 자료는 거리의 차와 나눠 쓴다. 내 것만 버리게 먼저 뗀다
    dispose() { o.removeFromParent(); for (const k in g.attributes) if (g.attributes[k] === A[k]) g.deleteAttribute(k); g.setIndex(null); g.dispose(); o.dispose(); },
  };
}

// 두 타이어를 양쪽에서 받치는 포크와 주황색 고정띠. 바퀴가 받침에
// 올라간 동안만 한 메시로 그리고, 선회할 때 들린 차축과 함께 회전한다.
function wheelLock(THREE, w) {
  const b = builder(THREE), half = w.wid / 2, r = w.radius || w.ag?.im?.wR || .34;
  const reach = r * .89, high = r * 1.45;
  b.box(0x535964, 0, .015, 0, w.wid, .085, .13);
  for (const side of [-1, 1]) {
    const x = side * (half + .015);
    b.box(0x303943, x, .045, 0, .085, .09, 2 * reach + .09);
    for (const end of [-1, 1]) {
      b.box(0xefab20, x - side * .16, .065, end * reach, .40, .095, .09);
      b.box(0xff7416, x, (.06 + high) / 2, 0, .032, hypot(2 * reach, high - .06), .055,
        { rx: end * Math.atan2(2 * reach, high - .06) });
    }
    b.box(0xc9ced2, x + side * .025, (.06 + high) / 2, 0, .032, .09, .11);
  }
  const o = new THREE.Mesh(b.done(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62 }));
  o.name = 'tow-wheel-lock'; o.castShadow = o.receiveShadow = true;
  return o;
}

/** 팔이 움직이는 견인차. veil(ag, on): 길거리 배치에서 그 차를 숨긴다 */
export function openTruck(THREE, scene, ag, veil) {
  const im = ag.im, slot = ag.slot, body = single(THREE, scene, im, slot, 'tow-truck', true), pos = body.g.attributes.position, arm = armOf(pos), rest = arm.map(([i]) => [pos.getY(i), pos.getZ(i)]), m = new THREE.Matrix4();
  let was = '', lock;
  function unlock() {
    if (!lock) return;
    lock.removeFromParent(); lock.geometry.dispose(); lock.material.dispose(); lock = null;
  }
  const t = {
    o: body.o, down: 0, out: 0, arm: arm.length,
    /** down 0(달릴 때 높이) ~ 1(바닥), out 뒤로 늘인 길이 m */
    set(down, out) {
      t.down = down; t.out = out; const k = down.toFixed(3) + out.toFixed(3); if (k === was) return; was = k;
      arm.forEach(([i, w, far], n) => { pos.setY(i, rest[n][0] - DROP * down * w); pos.setZ(i, rest[n][1] - (far ? out : 0)); }); pos.needsUpdate = true;
    },
    lock(w, x, y, z, yaw, pitch) {
      if (!lock) { lock = wheelLock(THREE, w); scene.add(lock); }
      lock.position.set(x, y, z); lock.rotation.set(-pitch, yaw, 0, 'YXZ');
    },
    unlock,
    step() { const q = ag.motion; m.makeRotationFromEuler(e.set(q[10] || 0, q[9], 0, 'YXZ')).setPosition(q[4], q[5], q[6]); body.put(m); body.light(im.sigA[slot]); },
    dispose() { unlock(); body.dispose(); veil(ag, false); },
  }, e = new THREE.Euler();
  t.set(0, 0); t.step(); veil(ag, true);
  return t;
}

/** 끌려가는 차: 등은 모두 꺼져 있다 */
export function openWreck(THREE, scene, ag) { const b = single(THREE, scene, ag.im, ag.slot, 'towed-car', false); b.light(24 + 16 / 2048); return b; }

// 고깔 하나: 검은 받침, 주황 몸통, 흰 반사 띠
function coneShape(THREE) {
  const b = builder(THREE), ring = (hex, y0, r0, y1, r1) => { const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, 10, 1, false); b.add(g, hex, 0, (y0 + y1) / 2, 0); };
  b.box(0x17181a, 0, .02, 0, .38, .04, .38); ring(0xe8480c, .04, .150, .28, .112); ring(0xf1f1ec, .28, .112, .40, .092); ring(0xe8480c, .40, .092, .50, .076); ring(0xf1f1ec, .50, .076, .58, .062); ring(0xe8480c, .58, .062, .70, .034);
  return b.done();
}
/** 고깔 count 개와 쇠줄을 그리기 하나로 */
export function createProps(THREE, scene, mat, count) {
  const c = coneShape(THREE), P = c.attributes.position.array, N = c.attributes.normal.array, C = c.attributes.color.array, n = P.length / 3, W = 10, total = n * count + W, g = new THREE.BufferGeometry();
  const pos = new Float32Array(total * 3), nrm = new Float32Array(total * 3), col = new Float32Array(total * 3), index = [], cones = [];
  for (let i = 0; i < count; i++) { nrm.set(N, i * n * 3); col.set(C, i * n * 3); cones.push({ on: false, x: 0, y: 0, z: 0, tip: 0, dir: 0, vx: 0, vz: 0 }); }
  col.fill(.16, n * count * 3);
  for (let i = 0; i < n * count; i++) index.push(i); // 원래 삼각형 목록 그대로
  for (let i = 0; i < 5; i++) { const a = n * count + i, b = n * count + (i + 1) % 5; index.push(a, b, a + 5, b, b + 5, a + 5); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(index); c.dispose();
  const o = new THREE.Mesh(g, mat); o.name = 'crash-props'; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.visible = false; scene.add(o);
  let dirty = false, wire = false;
  const sent = () => { g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; };
  function write(i) {
    const q = cones[i], s = sin(q.tip), k = cos(q.tip), dx = sin(q.dir), dz = cos(q.dir);
    for (let v = 0; v < n; v++) {
      const a = v * 3, b = (i * n + v) * 3; if (!q.on) { pos[b] = pos[b + 1] = pos[b + 2] = 0; continue; }
      // 넘어지면 바닥 모서리를 축으로 dir 쪽으로 눕는다
      const turn = (x, y, z) => { const f = x * dx + z * dz, r = x * dz - z * dx, f2 = f * k + y * s, y2 = y * k - f * s; return [f2 * dx + r * dz, y2, f2 * dz - r * dx]; };
      const w = turn(P[a], P[a + 1], P[a + 2]), u = turn(N[a], N[a + 1], N[a + 2]);
      pos[b] = q.x - o.position.x + w[0]; pos[b + 1] = q.y - o.position.y + w[1] + .19 * s; pos[b + 2] = q.z - o.position.z + w[2]; nrm[b] = u[0]; nrm[b + 1] = u[1]; nrm[b + 2] = u[2];
    }
    dirty = true;
  }
  const show = () => { o.visible = wire || cones.some(q => q.on); };
  return {
    o, cones,
    /** 자리의 기준점(좌표가 커도 떨리지 않게) */
    at(x, y, z) { o.position.set(x, y, z); o.updateMatrix(); },
    put(i, x, y, z) { Object.assign(cones[i], { on: true, x, y, z, tip: 0, vx: 0, vz: 0 }); write(i); show(); },
    take(i) { cones[i].on = false; write(i); show(); },
    /** 차에 치인 고깔은 밀려나 눕는다. car: { x, z, fx, fz, half 길이, wide 폭의 반, v m/s } */
    step(dt, car) {
      cones.forEach((q, i) => {
        if (!q.on) return;
        if (car && abs(car.v) > .8) { const dx = q.x - car.x, dz = q.z - car.z; if (abs(dx * car.fx + dz * car.fz) < car.half + .15 && abs(dx * car.fz - dz * car.fx) < car.wide + .15) { const s = dx * car.fz - dz * car.fx > 0 ? 1 : -1; q.vx = car.fx * car.v * 1.05 + car.fz * s * 1.2; q.vz = car.fz * car.v * 1.05 - car.fx * s * 1.2; q.dir = Math.atan2(q.vx, q.vz); q.tip = max(q.tip, .1); } }
        const v = hypot(q.vx, q.vz); if (!v && !(q.tip > 0 && q.tip < 1.45)) return;
        if (q.tip) q.tip = min(1.45, q.tip + dt * 7); q.x += q.vx * dt; q.z += q.vz * dt; const k = v ? max(0, 1 - 6 * dt / v) : 0; q.vx *= k; q.vz *= k; write(i);
      });
      if (dirty) { dirty = false; sent(); }
    },
    /** 쇠줄: 두 점 사이. a가 없으면 감춘다 */
    cable(a, b) {
      if (!a && !wire) return;
      wire = !!a; const at = n * count, d = a ? [b[0] - a[0], b[1] - a[1], b[2] - a[2]] : [0, 1, 0], L = hypot(...d) || 1, h = hypot(d[0], d[2]) || 1, sx = d[2] / h, sz = -d[0] / h, ux = -d[0] * d[1] / h / L, uy = h / L, uz = -d[2] * d[1] / h / L;
      for (let e = 0; e < 2; e++) for (let i = 0; i < 5; i++) {
        const t = i / 5 * Math.PI * 2, c0 = cos(t), s0 = sin(t), k = (at + e * 5 + i) * 3, q = e ? b : a; if (!a) { pos[k] = pos[k + 1] = pos[k + 2] = 0; continue; }
        const x = sx * c0 + ux * s0, y = uy * s0, z = sz * c0 + uz * s0; pos[k] = q[0] + x * .012 - o.position.x; pos[k + 1] = q[1] + y * .012 - o.position.y; pos[k + 2] = q[2] + z * .012 - o.position.z; nrm[k] = x; nrm[k + 1] = y; nrm[k + 2] = z;
      }
      show(); dirty = true;
    },
    dispose() { o.removeFromParent(); g.dispose(); },
  };
}
