// node tests/picture-stream.mjs
// Pictures of the surveyed palace halls: only the levels the screen can show are on the card (public/lib/picture-stream.js).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';

const bitmaps = [], sent = [];
let open = 0, most = 0;
globalThis.createImageBitmap = async (blob, o) => {
  const [w, h] = blob.size === 7 ? [2048, 1024] : [512, 512];
  most = Math.max(most, ++open);
  const b = { width: o.resizeWidth || w, height: o.resizeHeight || h, close() { open--; } }; bitmaps.push(b); return b;
};
const M = await import('../public/lib/picture-stream.js');

// Sizes from the file itself.
const names = ['pbr-9-34.webp', 'pbr-9-35.webp'];
for (const [n, w] of [[names[0], 2048], [names[1], 896]]) assert.deepEqual(M.webpSize(readFileSync('public/models/khs/' + n)), [w, w]);
assert.equal(M.webpSize(new Uint8Array(40)), null);

// A 1024 picture over two metres, screen with 800 pixels for a metre at one metre.
assert.equal(M.levelsToSkip(1024, 1024, .5 * .5, 800), 0); // half a metre away
assert.equal(M.levelsToSkip(1024, 1024, .5 * 25, 800), 4); // 25 m: 32 pixels a metre, the picture has 512
assert.equal(M.levelsToSkip(1024, 1024, Infinity, 800), 10);
assert.equal(M.bytesAt(256, 256, 0, true), 87408); assert.equal(M.bytesAt(256, 256, 1, false), 87380);

const plane = new THREE.Mesh(new THREE.PlaneGeometry(4, 4, 8, 8));
for (const [, , , d] of M.density(plane, new THREE.Matrix4().makeScale(2, 2, 2))) assert.ok(Math.abs(d - 1 / 8) < 1e-6, 'one picture over eight metres');

// A wall in a scene: coarse far away, finer when the camera comes close, coarse again after it left. No picture stays open.
const properties = new Map(), renderer = {
  isWebGLRenderer: true, domElement: { height: 900 }, getContext: () => ({ isContextLost: () => false }),
  properties: { get: t => { if (!properties.has(t)) properties.set(t, {}); return properties.get(t); } },
  initTexture(t) { const i = t.image; assert.ok(i.close, 'sent without a picture'); sent.push([t.name, i.width]); this.properties.get(t).__webglTexture = t.source; },
};
const camera = new THREE.PerspectiveCamera(60), scene = new THREE.Scene();
globalThis.__game = { renderer, camera, THREE };
const parser = { json: { images: [{ uri: 'a' }, { uri: 'b' }] }, options: { path: 'models/khs/' } };
globalThis.document = { baseURI: 'http://localhost/' };
globalThis.fetch = async u => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(u.endsWith('a') ? 7 : 9) });
M.streamPictures(parser);
const [a, b, again] = [await parser.loadImageSource(0), await parser.loadImageSource(1), await parser.loadImageSource(0)];
assert.equal(again.source, a.source); assert.notEqual(again, a); assert.equal(open, 0, 'nothing is left open by reading a model');
a.name = 'map'; b.name = 'normal';
const wall = new THREE.Mesh(new THREE.PlaneGeometry(4, 2), new THREE.MeshStandardMaterial({ map: a, emissiveMap: again, normalMap: b })), hall = new THREE.Group();
hall.add(wall);
M.show(hall, parser.pictures);
const model = M.streamOf(new THREE.Group().add(hall)); hall.removeFromParent();
assert.ok(model, 'found inside another object');
await model.ready;
assert.deepEqual(sent.map(s => s[1]).sort((x, y) => x - y), [128, 128, 128]);
const look = async (z, until) => {
  camera.position.set(0, 0, z); camera.updateMatrixWorld();
  for (let i = 0; i < 60 && !until(); i++) await new Promise(r => setTimeout(r, 50));
  assert.ok(until(), `at ${z} m: ${model.pictures.map(p => p.have + '/' + p.want)}`);
};
scene.add(hall); scene.updateMatrixWorld(true);
const [big, small] = [model.pictures.find(p => p.w === 2048), model.pictures.find(p => p.w === 512)];
await look(15, () => big.have === 2);
await look(2, () => big.have === 0 && small.have === 0);
await look(200, () => big.have === big.first && small.have === small.first);
assert.equal(open, 0); assert.ok(most <= M.limits.jobs, 'a few at a time: ' + most);
assert.equal(M.stats.bytes, 2 * M.bytesAt(2048, 1024, big.first) / 2 + M.bytesAt(512, 512, small.first));
// Little room: everything gets coarser instead of growing past it.
M.limits.bytes = 1e6; await look(2, () => big.have > 0 && small.have > 0); assert.ok(M.stats.bytes <= 1e6);
wall.material.map.dispose(); assert.equal(M.stats.models.size, 0, 'a hall that left asks for nothing');
// The phone can overlap four small decodes, but only two 2K images.
globalThis.matchMedia = () => ({ matches: true });
const mobile = await import('../public/lib/picture-stream.js?phone');
for (const [uri, expected] of [['a', 2], ['b', 4]]) {
  const batch = { json: { images: Array.from({ length: 8 }, () => ({ uri })) }, options: parser.options };
  mobile.streamPictures(batch);
  const room = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const map = await batch.loadImageSource(i);
    room.add(new THREE.Mesh(wall.geometry, new THREE.MeshBasicMaterial({ map })));
  }
  most = 0;
  mobile.show(room, batch.pictures);
  const stream = mobile.streamOf(room);
  await stream.ready;
  assert.equal(most, expected);
  assert.equal(open, 0);
  assert.ok(stream.pictures.every(p => p.have === p.first));
  stream.stop();
}
console.log('palace pictures ok, ' + sent.length + ' sent');
process.exit(0);
