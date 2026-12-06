// 경비행기(세스나 172) · 헬리콥터(수리온) · 낙하산 3D 모델 및 공력 물리 (프레임당 GC 0건 · Draw Call 최소화)
import * as THREE from '../three-ns.js';

const surfaceMat = new THREE.MeshStandardMaterial({
  vertexColors: true,
  metalness: 0.22,
  roughness: 0.42,
  side: THREE.DoubleSide,
});

const tmpCol = new THREE.Color();
function shapeBuf() {
  return { p: [], c: [] };
}
function pushTri(s, hex, a, b, c) {
  tmpCol.setHex(hex);
  s.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  s.c.push(tmpCol.r, tmpCol.g, tmpCol.b, tmpCol.r, tmpCol.g, tmpCol.b, tmpCol.r, tmpCol.g, tmpCol.b);
}
function pushQuad(s, hex, a, b, c, d) {
  pushTri(s, hex, a, b, c);
  pushTri(s, hex, a, c, d);
}
function pushBox(s, hex, cx, cy, cz, w, h, d) {
  const hw = w * 0.5, hh = h * 0.5, hd = d * 0.5;
  const x0 = cx - hw, x1 = cx + hw, y0 = cy - hh, y1 = cy + hh, z0 = cz - hd, z1 = cz + hd;
  pushQuad(s, hex, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
  pushQuad(s, hex, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
  pushQuad(s, hex, [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]);
  pushQuad(s, hex, [x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1]);
  pushQuad(s, hex, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
  pushQuad(s, hex, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
}
function pushLoft(s, hex, rings) {
  for (let i = 1; i < rings.length; i++) {
    const a = rings[i - 1], b = rings[i];
    for (let k = 0; k < a.length; k++) {
      const j = (k + 1) % a.length;
      pushQuad(s, hex, a[k], b[k], b[j], a[j]);
    }
  }
  const r0 = rings[0], r1 = rings[rings.length - 1];
  for (let k = 1; k < r0.length - 1; k++) pushTri(s, hex, r0[0], r0[k + 1], r0[k]);
  for (let k = 1; k < r1.length - 1; k++) pushTri(s, hex, r1[0], r1[k], r1[k + 1]);
}
function toMesh(s, name, castShadow = true) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(s.p, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(s.c, 3));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  const m = new THREE.Mesh(geo, surfaceMat);
  m.name = name;
  m.castShadow = castShadow;
  m.receiveShadow = true;
  m.userData.sharedGeo = true;
  return m;
}

let cachedCessna = null;
let cachedHeli = null;
let cachedParaGeo = null;

// 코 방향 +Z, 접지 y=0
export function createCessna() {
  if (cachedCessna) return cachedCessna.clone(true);
  const root = new THREE.Group();
  root.name = 'cessna';
  root.userData.fleetId = 'cessna';

  const body = shapeBuf();
  const WHITE = 0xf2f4f7, BLUE = 0x1d4ed8, RED = 0xdc2626, GLASS = 0x355366, DARK = 0x1e242b, METAL = 0x9aa4ae;

  // 동체 (테일 -3.9m ~ 노즈 +3.9m)
  const ring = (z, w, y0, y1) => [
    [-w * 0.7, y0, z], [w * 0.7, y0, z], [w, (y0 + y1) * 0.5, z],
    [w * 0.7, y1, z], [-w * 0.7, y1, z], [-w, (y0 + y1) * 0.5, z],
  ];
  pushLoft(body, WHITE, [
    ring(-3.9, 0.12, 1.05, 1.38),
    ring(-1.6, 0.36, 0.85, 1.55),
    ring(-0.2, 0.64, 0.72, 2.02),
    ring(1.3, 0.64, 0.72, 2.02),
    ring(2.3, 0.56, 0.78, 1.52),
    ring(3.8, 0.28, 0.92, 1.36),
  ]);
  // 측선 줄무늬 & 창문
  pushBox(body, BLUE, 0, 1.15, 0.2, 1.32, 0.14, 4.4);
  pushBox(body, GLASS, 0, 1.65, 0.75, 1.24, 0.48, 1.85);
  pushBox(body, GLASS, 0, 1.62, 1.75, 1.06, 0.36, 0.75);

  // 고익 주날개 (10.8m) + 윙팁 포인트 + 지지대
  pushBox(body, WHITE, 0, 2.05, 0.45, 10.8, 0.14, 1.55);
  pushBox(body, BLUE, -5.25, 2.07, 0.45, 0.45, 0.16, 1.55);
  pushBox(body, BLUE, 5.25, 2.07, 0.45, 0.45, 0.16, 1.55);
  for (const s of [-1, 1]) {
    pushBox(body, METAL, s * 1.6, 1.45, 0.55, 0.06, 1.35, 0.08);
  }

  // 꼬리 날개 (수직 · 수평)
  pushBox(body, WHITE, 0, 1.22, -3.55, 3.3, 0.09, 0.88);
  pushBox(body, RED, 0, 1.98, -3.45, 0.11, 1.32, 0.98);

  // 삼륜 랜딩기어 + 바퀴
  pushBox(body, METAL, 0, 0.42, 2.55, 0.08, 0.72, 0.08);
  pushBox(body, DARK, 0, 0.2, 2.55, 0.14, 0.40, 0.40);
  for (const s of [-1, 1]) {
    pushBox(body, METAL, s * 0.95, 0.48, 0.35, 0.85, 0.08, 0.12);
    pushBox(body, DARK, s * 1.32, 0.24, 0.35, 0.18, 0.48, 0.48);
  }

  root.add(toMesh(body, 'body', true));

  // 회전 프로펠러
  const prop = shapeBuf();
  pushBox(prop, DARK, 0, 0, 0, 1.85, 0.13, 0.05);
  pushBox(prop, RED, 0.82, 0, 0, 0.22, 0.14, 0.06);
  pushBox(prop, RED, -0.82, 0, 0, 0.22, 0.14, 0.06);
  pushBox(prop, METAL, 0, 0, 0.08, 0.22, 0.22, 0.24);
  const propMesh = toMesh(prop, 'propeller', false);
  propMesh.position.set(0, 1.15, 3.92);
  root.add(propMesh);

  cachedCessna = root;
  return root.clone(true);
}

export function createHeli() {
  if (cachedHeli) return cachedHeli.clone(true);
  const root = new THREE.Group();
  root.name = 'heli';
  root.userData.fleetId = 'heli';

  const body = shapeBuf();
  const NAVY = 0x1e3a5f, YELLOW = 0xf59e0b, WHITE = 0xeef2f6, GLASS = 0x2a485e, DARK = 0x1d232a, METAL = 0x8d97a2;

  // 기체 본체
  pushBox(body, NAVY, 0, 1.48, 0.4, 2.15, 1.45, 4.6);
  pushBox(body, WHITE, 0, 2.1, 0.2, 1.85, 0.42, 3.6);
  pushBox(body, YELLOW, 0, 1.25, 0.4, 2.22, 0.22, 4.4);
  // 기수 글라스 콕핏
  pushBox(body, GLASS, 0, 1.42, 3.05, 1.72, 1.05, 1.45);
  pushBox(body, NAVY, 0, 0.85, 3.25, 1.68, 0.45, 1.35);
  // 엔진 카울링 & 로터 마스트
  pushBox(body, WHITE, 0, 2.52, 0.1, 1.25, 0.55, 2.35);
  pushBox(body, DARK, 0, 2.95, 0.1, 0.26, 0.55, 0.26);
  // 테일 붐 & 수직/수평 미익
  pushBox(body, NAVY, 0, 1.78, -3.5, 0.54, 0.54, 3.8);
  pushBox(body, YELLOW, 0, 2.25, -5.2, 0.16, 1.25, 0.72);
  pushBox(body, WHITE, 0, 1.78, -4.4, 1.95, 0.10, 0.48);
  // 착륙 스키드
  for (const s of [-1, 1]) {
    pushBox(body, DARK, s * 1.05, 0.10, 0.45, 0.10, 0.14, 4.2);
    pushBox(body, METAL, s * 0.92, 0.45, 1.45, 0.08, 0.72, 0.08);
    pushBox(body, METAL, s * 0.92, 0.45, -0.75, 0.08, 0.72, 0.08);
  }
  root.add(toMesh(body, 'body', true));

  // 주 로터 (4엽)
  const main = shapeBuf();
  pushBox(main, DARK, 0, 0, 0, 9.6, 0.05, 0.34);
  pushBox(main, DARK, 0, 0, 0, 0.34, 0.05, 9.6);
  pushBox(main, YELLOW, 4.5, 0.01, 0, 0.6, 0.06, 0.35);
  pushBox(main, YELLOW, -4.5, 0.01, 0, 0.6, 0.06, 0.35);
  pushBox(main, YELLOW, 0, 0.01, 4.5, 0.35, 0.06, 0.6);
  pushBox(main, YELLOW, 0, 0.01, -4.5, 0.35, 0.06, 0.6);
  const mainRotor = toMesh(main, 'mainRotor', false);
  mainRotor.position.set(0, 3.22, 0.1);
  root.add(mainRotor);

  // 테일 로터
  const tail = shapeBuf();
  pushBox(tail, DARK, 0, 0, 0, 0.05, 1.75, 0.18);
  pushBox(tail, DARK, 0, 0, 0, 0.05, 0.18, 1.75);
  const tailRotor = toMesh(tail, 'tailRotor', false);
  tailRotor.position.set(0.24, 2.55, -5.25);
  root.add(tailRotor);

  cachedHeli = root;
  return root.clone(true);
}

export function createParachute() {
  if (!cachedParaGeo) {
    const s = shapeBuf();
    const ORANGE = 0xf97316, WHITE = 0xf8fafc, SKY = 0x38bdf8, CORD = 0xdbeafe;
    const cols = [ORANGE, WHITE, SKY, WHITE, ORANGE];
    const segs = 7;
    for (let i = 0; i < segs; i++) {
      const a0 = -1.05 + (2.1 * i) / segs;
      const a1 = -1.05 + (2.1 * (i + 1)) / segs;
      const R = 2.15;
      const x0 = Math.sin(a0) * R, y0 = 1.65 + Math.cos(a0) * 1.45;
      const x1 = Math.sin(a1) * R, y1 = 1.65 + Math.cos(a1) * 1.45;
      const col = cols[i % cols.length];
      pushQuad(s, col, [x0, y0, -0.95], [x1, y1, -0.95], [x1, y1, 0.95], [x0, y0, 0.95]);
    }
    // 양쪽 산줄 스트럿
    for (const sx of [-1.75, 1.75]) {
      for (const sz of [-0.75, 0.75]) {
        pushQuad(s, CORD, [sx * 0.14, 1.35, sz * 0.1], [sx * 0.14 + 0.03, 1.35, sz * 0.1], [sx, 2.38, sz], [sx - 0.03, 2.38, sz]);
      }
    }
    const m = toMesh(s, 'parachute', false);
    cachedParaGeo = m.geometry;
  }
  const mesh = new THREE.Mesh(cachedParaGeo, surfaceMat);
  mesh.name = 'parachute';
  mesh.castShadow = false;
  mesh.visible = false;
  mesh.userData.sharedGeo = true;
  return mesh;
}

export function updateAircraft(mesh, id, c, keys, dt, heightAt, clampWorld, velVec) {
  const acc = keys.has('KeyW') || keys.has('ArrowUp');
  const brk = keys.has('KeyS') || keys.has('ArrowDown');
  const left = keys.has('KeyA') || keys.has('ArrowLeft');
  const right = keys.has('KeyD') || keys.has('ArrowRight');
  const up = keys.has('Space');
  const down = keys.has('KeyC') || keys.has('ControlLeft');
  const boost = keys.has('ShiftLeft') || keys.has('ShiftRight');

  const g = heightAt(c.pos.x, c.pos.z);

  if (id === 'cessna') {
    const maxSpd = boost ? 115 : 84;
    if (acc) c.speed = Math.min(maxSpd, c.speed + (boost ? 36 : 25) * dt);
    else if (brk) c.speed = Math.max(-4, c.speed - 24 * dt);
    else c.speed *= Math.pow(0.94, dt);

    const airborne = c.pos.y > g + 0.35;
    const pitchIn = (up ? 1 : 0) - (down ? 1 : 0);
    const rollIn = (right ? 1 : 0) - (left ? 1 : 0);

    if (airborne) {
      c.pitch = THREE.MathUtils.clamp((c.pitch || 0) + (pitchIn * 0.85 - (c.pitch || 0) * 1.3) * dt, -0.55, 0.65);
      c.roll = THREE.MathUtils.clamp((c.roll || 0) + (rollIn * 1.6 - (c.roll || 0) * 2.4) * dt, -0.85, 0.85);
      c.yaw -= c.roll * 1.15 * dt;
    } else {
      c.roll = (c.roll || 0) * Math.pow(0.05, dt);
      c.pitch = THREE.MathUtils.clamp((c.pitch || 0) + (pitchIn * 0.75 - (c.pitch || 0) * 3.5) * dt, -0.1, 0.40);
      c.yaw += ((left ? 1 : 0) - (right ? 1 : 0)) * (c.speed / 12) * dt;
    }

    const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw);
    const lift = Math.max(0, c.speed - 11) * (0.42 + Math.max(-0.15, c.pitch || 0) * 1.8);
    const vyTarget = lift - 5.5;
    c.vy = THREE.MathUtils.lerp(c.vy || 0, vyTarget, Math.min(1, dt * 3));
    c.pos.x += fx * c.speed * dt;
    c.pos.z += fz * c.speed * dt;
    c.pos.y += c.vy * dt;
    if (c.pos.y <= g) {
      c.pos.y = g;
      if (c.vy < 0) c.vy = 0;
    }
    c.pos.y = Math.min(c.pos.y, 2600);
    clampWorld(c.pos);
    velVec.set(fx * c.speed, c.vy, fz * c.speed);

    mesh.position.copy(c.pos);
    mesh.rotation.set(0, 0, 0);
    mesh.rotateY(c.yaw);
    mesh.rotateX(c.pitch || 0);
    mesh.rotateZ(-(c.roll || 0));

    const prop = mesh.getObjectByName('propeller');
    if (prop) prop.rotation.z += (6 + Math.abs(c.speed) * 0.9) * dt;
    return;
  }

  // 헬리콥터 (수리온)
  const collIn = (up ? 1 : 0) - (down ? 1 : 0);
  const fwdIn = (acc ? 1 : 0) - (brk ? 1 : 0);
  const yawIn = (left ? 1 : 0) - (right ? 1 : 0);
  const maxSpd = boost ? 92 : 66;

  c.vy = THREE.MathUtils.lerp(c.vy || 0, collIn * (boost ? 34 : 22), Math.min(1, dt * 3.5));
  c.speed = THREE.MathUtils.lerp(c.speed, fwdIn * maxSpd, Math.min(1, dt * 2.4));
  c.yaw += yawIn * 1.45 * dt;

  const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw);
  c.pos.x += fx * c.speed * dt;
  c.pos.z += fz * c.speed * dt;
  c.pos.y += c.vy * dt;
  if (c.pos.y <= g) {
    c.pos.y = g;
    if (c.vy < 0) c.vy = 0;
    c.speed *= Math.pow(0.2, dt);
  }
  c.pos.y = Math.min(c.pos.y, 2600);
  clampWorld(c.pos);
  velVec.set(fx * c.speed, c.vy, fz * c.speed);

  const airborne = c.pos.y > g + 0.3;
  c.pitch = airborne ? THREE.MathUtils.clamp(-c.speed / 130, -0.35, 0.28) : 0;
  c.roll = airborne ? THREE.MathUtils.clamp(-yawIn * 0.28, -0.35, 0.35) : 0;

  mesh.position.copy(c.pos);
  mesh.rotation.set(0, 0, 0);
  mesh.rotateY(c.yaw);
  mesh.rotateX(c.pitch);
  mesh.rotateZ(c.roll);

  const mr = mesh.getObjectByName('mainRotor');
  const tr = mesh.getObjectByName('tailRotor');
  if (mr) mr.rotation.y += (airborne ? 24 : 11) * dt;
  if (tr) tr.rotation.x += (airborne ? 32 : 16) * dt;
}
