// 부서진 탈것의 연기, 불, 폭발(public/app-ext/damage-fx.js)과 불을 읽고 끄는 길(vehicle-wear.js fires, douse).
// 그리기 1번, 자리가 모자라지 않는지, 바닥 밑으로 내려가지 않는지, 멀리 있는 것부터 그리는지, 물을 맞으면 꺼지는지 본다.
// Run: node tests/damage-fx.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createDamageFx, billowPixels, burst, CAP, FLATS, KIND } from '../public/app-ext/damage-fx.js';
import makeDamage from '../public/app-ext/fleet-damage.js';
import { createWear } from '../public/traffic-ext/vehicle-wear.js';

const DT = 1 / 30;
{ // 무늬: 넓게 퍼진 값, 이어 붙인 자리에 턱이 없다
  const S = 128, px = billowPixels(S); let lo = 255, hi = 0, seam = 0, inner = 0;
  for (let y = 0; y < S; y++) { const a = i => px[(y * S + i) * 4]; for (let x = 0; x < S; x++) { lo = Math.min(lo, a(x)); hi = Math.max(hi, a(x)); } seam += Math.abs(a(0) - a(S - 1)); inner += Math.abs(a(64) - a(63)); }
  assert.ok(lo < 5 && hi > 250); assert.ok(seam < inner * 2.5 + 200, 'tiles without a seam');
}
{
  const scene = new THREE.Scene(), fx = createDamageFx({ THREE, scene }), cam = new THREE.PerspectiveCamera(); cam.position.set(0, 2, 12); cam.updateMatrixWorld();
  assert.equal(scene.children.length, 1, 'one draw'); assert.ok(scene.children[0].renderOrder > 2, 'after the water');
  fx.step(DT, { cam }); assert.equal(fx.mesh.visible, false, 'nothing at rest');
  for (let i = 0; i < 6; i++) burst(fx, i * 3, 0, 0, { floor: 0 });
  for (let i = 0; i < 40; i++) fx.flat(KIND.glow, 0, 0, 0, 5, 0xffffff, 1, 1);
  const G = fx.mesh.geometry, pos = G.attributes.position.array, form = G.attributes.aForm.array;
  for (let t = 0; t < 90; t++) {
    fx.step(DT, { cam });
    const n = G.drawRange.count / 6; assert.ok(n <= CAP + FLATS);
    let last = -1e9;
    for (let i = 0; i < n; i++) {
      const k = form[i * 16], y = pos[i * 12 + 1], z = pos[i * 12 + 2]; assert.ok(Number.isFinite(y + z));
      if (k === KIND.spark || k === KIND.chip) assert.ok(y > 0, 'debris stays above the ground');
      if (k !== KIND.glow) { assert.ok(z >= last - 1e-4, 'far ones first'); last = z; }
    }
  }
  for (let i = 0; i < 400; i++) fx.step(DT, { cam });
  assert.equal(fx.mesh.visible, false, 'all gone in the end'); fx.dispose(); assert.equal(scene.children.length, 0);
}
{ // 여섯 대가 함께 타도 알갱이가 넘쳐 중간에 사라지지 않는다. 물을 뿌리면 꺼진다
  const scene = new THREE.Scene(), st = { car: { speed: 0, yaw: 0, pos: new THREE.Vector3(500, 0, 0), hp: 100 }, mode: 'walk', pos: new THREE.Vector3() };
  const D = makeDamage({ THREE, lifeText: k => k }).createCarDamage({ scene, st }), W = createWear(), G = scene.children[0].geometry; W.fx = D.others;
  const cars = Array.from({ length: 6 }, (_, i) => ({ active: true, parked: true, condition: 100, len: 4.6, wid: 1.85, motion: Object.assign(new Float64Array(14), { 4: i * 6 }) }));
  for (const c of cars) { W.traffic(c, { height: 1.5 }); c.condition = 0; }
  const run = s => { for (let i = 0; i < s / DT; i++) { D.update(DT); W.tick(DT); } };
  let most = 0; for (let i = 0; i < 20; i++) { run(1); most = Math.max(most, G.drawRange.count / 6); }
  assert.ok(most < CAP + FLATS - 10, 'room left: ' + most);
  assert.equal(W.fires().length, 6); assert.ok(W.fires().every(f => f.strength === 1 && f.wrecked && !f.aloft && f.length === 4.6));
  assert.ok(Math.abs(W.douse(cars[0], .5) - .5) < 1e-9); W.douse(cars[0], .6);
  assert.equal(W.douse(cars[0], .1), 0); assert.equal(W.fires().length, 5); run(10); assert.equal(W.fires().length, 5, 'stays out');
  W.tend(cars[1]); run(120); assert.deepEqual(W.fires().map(f => [f.id === cars[1], f.strength]), [[true, 1]], 'keeps burning for the fire engine'); W.tend(cars[1], false); run(30); assert.equal(W.fires().length, 0);
  st.car.hp = 10; run(.1); assert.equal(W.fires()[0].id, 'me'); W.douse('me', 1); run(5); assert.ok(st.car.hp > 9 && !st.car.wrecked, 'a doused car does not blow up');
  D.others.douseMine(0); st.car.hp -= 3; run(DT); assert.equal(W.fires()[0].id, 'me', 'a new crash can light it again');
  assert.equal(W.douse('nobody', 1), 0);
}
console.log('[PASS] damage smoke, fire, explosion and dousing');
