// Reproduce a camera turn with twelve sedans behind the camera.
// The next frame must show the foreground car once, with its own color and signal, near and far.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { paintLight } from '../public/traffic-ext/headlamps.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

// 공휴일에는 길 위의 차가 달라지므로 평일(2026-12-23 수요일 정오)부터 흐르는 시계로 검사한다.
// Traffic differs on public holidays, so the clock runs from an ordinary Wednesday noon.
const realNow = Date.now, startedAt = realNow();
Date.now = () => Date.UTC(2026, 11, 23, 3) + realNow() - startedAt;

const read = name => fs.readFileSync(new URL('../public/' + name, import.meta.url));
const json = name => JSON.parse(read(name));
const fetch0 = globalThis.fetch;
// Street cars use the traffic pack (the drivable fleet design) at every distance since 2026-12-19: no near GLB is requested.
const asked = [];
globalThis.fetch = async url => {
  asked.push(String(url));
  try { return new Response(read(String(url).replace(/^\.?\//, ''))); }
  catch { return new Response('', { status: 404 }); }
};
setTrafficMeta(json('data/traffic-meta.json'));
await loadTrafficPack('models/traffic-pack.fmb');
const manifest = json('chunks/manifest.json');
const x = -2213, z = 9467;
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
const camera = new THREE.PerspectiveCamera(60, 16 / 9, .5, 4000);
camera.position.set(x, 2, z);
globalThis.__game = { env: { tod: 'noon' }, hour: 12, camera };
const st = { pos: new THREE.Vector3(x, 0, z), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const scene = new THREE.Scene(), sun = new THREE.DirectionalLight();
sun.castShadow = true; scene.add(sun); // low quality is the preset without the sun's shadow (src/environment.js setQuality)
const traffic = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, busLines: WORLD_STATIC.busLines });
try {
  await traffic.readySignals;
  traffic.onTeleport(st.pos);
  await new Promise(setImmediate);
  for (let i = 0; i < 40; i++) traffic.update(1 / 30, st.pos);
  const im = traffic.agents.find(a => a.kind === 'sedan').im;
  const lo = im.rIM, std = lo.std, far = lo.far; // far: the same car without sub-pixel detail, beyond 60 m at a 60 degree view
  const count = () => lo.count + std.count + far.count;
  assert.ok(!asked.some(u => /seoul-traffic/.test(u)), 'no near street car GLB');
  assert.ok(traffic.agents.every(a => a.isBus || !a.im?.hiIM), 'one car design at every distance (buses keep their near GLB)');
  assert.ok(im.count > 12, 'overflow slot required');
  const point = direction => {
    camera.lookAt(x, 2, z - direction);
    camera.updateMatrixWorld();
    scene.onBeforeRender(null, scene, camera);
  };
  const checkUpload = mesh => {
    for (const attr of [mesh.instanceMatrix,mesh.geometry.attributes.aSig,mesh.instanceColor]) {
      const words = mesh.count * attr.itemSize;
      assert.deepEqual(attr.updateRanges,words===attr.array.length ? [] : [{start:0,count:words}]);
    }
  };
  const matrix = new THREE.Matrix4(), color = new THREE.Color(0x37aeca);
  const put = (i, d) => im.setMatrixAt(i, matrix.makeTranslation(x, 0, z - d));
  im.instanceMatrix.array.fill(0);
  for (let i = 0; i < 12; i++) put(i, -30 - 7 * i);
  im.sigA[12] = 3.25;
  im.setColorAt(12, color);
  put(12, 20);
  point(-1);
  assert.equal(count(), 12);
  assert.ok(std.count >= 4 && far.count >= 4, 'near and far cars share the kind');
  const paint = paintLight({value:1}), street = {glow:1, lamps:[{hx:x+3,hz:z-19,y:0}]};
  point(1);
  assert.equal(lo.count, 1);
  checkUpload(lo);
  const pool = lo.geometry.attributes.aPool;
  assert.ok(pool.array instanceof Int16Array && pool.itemSize === 4 && pool.count >= lo.count);
  paint(lo,lo.count,()=>{},street);
  assert.deepEqual([...pool.array.subarray(0,3)], [3*512,Math.round(9.91*512),512]);
  assert.ok(pool.array[3]>0);
  for (const distance of [20, 24, 26, 58, 62, 139, 141, 200, 20]) {
    put(12, distance);
    point(1);
    const m = distance < 25 ? lo : distance < 60 ? std : far;
    assert.deepEqual([m.count, count()], [1, 1], 'visible sedan at ' + distance);
    checkUpload(m);
    assert.equal(m.instanceMatrix.array[14], z - distance);
    assert.equal(m.sigA[0], 12 * 32 + 3.25);
    assert.deepEqual(m.instanceColor.array.slice(0, 3), im.instanceColor.array.slice(36, 39));
  }
  // A narrow (telephoto) view keeps the full car farther out.
  camera.fov = 20; camera.updateProjectionMatrix();
  put(12, 70); point(1);
  assert.deepEqual([lo.count, count()], [1, 1], 'telephoto view');
  camera.fov = 60; camera.updateProjectionMatrix();
  // Both shapes find the same wheels, so rolling and steering do not jump at the switch.
  assert.ok(Math.abs(lo.material.wR - far.material.wR) < .01 && lo.material.wR < .36, 'wheel radius');
  point(-1);
  assert.equal(count(), 12);
  checkUpload(std); checkUpload(far);
  // Low quality draws the standard shape near the camera, and the detailed one returns with the preset.
  put(12, 15);
  for (const [cast, m] of [[true, lo], [false, std], [true, lo]]) {
    sun.castShadow = cast; point(1);
    assert.deepEqual([m.count, count()], [1, 1], 'one near sedan, shadows ' + cast);
    checkUpload(m);
    assert.deepEqual(m.instanceColor.array.slice(0, 3), im.instanceColor.array.slice(36, 39));
  }
  assert.ok(std.geometry.index.count <= 15000 && far.geometry.index.count < std.geometry.index.count, 'three shapes, each lighter than the last');
  assert.ok(Math.abs(lo.material.wR - std.material.wR) < .01, 'standard wheel radius');
  // The people in a car are drawn from its cabin box (uCab), so every distance gives the shader the same box, for every kind.
  const kinds = [...new Set(traffic.agents.map(a => a.im).filter(m => m?.rIM?.std && m.rIM.far))];
  assert.ok(kinds.length > 5, 'several kinds');
  const cab = m => {
    const s = { uniforms: THREE.UniformsUtils.clone(THREE.ShaderLib.standard.uniforms), vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader };
    m.material.onBeforeCompile(s);
    return [...s.uniforms.uCab.value];
  };
  for (const k of kinds) {
    const box = cab(k.rIM);
    for (const q of ['std', 'far']) assert.deepEqual(cab(k.rIM[q]), box, k.name + ' same cabin at ' + q);
  }
  // Drive for 40 s: brake lamps follow the deceleration without flashes, and the wheels turn by the distance the body moved.
  const cars = new Map(), dt = 1 / 60, lit = a => (Math.floor(a.im.sigA[a.slot]) & 4) > 0;
  let slowing = 0, dark = 0, steady = 0, wrong = 0, flash = 0, turned = 0, off = 0;
  for (let i = 0; i < 2400; i++) {
    traffic.update(dt, st.pos);
    for (const a of traffic.agents) {
      const m = a.motion, o = cars.get(a);
      if (!a.active || !a.edge || a.isBus || a.sr || a.pursuit) { cars.delete(a); continue; }
      const on = lit(a), moved = o && Math.hypot(m[4] - o.x, m[6] - o.z), n = { x: m[4], z: m[6], v: m[1], wp: a.wp || 0, on, since: 0, wait: 0, dw: m[2], yaw: m[9], spawn: a.spawnN, age: o && o.spawn === a.spawnN ? o.age + 1 : 0 };
      if (o && moved < o.v * dt * 1.8 + .01) {
        const held = a._hs > 0, span = o.wait + dt, dec = held ? o.dec || 0 : (o.v - m[1]) / span; // the speed changes on a full step only (cars take turns)
        n.wait = held ? span : 0;
        n.since = on === o.on ? o.since + 1 : 0;
        if (!held && m[1] > .5 && dec > 1.6 && dec < 12) slowing++, dark += !on;
        if (m[1] > 3 && dec < .2 && o.dec < .2 && on && o.since > 20 && !m[2]) steady++, wrong += o.dec30 > 20;
        n.dec = dec; n.dec30 = dec < .2 ? (o.dec30 || 0) + 1 : 0;
        // over 250 m away a car takes a full step only every tenth of a second, and its lamp is a pixel or less
        if (on !== o.on && !o.on && o.since > 0 && o.since < 14 && m[1] < 1 && Math.hypot(m[4] - st.pos.x, m[6] - st.pos.z) < 250) flash++;
        // a car placed somewhere new has no earlier position, so its first step rolls by speed instead
        if (m[1] > 1 && n.age > 1) {
          const roll = ((n.wp - o.wp + 1.5) % 1 - .5) * 6.283 * (a.im.hi?.[1].wR || a.im.wR);
          off = Math.max(off, Math.abs(roll - moved)); if (Math.abs(n.yaw - o.yaw) > .002) turned++;
        }
      }
      cars.set(a, n);
    }
  }
  assert.ok(slowing > 200 && turned > 200, `enough braking (${slowing}) and turning (${turned}) frames`);
  assert.ok(dark / slowing < .02, `brake lamps dark in ${dark} of ${slowing} braking frames`);
  assert.equal(wrong, 0, 'brake lamps go out within a third of a second');
  assert.equal(flash, 0, 'no dropout while a car creeps to a stop');
  assert.ok(off < .002, 'wheel roll equals the distance moved, off by ' + off);
  console.log('[PASS] same cabin in all tiers for', kinds.length, 'kinds; brake lamps lit in', slowing - dark, 'of', slowing, 'braking frames; roll error', off.toExponential(1), 'm over', turned, 'turning frames');
  console.log('[PASS] camera turn, one street car design at every distance, signal and color continuity, triangles per sedan', lo.geometry.index.count / 3, 'standard', std.geometry.index.count / 3, 'far', far.geometry.index.count / 3);
} finally {
  traffic.dispose();
  globalThis.fetch = fetch0;
  delete globalThis.__game;
}
