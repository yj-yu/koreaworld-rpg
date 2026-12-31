// Display-only sprites never take part in raycasts (gpu-a shots-1214-r, Suwon Haenggung: a scene-wide raycast threw "TypeError: Cannot read properties
// of null (reading 'matrixWorld')"). three's Sprite.raycast reads raycaster.camera.matrixWorld, and a Raycaster built with set(origin, dir) has no
// camera; Raycaster tests every object whose layers match, hidden ones too, so one hidden place label anywhere (src/zero-hitch.js labels for every
// manifest place, added at boot) broke every camera-less scene raycast in Seoul and the regions alike. Every Sprite in the game (labels, chat bubbles,
// glows, smoke, the news marker) is display-only and carries a no-op raycast, like the batched meshes (shell-pool, arch-instancing, landmarks).
// Run: node tests/sprite-raycast.mjs
import { dirname } from 'node:path';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import * as THREE from 'three';

// 1. the real boot labels (createPlaceLabels) in a scene with a ground mesh: a camera-less downward ray hits only the ground, a camera ray too
const ctx2d = { font: '', measureText: s => ({ width: s.length * 14 }), fillRect() {}, beginPath() {}, roundRect() {}, fill() {}, fillText() {}, set fillStyle(v) {}, set textBaseline(v) {} };
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
const { createZeroHitch } = await import('../src/zero-hitch.js');
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .1, 5000);
const zh = createZeroHitch({ renderer: null, scene, camera });
const places = [{ kind: 'station', name: '수원', x: 0, z: 0 }, { kind: 'peak', name: '팔달산', ele: 143, x: 5, z: 3 }, { kind: 'place', name: '신풍동', x: -4, z: 2 }];
const { labels } = zh.createPlaceLabels(places, () => 0);
assert.ok(labels.every(s => s.name === 'place-label'), 'reflection filter recognizes the live labels');
assert.equal(labels.length, 3); assert.ok(labels.every(s => s.isSprite && s.parent === scene && s.visible === false));
const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2)); ground.name = 'ground'; scene.add(ground);
scene.updateMatrixWorld(true);
for (const s of labels) {
  const ray = new THREE.Raycaster(new THREE.Vector3(s.position.x, s.position.y + 5, s.position.z), new THREE.Vector3(0, -1, 0));
  let hits; assert.doesNotThrow(() => { hits = ray.intersectObject(scene, true); }, 'camera-less ray through a hidden label');
  assert.ok(hits.length >= 1 && hits.every(h => h.object.name === 'ground'), hits.map(h => h.object.name).join());
}
for (const s of labels) s.visible = true;
camera.position.set(0, 40, 30); camera.lookAt(labels[0].position); camera.updateMatrixWorld(true);
const pick = new THREE.Raycaster(); pick.setFromCamera(new THREE.Vector2(0, 0), camera);
assert.ok(pick.intersectObject(scene, true).every(h => !h.object.isSprite), 'labels are never picked');
// a plain three Sprite still throws without a camera (the failure this guards against)
const bare = new THREE.Scene(); bare.add(new THREE.Sprite(new THREE.SpriteMaterial())); const ce = console.error; console.error = () => {};
assert.throws(() => new THREE.Raycaster(new THREE.Vector3(0, 5, 0), new THREE.Vector3(0, -1, 0)).intersectObject(bare, true), /matrixWorld/); console.error = ce;

// An async shader backend must not walk the light tree once per place.
// The single scene submission still includes all hidden sprites and variants.
{
  const calls = [], sprites = [], world = new THREE.Scene();
  const renderer = {
    extensions: { has: () => true }, properties: { get: () => ({}) },
    compile(root) {
      calls.push(root);
      root.traverse(o => { if (o.isSprite) sprites.push(o); });
      return [];
    },
  };
  const batch = createZeroHitch({renderer,scene:world,camera});
  const {labels} = batch.createPlaceLabels(places,() => 5);
  batch.prewarmShaders();
  assert.equal(calls.length,1);
  assert.deepEqual(sprites,labels);
  world.updateMatrixWorld(true);
  for (const s of labels) assert.ok(s.position.equals(new THREE.Vector3().setFromMatrixPosition(s.matrixWorld)));
  world.add(new THREE.Mesh());
  batch.beginFrame();
  assert.equal(calls.length,2,'late arrivals still warm independently');
  batch.dispose();
}

// 2. every Sprite construction in src/ and public/ (bundled and lazy modules) marks its sprite display-only: per file, as many no-op raycasts as Sprite constructions
const files = [];
const walk = d => { for (const n of readdirSync(d)) { const p = d + '/' + n; if (n === 'node_modules' || n === 'vendor' || n === 'chunks' || n === 'korea' || n === 'data' || n === 'models') continue; const st = statSync(p); if (st.isDirectory()) walk(p); else if (/\.(m?js)$/.test(n) && !/\.min\.js$/.test(n)) files.push(p); } };
const root = dirname(import.meta.dirname);
walk(root + '/src'); walk(root + '/public');
let sites = 0;
for (const f of files) {
  const s = readFileSync(f, 'utf8'), made = (s.match(/new [A-Za-z_$][\w$]*\.Sprite\(|new Sprite\(/g) || []).length; if (!made) continue;
  const off = (s.match(/\.raycast = \(\) => \{\};/g) || []).length;
  sites += made;
  assert.ok(off >= made, `${f.slice(root.length + 1)}: ${made} Sprite constructions, ${off} no-op raycasts`);
}
assert.ok(sites >= 9, 'sprite sites found: ' + sites);
for (const f of ['src/zero-hitch.js', 'tests/sprite-raycast.mjs']) assert.ok(!/[\u00b7\u2013\u2014]/.test(readFileSync(root + '/' + f, 'utf8')));

console.log(`[PASS] sprite raycast: boot place labels (hidden or shown) never throw a camera-less ray (Raycaster.set) nor get picked by a camera ray; all ${sites} Sprite construction sites in src/ and public/ are display-only (no-op raycast)`);
