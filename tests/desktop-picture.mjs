import assert from 'node:assert/strict';
import { DirectionalLight, Vector3 } from 'three';
import { frameGuard } from '../public/lib/frame-guard.js';
import { desktopPicture } from '../apps/desktop/picture.js';

let time = 0, sample, close, busy = 0;
const renderer = { isWebGLRenderer:true, viewScale:1, worldPass:true, getPixelRatio:() => 1 };
const sun = new DirectionalLight(), camera = sun.shadow.camera;
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
sun.shadow.radius = 1.3;
Object.assign(camera, { left:-140, right:140, bottom:-140, top:140 });
const g = { renderer, THREE:{ Vector3 }, st:{ mode:'walk', pos:new Vector3(-2154.68, 3, 9517.7) },
  scene:{ children:[sun] }, worldFrames:10, env:{quality:'cinematic'} };
const far = new DirectionalLight();
far.name = 'far-shadow'; g.scene.children.unshift(far);
const cover = { style:{ display:'none' } };
let calls = 0;
function original() { calls++; }
const page = { __game:g, __koopStill:{ update:original }, document:{ getElementById:() => cover },
  performance:{ now:() => time }, setInterval(fn, ms) { assert.equal(ms, 1000); sample = fn; },
  clearInterval() {}, addEventListener(name, fn) { if (name === 'pagehide') close = fn; },
  Event, dispatchEvent(e) { if (e.type === 'koop:busy') busy++; } };
desktopPicture(frameGuard, page);
function step(n, fps, work = 5) {
  for (let i = 0; i < n; i++) {
    time += 1000; g.worldFrames += fps; g.workMs = work;
    sample();
  }
}
step(2, 60);
step(1, 12); step(1, 60);
assert.equal(renderer.viewScale, 1, 'ignore a single slow second');
g.st.fpsCap = 30; step(10, 30);
g.st.fpsCap = 0; step(10, 30);
page.document.hidden = true; step(10, 8);
page.document.hidden = false; cover.style.display = 'block'; step(10, 8);
assert.equal(renderer.viewScale, 1);
cover.style.display = 'none';
step(4, 15, 57);
assert.equal(renderer.viewScale, 1, 'CPU pressure does not lower resolution');
assert.equal(page.__koopReflectSlow, 2);
assert.ok(busy > 0);
step(15, 60);
assert.equal(page.__koopReflectSlow, undefined);
step(12, 60); // a sustained recovery before a separate GPU bottleneck
step(2, 17);
assert.equal(renderer.viewScale, .8);
step(20, 17);
assert.equal(renderer.viewScale, .62);
assert.equal(g.env.quality, 'cinematic');
step(80, 60);
assert.equal(renderer.viewScale, 1);
step(3, 19);
g.env.quality = 'low'; step(3, 15);
assert.equal(renderer.viewScale, 1);
g.env.quality = 'cinematic'; renderer.ownsPace = true; step(8, 15);
assert.equal(renderer.viewScale, 1, 'WebGPU owns its own resolution');
renderer.ownsPace = false;

// A full camera orbit, then walking across the boundary of a shadow cell.
const dir = new Vector3(.33, .7, -.45).normalize();
const right = new Vector3(0,1,0).cross(dir).normalize(), up = dir.clone().cross(right);
const texel = 280 / 4096, snapped = v => Math.round(v / texel) * texel;
const at = sun.target.position;
function orbit(index) {
  const p = g.st.pos;
  at.set(snapped(p.x + Math.cos(index) * 70), snapped(p.y), snapped(p.z + Math.sin(index) * 70));
  sun.position.copy(at).addScaledVector(dir, 740);
  page.__koopStill.update(index, time);
  assert.ok(sun.position.clone().sub(at).normalize().distanceTo(dir) < 1e-10);
  for (const axis of [right, up]) assert.ok(Math.abs(snapped(at.dot(axis)) - at.dot(axis)) < 1e-7);
}
orbit(0); const first = at.clone();
for (let i = 1; i <= 360; i++) {
  orbit(i * Math.PI / 180);
  assert.ok(first.distanceTo(at) < 1e-7, 'camera movement must not recenter the sun');
}
g.st.pos.x += 50; orbit(2);
assert.ok(first.distanceTo(at) > 49.9);
assert.equal(calls, 362);
assert.equal(far.shadow.radius, 1);
step(4, 19);
renderer.viewScale = .79; page.__koopReflectSlow = 3;
close();
assert.equal(renderer.viewScale, .79, 'leave a later renderer decision alone');
assert.equal(page.__koopReflectSlow, 3);
assert.equal(sun.shadow.radius, 1.3);
assert.equal(page.__koopStill.update, original);
console.log('[PASS] Desktop frame recovery, CPU and GPU limits, fixed near shadow through a 360 degree orbit');
