// Today's code seats people on bicycles and gives a peer's saved look to a stranger's browser. Both have to work on the realistic
// people as they do on the earlier ones (tests/cycle-rider.mjs, tests/online-avatar.mjs), and so does the way back.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { makeGeo, getSh, lruG } from '../src/streamer.js';
import { pedalAt, FIT } from '../public/traffic-ext/bicycle.js';
import { fitCyclist } from '../public/traffic-ext/cycle-rider.js';
import { collection } from '../public/avatar/collection.js';
import { archAvatar } from '../public/avatar/look.js';
import { skeletonView } from '../public/people/actor.js';
import { standIn } from '../public/people/stand-in.js';
import { lookFrom } from '../public/people/wardrobe.js';

const rigs = JSON.parse(fs.readFileSync(new URL('./fixtures/people-rigs.json', import.meta.url), 'utf8')), V = (...a) => new THREE.Vector3(...a);
// the handle of stage.double(), without its drawing
function double(rig, scale = 1) {
  const root = new THREE.Group(), obj = new THREE.Group(), joints = {}, list = Object.entries(rig.bones).filter(([n]) => n !== 'Root').map(([name, b]) => ({ name, parent: b.parent === 'Root' ? null : b.parent, bindP: b.p, bindQ: b.q, at: b.at }));
  for (const b of list) { const o = joints[b.name] = new THREE.Group(); o.position.fromArray(b.at); (b.parent ? joints[b.parent] : root).add(o); }
  obj.add(skeletonView(THREE, root, joints, list), root); obj.scale.setScalar(scale); return { obj, step() {}, dispose() {} };
}
const at = (o, n) => o.getObjectByName(n).getWorldPosition(V());

// adults ride; a child's legs do not reach the pedals of an adult bicycle in the game either
let worst = 0, grip = 0; const riders = Object.keys(rigs).filter(n => n !== 'child');
for (const name of riders) for (const style of ['city', 'share', 'north']) {
  const F = FIT[style], d = double(rigs[name]), pose = fitCyclist(THREE, d.obj, F); assert.ok(pose, name + ' has no joints to seat');
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * Math.PI * 2; pose(a); d.obj.updateMatrixWorld(true);
    for (const [side, s] of [['L', 1], ['R', -1]]) {
      const [x, y, z] = pedalAt(F, s, a), foot = at(d.obj, 'Foot' + side), hand = at(d.obj, 'Middle2' + side).distanceTo(V(s * F.grip[0], F.grip[1] + .044, F.grip[2] + .022)), off = Math.hypot(foot.x - x, foot.y - y - .036, foot.z - z + .135);
      worst = Math.max(worst, off); grip = Math.max(grip, hand); assert.ok(off < .09, `${name} ${style}: ankle ${off.toFixed(3)} m off the pedal`); assert.ok(hand < .012, `${name} ${style}: hand ${hand.toFixed(3)} m off the grip`);
    }
  }
}

const element = () => ({ style: {}, classList: { toggle() {} }, querySelector: element, remove() {}, appendChild() {}, addEventListener() {} });
globalThis.document = { getElementById: element, body: element(), head: element(), createElement: element };
const read = p => fs.readFileSync(new URL('../public/' + p, import.meta.url)); globalThis.fetch = async p => new Response(read(p));
class FileLoader extends GLTFLoader { async loadAsync(p) { const b = read(p); return this.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ''); } }
globalThis.__koopLib = { THREE, GLTFLoader: FileLoader, lruG, getSh, makeGeo, ldJ: () => null, mkEl: element };
const AV = await import('../public/avatar/avatar.js'); await AV.loadAvatarMeta(); AV.setAvatarUi(JSON.parse(read('data/world-static.json')).avatarUi);
const mgr = AV.createAvatarManager({ st: {}, skins: { casual: new THREE.Group() } }); assert.ok(await mgr.ensureReady());

// what a friend sees is what the player wears: the short code sent in together mode keeps the look
for (const raw of [...collection.slice(0, 12), { ...collection[0], face: 16, eyeGap: 2, irisSize: -1 }, { preset: 'hoodie', face: 12 }]) {
  assert.ok(await mgr.apply({ ...raw, version: raw.preset ? undefined : 2 }, false)); const mine = mgr.profile, theirs = mgr.untok(mgr.onlineToken(mine)); assert.ok(theirs, 'no look arrives');
  const a = lookFrom(mine), b = lookFrom(theirs); for (const k of ['sex', 'wear', 'shoes', 'hair']) assert.deepEqual(JSON.parse(JSON.stringify(b[k])), JSON.parse(JSON.stringify(a[k])), k + ' is lost on the way');
}

// given up while riding: the earlier body sits on the same saddle with the same hands and feet, as far as its own size allows
let slip = 0;
for (const [name, arch] of [['woman', 'kr-office-f'], ['man', 'kr-office-m']]) {
  const F = FIT.city, d = double(rigs[name]), pose = fitCyclist(THREE, d.obj, F); pose(1); const old = await mgr.makeDouble(archAvatar({ uuid: 'r', age: 30 }, arch)); old.step(0);
  const before = Object.fromEntries(['FootL', 'FootR', 'WristL', 'WristR', 'UpperLegL'].map(n => [n, (d.obj.updateMatrixWorld(true), at(d.obj, n))])); standIn(THREE, d, old);
  for (const angle of [1, 1]) { pose(angle); d.obj.updateMatrixWorld(true); }
  for (const n in before) { const e = at(old.obj, n).distanceTo(before[n]); slip = Math.max(slip, e); assert.ok(e < .16, `${name}: ${n} of the earlier body is ${e.toFixed(2)} m away`); } d.dispose();
}
console.log(`[PASS] people roles: ${riders.length} bodies on 3 bicycles (ankle within ${(worst * 1000).toFixed(0)} mm, knuckles ${(grip * 1000).toFixed(0)} mm), looks sent to a friend, way back in the saddle within ${(slip * 100).toFixed(0)} cm`);
