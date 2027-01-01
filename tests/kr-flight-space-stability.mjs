// Flight, autofly, suit, flight-fx and space orbital/GPU stability unit tests
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeSuit, setThrust, disposeSuit } from '../src/suit.js';
import { createFlightFx } from '../public/app-ext/flight-fx.js';
import { FLY_MAX, FLY_TOP, capAt, createAutoFly, createFlightStep } from '../src/autofly.js';
import {
  clampSpaceDt, stepFirstStage,
  earthGmstRad,
  koreaSurfaceDir,
  orbitPosition,
  disposeSpaceScene,
} from '../public/space/space.js';

// 1) Suit thrust NaN/clamp safety & full GPU disposal
{
  const scene = new THREE.Scene();
  const suit = makeSuit();
  scene.add(suit);

  setThrust(suit, NaN, NaN);
  assert.equal(suit.userData.light.intensity, 0);
  assert.ok(suit.userData.flames.every(f => !f.visible && Number.isFinite(f.scale.y)));

  setThrust(suit, 5, Infinity);
  assert.equal(suit.userData.light.intensity, 1.5);
  assert.ok(suit.userData.flames.every(f => f.visible && Number.isFinite(f.scale.y)));

  let geoDisp = 0, matDisp = 0;
  const geos = new Set(), mats = new Set();
  suit.traverse(o => {
    if (o.geometry) geos.add(o.geometry);
    if (o.material) mats.add(o.material);
  });
  for (const g of geos) { const fn = g.dispose.bind(g); g.dispose = () => { geoDisp++; fn(); }; }
  for (const m of mats) { const fn = m.dispose.bind(m); m.dispose = () => { matDisp++; fn(); }; }

  disposeSuit(suit);
  assert.equal(suit.parent, null, 'Suit removed from parent');
  assert.equal(geoDisp, geos.size, 'All suit geometries disposed');
  assert.equal(matDisp, mats.size, 'All suit materials disposed');
  console.log('[PASS] Suit NaN/clamp safety & GPU disposal', { geoDisp, matDisp });
}

// 2) Flight FX dt clamping, NaN guards & full GPU disposal
{
  const origDoc = globalThis.document;
  const origWin = globalThis.window;
  globalThis.window = {};
  globalThis.document = {
    createElement() {
      const grad = { addColorStop() {} };
      return {
        width: 64, height: 64,
        getContext: () => ({
          createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
          putImageData() {},
          createRadialGradient: () => grad,
          createLinearGradient: () => grad,
          fillRect() {},
        }),
      };
    },
  };

  try {
    const scene = new THREE.Scene();
    const fx = createFlightFx(THREE, scene);
    assert.equal(scene.children.length, 5, '3 suit effects and the 2 shared vehicle effects added');

    const P = new THREE.Vector3(0, 100, 0), v = new THREE.Vector3(0, 0, -280);
    // Normal supersonic boom + water skim + night trail
    fx.update(1 / 60, true, P, v, 0, 278, true);
    const trail = fx.parts[2], ribbon = trail.geometry;
    assert.deepEqual(ribbon.drawRange, { start: 46 * 6, count: 12 });
    for (let i = 0; i < 120; i++) {
      P.z -= 5;
      fx.update(.1, true, P, v, 0, 278, true);
    }
    assert.deepEqual(ribbon.drawRange, { start: 0, count: ribbon.index.count });
    const colors = ribbon.attributes.color, version = colors.version;
    assert.deepEqual(colors.array.slice(0, 288), colors.array.slice(288));
    P.z -= 5;
    fx.update(.1, true, P, v, 0, 278, true);
    assert.equal(colors.version, version, 'steady glow reuses both ribbons');
    for (let i = 0; i < 15; i++) fx.update(.1, true, P, v, 0, 278, false);
    assert.ok(colors.version > version && !trail.visible);
    fx.update(.1, true, P, v, 0, 278, true);
    assert.equal(ribbon.drawRange.count, 12, 'restart excludes old tail');
    // Huge dt and NaN inputs must not throw or corrupt state
    assert.equal(fx.update(10, true, P, v, 0, 278, true), false);
    assert.equal(fx.update(NaN, true, P, v, NaN, NaN, true), false);
    assert.equal(fx.update(1 / 60, true, new THREE.Vector3(NaN, 0, 0), v, 0, 278, true), false);
    fx.burst(new THREE.Vector3(NaN, 0, 0));

    let gD = 0, mD = 0, tD = 0;
    for (const o of scene.children) {
      if (o.geometry) { const fn = o.geometry.dispose.bind(o.geometry); o.geometry.dispose = () => { gD++; fn(); }; }
      if (o.material) {
        const fn = o.material.dispose.bind(o.material); o.material.dispose = () => { mD++; fn(); };
        for (const k of ['map', 'alphaMap']) {
          if (o.material[k]) { const tf = o.material[k].dispose.bind(o.material[k]); o.material[k].dispose = () => { tD++; tf(); }; }
        }
      }
    }
    fx.dispose();
    assert.equal(scene.children.length, 0, 'All FX objects removed from scene');
    assert.equal(gD, 5, 'All 5 FX geometries disposed');
    assert.equal(mD, 5, 'All 5 FX materials disposed');
    assert.equal(tD, 3, 'All 3 FX canvas textures disposed');
    console.log('[PASS] Flight FX dt clamping, NaN guards & GPU disposal', { gD, mD, tD });
  } finally {
    globalThis.document = origDoc;
    globalThis.window = origWin;
  }
}

// 3) Autofly nationwide terrain clearance (Hallasan 1,947m & Jirisan 1,915m) & NaN guards
{
  assert.equal(capAt(NaN), FLY_MAX);
  assert.equal(capAt(-50), FLY_MAX);
  assert.equal(capAt(300), FLY_MAX);
  assert.equal(capAt(1200), FLY_TOP);

  // Hallasan cone centered at (5000, 0), peak 1947m, radius 4000m
  const hallasanH = (x, z) => {
    const r = Math.hypot(x - 5000, z);
    return Math.max(20, 1947 * Math.max(0, 1 - r / 4000));
  };
  // Minimal regional collider (no Seoul extra boxes)
  const af = createAutoFly({}, hallasanH);
  af.start({ x: NaN, z: 0 });
  assert.equal(af.on, false, 'Rejects NaN destination');

  af.start({ x: 10000, z: 0 });
  const P = new THREE.Vector3(0, 1600, 0), vel = new THREE.Vector3();
  let minClearance = Infinity;
  for (let step = 0; step < 300; step++) {
    const done = af.step(1 / 10, P, vel);
    assert.ok(Number.isFinite(vel.x + vel.y + vel.z), 'Velocity stays finite');
    P.addScaledVector(vel, 1 / 10);
    const g = hallasanH(P.x, P.z);
    if (P.x < 9800) minClearance = Math.min(minClearance, P.y - g);
    if (done) break;
  }
  assert.ok(minClearance > 10, `Cleared Hallasan 1,947m peak safely (min clearance ${minClearance.toFixed(1)}m)`);

  // Jirisan 1,915m steep ridge supersonic dive guard
  const jirisanH = (x, z) => Math.max(150, 1915 * Math.exp(-(((x - 3000) / 1400) ** 2) - (z / 3000) ** 2));
  const af2 = createAutoFly(null, jirisanH);
  af2.start({ x: 8000, z: 0 });
  const P2 = new THREE.Vector3(0, 1400, 0);
  // Test huge dt and NaN P
  af2.step(5, new THREE.Vector3(NaN, 1000, 0), vel);
  assert.equal(vel.length(), 0, 'Zero velocity on NaN position');
  let minJiri = Infinity;
  for (let step = 0; step < 260; step++) {
    const done = af2.step(1 / 10, P2, vel);
    P2.addScaledVector(vel, 1 / 10);
    if (P2.x < 7800) minJiri = Math.min(minJiri, P2.y - jirisanH(P2.x, P2.z));
    if (done) break;
  }
  assert.ok(minJiri > 10, `Cleared Jirisan 1,915m ridge safely (min clearance ${minJiri.toFixed(1)}m)`);
  console.log('[PASS] Autofly nationwide Hallasan/Jirisan terrain clearance & NaN guards', {
    hallasanMinClearM: +minClearance.toFixed(1),
    jirisanMinClearM: +minJiri.toFixed(1),
  });
}

// 4) Space orbital math, Korea return direction, dt clamping & GPU scene disposal
{
  assert.equal(clampSpaceDt(NaN), 0);
  assert.equal(clampSpaceDt(-1), 0);
  assert.equal(clampSpaceDt(5), 0.1);
  assert.equal(clampSpaceDt(1 / 60), 1 / 60);

  for (const d of [0, 9500, -500, NaN]) {
    const g = earthGmstRad(d);
    assert.ok(Number.isFinite(g) && g >= 0 && g < Math.PI * 2, `GMST in [0, 2pi): ${g}`);
  }

  const [kx, ky, kz] = koreaSurfaceDir(36.4, 127.9);
  assert.ok(Math.abs(Math.hypot(kx, ky, kz) - 1) < 1e-6, 'Korea direction is unit length');
  assert.ok(ky > 0.5 && kx < 0 && kz < 0, 'Korea direction matches northern/eastern hemisphere');

  const [ex, ey, ez] = orbitPosition(760, 100.4646, 35999.3724, 9800);
  assert.ok(Math.abs(Math.hypot(ex, ey, ez) - 760) < 1e-4, 'Earth orbit radius preserved');
  assert.deepEqual(orbitPosition(0, 0, 0, NaN), [0, 0, 0]);

  // The joined stack has already travelled through this tick. Keep the booster at its joint until the next one.
  for (const dt of [1 / 18, 1 / 60, .1]) {
    const g = new THREE.Group(), rocket = new THREE.Group(), s1 = new THREE.Group();
    const pad = { g, s1 }, L = { s1Free: false }, dir = new THREE.Vector3(.15, 1, .4).normalize();
    g.position.set(48800, 35, 345200); g.add(rocket); rocket.add(s1);
    rocket.position.set(256, 2100, 684);
    rocket.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    assert.equal(stepFirstStage(pad, L, 17, dir, dt), false);
    assert.equal(s1.parent, rocket);
    const before = s1.getWorldPosition(new THREE.Vector3()), q = s1.getWorldQuaternion(new THREE.Quaternion());
    assert.equal(stepFirstStage(pad, L, 17.01, dir, dt), true);
    assert.equal(s1.parent, g);
    assert.ok(s1.getWorldPosition(new THREE.Vector3()).distanceTo(before) < 1e-7, 'booster jumps ahead on separation');
    assert.ok(s1.quaternion.angleTo(q) < 1e-7, 'booster spins early');
    const p = s1.position.clone(), v = dir.clone().multiplyScalar((9 * 17.01 + .48 * 17.01 ** 2) * .8);
    assert.ok(L.s1v.distanceTo(v) < 1e-7, 'gravity applied before separation');
    for (let i = 1; i <= 2; i++) {
      rocket.position.addScaledVector(dir, 300 * dt);
      assert.equal(stepFirstStage(pad, L, 17.01 + i * dt, dir, dt), false);
      v.y -= 9.8 * dt; p.addScaledVector(v, dt);
      assert.ok(s1.position.distanceTo(p) < 1e-7, 'one free flight step per tick');
      assert.ok(Math.abs(s1.quaternion.angleTo(q) - i * .25 * dt) < 1e-7, 'one roll step per tick');
    }
  }

  // GPU disposal on a mock space scene
  const sc = new THREE.Scene();
  const land = new THREE.Texture();
  const sphere = new THREE.SphereGeometry(1, 8, 6);
  const mat = new THREE.ShaderMaterial({ uniforms: { uMap: { value: land } } });
  sc.add(new THREE.Mesh(sphere, mat));
  let gd = 0, md = 0, td = 0;
  sphere.dispose = () => { gd++; };
  mat.dispose = () => { md++; };
  land.dispose = () => { td++; };
  disposeSpaceScene({ scene: sc, land });
  assert.equal(gd, 1);
  assert.equal(md, 1);
  assert.equal(td, 1);
  console.log('[PASS] Space orbital math, Korea return dir, dt clamp & GPU disposal');
}

// Autopilot lands wherever it is sent: a street, open water, a bridge deck, a roof. Over water and decks it hovered for good.
for (const [name, ground, cover, deck, roof] of [['street', 10, 0, 10, -1e9], ['river', -.4, 3, -.4, -1e9], ['bridge', -.4, 0, 18, -1e9], ['roof', 10, 0, 10, 60]]) {
  const st = { pos: new THREE.Vector3(0, ground + 40, 0), flyVel: new THREE.Vector3(), camPitch: 0, camYaw: 0, yaw: 0 };
  const coll = { roofAt: () => roof, push() {}, roadCeilAt: () => 1e9 }, af = createAutoFly(coll, () => ground);
  const step = createFlightStep(st, new THREE.Vector3(), coll, () => ground, () => cover, (x, z, y = 1e9, up = 0) => deck <= y + up ? deck : ground, () => {});
  af.start({ x: 900, z: 300 });
  let arrived = false;
  for (let t = 0; t < 60 && !arrived; t += 1 / 30) arrived = step(1 / 30, [0, 0, 0, 0], st.pos.y - ground, af).arrived;
  assert.ok(arrived, 'autopilot arrives on a ' + name);
}

// The street behind a 60 m building: the flight must clear the roof instead of stopping on it or against its wall.
{
  const st = { pos: new THREE.Vector3(0, 60, 0), flyVel: new THREE.Vector3(), camPitch: 0, camYaw: 0, yaw: 0 }, inB = (x, m = 0) => x > 880 - m && x < 894 + m;
  const coll = { roofAt: (x, z, y, up = 0) => inB(x) && 70 <= y + up ? 70 : -Infinity, roadCeilAt: () => 1e9,
    push(p, r, y) { if (y <= 71 && inB(p.x, r)) p.x = p.x < 887 ? 880 - r : 894 + r; },
    slideFlight(q, to, v) { if (Math.min(q.y, to.y) > 71 || !inB(to.x, .6)) return false; to.x = q.x; v.x = 0; return true; } };
  const af = createAutoFly(coll, () => 10), step = createFlightStep(st, new THREE.Vector3(), coll, () => 10, () => 0, () => 10, () => {});
  af.start({ x: 900, z: 0 });
  let arrived = false;
  for (let t = 0; t < 60 && !arrived; t += 1 / 30) arrived = step(1 / 30, [0, 0, 0, 0], st.pos.y - 10, af).arrived;
  assert.ok(arrived && st.pos.y < 13 && Math.abs(st.pos.x - 900) < 3, 'autopilot reaches the street behind a building');
}

console.log('\nALL kr-flight-space-stability unit tests PASSED!');
