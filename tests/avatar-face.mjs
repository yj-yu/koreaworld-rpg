// Drawn faces (public/avatar/face.js): every saved choice still exists and looks different, the light version stays light and keeps the
// same layout, brows sit above the eyes, and the parts sit on the skin of the real head models.
import * as THREE from 'three';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { makeGeo, getSh, lruG } from '../src/streamer.js';
import { drawFace, skinHeight } from '../public/avatar/face.js';

const data = path => JSON.parse(fs.readFileSync(new URL('../public/data/' + path, import.meta.url)));
const ui = data('world-static.json').avatarUi;
const rgb = c => new THREE.Color(c).toArray();
const base = { skin: '#f0c8a8', hair: '#3a2618', brow: 1, mouth: 1, cheek: 0, beard: 0, eyeGap: 0, eyeSize: 0, eyeTilt: 0, irisSize: 0, irisColor: '' };
const draw = (face, fx = {}, fine = true) => drawFace(face, { ...base, ...fx }, ui.eyeCfg, rgb, fine);
const tris = a => a.xy.length / 6, key = a => a.xy.concat(a.rgba).map(v => v.toFixed(3)).join();

// ---- 1. every choice draws, differs from the others, and stays on the front of the face ----
const sets = {
  eyes: ui.faces.map((_, i) => [i, {}]), brows: ui.brows.map((_, i) => [1, { brow: i }]), mouths: ui.mouths.map((_, i) => [1, { mouth: i }]),
  cheeks: ui.cheeks.map((_, i) => [1, { cheek: i }]), beards: [0, 1, 2, 3, 4].map(i => [1, { beard: i }]),
};
let most = 0, mostFine = 0;
for (const fine of [true, false]) for (const [name, list] of Object.entries(sets)) {
  const seen = new Map();
  for (const [face, fx] of list) {
    const a = draw(face, fx, fine), id = JSON.stringify([face, fx]);
    assert.ok(a.xy.length > 0 && a.xy.length % 6 === 0 && a.rgba.length === a.xy.length * 2 && a.full.length === a.xy.length, `${name} ${id} arrays`);
    assert.ok([...a.xy, ...a.full, ...a.rgba].every(Number.isFinite), `${name} ${id} has a broken number`);
    for (let i = 0; i < a.xy.length; i += 2) assert.ok(Math.abs(a.xy[i]) < 1.1 && a.xy[i + 1] > -1.6 && a.xy[i + 1] < .7, `${name} ${id} leaves the face at ${a.xy[i]}, ${a.xy[i + 1]}`);
    for (let i = 3; i < a.rgba.length; i += 4) assert.ok(a.rgba[i] >= 0 && a.rgba[i] <= 1, `${name} ${id} alpha`);
    const same = seen.get(key(a)); assert.equal(same, undefined, `${name}: ${id} looks the same as ${same}`); seen.set(key(a), id);
    if (fine) mostFine = Math.max(mostFine, tris(a)); else most = Math.max(most, tris(a));
  }
}
assert.ok(most <= 420, `the light face has ${most} triangles`);
assert.ok(mostFine <= 2000, `the painted face has ${mostFine} triangles`);

// ---- 2. the light version keeps the layout: same eye box within a few hundredths of the eye spacing ----
const box = (a, ranges) => { const b = [9, 9, -9, -9]; for (const [s, e] of ranges) for (let i = s; i < e; i++) { const x = a.xy[i * 2], y = a.xy[i * 2 + 1]; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } return b; };
for (let f = 0; f < ui.faces.length; f++) {
  const a = draw(f), b = draw(f, {}, false);
  if (!a.eyes.length || !b.eyes.length) continue;
  const p = box(a, a.eyes), q = box(b, b.eyes);
  p.forEach((v, i) => assert.ok(Math.abs(v - q[i]) < .09, `eye ${f} moves between versions: ${p.map(x => x.toFixed(3))} / ${q.map(x => x.toFixed(3))}`));
}

// ---- 3. brows sit higher than the eyes for every pair, also with the eye size slider at its ends (choice 0 is drawn as 1 by avatar.js) ----
for (const face of [1, 2, 8, 9, 10, 14, 15]) for (let brow = 1; brow < ui.brows.length; brow++) for (const eyeSize of [-1, 0, 1]) {
  const a = draw(face, { brow, eyeSize });
  if (a.brows.length) assert.ok(box(a, a.brows)[3] > box(a, a.eyes)[3], `brow ${brow} is under the top of eye ${face}`);
}

// ---- 4. on the real heads: hugs the skin, and a jaw shape leaves the forehead alone ----
const element = () => ({ style: {}, classList: { toggle() {} }, querySelector: element, remove() {}, appendChild() {}, addEventListener() {} });
globalThis.document = { getElementById: element, body: element(), head: element(), createElement: element };
const read = p => fs.readFileSync(new URL('../public/' + p, import.meta.url));
globalThis.fetch = async p => new Response(read(p));
class FileLoader extends GLTFLoader {
  async loadAsync(p) { const b = read(p); return this.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ''); }
}
globalThis.__koopLib = { THREE: { ...await import('../src/three-ns.js') }, GLTFLoader: FileLoader, lruG, getSh, makeGeo, ldJ: () => null, mkEl: element };
const AV = await import('../public/avatar/avatar.js');
await AV.loadAvatarMeta(); AV.setAvatarUi(ui);
const mgr = AV.createAvatarManager({ st: {}, skins: { casual: new THREE.Group() } });
assert.ok(await mgr.ensureReady());
const { lookFor } = await import('../public/npc/citizen-avatar.js');
const faceOf = o => { let f = null; o.traverse(m => { if (m.userData?.face) f = m; }); return f; };
for (const arch of ['kr-office-m', 'kr-office-f', 'kr-child-boy', 'kr-senior-f']) {
  const look = lookFor({ uuid: 'face-' + arch, age: 30, sex: /-f$/.test(arch) ? '여자' : '남자' }, arch, 7).avatar;
  for (const fs of [0, 1, 2, 3]) {
    const m = faceOf((await mgr.makeDouble({ ...look, fs, face: 1, brow: 1 })).obj);
    assert.ok(m, `${arch} ${fs} has a face`);
    const p = m.geometry.attributes.position; assert.equal(m.geometry.attributes.color.itemSize, 4);
    for (let i = 0; i < p.count * 3; i++) assert.ok(Number.isFinite(p.array[i]), `${arch} face shape ${fs}`);
    const eyes = m.userData.blink.eyes; assert.equal(eyes.length, 2);
    const w = eyes[0].ctr.distanceTo(eyes[1].ctr); m.geometry.computeBoundingBox();
    const size = m.geometry.boundingBox.getSize(new THREE.Vector3());
    assert.ok(Math.max(size.x, size.y, size.z) < w * 2.4, `${arch} ${fs}: a part of the face is far from the rest (${size.toArray().map(v => (v / w).toFixed(2))})`);
  }
}

// the height grid reads a slanted plane back exactly, and says "no skin" outside
const plane = skinHeight([-1, -1, -.1, 1, -1, .1, 1, .6, .1, -1, -1, -.1, 1, .6, .1, -1, .6, -.1]);
assert.ok(Math.abs(plane(.33, -.2) - .033) < 1e-3); assert.equal(plane(.2, .9), null);
console.log(`[PASS] avatar face: ${Object.values(sets).map(s => s.length).join('/')} choices, painted up to ${mostFine} triangles, light up to ${most}`);
