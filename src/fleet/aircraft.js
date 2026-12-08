// 경비행기(세스나 172) · 헬리콥터(수리온) · 낙하산 3D 모델 및 공력 물리 (프레임당 GC 0건 · Draw Call 최소화)
import * as THREE from '../three-ns.js';

const mat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .22, roughness: .42, side: THREE.DoubleSide });
const tc = new THREE.Color(), { clamp, lerp } = THREE.MathUtils, mk = () => ({ p: [], c: [] });
const tri = (s, h, a, b, c) => { tc.setHex(h); s.p.push(...a, ...b, ...c); s.c.push(tc.r, tc.g, tc.b, tc.r, tc.g, tc.b, tc.r, tc.g, tc.b); };
const quad = (s, h, a, b, c, d) => (tri(s, h, a, b, c), tri(s, h, a, c, d));
const box = (s, h, x, y, z, w, ht, d) => {
  const x0 = x - w * .5, x1 = x + w * .5, y0 = y - ht * .5, y1 = y + ht * .5, z0 = z - d * .5, z1 = z + d * .5;
  quad(s, h, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
  quad(s, h, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
  quad(s, h, [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]);
  quad(s, h, [x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1]);
  quad(s, h, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
  quad(s, h, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
};
const boxes = (s, arr) => arr.forEach(a => box(s, ...a));
const toMesh = (s, name, cast = true) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(s.p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(s.c, 3));
  g.computeVertexNormals(); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = true; m.userData.sharedGeo = true;
  return m;
};

let cCessna, cHeli, cPara;

export function createCessna() {
  if (cCessna) return cCessna.clone(true);
  const root = new THREE.Group(); root.name = root.userData.fleetId = 'cessna';
  const b = mk(), W = 0xf2f4f7, B = 0x1d4ed8, R = 0xdc2626, G = 0x355366, D = 0x1e242b, M = 0x9aa4ae;
  const rings = [[-3.9, .12, 1.05, 1.38], [-1.6, .36, .85, 1.55], [-.2, .64, .72, 2.02], [1.3, .64, .72, 2.02], [2.3, .56, .78, 1.52], [3.8, .28, .92, 1.36]]
    .map(([z, w, y0, y1]) => [[-w * .7, y0, z], [w * .7, y0, z], [w, (y0 + y1) * .5, z], [w * .7, y1, z], [-w * .7, y1, z], [-w, (y0 + y1) * .5, z]]);
  for (let i = 1; i < rings.length; i++) for (let k = 0; k < 6; k++) quad(b, W, rings[i - 1][k], rings[i][k], rings[i][(k + 1) % 6], rings[i - 1][(k + 1) % 6]);
  for (let k = 1; k < 5; k++) { tri(b, W, rings[0][0], rings[0][k + 1], rings[0][k]); tri(b, W, rings[5][0], rings[5][k], rings[5][k + 1]); }
  boxes(b, [
    [B, 0, 1.15, .2, 1.32, .14, 4.4], [G, 0, 1.65, .75, 1.24, .48, 1.85], [G, 0, 1.62, 1.75, 1.06, .36, .75],
    [W, 0, 2.05, .45, 10.8, .14, 1.55], [B, -5.25, 2.07, .45, .45, .16, 1.55], [B, 5.25, 2.07, .45, .45, .16, 1.55],
    [W, 0, 1.22, -3.55, 3.3, .09, .88], [R, 0, 1.98, -3.45, .11, 1.32, .98],
    [M, 0, .42, 2.55, .08, .72, .08], [D, 0, .2, 2.55, .14, .4, .4],
  ]);
  for (const s of [-1, 1]) boxes(b, [[M, s * 1.6, 1.45, .55, .06, 1.35, .08], [M, s * .95, .48, .35, .85, .08, .12], [D, s * 1.32, .24, .35, .18, .48, .48]]);
  root.add(toMesh(b, 'body'));
  const p = mk();
  boxes(p, [[D, 0, 0, 0, 1.85, .13, .05], [R, .82, 0, 0, .22, .14, .06], [R, -.82, 0, 0, .22, .14, .06], [M, 0, 0, .08, .22, .22, .24]]);
  const pm = toMesh(p, 'propeller', false); pm.position.set(0, 1.15, 3.92); root.add(pm);
  return (cCessna = root).clone(true);
}

export function createHeli() {
  if (cHeli) return cHeli.clone(true);
  const root = new THREE.Group(); root.name = root.userData.fleetId = 'heli';
  const b = mk(), N = 0x1e3a5f, Y = 0xf59e0b, W = 0xeef2f6, G = 0x2a485e, D = 0x1d232a, M = 0x8d97a2;
  boxes(b, [
    [N, 0, 1.48, .4, 2.15, 1.45, 4.6], [W, 0, 2.1, .2, 1.85, .42, 3.6], [Y, 0, 1.25, .4, 2.22, .22, 4.4],
    [G, 0, 1.42, 3.05, 1.72, 1.05, 1.45], [N, 0, .85, 3.25, 1.68, .45, 1.35],
    [W, 0, 2.52, .1, 1.25, .55, 2.35], [D, 0, 2.95, .1, .26, .55, .26],
    [N, 0, 1.78, -3.5, .54, .54, 3.8], [Y, 0, 2.25, -5.2, .16, 1.25, .72], [W, 0, 1.78, -4.4, 1.95, .1, .48],
  ]);
  for (const s of [-1, 1]) boxes(b, [[D, s * 1.05, .1, .45, .1, .14, 4.2], [M, s * .92, .45, 1.45, .08, .72, .08], [M, s * .92, .45, -.75, .08, .72, .08]]);
  root.add(toMesh(b, 'body'));
  const m = mk();
  boxes(m, [[D, 0, 0, 0, 9.6, .05, .34], [D, 0, 0, 0, .34, .05, 9.6], [Y, 4.5, .01, 0, .6, .06, .35], [Y, -4.5, .01, 0, .6, .06, .35], [Y, 0, .01, 4.5, .35, .06, .6], [Y, 0, .01, -4.5, .35, .06, .6]]);
  const mr = toMesh(m, 'mainRotor', false); mr.position.set(0, 3.22, .1); root.add(mr);
  const t = mk(); boxes(t, [[D, 0, 0, 0, .05, 1.75, .18], [D, 0, 0, 0, .05, .18, 1.75]]);
  const tr = toMesh(t, 'tailRotor', false); tr.position.set(.24, 2.55, -5.25); root.add(tr);
  return (cHeli = root).clone(true);
}

export function createParachute() {
  if (!cPara) {
    const s = mk(), cols = [0xf97316, 0xf8fafc, 0x38bdf8, 0xf8fafc, 0xf97316];
    for (let i = 0; i < 7; i++) {
      const a0 = -1.05 + .3 * i, a1 = a0 + .3;
      const x0 = Math.sin(a0) * 2.15, y0 = 1.65 + Math.cos(a0) * 1.45, x1 = Math.sin(a1) * 2.15, y1 = 1.65 + Math.cos(a1) * 1.45;
      quad(s, cols[i % 5], [x0, y0, -.95], [x1, y1, -.95], [x1, y1, .95], [x0, y0, .95]);
    }
    for (const sx of [-1.75, 1.75]) for (const sz of [-.75, .75])
      quad(s, 0xdbeafe, [sx * .14, 1.35, sz * .1], [sx * .14 + .03, 1.35, sz * .1], [sx, 2.38, sz], [sx - .03, 2.38, sz]);
    cPara = toMesh(s, 'parachute', false).geometry;
  }
  const m = new THREE.Mesh(cPara, mat);
  m.name = 'parachute'; m.castShadow = m.visible = false; m.userData.sharedGeo = true;
  return m;
}

export function updateAircraft(mesh, id, c, keys, dt, heightAt, clampWorld, velVec) {
  const has = (a, b) => keys.has(a) || (b && keys.has(b));
  const acc = has('KeyW', 'ArrowUp'), brk = has('KeyS', 'ArrowDown'), left = has('KeyA', 'ArrowLeft'), right = has('KeyD', 'ArrowRight');
  const up = keys.has('Space'), down = has('KeyC', 'ControlLeft'), boost = has('ShiftLeft', 'ShiftRight');
  const g = heightAt(c.pos.x, c.pos.z), isC = id === 'cessna';
  const step = (rollSign) => {
    const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw);
    c.pos.x += fx * c.speed * dt; c.pos.z += fz * c.speed * dt; c.pos.y += c.vy * dt;
    if (c.pos.y <= g) { c.pos.y = g; if (c.vy < 0) c.vy = 0; if (!isC) c.speed *= Math.pow(.2, dt); }
    c.pos.y = Math.min(c.pos.y, 2600); clampWorld(c.pos); velVec.set(fx * c.speed, c.vy, fz * c.speed);
    mesh.position.copy(c.pos); mesh.rotation.set(0, 0, 0);
    mesh.rotateY(c.yaw); mesh.rotateX(c.pitch || 0); mesh.rotateZ(rollSign * (c.roll || 0));
  };
  if (isC) {
    c.speed = acc ? Math.min(boost ? 115 : 84, c.speed + (boost ? 36 : 25) * dt) : brk ? Math.max(-4, c.speed - 24 * dt) : c.speed * Math.pow(.94, dt);
    const air = c.pos.y > g + .35, pI = (up ? 1 : 0) - (down ? 1 : 0), rI = (right ? 1 : 0) - (left ? 1 : 0);
    if (air) {
      c.pitch = clamp((c.pitch || 0) + (pI * .85 - (c.pitch || 0) * 1.3) * dt, -.55, .65);
      c.roll = clamp((c.roll || 0) + (rI * 1.6 - (c.roll || 0) * 2.4) * dt, -.85, .85);
      c.yaw -= c.roll * 1.15 * dt;
    } else {
      c.roll = (c.roll || 0) * Math.pow(.05, dt);
      c.pitch = clamp((c.pitch || 0) + (pI * .75 - (c.pitch || 0) * 3.5) * dt, -.1, .4);
      c.yaw += ((left ? 1 : 0) - (right ? 1 : 0)) * (c.speed / 12) * dt;
    }
    c.vy = lerp(c.vy || 0, Math.max(0, c.speed - 11) * (.42 + Math.max(-.15, c.pitch || 0) * 1.8) - 5.5, Math.min(1, dt * 3));
    step(-1);
    const prop = mesh.getObjectByName('propeller'); if (prop) prop.rotation.z += (6 + Math.abs(c.speed) * .9) * dt;
    return;
  }
  const yawIn = (left ? 1 : 0) - (right ? 1 : 0);
  c.vy = lerp(c.vy || 0, ((up ? 1 : 0) - (down ? 1 : 0)) * (boost ? 34 : 22), Math.min(1, dt * 3.5));
  c.speed = lerp(c.speed, ((acc ? 1 : 0) - (brk ? 1 : 0)) * (boost ? 92 : 66), Math.min(1, dt * 2.4));
  c.yaw += yawIn * 1.45 * dt;
  const air = c.pos.y > g + .3;
  c.pitch = air ? clamp(-c.speed / 130, -.35, .28) : 0;
  c.roll = air ? clamp(-yawIn * .28, -.35, .35) : 0;
  step(1);
  const mr = mesh.getObjectByName('mainRotor'), tr = mesh.getObjectByName('tailRotor');
  if (mr) mr.rotation.y += (air ? 24 : 11) * dt;
  if (tr) tr.rotation.x += (air ? 32 : 16) * dt;
}
