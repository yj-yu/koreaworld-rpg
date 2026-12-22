// People and animals in three versions (design-principle/dynamic-assets): the detailed and normal avatars, the street crowd as the far one,
// and the street cat and plaza pigeon. Checks the triangle budgets, that the versions share size and place, who gets which version, and cleanup.
import * as THREE from 'three';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { makeGeo, getSh, lruG } from '../src/streamer.js';

execFileSync(process.execPath, [new URL('../scripts/bake-avatar-lite.mjs', import.meta.url).pathname, '--check'], { stdio: 'inherit' });

const data = path => JSON.parse(fs.readFileSync(new URL('../public/data/' + path, import.meta.url)));
const element = () => ({ style: {}, classList: { toggle() {} }, querySelector: element, remove() {}, appendChild() {}, addEventListener() {} });
globalThis.document = { getElementById: element, body: element(), head: element(), createElement: element };
const read = p => fs.readFileSync(new URL('../public/' + p, import.meta.url));
let noLite = false;
globalThis.fetch = async p => noLite && String(p).endsWith('lite.bin') ? new Response('', { status: 404 }) : new Response(read(p));
class FileLoader extends GLTFLoader {
  async loadAsync(p) { const b = read(p); return this.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ''); }
}
const three = await import('../src/three-ns.js'); // the game's own namespace: a class it leaves out must fail here
globalThis.__koopLib = { THREE: { ...three }, GLTFLoader: FileLoader, lruG, getSh, makeGeo, ldJ: () => null, mkEl: element };
const AV = await import('../public/avatar/avatar.js');
await AV.loadAvatarMeta();
AV.setAvatarUi(data('world-static.json').avatarUi);
const newMgr = async () => { const m = AV.createAvatarManager({ st: {}, skins: { casual: new THREE.Group() } }); assert.ok(await m.ensureReady()); return m; };

const tris = o => { let n = 0; o.traverseVisible(m => { if (m.isMesh && [].concat(m.material).some(x => x.visible)) n += Math.min(m.geometry.drawRange.count, m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3; }); return n; };
const sizeOf = o => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o, true); };
const { lookFor } = await import('../public/npc/citizen-avatar.js');
const { batchOutfit } = await import('../public/avatar/outfit-batch.js');
const { hashString } = await import('../public/npc/core.js');
const ARCHES = ['kr-office-m', 'kr-office-f', 'kr-youth-m', 'kr-youth-f', 'kr-senior-m', 'kr-senior-f', 'kr-worker', 'kr-child-boy', 'kr-child-girl'];

// ---- 1. people: budgets and one silhouette ----
{
  const mgr = await newMgr(), worst = [0, 0];
  for (const arch of ARCHES) for (const k of 'ab') {
    const n = { uuid: 'tier-' + arch + k, age: arch.includes('child') ? 9 : arch.includes('senior') ? 72 : 30, sex: /-f$|girl/.test(arch) ? '여자' : '남자' }, L = lookFor(n, arch, hashString(n.uuid), 1.65);
    const [full, lite] = [await mgr.makeDouble(L.avatar, { carry: L.carry, batchOutfit, lite: false }), await mgr.makeDouble(L.avatar, { carry: L.carry, batchOutfit, lite: true })];
    const [a, b] = [tris(full.obj), tris(lite.obj)];
    worst[0] = Math.max(worst[0], a); worst[1] = Math.max(worst[1], b);
    assert.ok(a <= 10500 && b <= 6500 && b < a * .72, `${arch}: detailed ${a}, normal ${b}`);
    const [p, q] = [sizeOf(full.obj), sizeOf(lite.obj)];
    assert.ok(p.min.distanceTo(q.min) < .02 && p.max.distanceTo(q.max) < .02, arch + ' changes size between versions');
    assert.ok(full.obj.getObjectByName('avatar-fine') || /farmer/.test(L.avatar.feet), arch + ' has no close-up detail');
    assert.ok(!lite.obj.getObjectByName('avatar-fine'));
    // the detail stays on the body while walking
    for (let i = 0; i < 20; i++) full.step(1 / 30, 1.3);
    const fine = full.obj.getObjectByName('avatar-fine');
    if (fine) { const f = sizeOf(fine), body = new THREE.Box3(); full.obj.traverseVisible(m => { if (m.isMesh && m !== fine) body.union(new THREE.Box3().setFromObject(m, true)); }); assert.ok(body.expandByScalar(.02).containsBox(f) && f.max.y < body.max.y * .62, arch + ' detail flies off'); }
    full.dispose(); lite.dispose();
  }
  console.log('[PASS] people: detailed up to', worst[0], 'and normal up to', worst[1], 'triangles, same size');

  // Low quality uses the normal version up close as well, and never loads the detail module's work.
  globalThis.__game = { env: { quality: 'low' } };
  const low = await mgr.makeDouble({ preset: 'casual' });
  assert.ok(!low.obj.getObjectByName('avatar-fine')); low.dispose();
  globalThis.__game = { mobile: { lowSpecActive: true } };
  const phone = await mgr.makeDouble({ preset: 'casual' });
  assert.ok(!phone.obj.getObjectByName('avatar-fine')); phone.dispose();
  globalThis.__game = undefined;

  // Without lite.bin the person still appears, with every triangle.
  noLite = true;
  const other = await newMgr(), d = await other.makeDouble({ preset: 'casual' }, { lite: true });
  assert.ok(tris(d.obj) > 6000); d.dispose(); noLite = false;
}

// ---- 2. who gets the detailed version on the street ----
{
  const { createNearAvatars } = await import('../public/npc/npc-avatars.js');
  const scene = new THREE.Scene(), made = [], slots = new Map([['kr-office-m', { m: { setMatrixAt() {} } }]]);
  globalThis.__game = { avatar: { async makeDouble(profile, o) { const d = { obj: new THREE.Group(), profile, lite: o.lite, gone: false, step() {}, dispose() { d.gone = true; } }; made.push(d); return d; } } };
  const pool = createNearAvatars({ scene, low: false, THREE, slots });
  const who = { npc: { uuid: 'walker' }, arch: 'kr-office-m', avatar: {}, lk: [1, 1, 1], x: 14, z: 0, _gy: 0, yaw: 0, hM: 1.7, _idx: 0 };
  const run = async low => { for (let i = 0; i < 6; i++) { pool.step(.05, [who], 0, 0, null, low); await new Promise(r => setTimeout(r)); } };
  await run(false);
  assert.deepEqual(made.map(d => d.lite), [true], 'normal version at 14 m');
  who.x = 6; await run(true);
  assert.equal(made.length, 1, 'low quality keeps the normal version up close');
  await run(false);
  assert.deepEqual(made.map(d => [d.lite, d.gone]), [[true, true], [false, false]], 'the detailed version takes over within 8 m');
  assert.equal(scene.children.filter(o => o.name === 'npc-avatar').length, 1);
  who.x = 14; await run(false);
  assert.equal(made.length, 2, 'walking away does not rebuild');
  pool.dispose(); assert.ok(made.every(d => d.gone) && !scene.children.length);
  globalThis.__game = undefined;
  console.log('[PASS] normal version first, detailed within 8 m, never on low quality');
}

// ---- 3. cat and pigeon ----
{
  const S = await import('../public/journey/street-animals.js'), { COATS } = await import('../public/journey/cat-core.js'), T = { ...three };
  const count = g => g.index.count / 3, box = g => { g.computeBoundingBox(); return g.boundingBox.getSize(new THREE.Vector3()); };
  const MAX = [1500, 5000, 10000];
  const check = (name, make) => {
    const g = [0, 1, 2].map(make), c = g.map(count);
    c.forEach((n, l) => assert.ok(n > 0 && n <= MAX[l] && (!l || n > c[l - 1]), `${name} version ${l}: ${n}`));
    for (const x of g) { assert.ok(x.attributes.position.array.every(Number.isFinite) && x.attributes.normal.array.every(Number.isFinite)); assert.ok(Math.max(...x.index.array) < x.attributes.position.count); }
    const s = g.map(box); for (const x of s) for (const k of 'xyz') assert.ok(Math.abs(x[k] - s[1][k]) < .035, `${name} ${k} differs between versions`);
    g.forEach(x => x.dispose()); return c;
  };
  for (const coat of COATS) check(coat.id, l => S.catGeometry(T, coat, l));
  console.log('[PASS] cat', check('cat', l => S.catGeometry(T, COATS[0], l)), 'pigeon', check('pigeon', l => S.pigeonGeometry(T, l, true)), 'wing', check('wing', l => S.wingGeometry(T, l)));
  // left and right wings are mirror images
  const [r, l] = [1, -1].map(s => S.wingGeometry(T, 1, s)); r.computeBoundingBox(); l.computeBoundingBox();
  assert.ok(Math.abs(r.boundingBox.max.x + l.boundingBox.min.x) < 1e-6 && r.boundingBox.max.x > .2);
  assert.deepEqual([S.levelAt(3, false), S.levelAt(3, true), S.levelAt(10, false), S.levelAt(30, false), S.levelAt(5.5, false, 2), S.levelAt(5.5, false, 1)], [2, 1, 1, 0, 2, 1]);

  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1); let low = false;
  const drop = S.placeCat(T, scene, { x: 100, z: 50, yaw: 1, coat: COATS[1] }, 3, () => low), cat = scene.children[0];
  const from = d => { cam.position.set(100 + d, 3.2, 50); cam.updateMatrixWorld(); cat.onBeforeRender(null, scene, cam); return count(cat.geometry); };
  const [near, mid, far] = [from(2), from(10), from(40)]; assert.ok(near > mid && mid > far);
  low = true; assert.equal(from(2), mid, 'low quality never shows the detailed cat'); low = false;
  cam.fov = 12; cam.updateProjectionMatrix(); assert.equal(from(40), mid, 'zooming in asks for a better version');
  drop(); assert.ok(!scene.children.length);

  const flock = S.placeFlock(T, scene, 10, () => false), at = flap => i => ({ x: i, y: 2, z: 0, yaw: 0, flap });
  flock.draw(at(null)); assert.equal(scene.children.filter(o => o.visible).length, 1, 'a resting flock is one draw');
  flock.draw(at(.4)); assert.equal(scene.children.filter(o => o.visible).length, 3); assert.equal(scene.getObjectByName('journey-pigeons').visible, false);
  flock.draw(at(null)); assert.equal(scene.children.filter(o => o.visible).length, 1);
  flock.drop(); assert.ok(!scene.children.length);
  console.log('[PASS] cat and flock change version with distance and zoom, and clean up');
}

// ---- 4. DMZ animals: fur and feathers up close, a lighter body far away, one pose for all ----
{
  const { dress, FUR } = await import('../public/dmz/tiers.js');
  const { greyHeron } = await import('../public/dmz/heron.js'), { plumage } = await import('../public/dmz/cranes.js'), { longTailedGoral } = await import('../public/dmz/goral.js'), { waterDeer } = await import('../public/dmz/water-deer.js');
  const T = { ...three }, last = it => { for (;;) { const r = it.next(); if (r.done) return r.value; } }, log = [];
  for (const [name, fur, make] of [['heron', 'heron', () => new THREE.Mesh(last(greyHeron(T)))], ['crane', 'crane', () => new THREE.Mesh(last(plumage(T, false)))], ['white-naped crane', 'crane', () => new THREE.Mesh(last(plumage(T, true)))],
    ['goral', 'goral', () => new THREE.Mesh(last(longTailedGoral(T)))], ['water deer', 'deer', () => waterDeer(T).mesh]]) {
    const m = make(), base = m.geometry, at = (d, low = false) => { dress(T, m, d, FUR[fur], low); return m.geometry; };
    const mid = at(15), t0 = performance.now(), near = at(3), ms = performance.now() - t0, far = at(60), n = [far, mid, near].map(g => g.index.count / 3);
    assert.equal(mid, base); assert.ok(n[0] <= 1550 && n[1] <= 5000 && n[2] <= 10000 && n[0] < n[1] && n[1] < n[2], name + ' ' + n);
    assert.equal(at(3, true), base, 'low quality keeps the normal version'); assert.equal(at(3), near, 'built once');
    for (const g of [near, far]) {
      assert.ok(Math.max(...g.index.array) < g.attributes.position.count);
      assert.equal(g.morphAttributes.position?.length, base.morphAttributes.position?.length);
      // every pose keeps the hair within a few centimetres of the body
      const sheets = [[g.attributes.position, base.attributes.position], ...(g.morphAttributes.position || []).map((p, i) => [p, base.morphAttributes.position[i]])];
      for (const [p, q] of sheets) { const a = new THREE.Box3().setFromBufferAttribute(p), b = new THREE.Box3().setFromBufferAttribute(q); assert.ok(p.array.every(Number.isFinite) && b.expandByScalar(.09).containsBox(a), name); }
    }
    let freed = 0; for (const g of [near, base, far]) g.addEventListener('dispose', () => freed++);
    near.dispose(); assert.equal(freed, 3, 'all versions are freed together');
    log.push(name + ' ' + n.join('/') + ' (' + ms.toFixed(0) + ' ms)');
  }
  console.log('[PASS] DMZ far/normal/detailed:', log.join(', '));
}
