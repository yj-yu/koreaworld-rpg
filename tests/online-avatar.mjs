// Feed the actual outgoing look to a fresh receiver. No server or GPU is needed.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { setImmediate as tick } from 'node:timers/promises';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { makeGeo, getSh, lruG } from '../src/streamer.js';
import { createOnline } from '../public/online/univ-online.js';
import { collection } from '../public/avatar/collection.js';

const element = () => ({
  style: {}, classList: { add() {}, toggle() {} }, children: [],
  querySelector: element, appendChild() {}, remove() {}, addEventListener() {},
  getContext: () => ({ measureText: () => ({ width: 60 }), beginPath() {}, rect() {}, fill() {}, fillText() {} }),
});
globalThis.addEventListener = () => {};
globalThis.document = { getElementById: element, body: element(), head: element(), createElement: element, addEventListener() {} };
const read = p => fs.readFileSync(new URL('../public/' + p, import.meta.url));
globalThis.fetch = async p => new Response(read(p));
class FileLoader extends GLTFLoader {
  async loadAsync(p) { const b = read(p); return this.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ''); }
}
globalThis.__koopLib = { THREE, GLTFLoader: FileLoader, lruG, getSh, makeGeo, ldJ: () => null, mkEl: element };
const AV = await import('../public/avatar/avatar.js');
await AV.loadAvatarMeta();
AV.setAvatarUi(JSON.parse(read('data/world-static.json')).avatarUi);
const manager = () => AV.createAvatarManager({ st: {}, skins: { casual: new THREE.Group() } });
const sender = manager();
const scene = new THREE.Scene(), st = { mode: 'walk', pos: new THREE.Vector3() };
const online = createOnline({ THREE, st, scene, COLORS: ['#778899'], makePerson: () => new THREE.Group() });
const receive = (look, ids = ['peer']) => {
  // The arrival notice has a 9 second fade timer. Do not keep Node alive for it.
  const later = globalThis.setTimeout;
  globalThis.setTimeout = (...args) => later(...args).unref();
  try { online._onState(look ? ids.map(id => ({ id, name: '다온', x: 3, y: 0, z: 0, look })) : []); }
  finally { globalThis.setTimeout = later; }
};
const sendLook = async raw => {
  globalThis.__game = { avatar: sender };
  assert.ok(await sender.apply(raw, false));
  const { look } = online._encode();
  assert.deepEqual(look.slice(0, 2), ['c100x100y0', 'mw']);
  assert.equal(look.length, 3);
  return look;
};
const detailed = await sendLook({ ...collection[0], face: 16, eyeGap: 2, irisSize: -1, irisColor: '#45dab3' });
const outfit = sender.profile;
const classic = await sendLook({ preset: 'hoodie', face: 12 });
assert.match(detailed[2], /^w[0-9a-z]{15}$/);
assert.match(classic[2], /^v[0-9a-z]{15}$/);

// On mobile the avatar module can be loaded up to eight seconds before its parts.
for (const look of [detailed, classic]) {
  const cold = manager();
  assert.equal(cold.untok(look[2]), null);
  let ready, build, count = 0;
  globalThis.__game = { ensureAvatar: async () => ({
    ensureReady() { return ready = cold.ensureReady(); },
    untok: cold.untok,
    makeDouble(p) { count++; return build = cold.makeDouble(p); },
  }) };
  receive(look);
  await tick();
  assert.ok(ready, 'the first snapshot starts loading the manifest');
  assert.ok(await ready);
  await tick();
  assert.ok(build, 'the first token is not discarded before the avatar manifest is ready');
  const double = await build;
  await tick();
  assert.ok(online.peers()[0].av);
  assert.ok(scene.getObjectByName('mp-peers').getObjectById(double.obj.id));
  if (look === detailed) assert.deepEqual(double.profile, outfit);
  else assert.equal(double.profile.face, 12);
  receive(look);
  await tick();
  assert.equal(count, 1, '10 Hz snapshots reuse the same double');
  receive(null);
}
console.log('[PASS] cold online avatar, both 16-character formats, real GLB reconstruction');

// Simulate a manifest failure and a slow replacement model without sleeping.
const clock = globalThis.performance;
let now = 100, checks = 0, reads = 0, builds = 0, disposed = 0;
globalThis.performance = { now: () => now };
const model = () => ({ obj: new THREE.Group(), step() {}, dispose() { disposed++; } });
const pending = model();
let finish;
const delayed = new Promise(resolve => { finish = () => resolve(pending); });
globalThis.__game = { avatar: {
  ensureReady: async () => ++checks > 1,
  untok(t) { reads++; return sender.untok(t); },
  async makeDouble() {
    builds++;
    if (builds === 1) throw Error('interrupted transfer');
    if (builds === 3) return delayed;
    return model();
  },
} };
const frame = async ms => { now += ms; online.update(1 / 60); await tick(); };
try {
  receive(detailed);
  await tick();
  assert.equal(reads, 0, 'a failed manifest is not an invalid token');
  for (let i = 0; i < 10; i++) { receive(detailed); await frame(100); }
  assert.equal(checks, 1, 'no retry storm during repeated snapshots');
  await frame(600);
  assert.equal(builds, 1);
  await frame(2000);
  assert.equal(builds, 1, 'second failure backs off longer');
  await frame(1100);
  assert.ok(online.peers()[0].av, 'recovered without changing the token');
  const invalid = [...classic.slice(0, 2), 'w' + 'z'.repeat(15)];
  receive(invalid);
  await tick();
  const before = reads;
  await frame(60000);
  receive(invalid);
  await tick();
  assert.equal(reads, before, 'an invalid code is decoded only once');
  assert.equal(disposed, 0, 'keep the working model during failed changes');

  receive(classic);
  await tick();
  assert.equal(builds, 3);
  receive(detailed); // the previously installed model is current again
  finish();
  await tick();
  assert.equal(disposed, 1, 'release the stale replacement');
  assert.equal(pending.obj.parent, null);
  await frame(1000);
  assert.equal(builds, 3, 'no replacement for a model already shown');
  receive(null);
  assert.equal(disposed, 2, 'leaving releases the installed model');

  const room = Array.from({ length: 9 }, (_, i) => 'guest' + i);
  receive(detailed, room);
  await tick();
  assert.equal(builds, 4, 'only one avatar starts building per snapshot');
  for (let k = 0; k < 10; k++) await frame(100);
  assert.equal(online.peers().filter(p => p.av).length, 8, 'keep the eight model cap');
  receive(detailed, room.slice(1));
  await frame(100);
  await tick();
  assert.ok(online.peers().every(p => p.av), 'a freed slot goes to the waiting guest');
  receive(null);
} finally { globalThis.performance = clock; }
console.log('[PASS] bounded avatar retries, invalid code, late replacement and cleanup');

// Walking packets use station-local coordinates and the existing look channel.
const visibleIn = room => {
  st.metro=room ? {net:{x:0,y:-14,z:40,room}} : null;
  online.update(.1);
  return online.peers()[0].shown;
};
for (const room of ['s1','r1x4xq']) {
  st.metro={net:{x:0,y:-14,z:40,room}};
  const {look}=online._encode();
  assert.equal(look[1],'mw'+room);
  receive(look);
  assert.equal(visibleIn(room),true);
  assert.equal(visibleIn('s3'),false);
  assert.equal(visibleIn(null),false);
}
for(const inside of [true,false]) {
  const own=inside?'r1x4xq':'s1', room=inside?'s1':'r1x4xq';
  const pose={x:3,y:0,z:0,yaw:Math.PI/2};
  st.metro={net:{room:own,x:0,y:0,z:0},adjacent:{room,pose,inside}};
  receive(['c100x100y0','mw'+room]);
  online.update(.1);
  assert.ok(online.peers()[0].shown);
  st.metro.adjacent=null;
  online.update(.1);
  assert.ok(!online.peers()[0].shown);
}
receive(['c100x100y0','mw']);
assert.equal(visibleIn(null),true);
assert.equal(visibleIn('s1'),false);
receive(null);
console.log('[PASS] subway peers share only their station or carriage');
