import assert from 'node:assert/strict';
import { DirectionalLight, Vector3 } from 'three';
import * as THREE from 'three';
import { createBatches } from '../public/people/batch.js';
import { frameGuard } from '../public/lib/frame-guard.js';
import { desktopPicture, desktopStart, startScript } from '../apps/desktop/picture.js';
import { chipName, softwareDesktop } from '../public/lib/weak-chip.js';
import { desktopDetail } from '../apps/desktop/detail.js';

// The legacy pack can finish loading before or after Three. Never claim
// its canvas, override a preset, or navigate after play has begun.
assert.equal(startScript('enabled'), '');
assert.equal(startScript('enabled_force'), '');
assert.ok(startScript('unavailable_software').includes(softwareDesktop.toString()));
async function boot({ name='SwiftShader', ui, wish, search='', ready=true, during, advanced=false } = {}) {
  let mark = ready, probes = 0, imports = 0, opened = 0, check;
  const events = {};
  const listen = (type, fn) => { events[type] = fn; };
  const gl = { getExtension:() => null, getParameter:() => name };
  const c = { getAttribute:() => mark ? 'three.js r184' : null,
    getContext(k) { assert.ok(mark); assert.equal(k,'webgl2'); probes++; return gl; } };
  const loading = { style:{}, classList:{contains:() => advanced} };
  const elements = { c, loading, start:{addEventListener:listen} };
  const w = { __koopApp:'desktop', document:{getElementById:id => elements[id]}, addEventListener:listen,
    location:{href:'https://example.invalid/world/' + search, search},
    localStorage:{ getItem:key => key === 'seoulworld.ui.v1' ? ui : wish },
    MutationObserver:class {
      constructor(fn) { check = fn; }
      observe(target) { assert.equal(target,c); }
      disconnect() { check = undefined; }
    } };
  await desktopStart(w, softwareDesktop, chipName, async href => {
    assert.equal(href, 'https://example.invalid/world/lib/lite.js');
    imports++;
    if (during === 'chosen') ui = '{"q":"low"}';
    else if (during === 'frames') w.__game = {worldFrames:1};
    else if (during) events[during]();
    return { reopen(mode, page) { assert.equal(mode,'lite'); assert.equal(page,w); opened++; } };
  });
  if (!ready) { assert.equal(probes,0); mark = true; await check(); }
  assert.equal(check,undefined);
  return [probes, imports, opened];
}
assert.deepEqual(await boot(),[1,1,1]);
assert.deepEqual(await boot({ready:false,name:'ANGLE (Microsoft Basic Render Driver)'}),[1,1,1]);
assert.deepEqual(await boot({name:'Intel(R) Iris Xe Graphics'}),[1,0,0]);
for (const opts of [{ui:'{"q":"high"}'}, {ui:'{"lited":1}'}, {ui:'bad'}, {wish:'"new"'},
    {advanced:true},{search:'?lite=0'},{search:'?gpu=1'}]) assert.deepEqual(await boot(opts),[0,0,0]);
for (const during of ['click','pagehide','chosen','frames']) assert.deepEqual(await boot({during}),[1,1,0]);

let time = 0, sample, close, busy = 0, stalls = 0, observed, disconnected;
class PerformanceObserver {
  static supportedEntryTypes = ['long-animation-frame'];
  constructor(callback) { observed = callback; }
  observe(options) { assert.deepEqual(options, { type:'long-animation-frame' }); }
  disconnect() { disconnected = true; }
}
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
  Event, PerformanceObserver, dispatchEvent(e) { if (e.type === 'koop:busy') busy++; if (e.type === 'koop:stall') stalls++; } };
desktopPicture(frameGuard, page);
function step(n, fps, work = 5) {
  for (let i = 0; i < n; i++) {
    time += 1000; g.worldFrames += fps; g.workMs = work;
    sample();
  }
}
step(2, 60);
g.desktopView = {};
const stall = duration => observed({ getEntries:() => [{ startTime:time-duration, duration }] });
stall(70);
assert.equal(stalls,0,'a single late frame is tolerated');
step(1,60); stall(65);
assert.equal(stalls,1,'catch a cluster even at 60 fps average');
assert.equal(g.desktopView.stallUntil,time+3500);
step(1,60); stall(200);
assert.equal(stalls,1,'avoid repeated notifications');
step(5,60); stall(165);
assert.equal(stalls,2);
assert.equal(renderer.viewScale,1,'defer optional work before reducing resolution');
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
assert.equal(disconnected,true);
assert.equal(renderer.viewScale, .79, 'leave a later renderer decision alone');
assert.equal(page.__koopReflectSlow, 3);
assert.equal(sun.shadow.radius, 1.3);
assert.equal(page.__koopStill.update, original);

// PC-only headroom must not stack on a preset change or another
// implementation's reach, and must put authored defaults back exactly.
const listeners = new Map();
page.addEventListener = (key, fn) => listeners.set(key, fn);
const base = { nearR:1100, midR:2600, evictR:3300, cap:200 };
const streamer = g.streamer = { circle:base, setReach(o) {
  const original = this.circle.base || this.circle;
  this.circle = o ? { ...original, ...o, base:original } : original;
} };
const a = { standardCount:10, detailWithin:450 }, b = { standardCount:10 };
const e = { nearGroup:{visible:true}, nearLoaded:true, detailParts:[{userData:a},{userData:b}] };
g.landmarks = { entries:[e] };
renderer.viewScale = 1;
let detail = desktopDetail(page, true, false);
function budget(seconds, fps = 60, work = 4) {
  for (let n = 0; n < seconds; n++) { time += 1000; detail.update(g, fps, work); }
}
budget(15);
assert.equal(g.desktopView.reason, 'memory');
assert.equal(streamer.circle, base);
detail = desktopDetail(page, true, true);
streamer.pendingUploads = 6;
budget(18);
assert.equal(streamer.circle, base);
streamer.pendingUploads = 0;
g.desktopView.stallUntil = time + 5500;
budget(5);
assert.equal(streamer.circle,base,'do not grow a new ring immediately after a stall');
budget(9);
assert.equal(streamer.circle, base);
budget(5);
assert.equal(g.desktopView.active, true);
assert.deepEqual(streamer.circle, { nearR:1250, midR:2900, evictR:3500, cap:230, base });
assert.equal(a.detailWithin, 630);
assert.equal(b.detailWithin, 588);
e.nearGroup.visible = false;
budget(1);
assert.equal(a.detailWithin, 450);
assert.ok(!Object.hasOwn(b, 'detailWithin'));
e.nearGroup.visible = true;
budget(1);
budget(1, 34);
assert.equal(streamer.circle, base);
assert.equal(a.detailWithin, 450);
budget(32);
assert.equal(g.desktopView.active, false, 'cooldown after a slow sample');
budget(9);
assert.equal(g.desktopView.active, true);
streamer.setReach({nearR:1270});
a.detailWithin = 300;
budget(12);
assert.equal(streamer.circle.nearR, 1270);
assert.equal(a.detailWithin, 300);
streamer.setReach(null);
budget(10);
assert.ok(g.desktopView.active);
budget(1, 60, 13);
assert.equal(streamer.circle, base);
listeners.get('koop:detail-off')({type:'koop:detail-off'});
budget(100);
assert.equal(g.desktopView.reason, 'off');
listeners.get('koop:detail-on')({type:'koop:detail-on'});
renderer.ownsPace = true;
budget(15);
assert.equal(g.desktopView.reason, 'webgpu');
renderer.ownsPace = false;
g.env.quality = 'low';
budget(12);
assert.equal(streamer.circle, base);
assert.equal(g.desktopView.reason, 'preset');
assert.equal(g.desktopView.samples.length, 30);
assert.ok(!Object.hasOwn(b, 'detailWithin'));
console.log('[PASS] PC reach and fine parts respect memory, uploads, other renderers and frame budget');
console.log('[PASS] Desktop frame recovery, CPU and GPU limits, fixed near shadow through a 360 degree orbit');

// Use the actual skin and cloth programs with tiny buffers. The sun
// and its static map can arrive a second apart during a cold start.
{
  const layer = (name,at) => ({name,at:'at_'+at,texture:{value:new THREE.Texture()}});
  const pair = id => ({c:layer('c'+id,'big'), n:layer('n'+id,'big')});
  const art = {plain:() => new THREE.Texture(), skin:layer('aSkin','skin'), old:layer('aOld','old'),
    weave:layer('aWeave','weave'), big:pair(1), small:pair(2)};
  const sizes = Object.fromEntries(['skin','eyes','teeth','lash','cloth','hair','prop','far'].map(k => [k,[30,30]]));
  const batches = createBatches({THREE,renderer,live:4,people:8,art,sizes});
  const {skin,cloth,eyes} = batches.materials;
  const build = skin.onBeforeCompile, key = cloth.customProgramCacheKey, version = skin.version;
  const group = {parent:g.scene};
  g.npc = {nearAv:{levels:{batches,group}}};
  renderer.toneMappingExposure = .67;
  sun.intensity = 13;
  const tick = () => page.__koopStill.update(1,time);
  page.__koopStill = null;
  desktopPicture(frameGuard,page,detail);
  step(2,60);
  page.__koopStill = {update:original};
  step(1,60);
  tick();
  assert.equal(skin.onBeforeCompile,build,'the low preset keeps its own programs');
  g.env.quality = 'high';
  desktopDetail({...page,addEventListener(){}},true,false).daylight(g,sun);
  assert.equal(skin.onBeforeCompile,build,'small memory budget');
  tick();
  assert.notEqual(skin.onBeforeCompile,build);
  assert.equal(eyes.customProgramCacheKey(),'people-batch-eyes');
  function uniform(material) {
    const shader = {...THREE.ShaderLib.physical,uniforms:{}};
    material.onBeforeCompile(shader,renderer);
    const f = shader.fragmentShader;
    assert.equal(f.split('uniform float uStreetSun;').length,2);
    assert.ok(f.indexOf('float fineK =') < f.indexOf('float shoulder'));
    assert.ok(f.indexOf('float shoulder') < f.indexOf('#include <opaque_fragment>'));
    assert.equal(f.includes('mix(.44, .38, smoothstep'),material === cloth);
    return shader.uniforms.uStreetSun;
  }
  const light = uniform(skin);
  assert.equal(light,uniform(cloth));
  assert.equal(light.value,1);
  assert.equal(cloth.customProgramCacheKey(),'people-batch-cloth-sun');
  step(2,22,18); tick();
  assert.equal(light.value,1,'stable through a bad frame');
  sun.intensity = 8; tick();
  assert.ok(light.value > 0 && light.value < 1);
  sun.intensity = 0; tick(); assert.equal(light.value,0);
  group.parent = {}; sun.intensity = 13; tick(); assert.equal(light.value,0);
  group.parent = g.scene; tick(); assert.equal(light.value,1);
  listeners.get('koop:detail-off')({type:'koop:detail-off'});
  tick(); assert.equal(light.value,0);
  listeners.get('koop:detail-on')({type:'koop:detail-on'});
  const first = page.__koopStill;
  page.__koopStill = {update:original}; step(1,60); tick();
  assert.equal(first.update,original);
  assert.equal(light.value,1);
  assert.equal(light,uniform(skin));
  assert.equal(skin.version,version,'no request to recompile');
  const newer = cloth.onBeforeCompile = () => {};
  listeners.get('pagehide')();
  assert.equal(light.value,0);
  assert.equal(skin.onBeforeCompile,build);
  assert.equal(cloth.customProgramCacheKey,key);
  assert.equal(cloth.onBeforeCompile,newer);
  batches.dispose();
  console.log('[PASS] PC sun on skin and cloth, shared fold and distance cues, shadow cache replacement');
}
