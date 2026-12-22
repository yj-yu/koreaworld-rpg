// Glass, windows, shop fronts, lakes and wet roads reflect the sky that is
// actually overhead: blue when clear, grey when the clouds close in.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Color, Scene, Fog, Vector3, PerspectiveCamera, HemisphereLight, DirectionalLight } from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { SkyProbe } from '../src/sky-probe.js';
import { skyTint, SKY_OVC } from '../src/streamer.js';
import { createEnvironment, setTodPresets, setSkyFrag } from '../src/environment.js';

const shaders = JSON.parse(readFileSync('public/data/streamer-shaders.json'));
const luma = c => .2126 * c.r + .7152 * c.g + .0722 * c.b;
const near = (a, b, what, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), what + ': ' + a + ' vs ' + b);

// Clear sky: the per-preset colour the facade shaders were tuned with.
const clear = { noon: 0x7bb2e2, ...shaders.ui.tod };
for (const [tod, hex] of Object.entries(clear)) {
  assert.equal(skyTint(tod, 0, new Color()).getHex(), new Color(hex).getHex(), tod + ' clear tint');
}

// Overcast: neutral, and as bright against the overcast sky as the clear
// noon tint is against the clear noon sky. Sky luminance was read from the
// sky shader looking north at 48 degrees, before tone mapping (2026-12).
const sky = { noon: [.28, 1.20], morning: [.166, .54], sunset: [.265, .21], night: [.017, .14] };
const share = luma(new Color(clear.noon)) / sky.noon[0];
near(share, 1.48, 'clear noon tint against the clear noon sky', .01);
for (const tod of Object.keys(sky)) {
  const c = skyTint(tod, 1, new Color());
  assert.ok(Math.abs(c.r - c.g) < 1e-9 && Math.abs(c.g - c.b) < 1e-9, tod + ' overcast reflection is grey');
  near(c.r, SKY_OVC[tod], tod + ' overcast level');
  // The same colour is mixed into snow and into the pane base colour, so it
  // may not exceed 1. Only the bright overcast noon reaches that limit.
  near(SKY_OVC[tod], Math.min(1, share * sky[tod][1]), tod + ' keeps the clear noon reflectance up to 1', .04);
  assert.ok(SKY_OVC[tod] <= 1);
}
assert.ok(share * sky.noon[1] > 1 && SKY_OVC.noon === 1, 'overcast noon is capped');
// Snow under cloud is close to neutral (luminance .93) and no brighter than fresh snow: mix(snow, tint, .22).
const snow = t => (.3 * .90 + .59 * .935 + .11 * .98) * .78 + t * .22;
assert.match(JSON.stringify(shaders.road), /#define WSN \(mix\(vec3\(\.87,\.935,1\.\),uSkyTint,\.22-\.16\*uNight\)/);
for (const tod of Object.keys(sky)) assert.ok(snow(SKY_OVC[tod]) <= .95, tod + ' snow ' + snow(SKY_OVC[tod]));
// A brighter overcast noon and a duller overcast dusk than their clear skies.
assert.ok(SKY_OVC.noon > luma(new Color(clear.noon)));
assert.ok(SKY_OVC.sunset < luma(new Color(clear.sunset)));

// Partial cover blends in linear colour, and stays inside 0..1.
{
  const a = skyTint('noon', 0, new Color()), b = skyTint('noon', 1, new Color()), half = skyTint('noon', .5, new Color());
  for (const k of 'rgb') near(half[k], (a[k] + b[k]) / 2, 'half cover ' + k);
  assert.equal(skyTint('noon', 7, new Color()).getHex(), b.getHex());
  assert.equal(skyTint('noon', -1, new Color()).getHex(), a.getHex());
  near(skyTint(undefined, 1, new Color()).r, SKY_OVC.noon, 'unknown preset falls back to noon');
}

// The streamer owns the uniform. A preset change and a weather change both
// resolve through the same function, so neither can overwrite the other.
const source = readFileSync('src/streamer.js', 'utf8');
assert.match(source, /const skySync = \(\) => \{ const c = skyTint\(skyTod, skyO, _px\.uSkyTint\.value\); if \(skyDark\) c\.lerp\(skyTint\('night', skyO, _skyN\), skyDark\); \};/);
assert.match(source, /skyTod = p\?\.id; skyDark = p\?\.dark \|\| 0; skySync\(\);/);
assert.match(source, /setSkyCover: o => \{ o = cl01\(o\); if \([^\n]*\) \{ skyO = o; skySync\(\); \} \},/);
assert.equal(source.split('uSkyTint.value').length, 2, 'one writer for the reflection tint');

// The environment reports cloud cover whenever it relights the scene.
setTodPresets(JSON.parse(readFileSync('public/data/world-static.json')).todPresets);
setSkyFrag(shaders.skyFrag);
const doc = globalThis.document;
globalThis.document = { getElementById: () => null };
SkyProbe.prototype.fromScene = () => ({ texture: {}, dispose() {} });
try {
  const scene = new Scene(), cover = [];
  scene.fog = new Fog();
  const env = createEnvironment({ scene, sky: new Sky(), camera: new PerspectiveCamera(), renderer: {}, sunDir: new Vector3(), hemi: new HemisphereLight(), sun: new DirectionalLight(),
    streamer: { setTod() {}, setSkyCover: o => cover.push(o) } });
  env.applyTod(0);
  assert.equal(cover.at(-1), 0, 'a new preset starts from the current weather');
  env.setOvercast(.6);
  assert.equal(cover.at(-1), .6);
  env.setOvercast(1);
  env.applyTod(1);
  assert.equal(cover.at(-1), 1, 'cloud cover survives a preset change');
  env.setOvercast(0);
  assert.equal(cover.at(-1), 0, 'clearing restores the clear tint');
  env.dispose();
} finally {
  delete SkyProbe.prototype.fromScene;
  if (doc) globalThis.document = doc; else delete globalThis.document;
}
console.log('[PASS] sky reflection follows the weather: overcast grey ' + Object.entries(SKY_OVC).map(([k, v]) => k + ' ' + v).join(', '));
