// Lit ground against the sky, and a steady reflection probe throughout the day.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene, Fog, Vector3, PerspectiveCamera, HemisphereLight, DirectionalLight } from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { SkyProbe } from '../src/sky-probe.js';
import { createEnvironment, setTodPresets, setSkyFrag } from '../src/environment.js';

const source = readFileSync('src/environment.js', 'utf8');
const [gain, cloudy] = /const DAY_GAIN = ([\d.]+), CLOUD_GAIN = ([\d.]+);/.exec(source).slice(1).map(Number);
// The multiplier is an estimate from photographs. Keep it inside the range
// where sunlit asphalt (albedo about 0.10) lands between a quarter and the
// full brightness of the clear north sky.
assert.ok(gain >= 2 && gain <= 4, 'daylight gain ' + gain);

const [cs, cf, cp] = /CLEAR_SUN = ([\d.]+), CLEAR_FILL = ([\d.]+), CLEAR_PROBE = ([\d.]+);/.exec(source).slice(1).map(Number);
assert.ok(cs > 1 && cs < 2.5 && cf / cs > .4 && cf / cs < .8, 'both sides of a street differ, shade stays readable');
const [gf, gp, ge] = /GREY_FILL = ([\d.]+), GREY_PROBE = ([\d.]+), GREY_EXPOSURE = ([\d.]+);/.exec(source).slice(1).map(Number);
const presets = JSON.parse(readFileSync('public/data/world-static.json')).todPresets;
const at = id => presets.findIndex(p => p.id === id);
setTodPresets(presets);
setSkyFrag(JSON.parse(readFileSync('public/data/streamer-shaders.json')).skyFrag);

const sky = new Sky(), scene = new Scene(), bakes = [];
scene.fog = new Fog();
assert.ok('showSunDisc' in sky.material.uniforms, 'Three Sky still has the sun disc switch');
const doc = globalThis.document;
globalThis.document = { getElementById: () => null };
SkyProbe.prototype.fromScene = function (envScene) {
  const reflected = envScene.children.find(o => o.isSky).material.uniforms;
  for (const name of ['sunPosition', 'time', 'cloudDensity', 'cloudCoverage', 'turbidity', 'rayleigh']) {
    assert.ok(reflected[name]);
    assert.equal(reflected[name], sky.material.uniforms[name], name + ' follows the visible sky between bakes');
  }
  assert.notEqual(reflected.showSunDisc, sky.material.uniforms.showSunDisc);
  assert.notEqual(reflected.uCitySkyglow, sky.material.uniforms.uCitySkyglow);
  bakes.push(reflected.showSunDisc.value);
  return { texture: {}, dispose() {} };
};
try {
  const hemi = new HemisphereLight(), sun = new DirectionalLight(), renderer = {};
  const env = createEnvironment({ scene, sky, camera: new PerspectiveCamera(), renderer, sunDir: new Vector3(), hemi, sun });
  const light = () => [sun.intensity, hemi.intensity, scene.environmentIntensity, renderer.toneMappingExposure];
  const near = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(b)), what + ': ' + a + ' vs ' + b);

  // Without a position the preset sun is used: 44 degrees high, full shadow contrast.
  env.applyTod(at('noon'));
  const noon = light();
  near(noon[0], 2.46 * 1.1 * gain * cs, 'noon sunlight');
  near(noon[1], .64 * .55 * gain * cf, 'noon sky fill');
  near(noon[2], .28 * .55 * gain * cp, 'noon environment');
  // Keep the intensity ratios independent of the tint and shadow settings.
  const fill = () => [hemi.color.getHex(), hemi.groundColor.getHex(), sun.shadow.intensity];
  const clear = fill();
  assert.ok(clear[2] > .8 && clear[2] < 1);
  assert.ok(hemi.groundColor.r > hemi.groundColor.b, 'warm pavement bounce');
  const tint = () => Math.abs(hemi.color.b - hemi.color.r);
  assert.ok(sun.color.r > sun.color.b, 'warm noon sun');
  const clearTint = tint();
  near(noon[1] / noon[0], .64 * .55 * cf / (2.46 * 1.1 * cs), 'shade to sun ratio');
  near(noon[2] / noon[1], .28 * cp / (.64 * cf), 'environment to sky fill ratio');
  // Exposure is shared with the sky, shop interiors, the home and space.
  near(noon[3], .46 * 1.15, 'noon exposure');
  // From above, sun and shade separate. The street gets its own light back, and
  // no other hour or grey day is touched.
  env.setAltitude(20); assert.deepEqual(light(), noon, 'street light up to the lower floors');
  let was = light();
  for (let h = 30; h <= 180; h += 5) {
    env.setAltitude(h); const l = light();
    assert.ok(l[0] >= was[0] && l[1] <= was[1] && l[2] <= was[2] && l[0] / was[0] < 1.03 && l[1] / was[1] > .9, 'gradual climb at ' + h);
    was = l;
  }
  assert.ok(was[1] / was[0] < .9 * noon[1] / noon[0] && was[1] / was[0] < .06 && was[3] === noon[3], 'clear shade from above, same exposure');
  env.setOvercast(1); const grey = light();
  env.setAltitude(0); assert.deepEqual(light(), grey, 'a grey sky looks the same from above');
  env.setOvercast(0); assert.deepEqual(light(), noon, 'back on the street');
  // A quality switch at a fixed camera must not wait for a weather change.
  const browser = globalThis.window;
  globalThis.window = { devicePixelRatio: 1 };
  renderer.shadowMap = { enabled: true };
  renderer.setPixelRatio = () => {};
  try {
    env.setQuality('cinematic');
    const film = light();
    assert.ok(film[1] < noon[1] && film[1] > noon[1] * .75);
    assert.ok(hemi.color.b > hemi.color.r, 'cool sky reaches the shaded street');
    assert.deepEqual([film[0],film[2],film[3]], [noon[0],noon[2],noon[3]]);
    env.setAltitude(180); assert.deepEqual(light(), was);
    env.setAltitude(0); assert.deepEqual(light(), film);
    env.setOvercast(1); assert.deepEqual(light(), grey);
    env.setOvercast(0); assert.deepEqual(light(), film);
    env.setQuality('high');
    assert.deepEqual(light(), noon);
    assert.deepEqual(fill(), clear, 'leaving cinematic restores the sky and ground tints');
  } finally {
    if (browser === undefined) delete globalThis.window; else globalThis.window = browser;
  }
  // The 0.5 degree disc is smaller than one texel of the 128 px cube. Baked
  // into the probe it made ground light jump with the sun position.
  assert.equal(bakes.at(-1), 0, 'noon reflection probe has no sun disc');
  assert.equal(sky.material.uniforms.showSunDisc.value, 1, 'the visible sky keeps its sun');

  // The low sun still lights the street directly. Its disc belongs in the
  // visible sky only, even when weather or a preset switch rebuilds the cube.
  for (const id of ['sunset', 'night', 'morning']) {
    env.applyTod(at(id));
    const low0 = light(); env.setAltitude(300); assert.deepEqual(light(), low0, id + ' does not change with height'); env.setAltitude(0);
    assert.equal(sun.shadow.intensity, 1, id + ' shadow reset');
    const first = light();
    const disc = +(id === 'night');
    assert.equal(bakes.at(-1), disc, id + ' probe');
    assert.equal(sky.material.uniforms.showSunDisc.value, 1, id + ' visible sky');
    if (id === 'night') {
      assert.deepEqual(first, [.4, .62, .48, .42], 'night lighting is independent of daylight');
    } else {
      // Keep shaded lanes legible without adding a second specular sun.
      const low = +new RegExp('LOW_GAIN = {[^}]*' + id + ': ([\\d.]+)').exec(source)[1];
      assert.ok(low > 1 && low < gain, id + ' gain stays below noon');
      assert.ok(hemi.intensity / low > 1.35 && hemi.intensity / low < 2, id + ' low sun sky fill');
      assert.ok(scene.environmentIntensity / low < .6, id + ' reflection gain');
      const morningContrast = (17 - 15) / 25 * (1 - .15);
      near(renderer.toneMappingExposure, id === 'morning' ? .46 * (1 + .15 * morningContrast) : .56, id + ' exposure');
    }
    const beforeWeather = bakes.length;
    env.setOvercast(.8);
    env.setOvercast(0);
    assert.deepEqual(bakes.slice(beforeWeather), [disc, disc], id + ' weather probes');
    assert.deepEqual(light(), first, id + ' light after clearing');
    env.applyTod(at('noon'));
    assert.deepEqual(light(), noon, 'noon is the same after ' + id);
    env.applyTod(at(id));
    assert.deepEqual(light(), first, id + ' is the same after noon');
    assert.equal(bakes.at(-1), disc, id + ' probe after noon');
  }

  // Under a uniform overcast sky the ground is albedo times sky luminance.
  // Measured that way the gain is lower, and it is reached in step with the clouds.
  assert.ok(cloudy > 1 && cloudy < gain, 'overcast gain ' + cloudy);
  env.applyTod(at('noon'));
  for (const o of [1, .5]) {
    env.setOvercast(o);
    assert.ok(tint() < clearTint, 'clouds neutralize the fill');
    assert.ok(sun.shadow.intensity < clear[2] && sun.shadow.intensity > 0);
    const cloudyFill = fill();
    env.setOvercast(o, true);
    assert.deepEqual(fill(), cloudyFill, 'no cumulative change on rebake');
    const k = (gain + (cloudy - gain) * o) / gain, clearing = c => (1 + (c - 1) * (1 - o)) / c;
    near(sun.intensity, noon[0] * (1 - .8 * o) * k * clearing(cs), 'sunlight at overcast ' + o);
    near(hemi.intensity, noon[1] * (1 + gf * o) * k * clearing(cf), 'sky fill at overcast ' + o);
    near(scene.environmentIntensity, noon[2] * (1 + gp * o) * k * clearing(cp), 'environment at overcast ' + o);
    near(renderer.toneMappingExposure, noon[3] * (1 + ge * o), 'exposure at overcast ' + o);
  }
  env.setOvercast(0);
  assert.deepEqual(light(), noon, 'clearing restores noon');
  assert.deepEqual(fill(), clear, 'clearing restores tint and shadows');
  // Use the actual moving sky. A passing cloud changes the direct light and
  // the sky fill, never the exposure. The probe must not be baked per frame.
  const count = bakes.length, u = sky.material.uniforms;
  const density = u.cloudCoverage.value;
  u.cloudCoverage.value = 1;
  for (let i = 0; i < 60; i++) env.recordFrame(1 / 30);
  // The cloud takes the direct beam and gives part of it back as diffuse sky light. Shadows stay closed and fade
  // because the sun is weak: opened to .7 they let more sun into building shade than the sky fill there, and a
  // street wholly in shade looked sunlit without a single cast shadow.
  assert.ok(env.sunShade > .9 && sun.intensity < .25 * noon[0] && sun.shadow.intensity === clear[2]);
  assert.ok(hemi.intensity > 1.5 * noon[1] && hemi.intensity < 3 * noon[1], 'diffuse light rises under the cloud');
  assert.ok(sun.intensity * (1 - sun.shadow.intensity) < .15 * hemi.intensity, 'building shade is lit by the sky, not by leaked sun');
  // Open ground loses most of its light (the preset sun is 44 degrees high: use its horizontal share).
  { const flat = Math.sin(44 * Math.PI / 180), under = sun.intensity * flat + hemi.intensity, open = noon[0] * flat + noon[1];
    assert.ok(under / open > .25 && under / open < .5, 'open ground under a cloud ' + under / open); }
  assert.deepEqual(light().slice(2), noon.slice(2));
  // Climbing sets the light anew. The cloud stays in front of the sun: no frame of full sun in between.
  for (let h = 35, last = sun.intensity; h < 200; h += 5) {
    env.setAltitude(h); const now = sun.intensity;
    assert.ok(Math.abs(now / last - 1) < .06, `no flash under a cloud at ${h} m`); last = now;
  }
  env.setAltitude(0);
  u.cloudCoverage.value = 0;
  for (let i = 0; i < 120; i++) env.recordFrame(1 / 30);
  assert.ok(env.sunShade < .01 && sun.intensity > noon[0] * .99 && hemi.intensity < noon[1] * 1.01);
  assert.equal(bakes.length, count);
  u.cloudCoverage.value = density;
  // Other presets keep their overcast response.
  env.applyTod(at('sunset'));
  const dusk = light();
  env.setOvercast(1);
  near(sun.intensity, dusk[0] * .2, 'overcast sunset sunlight');
  near(hemi.intensity, dusk[1] * 1.5, 'overcast sunset sky fill');
  env.setOvercast(0);
  env.dispose();
} finally {
  delete SkyProbe.prototype.fromScene;
  if (doc) globalThis.document = doc; else delete globalThis.document;
}
console.log('[PASS] daylight balance: noon gain ' + gain + ' clear, ' + cloudy + ' overcast, stable morning and sunset probes, night preserved');
