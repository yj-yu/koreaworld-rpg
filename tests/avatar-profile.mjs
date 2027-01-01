// The saved look of the player (public/avatar/avatar.js): what is out of range is put right, both 16-character codes of together mode keep
// their meaning, the collection survives the way to a friend, and a skinned body keeps its shape far from the middle of the map.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { getSh, lruG } from '../src/streamer.js';
import { collection } from '../public/avatar/collection.js';
import { personDouble } from './helpers/person-double.mjs';

const read = p => fs.readFileSync(new URL('../public/' + p, import.meta.url)), element = () => ({ style: {}, classList: { toggle() {} }, querySelector: element, remove() {}, appendChild() {}, addEventListener() {} });
globalThis.document = { getElementById: element, body: element(), head: element(), createElement: element }; const asked = [];
globalThis.fetch = async p => (asked.push(String(p)), new Response(read(p)));
globalThis.__koopLib = { THREE, lruG, getSh, ldJ: () => null, svJ() {}, mkEl: element };
const AV = await import('../public/avatar/avatar.js'); await AV.loadAvatarMeta(); AV.setAvatarUi(JSON.parse(read('data/world-static.json')).avatarUi);
const mgr = AV.createAvatarManager({ st: {}, skins: { casual: new THREE.Group() } }); assert.ok(!mgr.ready && await mgr.ensureReady() && mgr.ready && mgr.profile);
assert.ok(!asked.some(p => /\.(glb|bin|webp)$/.test(p)), 'the look needs the list of parts, not the parts: ' + asked);
const look = async raw => { const n = mgr.wornGeneration; assert.ok(await mgr.apply(raw, false)); assert.equal(mgr.wornGeneration, n + 1); return mgr.profile; };

// saved face ids stay stable, also for colours without a tile of their own
const plain = mgr.profile;
for (const face of [1, 11, 12, 13, 16, 17, 18, 19, 20, 21]) {
  const p = await look({ ...plain, face, brow: 1, eyeGap: -2, eyeTilt: 2, eyeSize: 2, irisSize: 2, irisColor: '#528ACB' }), token = mgr.tok(p);
  assert.deepEqual([p.face, p.irisColor], [face, '#528acb']); assert.match(token, /^v[0-9a-z]{15}$/); assert.equal(mgr.untok(token).face, face);
}
const bad = await look({ ...plain, eyeGap: 7, irisColor: 'broken', eyeSize: NaN, face: 99, top: 'nothing' }); assert.deepEqual([bad.eyeGap, bad.irisColor, bad.eyeSize, bad.face, bad.top], [2, null, 0, 1, plain.top]);
for (const raw of [null, 'x', 7, [], { body: 'z' }]) assert.ok((await look(raw)).top);

// both codes
const legacy = 'v22010zz3p4f43g0'; assert.equal(mgr.untok(legacy).face, 16); assert.equal(mgr.tok(mgr.untok(legacy)), legacy);
for (const code of ['w', 'w' + 'z'.repeat(15), 'w' + '1'.repeat(16), {}, null]) assert.equal(mgr.untok(code), null);
const codes = new Set();
for (const [i, c] of collection.entries()) {
  const item = { ...c, face: i === 9 ? 21 : 16, brow: 5, mouth: 9, cheek: 4, fs: 4, ns: 2, bd: 4, bw: 2, ht: 2, hs: 2, eyeSize: 2, eyeTilt: 2, eyeGap: i === 0 ? -2 : 2, irisSize: 2,
    irisColor: ['#45dab3', '#000000', null][i] ?? (i === 2 ? null : '#ffffff'), colors: { ...c.colors, skin: i === 9 ? '#ffffff' : '#f6d7bd' }, ...(i === 9 && { hair: 'f-layer' }) };
  const mine = await look(item), code = mgr.onlineToken(); assert.match(code, /^w[0-9a-z]{15}$/); assert.equal(mgr.onlineToken(), code); codes.add(code); assert.deepEqual(await look(mgr.untok(code)), mine, c.label[0]);
}
assert.equal(codes.size, 10);
const reset = await look({ preset: 'pastel-hoodie' }); assert.equal(reset.colors.top, '#f7c6d9'); delete reset.colors.top;
assert.deepEqual((await look(reset)).colors, reset.colors, 'a cleared dye stays off'); assert.equal(mgr.onlineToken(), mgr.tok(), 'classic parts keep their original code');
for (const p of mgr.presets) assert.equal((await look({ preset: p.id })).preset, p.id);

{ // The palette of joints is sent as float32. Seen from Pyongyang and Rason it must be the same as in the middle of the map, for colour, shadow and picking.
  const d = personDouble({ body: 'f' }), from = d.obj.getObjectByName('joints').skeleton, bones = from.bones.map(b => b), m = new THREE.SkinnedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()), root = new THREE.Group(), M = new THREE.Matrix4();
  d.obj.add(m); m.position.set(.1, 0, 0); root.add(d.obj); d.step(.1, 0, undefined, { sit: true, st: { seatHeight: .45 } }); root.updateMatrixWorld(true); m.bind(new THREE.Skeleton(bones, from.boneInverses)); AV.localSkin(m); let first = null;
  for (const [x, z] of [[0, 0], [-109443.755, -159583.612], [293553.104, -519611.945]]) {
    root.position.set(x, 37.25, z); root.updateMatrixWorld(true); const own = m.bindMatrixInverse.clone(), sk = m.skeleton; if (!sk.boneTexture) sk.computeBoneTexture(); const version = sk.boneTexture.version; sk.update(); assert.ok(sk.boneTexture.version > version);
    first ||= sk.bones.map((b, i) => own.clone().multiply(b.matrixWorld).multiply(sk.boneInverses[i]));
    for (const pass of ['Render', 'Shadow']) {
      m['onBefore' + pass](); M.fromArray(new Float32Array(m.bindMatrixInverse.elements));
      for (let i = 0; i < first.length; i++) new THREE.Matrix4().fromArray(sk.boneMatrices, i * 16).premultiply(M).elements.forEach((n, j) => assert.ok(Math.abs(n - first[i].elements[j]) < 1e-5, `${pass}: ${sk.bones[i].name} drifts at ${x}`));
      m['onAfter' + pass](); assert.ok(m.bindMatrixInverse.equals(own), 'picking keeps the place in the world');
    }
  }
}
console.log(`[PASS] avatar profile: 10 faces, ${mgr.presets.length} presets, ${codes.size} collection codes, no drift in Rason`); process.exit(0);
