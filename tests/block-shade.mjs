// Building shade by day without a shadow map: which outlines count, how far the shade reaches, when it is drawn again.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { edgesOf, shadeAt, createBlockShade } from '../public/app-ext/block-shade.js';
import { createStreetGlow } from '../public/app-ext/street-glow.js';

const box = (x0, z0, x1, z1, top, more) => ({ x0, z0, x1, z1, top, pts: [x0, z0, x1, z0, x1, z1, x0, z1], ...more });
const house = box(0, 0, 10, 10, 30);
assert.equal(edgesOf([house]).length, 4 * 5);
assert.equal(edgesOf([box(0, 0, 10, 10, 30, { ledge: true }), box(0, 0, 10, 10, 30, { low: 0 }), box(0, 0, 3, 3, 30), box(0, 0, 20, 1, 30)]).length, 0, 'canopies, bridges, poles and fences cast nothing');
assert.equal(edgesOf([box(0, 0, 10, 10, 30, { ridge: [0, 0, 0, 0, 4] })])[4], 28, 'a pitched roof counts to the middle of its slope');

// Sun in the south (+z), 45 degrees high: 30 m of house shade 30 m of flat ground to the north.
const edges = edgesOf([house]), at = (x, z) => shadeAt(edges, x, z, [0, -1], 1);
assert.equal(at(5, -10), 20, 'ten metres behind the wall the shade is 20 m high');
assert.ok(at(5, -29) > 0 && at(5, -31) < 0, 'and ends 30 m out');
assert.equal(at(5, 15), -Infinity, 'the sunny side'); assert.equal(at(12, -10), -Infinity, 'beside it');
assert.ok(at(5, 5) < 30, 'the roof itself stays in the sun');
// The outline may be stored either way round. The edges come out the same way, and those away from the sun are enough.
const back = { ...house, pts: [0, 10, 10, 10, 10, 0, 0, 0] }, area = e => { let a = 0; for (let i = 0; i < e.length; i += 5) a += e[i] * e[i + 3] - e[i + 2] * e[i + 1]; return a; };
assert.ok(area(edges) > 0 && area(edgesOf([back])) > 0);
const lee = edges.filter((_, i) => { const k = i - i % 5; return edges[k + 2] > edges[k]; });
assert.equal(shadeAt(lee, 5, -10, [0, -1], 1), 20);

const scene = new THREE.Scene(), sun = new THREE.DirectionalLight(), collider = { byChunk: new Map([['0,0', [house]]]), quads: b => [b] };
let drawn = 0;
const renderer = { isWebGLRenderer: true, shadowMap: { enabled: false }, domElement: {}, getRenderTarget: () => null, setRenderTarget() {}, getClearAlpha: () => 1, getClearColor: c => c, setClearColor() {}, clear() {}, render() { drawn++; } };
const sky = h => new THREE.Vector3(0, Math.sin(h), Math.cos(h));
const direct = createBlockShade({ THREE, renderer }), many = { byChunk: new Map([['0,0', Array.from({ length: 1000 }, () => house)]]), quads: b => [b] };
let calls = 0, built = 0;
for (; calls < 50; calls++) { direct.update(0, 5, 0, sky(.6), many, calls * 16); const n = direct.tiles.get('0,0').next; assert.ok(n - built <= 100, 'a full tile is spread over frames'); built = n; }
assert.ok(built >= 1000);
// A shot or a memory count waits until every building of the near tiles has its shade (perf-budget.mjs took the parts still
// being made for a leak of the avatar).
const waits = createBlockShade({ THREE, renderer });
assert.equal(waits.prepare(many), false, 'nothing is made while no shade is drawn');
waits.update(0, 5, 0, sky(.6), many, 0); let steps = 0; while (waits.prepare(many)) assert.ok(++steps < 50, 'comes to an end');
const parts = waits.tiles.get('0,0').parts.length; assert.equal(parts, 12); assert.equal(waits.prepare(many), false);
for (let i = 1; i < 9; i++) waits.update(0, 5, 0, sky(.6), many, i * 2000);
assert.equal(waits.tiles.get('0,0').parts.length, parts, 'and no part is added after that');

const glow = createStreetGlow({ THREE, scene, sun, renderer }), light = glow.light, lights = { glow: 0, version: 1, lamps: [], lowLamps: [[], []] };
const game = { streetlights: lights, clockH: () => 13, streamer: { collider } };
let now = 1e5; drawn = 0;
const step = (x, h = .6) => glow.update(x, 5, 0, now += 2000, game, sky(h));
assert.equal(step(0), true); assert.equal(light.decay, -2); assert.equal(light.map, glow.shade.target.texture);
assert.equal(light.intensity, 0, 'it takes light away and gives none');
step(0); drawn = 0;
assert.equal(step(20), false, 'a short walk keeps the map'); assert.equal(step(70), true); assert.equal(step(70, .7), true, 'the sun has moved');
collider.byChunk.set('1,0', [box(50, 0, 60, 10, 12)]);
assert.equal(step(70, .7), true, 'a new block came in'); assert.equal(drawn, 3);
// The place that is read lies a little towards the sun (+z is down in the map).
const p = new THREE.Vector4(70, 5, 0, 1).applyMatrix4(light.shadow.matrix);
assert.ok(Math.abs(p.x - .5) < 1e-6 && p.y < .5 && p.y > .497);
// Near the horizon the shade fades, then the slot goes back to the lamps.
step(70, .1); assert.ok(light.distance > 0 && light.distance < 1);
lights.glow = 1;
step(70, .02); assert.equal(light.decay, -1); assert.equal(light.map, glow.target.texture); assert.ok(light.intensity > 1);
assert.equal(glow.shade.tiles.size, 0, 'nothing kept overnight');
// The night light comes from the moon, high in the sky or not: the lamps keep the slot.
game.env = { tod: 'night' };
step(70, .6); assert.equal(light.decay, -1); assert.ok(light.intensity > 1);
delete game.env;
// With shadow maps the slot is never used for this.
sun.castShadow = renderer.shadowMap.enabled = true;
step(70, .6); assert.equal(light.decay, -1);
console.log('block shade: ok');
