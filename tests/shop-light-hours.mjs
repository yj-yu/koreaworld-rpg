// Lists handed to the ground map, the prop shader and the WebGPU clusters.
// No display or graphics device needed.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStreetGlow, FRONT, glowSources, signFronts, unsigned } from '../public/app-ext/street-glow.js';
import { streetLit } from '../public/app-ext/prop-wear.js';
import { cityLamps } from '../src/webgpu/light/city-lights.js';
import { MOST, ROW } from '../src/webgpu/light/clusters.js';
import { signLamp } from '../src/webgpu/light/lamp-sources.js';

const row = x => [x, 0, 3, 'Shop', 5, 0, 1, 1];
const first = Object.freeze(row(6)), second = Object.freeze(row(-12));
const own = [...row(3), .6, 1, true], above = row(25), unknown = row(9);
above[7] = 2;
const hours = new Map([[first, true], [second, false], [own, false], [above, false], [unknown.slice(), false]]);
const signInfo = Object.freeze([first, second, own, above, unknown]);
const signMesh = { userData: { signInfo, serviceHours: hours } };
const root = { children: [{ children: [signMesh] }] };
const rows = signFronts({ streamer: { root } }, 0, 0, 80);
assert.equal(rows[0][10], true);
assert.equal(rows[1][8], 0);
for (let i = 2; i < rows.length; i++) assert.equal(rows[i], signInfo[i]);
assert.deepEqual(unsigned(rows, [second.slice()]), [], 'a closed sign still covers the painted front');
assert.deepEqual(glowSources([], [], rows, .2).map(s => s.k), [FRONT * 1.2, FRONT * .6, FRONT * .2 * 1.2]);
for (const serviceHours of [null, undefined, new Map(), new Map([[first, null], [second, undefined]])]) {
  signMesh.userData.serviceHours = serviceHours;
  const found = signFronts({ streamer: { root } }, 0, 0, 80);
  assert.ok(found.every((s, i) => s === signInfo[i]), 'without known hours leave the original rows alone');
}

const scene = new THREE.Scene(), sun = new THREE.DirectionalLight();
sun.castShadow = true;
let ground;
const renderer = {
  isWebGLRenderer: true, shadowMap: { enabled: true }, domElement: {},
  getRenderTarget: () => null, setRenderTarget() {}, getClearAlpha: () => 1, getClearColor: c => c,
  setClearColor() {}, clear() {}, render(stage) { ground = stage.children[0].geometry; },
};
const glow = createStreetGlow({ THREE, scene, sun, renderer });
const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' };
streetLit(new THREE.MeshLambertMaterial()).onBeforeCompile(shader);
const gpu = { backend: { isWebGPUBackend: true }, _attributes: { update() {} } };
const lamps = [first, second].map(s => Object.freeze(signLamp([[s[0], 0, 0, 0, 0, 0, 0, 1, 1, 0], 0, 2, .8, 3, 3.8, 1], { style: 'panel', bg: '#ffffff', face: '#ffffff' })));
const tile = on => ({ signMesh: { userData: {
  signInfo: Object.freeze([first, second]), signNames: { lamps: Object.freeze(lamps) },
  // The second sign on the slope sits above the upper-board threshold.
  rects: Object.freeze([first, second].flatMap(s => [s[0], s[1], s[2], s[2] + .8, 1.8, s[5], s[6]])),
  serviceHours: new Map([[first, on], [second, !on]]),
} } });
const pending = { waiting: true, back: tile(true), ...tile(false) };
const relief = { hoursRevision: 1, tiles: new Map([['0,0', pending]]) };
const game = { heightAt: x => x === second[0] ? -2 : 0, streamer: { relief, litShops: () => [second.slice()] }, clockH: () => 4, camera: new THREE.PerspectiveCamera(),
  streetlights: { glow: 1, version: 1, lamps: [], lowLamps: [[], []] } };
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-5, a + ' differs from ' + b);
const old = globalThis.__game;
globalThis.__game = game;
let now = 1e5;
function check(x) {
  now += 16;
  assert.equal(glow.update(0, 0, 0, now, game), true);
  assert.equal(ground.drawRange.count, x === second[0] ? 12 : 6, 'the high board on the slope goes dark too');
  close(ground.attributes.position.getX(0), x);
  close(ground.attributes.aLamp.getZ(0), FRONT * 1.2);
  assert.deepEqual(game.streetlights.paintedFronts, []);
  const props = shader.uniforms.uFront.value;
  close(props[0], x); close(props[3], .24); close(props[11], 0);
  cityLamps.follow(gpu, game.camera, { lamps: MOST }, game, now);
  const { layers, lamps: data, middle } = cityLamps.grid;
  assert.equal(layers[0].count, 2, 'one open shop and its own board');
  for (const i of [0, ROW]) close(data[i] + middle[0], x);
  close(data[4], 2.8 * 1.2);
  close(data[ROW + 4], lamps[0][6] * 110 / 30);
  assert.equal(glow.update(0, 0, 0, now + 1, game), false, 'same hours keep the map');
}
try {
  check(first[0]); // old tile still on the card
  pending.waiting = false; pending.back = null; relief.hoursRevision++;
  check(second[0]); // new tile, same light total
  pending.signMesh.userData.serviceHours = new Map([[first, true], [second, false]]);
  relief.hoursRevision++;
  check(first[0]); // no movement and less than one polling interval
} finally { globalThis.__game = old; }
console.log('shop lighting hours OK');
