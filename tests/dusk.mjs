// Around sunset and sunrise the light follows the real sun: no jump where the
// preset meets the night, windows and lamps come up while the sky goes down.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene, Fog, Vector3, PerspectiveCamera, HemisphereLight, DirectionalLight } from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { SkyProbe } from '../src/sky-probe.js';
import { createEnvironment, setTodPresets, setSkyFrag } from '../src/environment.js';
import { sunTimes } from '../public/lib/sun-times.js';

const presets = JSON.parse(readFileSync('public/data/world-static.json')).todPresets;
setTodPresets(presets);
setSkyFrag(JSON.parse(readFileSync('public/data/streamer-shaders.json')).skyFrag);
SkyProbe.prototype.fromScene = () => ({ texture: {}, dispose() {} });
const doc = globalThis.document, now = Date.now;
Date.now = () => Date.parse('2026-12-22T12:00:00+09:00');
globalThis.document = { getElementById: () => null, baseURI: new URL('../public/', import.meta.url).href };
try {
  const { set, rise } = sunTimes(37.4985, 127.0274, Date.now()), at = id => presets.findIndex(p => p.id === id);
  let hour = set;
  globalThis.__game = { clockH: () => hour };
  const sky = new Sky(), scene = new Scene(), sunDir = new Vector3(), hemi = new HemisphereLight(), sun = new DirectionalLight(), renderer = {};
  scene.fog = new Fog();
  let tod;
  const env = createEnvironment({ scene, sky, camera: new PerspectiveCamera(), renderer, sunDir, hemi, sun, here: () => [37.4985, 127.0274], streamer: { setTod: p => { tod = p; } } });
  const u = sky.material.uniforms;
  const read = (id, h) => {
    hour = h; env.applyTod(at(id));
    assert.ok(id === 'night' || sunDir.y > .03, 'light comes from above the horizon');
    return { sun: sun.intensity, hemi: hemi.intensity, env: scene.environmentIntensity, exp: renderer.toneMappingExposure, y: u.sunPosition.value.y, glow: u.uCitySkyglow.value, windows: tod.nightFactor };
  };
  // 48 minutes before sunset the sun is 7 degrees up. The preset used to show 48% lit windows there, from the moment
  // it took over with the sun at 10 degrees: that step was the fault (tests/dusk-blend.mjs). Lit windows now come up
  // from 6 degrees to the horizon and reach the old value at sunset.
  const day = read('sunset', set - .8), down = read('sunset', set), steps = [];
  assert.ok(day.sun > 3 && day.windows === 0 && day.glow === 0 && down.windows === .48 && down.glow === 0, 'golden hour, windows lit by sunset');
  for (let h = set - .1; h < set + .75; h += .05) steps.push(read('sunset', h));
  for (let i = 1; i < steps.length; i++) {
    const a = steps[i - 1], b = steps[i];
    for (const k of ['sun', 'hemi', 'env', 'y']) assert.ok(b[k] <= a[k] + 1e-6, k + ' falls');
    for (const k of ['glow', 'windows']) assert.ok(b[k] >= a[k] - 1e-6, k + ' rises');
  }
  // Civil twilight: the sky still gives several lux, more than half the evening is left.
  assert.ok(read('sunset', set + .37).glow < .5 * read('night', set + 1).glow, 'the sky is not night yet 22 minutes after sunset');
  const last = read('sunset', set + .749), night = read('night', set + .751);
  assert.ok(last.sun < .02, 'no sunlight three quarters of an hour after sunset');
  for (const k of ['hemi', 'env', 'exp', 'glow', 'windows', 'y']) assert.ok(Math.abs(last[k] - night[k]) < .06 + .05 * Math.abs(night[k]), `${k} ${last[k]} -> ${night[k]}`);
  assert.ok(read('night', set + 2).y < read('night', set + .85).y, 'the sky keeps getting darker');
  // Dawn is the same in reverse. Up to the old floor of 8 degrees the light grows.
  const dawn = [];
  for (let h = rise - .749; h < rise + 1; h += .05) dawn.push(read('morning', h));
  for (let i = 1; i < dawn.length; i++) {
    const a = dawn[i - 1], b = dawn[i];
    for (const k of ['sun', 'hemi', 'env', 'y']) assert.ok(b[k] >= a[k] - .015, 'dawn ' + k + ' grows');
    for (const k of ['glow', 'windows']) assert.ok(b[k] <= a[k] + 1e-6, 'dawn ' + k + ' falls');
    assert.ok(Math.abs(b.y - a.y) < .03, 'the sun climbs without a step');
  }
  const dark = read('night', rise - .751);
  for (const k of ['hemi', 'env', 'exp', 'glow', 'windows', 'y']) assert.ok(Math.abs(dawn[0][k] - dark[k]) < .08 + .08 * Math.abs(dark[k]), `dawn ${k} ${dark[k]} -> ${dawn[0][k]}`);
  // The frame loop must settle: one bake at most for one place of the sun.
  for (const [id, h] of [['sunset', 22], ['sunset', 3], ['morning', 3], ['morning', 17.6], ['sunset', set + .2], ['morning', rise - .2]]) {
    read(id, h); env.update?.(4); const once = scene.environment;
    for (let i = 0; i < 5; i++) env.update?.(4);
    assert.equal(scene.environment, once, `${id} at ${h.toFixed(1)} rebakes every time`);
  }
  assert.ok(read('morning', 3).y > .1 && read('morning', 18).y > .1);
  // Picked by hand at another hour, sunset still shows a sun.
  assert.ok(read('sunset', 22).y > 0 && read('sunset', 12).y > 0);
  console.log('[PASS] dusk and dawn follow the sun and meet the night');
} finally { Date.now = now; globalThis.document = doc; delete globalThis.__game; }
