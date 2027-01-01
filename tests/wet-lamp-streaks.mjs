// node tests/wet-lamp-streaks.mjs
// On a wet road at night each lit car leaves a streak of its head or tail lamps in the road, in the same draw as its lenses.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { InstancedBufferAttribute, InstancedMesh, MeshBasicMaterial } from 'three';
import * as T from '../src/three-ns.js';
import { headlamps } from '../public/traffic-ext/headlamps.js';

const { roadLens } = JSON.parse(readFileSync('public/data/traffic-meta.json', 'utf8'));
const root = new T.Group(), night = { value: 1 };
const g = new T.PlaneGeometry(1, 1), mat = new MeshBasicMaterial(), pose = new T.Object3D();
const lens = roadLens['traffic-sedan'];
const fleetOf = (n, step = 6) => {
  const im = new InstancedMesh(g, mat, lens[3]);
  im.name = 'traffic-sedan';
  im.sigA = new Float32Array(im.count);
  const fleet = [];
  for (let slot = 0; slot < Math.min(n, im.count); slot++) {
    const x = 20 + slot * step;
    pose.position.set(x, 3, 5); pose.rotation.set(.03, .4 * slot, 0, 'YXZ'); pose.updateMatrix();
    im.setMatrixAt(slot, pose.matrix);
    im.sigA[slot] = slot & 4 ? 4 : 0;
    fleet.push({ active: true, wid: 1.8, len: 4, motion: [0, 0, 0, 0, x, 3, 5, 0, 1, 0, 0], im, slot });
  }
  return fleet;
};
const sky = w => { globalThis.__game = w ? { weather: w } : undefined; };

for (const low of [true, false]) {
  const batch = headlamps(T, root, low, night, roadLens, InstancedBufferAttribute);
  const [mesh] = root.children, H = mesh.geometry.attributes.aHead, L = mesh.geometry.attributes.aTail, U = mesh.material.uniforms;
  assert.equal(root.children.length, 1, 'one mesh, one draw: the streaks are instances of the lamp overlay');
  const fleet = fleetOf(4), pools = low ? 3 * 5 : 4 * 8; // cars within 36 m at low quality, 65 m otherwise, times the strips of a beam

  sky(null); batch.update(fleet, 0, 0);
  assert.equal(mesh.count, 8 + pools, 'dry: two lenses a car and the beams of the near cars, as before');
  assert.equal(U.uWet.value, 0);
  for (let i = 0; i < 8; i++) assert.ok(L.getW(i) > 0);

  sky({ mode: 'rain', wet: 1, wetCover: 0 }); batch.update(fleet, 0, 0);
  assert.equal(mesh.count, 16 + pools, 'wet: two more instances a car');
  assert.equal(U.uWet.value, 1);
  const A = mesh.instanceMatrix.array;
  for (let i = 0; i < 8; i++) {
    assert.deepEqual(Array.from(A.subarray((8 + i) * 16, (9 + i) * 16)), Array.from(A.subarray(i * 16, (i + 1) * 16)), 'the streak has the body matrix of its lens');
    for (const k of [0, 1, 2]) assert.equal(H.array[(8 + i) * 4 + k], H.array[i * 4 + k]);
    assert.equal(H.getW(8 + i), H.getW(i), 'and its brake bit');
    assert.equal(L.getW(8 + i), -L.getW(i), 'marked by the sign of the lens width');
    assert.ok(L.getW(i) > 0, 'the lens itself is untouched');
  }
  for (let i = 0; i < pools; i++) assert.equal(H.getW(16 + i), 0, 'the beams come last');
  assert.deepEqual(L.updateRanges, [{ start: 0, count: (16 + pools) * 4 }], 'sent with the lenses');

  sky({ mode: 'clear', wet: 0, wetCover: .4 }); batch.update(fleet, 0, 0);
  assert.equal(mesh.count, 16 + pools, 'a road that is still drying mirrors too');
  assert.ok(U.uWet.value > .5 && U.uWet.value < .7, 'but weaker: ' + U.uWet.value);
  sky({ mode: 'clear', wet: 0, wetCover: .01 }); batch.update(fleet, 0, 0);
  assert.equal(mesh.count, 8 + pools, 'dried: gone');
  sky({ mode: 'snow', wet: 1, wetCover: 1 }); batch.update(fleet, 0, 0);
  assert.equal(mesh.count, 8 + pools, 'snow lies on the road: no mirror');
  assert.equal(U.uWet.value, 0);

  // Far cars keep their lenses and get no streak. The number of streaks is bounded.
  sky({ mode: 'rain', wet: 1 });
  const far = fleetOf(4); for (const a of far) a.motion[4] += 400;
  batch.update(far, 0, 0);
  assert.equal(mesh.count, 8, 'beyond 270 m: lenses only');
  const many = [];
  for (const [name, l] of Object.entries(roadLens)) {
    const im = new InstancedMesh(g, mat, l[3]);
    im.name = name; im.sigA = new Float32Array(im.count);
    for (let slot = 0; slot < im.count; slot++) {
      pose.position.set(30 + slot, 3, 5); pose.updateMatrix(); im.setMatrixAt(slot, pose.matrix);
      many.push({ active: true, wid: 1.8, len: 4, motion: [0, 0, 0, 0, 30 + slot, 3, 5, 0, 1, 0, 0], im, slot });
    }
  }
  batch.update(many, 0, 0);
  const lensN = many.length * 2; let streaks = 0;
  for (let i = 0; i < mesh.count; i++) if (L.getW(i) < 0 && H.getW(i) > 0) streaks++;
  assert.equal(streaks, low ? 80 : lensN, 'bounded: 40 cars at low quality, every simulated car otherwise');
  assert.ok(lensN + streaks + (low ? 4 * 5 : 12 * 8) <= mesh.instanceMatrix.count, 'inside the buffer');
  night.value = 0; batch.update(fleet, 0, 0);
  assert.equal(mesh.visible, false, 'by day the overlay is off');
  night.value = 1;
  batch.dispose();
}
sky(null);
console.log('[PASS] Wet road lamp streaks: same draw, two instances a car, brake bit, drying, snow, reach and bound');

// The shader: where on the ground the streak lies. The road must lean by half the difference of the two elevations.
{
  const src = readFileSync('public/traffic-ext/headlamps.js', 'utf8');
  assert.match(src, /lean=\.5\*\(atan\(wet\.x,s\)-atan\(wet\.y,max\(\.01,wet\.z-s\)\)\)/);
  const lean = (h, tall, D, s) => .5 * (Math.atan2(h, s) - Math.atan2(tall, Math.max(.01, D - s)));
  const k = +src.match(/exp2\(-([\d.]+)\*lean\*lean\)/)[1], fall = +src.match(/\(1\.\+([\d.]+)\*s\*s\)/)[1];
  const [, low, lo, hi] = src.match(/clamp\(\(wet\.z-s\)\/\(([\d.]+)\*wet\.y\),([\d.]+),([\d.]+)\)/).map(Number);
  const at = (h, tall, D, s) => 2 ** (-k * lean(h, tall, D, s) ** 2) * Math.min(hi, Math.max(lo, (D - s) / (low * tall))) / (1 + fall * s * s);
  for (const [h, tall, D] of [[.65, 1.6, 30], [.86, 1.6, 80], [.65, 12, 60]]) {
    const mirror = D * h / (h + tall);
    assert.ok(Math.abs(lean(h, tall, D, mirror)) < 1e-9, 'a flat mirror returns the lamp at D h / (h + H)');
    assert.ok(at(h, tall, D, .05) < .02, 'nothing right under the lamp');
  }
  // Seen from the pavement the streak runs for metres toward the viewer; seen from a roof it shrinks to a spot by the car.
  const long = s => at(.65, 1.6, 60, s), high = s => at(.65, 40, 60, s);
  assert.ok(long(3) > .5 && long(8) > .25 && long(20) > .05 && long(8) > long(20), 'a long streak at eye height');
  assert.ok(at(.65, 1.6, 200, 5) > 2 * at(.65, 1.6, 20, 5), 'brighter at a low angle');
  assert.ok(high(8) < .06 && high(20) < .01 && long(20) > 10 * high(20), 'a short spot by the car from a roof');
  assert.match(src, /tint\.w<0\.\)\{[\s\S]*?gl_FragColor=vec4\([^;]*,0\.\)\*uNight;/, 'added to the road, never covering it');
  assert.match(src, /show=uWet\*/, 'fades as the road dries');
  assert.match(src, /stop\?1\.8:1\.\)/, 'brake lamps are brighter in the road too');
  assert.ok(!/texture2D|for\s*\(/.test(src.slice(src.indexOf('const fragment'), src.indexOf('const lone'))), 'no texture fetch and no loop in the fragment shader');
  // The moving-lens mask of the new renderer must not take the streak for a lens.
  assert.match(src, /gl_FragColor=vec4\(tint\.w>0\.&&/);
}
console.log('[PASS] Streak shader: mirror point, length by eye height, additive, drying and brake');
