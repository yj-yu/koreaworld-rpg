// Exercise all production passenger car meshes. No renderer, additional draw groups or network.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { finishCar, fleetBrake } from '../src/fleet/exterior.js';
import { loadFleetPack, loadTrafficPack, parkedGeometry, create } from '../src/fleet/models.js';
import { setFleetSpecs } from '../src/fleet/specs.js';
import { minifyGLSLInCode, minifyGLSL } from '../scripts/vite-glsl-minify.mjs';

const read = p => fs.readFileSync(new URL('../public/' + p, import.meta.url));
globalThis.fetch = async url => new Response(read(url.replace('fleet-core', 'fleet-pack')));
setFleetSpecs(JSON.parse(read('data/world-static.json')).fleetSpecs);
const pack = await loadFleetPack('models/fleet-pack.fmb');
await loadTrafficPack('models/traffic-pack.fmb');

const check = (geos, id) => {
  const counts = [0, 0, 0, 0, 0];
  for (const g of geos) {
    const { position: p, aCoat: k } = g.attributes;
    assert.equal(k.count, p.count);
    assert.equal(k.array.byteLength, p.count);
    for (let i = 0; i < k.count; i++) {
      const part = k.getX(i);
      counts[part]++;
      if (part === 3) assert.ok(p.getZ(i) > 1.4, id + ' front LEDs');
      if (part === 4) assert.ok(p.getZ(i) < -1.4, id + ' rear LEDs');
    }
  }
  assert.ok(counts.every(n => n > 0), id + ' surfaces ' + counts);
};
const ids = ['sedan_c', 'sedan_l', 'sedan_mid', 'roadster', 'roadster_open', 'suv_c', 'suv_mid', 'suv_ev', 'pickup_ev', 'kcar_box', 'cab_2s'];
for (const id of ids) {
  const root = create(id), geos = [];
  assert.equal(root.children.length, pack.models[id].c.length, 'no extra draws');
  root.traverse(o => {
    if (!o.geometry?.attributes.aCoat) return;
    assert.equal(o.material.defines.CAR_FINISH, 1);
    geos.push(o.geometry);
  });
  check(geos, id);
}
const mat = () => new THREE.MeshStandardMaterial({ vertexColors: true });
for (const [key, id, finish] of JSON.parse(read('data/traffic-meta.json')).agentSpec) {
  if (!['sedan', 'taxi', 'hatch', 'sedan_l', 'suv', 'suv_mid', 'kcar_box', 'ev'].includes(key)) continue;
  const g = parkedGeometry(id, finish).clone();
  finishCar(mat(), g, 'traffic-' + key);
  check([g], key);
}
// Street cars have no near GLB since 2026-12-19: the traffic-pack geometry above is what is seen at every distance.

// The production plugin trims GLSL literals, including trailing newlines. Keep directives on their own lines.
const src = fs.readFileSync(new URL('../src/fleet/exterior.js', import.meta.url), 'utf8');
const code = (minifyGLSLInCode(src) || src).replace("'../three-ns.js'", JSON.stringify(new URL('../src/three-ns.js', import.meta.url).href));
const built = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
const g = create('sedan_c').getObjectByName('body').geometry;
for (const part of [null, { n: 'body' }]) {
  const m = built.finishCar(mat(), g, 'sedan_c', part), sh = { uniforms: {} };
  for (const key of ['vertexShader', 'fragmentShader']) sh[key] = minifyGLSL(THREE.ShaderLib.standard[key], false);
  m.onBeforeCompile(sh);
  for (const text of [sh.vertexShader, sh.fragmentShader]) {
    assert.doesNotMatch(text, /\S[ \t]*#/, 'preprocessor newline');
    assert.match(text, /flat varying float vCoat;/);
  }
  assert.equal(sh.uniforms.fleetBrake === built.fleetBrake, !!part, 'player braking does not light parked cars');
}
assert.equal(fleetBrake.value, 0);

// Traffic cars roll the whole wheel: no spoke or hub is left standing inside a turning tyre (blue is flipped below zero on rolling vertices).
const { wheelAxes } = (await import('../public/traffic-ext/sign-wheel.js')).default({});
for (const [id, fin] of [['sedan_mid', 15922423], ['sedan_c', 15922423], ['sedan_l', 15922423], ['suv_c', 15922423], ['suv_mid', 15922423],
  ['kcar_box', 15922423], ['kcar_box', 'hatch'], ['suv_mid', 'van'], ['police_ev', 'default'], ['shuttle', 'default']]) for (const tier of ['', '~std', '~far']) {
  const src = parkedGeometry(id, fin + tier, true);
  if (!src) continue;
  const g = src.clone(), { A, uB } = wheelAxes(g), { position: P, color: C } = g.attributes;
  let rolls = 0, stands = 0;
  for (let i = 0; i < g.index.count; i += 3) {
    const v = [0, 1, 2].map(k => g.index.getX(i + k)), r = v.map(a => Math.min(...A.map(z => Math.hypot(P.getZ(a) - z, P.getY(a) - uB[0]))));
    if (v.every(a => C.getZ(a) < 0)) rolls++;
    else if (Math.min(...r) < uB[1] * .3 && Math.max(...r) < uB[1] * .8 && v.every(a => Math.abs(P.getX(a)) > uB[2])) stands++;
  }
  assert.ok(rolls > 200, `${id}:${fin}${tier} wheels turn (${rolls})`);
  assert.equal(stands, 0, `${id}:${fin}${tier} standing spokes`);
}
console.log('[PASS] car exterior, fleet, traffic, GLBs, minified shaders');
