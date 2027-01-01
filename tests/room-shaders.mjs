// Rooms with a scene of their own open their curtain only when the driver has built their shaders (public/lib/room-shaders.js)
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { roomShaders } from '../public/lib/room-shaders.js';

const rest = ms => new Promise(done => setTimeout(done, ms));
// A driver that builds a shader in the background and says so when asked
function driver({ extension = true } = {}) {
  const store = new Map(), log = { orders: [], asked: 0, targets: [], eyes: [], ready: false }; let target = null;
  const program = name => ({ name, isReady() { log.asked++; return log.ready === true || !!log.ready?.has?.(name); } });
  const renderer = {
    isWebGLRenderer: true, extensions: { has: n => extension && n === 'KHR_parallel_shader_compile' },
    properties: { get: m => { if (!store.has(m)) store.set(m, { programs: new Map() }); return store.get(m); } },
    getRenderTarget: () => target, setRenderTarget(t) { target = t; },
    compile(part, eye, scene) {
      const made = new Set(); assert.ok(scene.isScene, 'the lamps are those of the room');
      part.traverse(o => { for (const m of [].concat(o.material)) {
        const kind = o.isInstancedMesh ? o.instanceColor ? 'tinted' : 'many' : 'one', q = renderer.properties.get(m), sides = m.transparent && m.side === THREE.DoubleSide ? ['back', 'front'] : [''];
        for (const side of sides) { const key = m.name + ' ' + kind + side; if (!q.programs.has(key)) q.programs.set(key, program(key)); q.currentProgram = q.programs.get(key); }
        log.orders.push(m.name + ' ' + kind); made.add(m);
      } });
      log.targets.push(target); log.eyes.push(eye.layers.mask); return made;
    },
  };
  return { renderer, log };
}
const box = new THREE.BoxGeometry(), wall = new THREE.MeshStandardMaterial({ name: 'wall' }), glass = new THREE.MeshStandardMaterial({ name: 'glass', transparent: true, side: THREE.DoubleSide }), coat = new THREE.MeshStandardMaterial({ name: 'coat' });
function room() {
  const scene = new THREE.Scene(), tinted = new THREE.InstancedMesh(box, wall, 2); tinted.setColorAt(0, new THREE.Color('red'));
  const hidden = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ name: 'hidden' })); hidden.visible = false;
  scene.add(new THREE.HemisphereLight(), new THREE.Mesh(box, wall), new THREE.Mesh(box, wall), new THREE.InstancedMesh(box, wall, 2), tinted, new THREE.Mesh(box, glass), hidden);
  return scene;
}
const camera = new THREE.PerspectiveCamera();

{ // every kind of drawing is ordered once, with the guests, and nobody comes in before all of it is built
  const { renderer, log } = driver(), guest = new THREE.Group(), street = new THREE.Scene(); guest.add(new THREE.Mesh(box, coat)); street.add(guest);
  let open = false; const job = roomShaders(renderer, room(), camera, { guests: [guest, null], layer: 3 }).then(r => { open = r; });
  await rest(60);
  assert.deepEqual(log.orders, ['wall one', 'wall many', 'wall tinted', 'glass one', 'coat one']);
  assert.ok(log.eyes.every(m => m === 1 << 3)); assert.equal(camera.layers.mask, 1, 'the camera of the game is left alone'); assert.equal(guest.parent, street, 'the player stays in the street');
  assert.equal(open, false); log.ready = new Set(['wall one', 'wall many', 'wall tinted', 'coat one', 'glass onefront']); await rest(120);
  assert.equal(open, false, 'glass needs the shader of its other side as well'); log.ready = true; await job; assert.equal(open, true);
}
{ // while the driver is busy it is asked about one shader at a time, and seldom
  const { renderer, log } = driver(); let over = false; const job = roomShaders(renderer, room(), camera, { quit: () => over });
  await rest(400); assert.ok(log.asked > 2 && log.asked < 20, `asked ${log.asked} times`);
  over = true; assert.equal(await job, false, 'called off');
}
{ // a picture into a target of its own needs shaders for its colour space. The game keeps the target it draws into
  const { renderer, log } = driver(); log.ready = true; const mine = {}; renderer.setRenderTarget(mine);
  assert.equal(await roomShaders(renderer, room(), camera, { T: THREE, into: THREE.LinearSRGBColorSpace }), true);
  assert.ok(log.targets.every(t => t.texture.colorSpace === THREE.LinearSRGBColorSpace)); assert.equal(renderer.getRenderTarget(), mine);
}
{ // a driver that never answers does not keep the door shut for ever, one that cannot answer gets a moment
  const a = driver(), b = driver({ extension: false }), t = performance.now();
  assert.equal(await roomShaders(a.renderer, room(), camera, { limit: 200 }), true); assert.ok(performance.now() - t >= 190);
  const t1 = performance.now(); assert.equal(await roomShaders(b.renderer, room(), camera), true); assert.ok(performance.now() - t1 >= 140); assert.equal(b.log.asked, 0);
}
{ // the WebGPU renderer has no such wait
  const { renderer, log } = driver(); renderer.isWebGLRenderer = false; assert.equal(await roomShaders(renderer, room(), camera), true); assert.equal(log.orders.length, 0);
}
{ // a named room says on the loading screen what is going on. Without a dialog it waits on behind the curtain
  const { renderer, log } = driver(); let open = null; const job = roomShaders(renderer, room(), camera, { name: '박물관' }).then(r => { open = r; });
  await rest(1500); assert.equal(open, null); log.ready = true; await job; assert.equal(open, true);
}
console.log('[PASS] rooms wait for their shaders behind the curtain');
