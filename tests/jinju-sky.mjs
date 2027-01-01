import assert from 'node:assert/strict';
import { visit } from './helpers/east-world.mjs';
import { LAT, LON } from '../public/visit/east/jinju/plan.js';
import { programme } from '../public/visit/east/jinju/sky.js';
import { dateOf, dayNumber, program } from '../public/visit/east/when.js';

const event = (d, h, y = 2026) => program(programme, { ...dateOf(dayNumber(y, 10, d)), h })?.id;
for (const d of [3, 17]) {
  assert.equal(event(d, 19.8), undefined);
  assert.equal(event(d, 19 + 50 / 60), 'lights');
  assert.equal(event(d, 20), 'fire');
  assert.equal(event(d, 20.3), undefined);
  assert.equal(event(d, 20, 2027), undefined);
}
assert.equal(event(9, 19.99), undefined);
assert.equal(event(9, 20), 'fire');
assert.equal(event(10, 20), 'pearl');
assert.equal(event(11, 20), undefined);

const w = await visit('jinju', () => import('../public/visit/east/jinju/index.js'), LAT, LON);
const frame = (d, h, seconds = 1) => w.set(2026, 10, d, h).run(seconds);
const lights = () => [...w.shown].filter(o => o.isPoints);
frame(3, 19, 3);
assert.equal(lights().length, 0);
const mesh = w.mesh();
frame(3, 19.9);
const [sky] = lights();
assert.equal(sky.name, 'jinju-lights');
assert.equal(sky.geometry.attributes.position.count, 240);
const bytes = o => Object.values(o.geometry.attributes).reduce((n, a) => n + a.array.byteLength, 0);
assert.equal(bytes(sky), 15360);
for (const a of Object.values(sky.geometry.attributes)) assert.ok(a.array.every(Number.isFinite));
const start = sky.geometry.attributes.position.version;
frame(3, 19.95, 5);
assert.equal(sky.geometry.attributes.position.version, start);
assert.equal(sky.material.uniforms.uK.value, 1);
frame(3, 20);
assert.equal(lights().length, 1);
assert.equal(lights()[0].name, 'visit-fireworks');
assert.equal(bytes(lights()[0]), 92160);
assert.ok(!w.shown.has(sky));
w.G.weather.mode = 'rain';
frame(3, 20.1);
assert.equal(lights().length, 0);
w.G.weather.mode = 'clear';
frame(8, 20);
assert.equal(lights().length, 0);
frame(9, 20);
assert.equal(w.P.programme.row.id, 'fire');
frame(10, 20);
assert.equal(w.P.programme.row.id, 'pearl');
assert.equal(w.mesh(), mesh);
const { x, z } = w.pos;
for (let i = 0; i < 3; i++) {
  w.go(x + 1000, z).run(1);
  assert.equal(w.shown.size, 0);
  w.go(x, z).run(2);
  assert.equal(lights().length, 1);
}
console.log('Jinju sky ok', w.triangles(), 'triangles');
w.P.dispose();
assert.equal(w.shown.size, 0);
