import assert from 'node:assert/strict';
import { flightLights } from '../public/app-ext/flight-lights.js';
import { bridgeSurfaceAt } from '../src/han-geo.js';
import * as THREE from '../src/three-ns.js';

const { AdditiveBlending } = THREE;

globalThis.requestAnimationFrame = cb => setImmediate(cb);
const roads = [
  [0, 22, 0, 0, 0, 0, 12, 0, 120, 0],
  [1, 18, 0, 200, 100, 200],
  [2, 14, 0, 300, 100, 300],
  [4, 8, 0, 400, 100, 400],
];
const night = { value: 1 }, time = { value: 3 };
const layer = await flightLights(roads, () => 20, (_, z) => z === 300 ? 3 : 0, night, time, { THREE, bridgeSurfaceAt });
const { position, flow } = layer.geometry.attributes;
assert.equal(layer.visible, false);
assert.equal(layer.material.depthWrite, false);
assert.equal(layer.material.blending, AdditiveBlending);
assert.equal(layer.material.uniforms.night, night);
assert.equal(layer.material.uniforms.time, time);
const lamps = [], directions = new Set();
for (let i = 0; i < position.count; i++) {
  const x = position.getX(i), z = position.getZ(i);
  assert.ok(z < 300);
  if (flow.getW(i)) {
    directions.add(Math.sign(flow.getZ(i)));
    assert.ok(x - flow.getX(i) >= 12 && x + flow.getX(i) <= 120);
    assert.ok(Math.abs(z) < 11);
  } else {
    assert.equal(position.getY(i), 28);
    lamps.push(x);
  }
}
assert.deepEqual(lamps, [15, 45, 75, 105, 22, 66]);
assert.equal(directions.size, 2);
console.log('Seoul aerial lights, continuous spacing, water mask and two traffic directions passed');
