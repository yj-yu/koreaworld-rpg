// Thick air on the new renderer: its colour has to come out of the camera curve as the weather chose it.
// node tests/webgpu-air.mjs
import assert from 'node:assert/strict';
import { Color, Fog, Matrix3, Scene, Vector3 } from 'three/webgpu';
import { lightOfScreen, withAirLight } from '../src/webgpu/light/air.js';

// ACESFilmicToneMapping of Three in numbers.
const into = new Matrix3().set(.59719, .35458, .04823, .07600, .90834, .01566, .02840, .13383, .83777), out = new Matrix3().set(1.60475, -.53108, -.07367, -.10208, 1.10813, -.00605, -.00327, -.07276, 1.07602);
function shown(c, exposure) {
  const v = new Vector3(c.r, c.g, c.b).multiplyScalar(exposure / .6).applyMatrix3(into);
  for (const k of ['x', 'y', 'z']) v[k] = (v[k] * (v[k] + .0245786) - .000090537) / (v[k] * (.983729 * v[k] + .4329510) + .238081);
  return v.applyMatrix3(out).toArray();
}
const near = (a, b, by, what) => a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) < by, `${what}: ${a} for ${b}`));

for (const exposure of [.3, .56, 1.4]) for (const hex of [0xb8bcc2, 0x6f7378, 0x1c2026, 0xc8a878]) {
  const wanted = new Color(hex);
  near(shown(lightOfScreen(wanted, exposure), exposure), wanted.toArray(), .004, `${hex.toString(16)} at ${exposure}`);
}

const scene = new Scene(), snow = new Color(0xb8bcc2), seen = at => { scene.fog = new Fog(snow, at, 5800); let c; withAirLight(scene, .56, () => { c = scene.fog.color.clone(); }); return c.toArray(); };
near(seen(260), snow.toArray(), 1e-9, 'clear air keeps its colour');
near(seen(-12000), snow.toArray(), 1e-6, 'air that starts to thicken');
near(shown(new Color(...seen(-4000)), .56), snow.toArray(), .004, 'thick air');
const half = seen(-8000); assert.ok(half[0] > snow.r && half[0] < seen(-4000)[0], 'no jump between clear and thick air');
near(scene.fog.color.toArray(), snow.toArray(), 1e-9, 'the colour comes back after the picture');
assert.throws(() => withAirLight(scene, .56, () => { throw Error('on purpose'); }), /on purpose/);
near(scene.fog.color.toArray(), snow.toArray(), 1e-9, 'the colour comes back after an error');
const lake = { uFogCol: { value: new Color(0x6f7378) }, uFogNear: { value: -5000 } }; globalThis.__game = { streamer: { lakeUniforms: lake } };
let water; withAirLight(scene, .56, () => { water = lake.uFogCol.value.clone(); });
near(shown(water, .56), new Color(0x6f7378).toArray(), .004, 'air over the water');
near(lake.uFogCol.value.toArray(), new Color(0x6f7378).toArray(), 1e-9, 'the colour over the water comes back');
console.log('[PASS] thick air comes out of the camera curve in its own colour, clear air is left alone');
