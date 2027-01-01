// The new renderer takes the wall scans, the measured day sky and the mirrored street on computers at High and above, and lets them go again.
import assert from 'node:assert/strict';
import * as T from '../src/three-ns.js';
import * as skyline from '../public/app-ext/skyline-light.js';
import { createStreetGlass } from '../src/webgpu/light/street-glass.js';

const live = new Set(), asked = [];
const loadPbr = async rel => { const t = new T.Texture({ width: 1, height: 1 }); asked.push(rel); live.add(t); t.addEventListener('dispose', () => live.delete(t)); return t; };
const env = { dome: null, setDaylight(d) { this.dome = d; } };
const cityLight = { uBlock: { value: null }, uBlockMix: { value: 0 }, uBlockEye: { value: new T.Vector3() }, uCladding: { value: 0 } };
const settle = async () => { for (let i = 0; i < 20; i++) await new Promise(setImmediate); };
const make = handheld => createStreetGlass({ THREE: T, renderer: {}, camera: new T.PerspectiveCamera(), scene: new T.Scene(), env, cityLight, loadPbr }, handheld, () => null, async () => skyline);

const phone = make(true);
phone.follow('high'); await settle();
assert.equal(asked.length, 0, 'phones keep their memory');

const city = make(false);
city.follow('phone'); await settle();
assert.equal(asked.length, 0, 'the lower tiers go without');
city.follow('high'); await settle();
assert.deepEqual(asked.sort(), ['textures/cladding_relief.webp', 'textures/cladding_tint.webp', 'textures/urban_light.webp']);
assert.equal(cityLight.uCladding.value, 1);
assert.ok(cityLight.tScanTint && cityLight.tScanRelief && env.dome);
assert.ok(cityLight.uBlock.value?.isTexture, 'the slot of the reflected street is never empty');
city.update(); // without a picture yet, a view waits
assert.equal(cityLight.uBlockMix.value, 0);
city.follow('top'); await settle();
assert.equal(asked.length, 3, 'loaded once');
city.follow('medium'); await settle();
assert.equal(cityLight.uCladding.value, 0);
assert.equal(env.dome, null);
assert.equal(live.size, 0, 'every picture is let go');
// High and back before the module has come: nothing stays behind.
city.follow('high'); city.follow('medium'); await settle();
assert.equal(live.size, 0);
assert.equal(cityLight.uCladding.value, 0);
console.log("[PASS] Street glass on the new renderer: wall scans, day sky and mirrored street on computers at High, let go below");
